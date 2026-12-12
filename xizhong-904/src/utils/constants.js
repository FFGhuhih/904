// 系統常數與班級設定
export const APP_TITLE = '汐中904';
export const DEFAULT_CLASS = '904';

// 系統擁有者信箱（最高管理權限）
export const OWNER_EMAIL = (import.meta.env.VITE_OWNER_EMAIL || 'ffghuhih@gmail.com').toLowerCase();

// 照片畫質最低門檻：720p 以上（短邊至少 720 px）
export const MIN_RESOLUTION_SHORT_SIDE = 720;
export const MIN_RESOLUTION_LABEL = '720p';

// 允許的班級清單：901-908
export const ALLOWED_CLASSES = ['901', '902', '903', '904', '905', '906', '907', '908'];

// 允許的座號清單：1-99 + 導師
export const ALLOWED_SEAT_OPTIONS = [
  ...Array.from({ length: 99 }, (_, i) => String(i + 1)),
  '導師',
];

export function isValidClassName(cls, allowFree = false) {
  if (!cls || !String(cls).trim()) return false;
  if (allowFree) return true;
  return ALLOWED_CLASSES.includes(String(cls).trim());
}

// 驗證座號：一般使用者僅限 1-99 或 導師（錯誤提示僅顯示數字範圍）
export function isValidSeatValue(seat, allowFree = false) {
  const s = String(seat ?? '').trim();
  if (!s) return false;
  if (allowFree) return true;
  if (s === '導師') return true;
  if (!/^\d+$/.test(s)) return false;
  const num = Number(s);
  return Number.isInteger(num) && num >= 1 && num <= 99;
}

// 標籤分類（場景 + 對象）
export const SCENE_TAGS = ['學校', '外景', '其他'];
export const GROUP_TAGS = ['個人', '小團體', '全班'];

// 5 級權限角色定義（由低到高）
export const ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  CHIEF_ADMIN: 'chief_admin',
  DEVELOPER: 'developer',
  OWNER: 'owner',
};

export const ROLE_LEVEL = {
  member: 1,
  [ROLES.USER]: 1,
  [ROLES.ADMIN]: 2,
  [ROLES.CHIEF_ADMIN]: 3,
  [ROLES.DEVELOPER]: 4,
  [ROLES.OWNER]: 5,
};

export const ROLE_LABELS = {
  member: '使用者',
  [ROLES.USER]: '使用者',
  [ROLES.ADMIN]: '管理員',
  [ROLES.CHIEF_ADMIN]: '首席管理員',
  [ROLES.DEVELOPER]: '開發者',
  [ROLES.OWNER]: '擁有者',
};

export function hasAdminAccess(user) {
  if (!user) return false;
  if (user.email?.toLowerCase() === OWNER_EMAIL) return true;
  return (ROLE_LEVEL[user.role] || 1) >= ROLE_LEVEL[ROLES.ADMIN];
}

// 個人隱私權設定
export const PRIVACY_OPTIONS = [
  { value: 'public', label: '公開給全站成員' },
  { value: 'class_only', label: '僅同班同學可見' },
  { value: 'private', label: '僅自己可見' },
];

// 照片審核狀態
export const PHOTO_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const PHOTO_STATUS_LABELS = {
  [PHOTO_STATUS.PENDING]: '待審核',
  [PHOTO_STATUS.APPROVED]: '已核准',
  [PHOTO_STATUS.REJECTED]: '已退回',
};

// 預設無 Emoji 幾何頭像樣式
export const AVATAR_PRESETS = [
  { id: 'preset-campus-teal', label: '校園湖綠', bg: 'linear-gradient(135deg, #1f3c39 0%, #3f8a7f 100%)', accent: '#dceee9' },
  { id: 'preset-sunlit-gold', label: '夕陽琥珀', bg: 'linear-gradient(135deg, #925422 0%, #dca858 100%)', accent: '#fdfaf3' },
  { id: 'preset-slate-mist', label: '山霧灰藍', bg: 'linear-gradient(135deg, #1e293b 0%, #475569 100%)', accent: '#e2e8f0' },
  { id: 'preset-indigo-bell', label: '鐘聲靛藍', bg: 'linear-gradient(135deg, #1e1b4b 0%, #4338ca 100%)', accent: '#e0e7ff' },
  { id: 'preset-pine-shadow', label: '松影墨綠', bg: 'linear-gradient(135deg, #064e3b 0%, #10b981 100%)', accent: '#d1fae5' },
  { id: 'preset-terracotta', label: '紅磚走廊', bg: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 100%)', accent: '#ffedd5' },
];

// 汐止國中公開校園圖片（Wikimedia Commons CC 授權實景照片 + 本地備援）
export const PUBLIC_CAMPUS_HERO_URL =
  'https://commons.wikimedia.org/wiki/Special:FilePath/New_Taipei_Municipal_Xizhi_Junior_High_School_20160723.jpg?width=1600';
