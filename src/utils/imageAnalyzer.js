// 照片品質檢測與完整 EXIF / 像素統計解析模組
import exifr from 'exifr';
import { MIN_RESOLUTION_SHORT_SIDE, MIN_RESOLUTION_LABEL } from './constants';

function formatExposureTime(val) {
  if (!val) return null;
  if (val >= 1) return `${val.toFixed(1)} s`;
  return `1/${Math.round(1 / val)} s`;
}

function estimateKelvin(r, g, b) {
  // 簡易 McCamy 近似色溫估算（僅供參考展示）
  const safeR = Math.max(r, 1);
  const safeG = Math.max(g, 1);
  const safeB = Math.max(b, 1);
  const ratio = (safeR - safeB) / (safeR + safeG + safeB);
  const estimated = Math.round(5500 - ratio * 4200);
  return Math.max(2200, Math.min(10000, estimated));
}

function computeGCD(a, b) {
  return b === 0 ? a : computeGCD(b, a % b);
}

function formatAspectRatio(w, h) {
  if (!w || !h) return '未知';
  const r = w / h;
  if (Math.abs(r - 16 / 9) < 0.04) return '16:9';
  if (Math.abs(r - 4 / 3) < 0.04) return '4:3';
  if (Math.abs(r - 3 / 2) < 0.04) return '3:2';
  if (Math.abs(r - 1) < 0.03) return '1:1';
  if (Math.abs(r - 9 / 16) < 0.04) return '9:16';
  if (Math.abs(r - 3 / 4) < 0.04) return '3:4';
  if (Math.abs(r - 2 / 3) < 0.04) return '2:3';
  const g = computeGCD(w, h);
  return `${Math.round(w / g)}:${Math.round(h / g)}`;
}

async function computeSha256(file) {
  try {
    if (!crypto?.subtle) return '不可用';
    const buf = await file.arrayBuffer();
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return '計算失敗';
  }
}

function loadImageElement(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('無法解碼圖片內容'));
    img.src = dataUrl;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('無法讀取檔案'));
    reader.readAsDataURL(file);
  });
}

function makeThumbnail(img, maxWidth = 640) {
  const scale = Math.min(1, maxWidth / img.width);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.82);
}

// 檢測 RGB 膚色像素比例（以 YCbCr 色彩空間進行初篩）
function isSkinPixel(r, g, b) {
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  return y > 60 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173;
}

// 分析像素亮度、色偏、對比、清晰度與膚色比例
function analyzeCanvasPixels(img) {
  const maxSample = 280;
  const scale = Math.min(1, maxSample / Math.max(img.width, img.height));
  const w = Math.max(16, Math.round(img.width * scale));
  const h = Math.max(16, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const totalPixels = w * h;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumY = 0;
  let darkPixels = 0;
  let brightPixels = 0;
  let skinPixels = 0;
  let edgeSum = 0;
  let edgeCount = 0;

  // 統計 RGB 直方圖（簡化為 16 個區間）
  const histR = new Array(16).fill(0);
  const histG = new Array(16).fill(0);
  const histB = new Array(16).fill(0);
  const lumaValues = new Float32Array(totalPixels);

  // 同時計算色彩通道絕對差異平均值，避免極端反相色互相抵銷
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;

    sumR += r;
    sumG += g;
    sumB += b;
    sumY += y;
    lumaValues[p] = y;

    if (y < 42) darkPixels += 1;
    if (y > 235) brightPixels += 1;
    if (isSkinPixel(r, g, b)) skinPixels += 1;

    histR[r >> 4] += 1;
    histG[g >> 4] += 1;
    histB[b >> 4] += 1;
  }

  // Laplacian 邊緣梯度近似清晰度
  for (let row = 1; row < h - 1; row += 1) {
    for (let col = 1; col < w - 1; col += 1) {
      const idx = row * w + col;
      const lap = Math.abs(
        4 * lumaValues[idx] -
          lumaValues[idx - 1] -
          lumaValues[idx + 1] -
          lumaValues[idx - w] -
          lumaValues[idx + w]
      );
      edgeSum += lap;
      edgeCount += 1;
    }
  }

  const avgR = sumR / totalPixels;
  const avgG = sumG / totalPixels;
  const avgB = sumB / totalPixels;
  const avgBrightness = sumY / totalPixels;
  const avgChannel = (avgR + avgG + avgB) / 3;

  let varianceSum = 0;
  for (let p = 0; p < totalPixels; p += 1) {
    const d = lumaValues[p] - avgBrightness;
    varianceSum += d * d;
  }
  const contrastStd = Math.sqrt(varianceSum / totalPixels);

  // 色偏指標：綜合考慮平均通道距離與色相主導偏移
  const diffR = avgR - avgChannel;
  const diffG = avgG - avgChannel;
  const diffB = avgB - avgChannel;
  const colorCastScore = Math.sqrt(diffR * diffR + diffG * diffG + diffB * diffB) * 1.45;

  let colorCastDirection = '色彩平衡正常';
  if (colorCastScore > 16) {
    const absMax = Math.max(Math.abs(diffR), Math.abs(diffG), Math.abs(diffB));
    if (absMax === Math.abs(diffR)) {
      colorCastDirection = diffR > 0 ? '偏紅／洋紅' : '偏青綠';
    } else if (absMax === Math.abs(diffG)) {
      colorCastDirection = diffG > 0 ? '偏綠' : '偏紫紅';
    } else {
      colorCastDirection = diffB > 0 ? '偏藍冷調' : '偏黃暖調';
    }
  }

  const darkPixelRatio = darkPixels / totalPixels;
  const brightPixelRatio = brightPixels / totalPixels;
  const skinToneRatio = skinPixels / totalPixels;
  const sharpnessScore = Math.min(100, (edgeSum / Math.max(edgeCount, 1)) * 2.4);

  return {
    avgBrightness: Number(avgBrightness.toFixed(1)),
    darkPixelRatio: Number(darkPixelRatio.toFixed(3)),
    brightPixelRatio: Number(brightPixelRatio.toFixed(3)),
    avgR: Number(avgR.toFixed(1)),
    avgG: Number(avgG.toFixed(1)),
    avgB: Number(avgB.toFixed(1)),
    colorCastScore: Number(colorCastScore.toFixed(1)),
    colorCastDirection,
    estimatedKelvin: estimateKelvin(avgR, avgG, avgB),
    contrastStd: Number(contrastStd.toFixed(1)),
    skinToneRatio: Number(skinToneRatio.toFixed(3)),
    sharpnessScore: Number(sharpnessScore.toFixed(1)),
    histogram: { r: histR, g: histG, b: histB },
  };
}

// 萃取所有可用 EXIF 欄位
async function extractExifMetadata(file) {
  try {
    const parsed = await exifr.parse(file, {
      tiff: true,
      exif: true,
      gps: true,
      icc: false,
      iptc: false,
      xmp: false,
    });
    if (!parsed) return {};

    const gpsLat = typeof parsed.latitude === 'number' ? parsed.latitude.toFixed(6) : null;
    const gpsLng = typeof parsed.longitude === 'number' ? parsed.longitude.toFixed(6) : null;

    return {
      Make: parsed.Make || null,
      Model: parsed.Model || null,
      LensModel: parsed.LensModel || null,
      Software: parsed.Software || null,
      DateTimeOriginal: parsed.DateTimeOriginal ? new Date(parsed.DateTimeOriginal).toISOString() : null,
      CreateDate: parsed.CreateDate ? new Date(parsed.CreateDate).toISOString() : null,
      ExposureTime: formatExposureTime(parsed.ExposureTime),
      FNumber: parsed.FNumber ? `f/${Number(parsed.FNumber).toFixed(1)}` : null,
      ISO: parsed.ISO || parsed.ISOSpeedRatings || null,
      FocalLength: parsed.FocalLength ? `${Number(parsed.FocalLength).toFixed(1)} mm` : null,
      FocalLengthIn35mmFormat: parsed.FocalLengthIn35mmFormat ? `${parsed.FocalLengthIn35mmFormat} mm` : null,
      Flash: parsed.Flash !== undefined ? String(parsed.Flash) : null,
      WhiteBalance: parsed.WhiteBalance !== undefined ? String(parsed.WhiteBalance) : null,
      ExposureMode: parsed.ExposureMode !== undefined ? String(parsed.ExposureMode) : null,
      MeteringMode: parsed.MeteringMode !== undefined ? String(parsed.MeteringMode) : null,
      ColorSpace: parsed.ColorSpace === 1 ? 'sRGB' : parsed.ColorSpace ? `Space #${parsed.ColorSpace}` : null,
      Orientation: parsed.Orientation || null,
      GPSLatitude: gpsLat,
      GPSLongitude: gpsLng,
      GPSAltitude: typeof parsed.GPSAltitude === 'number' ? `${parsed.GPSAltitude.toFixed(1)} m` : null,
    };
  } catch {
    return {};
  }
}

export async function inspectImageFile(file, settings = {}) {
  const colorCastThreshold = Number(settings.strictColorCastThreshold || 34);
  const minBrightness = Number(settings.minBrightnessThreshold || 58);
  const maxSkinRatio = Number(settings.maxSkinRatioThreshold || 0.42);

  const [dataUrl, exif, sha256] = await Promise.all([
    readFileAsDataUrl(file),
    extractExifMetadata(file),
    computeSha256(file),
  ]);

  const img = await loadImageElement(dataUrl);
  const thumbnailUrl = makeThumbnail(img, 720);
  const analysis = analyzeCanvasPixels(img);

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const shortSide = Math.min(width, height);
  const sizeKB = (file.size / 1024).toFixed(2);

  // 檢查 1：畫質 720p 以上（短邊 >= 720 px）
  const resolutionPassed = shortSide >= MIN_RESOLUTION_SHORT_SIDE;

  // 檢查 2：夜間／過暗照片（平均亮度低於門檻，或暗部像素比例過高）
  const isNight = analysis.avgBrightness < minBrightness || analysis.darkPixelRatio > 0.68;

  // 檢查 3：嚴重色偏（RGB 偏移距離超過閾值）
  const hasSevereColorCast = analysis.colorCastScore > colorCastThreshold;

  // 檢查 4：不雅影像初篩（本地膚色聚集與低對比高膚色風險模型）
  // 註：純前端啟發式演算法用於初步攔截，並搭配管理面板人工覆核確保準確度。
  const isHighSkinRisk = analysis.skinToneRatio > maxSkinRatio && analysis.avgBrightness > 65;

  const checks = [
    {
      key: 'resolution',
      label: `畫質解析度檢測（>= ${MIN_RESOLUTION_LABEL}）`,
      passed: resolutionPassed,
      value: `${width} x ${height} px`,
      detail: resolutionPassed
        ? `短邊 ${shortSide} px，符合 ${MIN_RESOLUTION_LABEL} 以上高畫質標準`
        : `目前短邊僅 ${shortSide} px，未達 ${MIN_RESOLUTION_LABEL}（需至少 ${MIN_RESOLUTION_SHORT_SIDE} px）`,
    },
    {
      key: 'night',
      label: '夜間／過暗照片檢測',
      passed: !isNight,
      value: `亮度 ${analysis.avgBrightness} / 255`,
      detail: !isNight
        ? `光線充足，暗部像素比例 ${(analysis.darkPixelRatio * 100).toFixed(1)}%`
        : `偵測為夜間或嚴重欠曝影像（暗部比例 ${(analysis.darkPixelRatio * 100).toFixed(1)}%）`,
    },
    {
      key: 'colorCast',
      label: '嚴重色偏檢測',
      passed: !hasSevereColorCast,
      value: `偏差指數 ${analysis.colorCastScore}`,
      detail: !hasSevereColorCast
        ? `色彩平衡良好（${analysis.colorCastDirection}）`
        : `偵測到嚴重色偏：${analysis.colorCastDirection}（閾值 ${colorCastThreshold}）`,
    },
    {
      key: 'inappropriate',
      label: '不雅影像風險初篩',
      passed: !isHighSkinRisk,
      value: `風險指數 ${(analysis.skinToneRatio * 100).toFixed(1)}%`,
      detail: !isHighSkinRisk
        ? '未偵測異常膚色聚集（上傳後仍會進入管理審核）'
        : '膚色比例高於安全閾值，已攔截上傳（如為正常人像請聯繫管理員協助確認）',
    },
  ];

  const allPassed = checks.every((c) => c.passed);

  const orientation =
    width > height ? '橫向 (Landscape)' : width < height ? '直向 (Portrait)' : '正方形 (Square)';

  const metadata = {
    fileName: file.name,
    fileSizeBytes: file.size,
    fileSizeKB: sizeKB,
    fileSizeMB: (file.size / (1024 * 1024)).toFixed(2),
    mimeType: file.type || 'image/unknown',
    lastModified: new Date(file.lastModified).toISOString(),
    width,
    height,
    megapixels: ((width * height) / 1_000_000).toFixed(2),
    aspectRatio: formatAspectRatio(width, height),
    orientation,
    sha256,
    exif,
    analysis,
  };

  return {
    dataUrl,
    thumbnailUrl,
    metadata,
    checks,
    allPassed,
  };
}
