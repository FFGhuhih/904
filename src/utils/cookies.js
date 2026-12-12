// Cookie 自動記錄工具（用於記住登入狀態、瀏覽偏好與 Cookie 同意紀錄）

const COOKIE_PREFIX = 'xizhong904_';

export function setCookie(name, value, days = 30) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  const encoded = encodeURIComponent(typeof value === 'string' ? value : JSON.stringify(value));
  document.cookie = `${COOKIE_PREFIX}${name}=${encoded}; expires=${expires}; path=/; SameSite=Lax`;
}

export function getCookie(name, parseJson = false) {
  const key = `${COOKIE_PREFIX}${name}=`;
  const parts = document.cookie ? document.cookie.split('; ') : [];
  for (const part of parts) {
    if (part.startsWith(key)) {
      const raw = decodeURIComponent(part.slice(key.length));
      if (!parseJson) return raw;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function deleteCookie(name) {
  document.cookie = `${COOKIE_PREFIX}${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

export function listAppCookies() {
  const parts = document.cookie ? document.cookie.split('; ') : [];
  return parts
    .filter((p) => p.startsWith(COOKIE_PREFIX))
    .map((p) => {
      const idx = p.indexOf('=');
      return {
        key: p.slice(COOKIE_PREFIX.length, idx),
        value: decodeURIComponent(p.slice(idx + 1)),
      };
    });
}
