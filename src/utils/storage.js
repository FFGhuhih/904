// 本地資料庫管理（localStorage 儲存帳號/設定，IndexedDB 儲存高畫質照片本體以突破 5MB 限制）
import { OWNER_EMAIL, ROLES, PHOTO_STATUS } from './constants';

const USERS_KEY = 'xizhong904_users_v1';
const PHOTOS_META_KEY = 'xizhong904_photos_meta_v1';
const SETTINGS_KEY = 'xizhong904_settings_v1';
const LOGS_KEY = 'xizhong904_audit_logs_v1';

const DB_NAME = 'xizhong904_media_db';
const DB_VERSION = 1;
const STORE_BLOBS = 'photo_blobs';

function openMediaDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('瀏覽器不支援 IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePhotoBlob(id, dataUrl) {
  try {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).put(dataUrl, id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

export async function getPhotoBlob(id) {
  try {
    const db = await openMediaDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deletePhotoBlob(id) {
  try {
    const db = await openMediaDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

// 預設種子帳戶（確保擁有者 ffghuhih@gmail.com 永遠存在且為最高權限）
function createDefaultUsers() {
  return [
    {
      id: 'owner-seed',
      email: OWNER_EMAIL,
      className: '904',
      seatNumber: 1,
      lastName: '陳',
      firstName: '管理員',
      role: ROLES.OWNER,
      canUpload: true,
      bannedUntil: null,
      banReason: '',
      avatar: { type: 'preset', value: 'preset-campus-teal' },
      bio: '汐中904 網站擁有者與影像審核管理者',
      createdAt: '2026-09-01T08:00:00.000Z',
      lastLoginAt: new Date().toISOString(),
      googleLinked: true,
    },
  ];
}

export function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    let users = Array.isArray(parsed) && parsed.length > 0 ? parsed : createDefaultUsers();
    // 確保擁有者帳號權限不被移除
    const ownerIdx = users.findIndex((u) => u.email?.toLowerCase() === OWNER_EMAIL);
    if (ownerIdx === -1) {
      users = [createDefaultUsers()[0], ...users];
    } else {
      users[ownerIdx] = {
        ...users[ownerIdx],
        role: ROLES.OWNER,
        canUpload: true,
        bannedUntil: null,
      };
    }
    return users;
  } catch {
    return createDefaultUsers();
  }
}

export function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function loadPhotosMeta() {
  try {
    const raw = localStorage.getItem(PHOTOS_META_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePhotosMeta(photos) {
  localStorage.setItem(PHOTOS_META_KEY, JSON.stringify(photos));
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const defaults = {
      googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
      driveFolderId: import.meta.env.VITE_GOOGLE_DRIVE_FOLDER_ID || '',
      autoApproveMembers: false,
      strictColorCastThreshold: 34,
      minBrightnessThreshold: 58,
      maxSkinRatioThreshold: 0.42,
    };
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return {
      googleClientId: '',
      driveFolderId: '',
      autoApproveMembers: false,
      strictColorCastThreshold: 34,
      minBrightnessThreshold: 58,
      maxSkinRatioThreshold: 0.42,
    };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadAuditLogs() {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function appendAuditLog(action, detail, actorEmail) {
  const logs = loadAuditLogs();
  const next = [
    {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      detail,
      actorEmail: actorEmail || 'system',
      timestamp: new Date().toISOString(),
    },
    ...logs,
  ].slice(0, 120);
  localStorage.setItem(LOGS_KEY, JSON.stringify(next));
  return next;
}

// 取得初始範例展示照片（使用我們生成的校園圖片，無 Emoji）
export function buildSamplePhotoRecord(heroUrl, classroomUrl) {
  return [
    {
      id: 'sample-campus-corridor',
      fileName: 'xizhong904_afternoon_corridor.jpg',
      title: '午後走廊光影',
      description: '陽光灑落校園紅磚與清水模走廊，呈現汐中午後沉靜氛圍。',
      category: '校園建築',
      status: PHOTO_STATUS.APPROVED,
      uploaderId: 'owner-seed',
      uploaderName: '陳管理員',
      uploaderEmail: OWNER_EMAIL,
      uploaderClass: '904',
      uploaderSeat: 1,
      uploadedAt: '2026-10-18T08:30:00.000Z',
      staticPreviewUrl: heroUrl,
      thumbnailUrl: heroUrl,
      driveFileId: null,
      driveWebViewLink: null,
      storageMode: 'showcase',
      reviewNote: '系統內建示範影像（核准展示）',
      metadata: {
        fileName: 'xizhong904_afternoon_corridor.jpg',
        fileSizeBytes: 799544,
        fileSizeKB: '780.80',
        fileSizeMB: '0.76',
        mimeType: 'image/jpeg',
        width: 1920,
        height: 1080,
        megapixels: '2.07',
        aspectRatio: '16:9',
        orientation: '橫向 (Landscape)',
        sha256: 'showcase-sample-corridor-904',
        exif: {
          Make: 'Campus Showcase',
          Model: 'Editorial Capture',
          FNumber: 'f/2.8',
          ExposureTime: '1/250 s',
          ISO: '100',
          FocalLength: '35 mm',
          ColorSpace: 'sRGB',
        },
        analysis: {
          avgBrightness: 148.2,
          darkPixelRatio: 0.08,
          brightPixelRatio: 0.06,
          avgR: 152.4,
          avgG: 149.1,
          avgB: 138.6,
          colorCastScore: 8.7,
          colorCastDirection: '自然暖調（正常）',
          estimatedKelvin: 5400,
          contrastStd: 52.4,
          skinToneRatio: 0.02,
          sharpnessScore: 84.6,
        },
      },
      checks: [
        { key: 'size', label: '檔案大小檢測（>= 750 KB）', passed: true, value: '780.8 KB', detail: '符合最低高畫質標準' },
        { key: 'night', label: '夜間／過暗檢測', passed: true, value: '亮度 148.2 / 255', detail: '光線充足，暗部比例 8.0%' },
        { key: 'colorCast', label: '嚴重色偏檢測', passed: true, value: '偏差指數 8.7', detail: '白平衡穩定，色彩自然' },
        { key: 'inappropriate', label: '不雅影像初篩', passed: true, value: '風險係數 2.0%', detail: '未偵測異常膚色聚集或風險特徵' },
      ],
    },
    {
      id: 'sample-classroom-window',
      fileName: 'xizhong904_morning_classroom.jpg',
      title: '晨光教室窗邊',
      description: '早晨微風拂過教室窗簾，木質課桌椅上落下清晰的幾何光影。',
      category: '班級日常',
      status: PHOTO_STATUS.APPROVED,
      uploaderId: 'owner-seed',
      uploaderName: '陳管理員',
      uploaderEmail: OWNER_EMAIL,
      uploaderClass: '904',
      uploaderSeat: 1,
      uploadedAt: '2026-11-04T02:15:00.000Z',
      staticPreviewUrl: classroomUrl,
      thumbnailUrl: classroomUrl,
      driveFileId: null,
      driveWebViewLink: null,
      storageMode: 'showcase',
      reviewNote: '系統內建示範影像（核准展示）',
      metadata: {
        fileName: 'xizhong904_morning_classroom.jpg',
        fileSizeBytes: 786432,
        fileSizeKB: '768.00',
        fileSizeMB: '0.75',
        mimeType: 'image/jpeg',
        width: 1920,
        height: 1080,
        megapixels: '2.07',
        aspectRatio: '16:9',
        orientation: '橫向 (Landscape)',
        sha256: 'showcase-sample-classroom-904',
        exif: {
          Make: 'Campus Showcase',
          Model: 'Editorial Capture',
          FNumber: 'f/2.2',
          ExposureTime: '1/320 s',
          ISO: '160',
          FocalLength: '28 mm',
          ColorSpace: 'sRGB',
        },
        analysis: {
          avgBrightness: 162.5,
          darkPixelRatio: 0.05,
          brightPixelRatio: 0.11,
          avgR: 168.0,
          avgG: 161.2,
          avgB: 150.4,
          colorCastScore: 10.9,
          colorCastDirection: '柔和晨光（正常）',
          estimatedKelvin: 5200,
          contrastStd: 49.1,
          skinToneRatio: 0.03,
          sharpnessScore: 81.2,
        },
      },
      checks: [
        { key: 'size', label: '檔案大小檢測（>= 750 KB）', passed: true, value: '768.0 KB', detail: '符合最低高畫質標準' },
        { key: 'night', label: '夜間／過暗檢測', passed: true, value: '亮度 162.5 / 255', detail: '光線充足，暗部比例 5.0%' },
        { key: 'colorCast', label: '嚴重色偏檢測', passed: true, value: '偏差指數 10.9', detail: '白平衡穩定，色彩自然' },
        { key: 'inappropriate', label: '不雅影像初篩', passed: true, value: '風險係數 3.0%', detail: '未偵測異常膚色聚集或風險特徵' },
      ],
    },
  ];
}
