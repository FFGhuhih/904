// Google Identity Services 登入與 Google Drive API v3 資料夾上傳整合

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file openid email profile';

export function isGisLoaded() {
  return typeof window !== 'undefined' && Boolean(window.google?.accounts?.oauth2);
}

// 取得 Google OAuth Access Token（真實登入）
export function requestGoogleAccessToken(clientId) {
  return new Promise((resolve, reject) => {
    if (!clientId) {
      reject(new Error('尚未設定 Google Client ID，請於管理面板或 .env 中配置'));
      return;
    }
    if (!isGisLoaded()) {
      reject(new Error('Google 登入腳本尚未載入完成，請稍後再試或檢查網路連線'));
      return;
    }

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error) {
          reject(new Error(resp.error_description || resp.error));
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: () => {
        reject(new Error('已取消 Google 授權或瀏覽器封鎖彈出視窗'));
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
}

// 透過 Access Token 讀取 Google 使用者資料
export async function fetchGoogleUserProfile(accessToken) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error('無法取得 Google 帳戶資訊');
  }
  return res.json();
}

// 將照片以 Multipart Upload 上傳至指定的 Google Drive 資料夾
export async function uploadFileToGoogleDrive({ file, accessToken, folderId, customName }) {
  if (!accessToken) {
    throw new Error('缺少 Google Drive 授權 Token');
  }
  if (!folderId) {
    throw new Error('尚未設定目標 Google Drive 資料夾 ID');
  }

  const metadata = {
    name: customName || file.name,
    parents: [folderId],
    description: 'Uploaded via 汐中904 校園影像平台',
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', file);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size,mimeType',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: form,
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive 上傳失敗 (${res.status})：${errText}`);
  }

  return res.json();
}
