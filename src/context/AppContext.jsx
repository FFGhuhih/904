import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  OWNER_EMAIL,
  ROLES,
  ROLE_LEVEL,
  PHOTO_STATUS,
  hasAdminAccess,
  isValidClassName,
  isValidSeatValue,
} from '../utils/constants';
import { setCookie, getCookie, deleteCookie, listAppCookies } from '../utils/cookies';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';

const AppContext = createContext(null);

function mapProfileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    className: row.class_name,
    seatNumber: String(row.seat_number ?? '1'),
    lastName: row.last_name,
    firstName: row.first_name,
    role: row.role === 'member' ? ROLES.USER : row.role,
    canUpload: row.can_upload,
    bannedUntil: row.banned_until,
    banReason: row.ban_reason || '',
    avatar: {
      type: row.avatar_type || 'preset',
      value: row.avatar_value || 'preset-campus-teal',
    },
    coverUrl: row.cover_url || '',
    privacyLevel: row.privacy_level || 'public',
    bio: row.bio || '',
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

function mapPhotoRow(row) {
  return {
    id: row.id,
    fileName: row.file_name,
    title: row.title,
    description: row.description || '',
    category: row.category || '學校',
    groupTag: row.group_tag || '個人',
    batchId: row.batch_id || null,
    status: row.status,
    postPrivacy: row.post_privacy || 'public',
    isArchived: Boolean(row.is_archived),
    passesChecks: row.passes_checks !== false,
    uploaderId: row.uploader_id,
    uploaderName: row.uploader_name,
    uploaderEmail: row.uploader_email,
    uploaderClass: row.uploader_class,
    uploaderSeat: String(row.uploader_seat ?? '1'),
    storagePath: row.storage_path,
    staticPreviewUrl: row.public_url,
    thumbnailUrl: row.thumbnail_url || row.public_url,
    reviewNote: row.review_note || '',
    metadata: row.metadata || {},
    checks: row.checks || [],
    uploadedAt: row.uploaded_at,
  };
}

export function AppProvider({ children }) {
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'upload' | 'gallery' | 'admin' | 'profile'
  const [viewingProfileId, setViewingProfileId] = useState(null); // 正在檢視的個人中心 ID（null 代表自己）
  const [authUser, setAuthUser] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [directoryProfiles, setDirectoryProfiles] = useState([]); // 供搜尋成員使用
  const [photos, setPhotos] = useState([]);
  const [likesByPhoto, setLikesByPhoto] = useState({}); // { photoId: [userId, ...] }
  const [commentsByPhoto, setCommentsByPhoto] = useState({}); // { photoId: [comment, ...] }
  const [blockedUserIds, setBlockedUserIds] = useState([]); // 自己封鎖的對象 ID

  const [settings, setSettings] = useState({
    autoApproveMembers: false,
    strictColorCastThreshold: 34,
    minBrightnessThreshold: 58,
    maxSkinRatioThreshold: 0.42,
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingGoogleProfile, setPendingGoogleProfile] = useState(null);
  const [toast, setToast] = useState(null);
  const [cookieAccepted, setCookieAccepted] = useState(() => getCookie('cookie_consent') === 'accepted');
  const [cookiesSnapshot, setCookiesSnapshot] = useState(() => listAppCookies());

  const [theme, setTheme] = useState(() => {
    const saved = getCookie('theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    setCookie('theme', theme, 180);
    setCookiesSnapshot(listAppCookies());
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  // 初始化 Cookie 紀錄
  useEffect(() => {
    const lastTab = getCookie('last_tab');
    const visitCount = Number(getCookie('visit_count') || '0') + 1;
    setCookie('visit_count', String(visitCount), 90);
    setCookie('last_visit', new Date().toISOString(), 90);
    if (lastTab && ['home', 'upload', 'gallery'].includes(lastTab)) {
      setActiveTab(lastTab);
    }
    setCookiesSnapshot(listAppCookies());
  }, []);

  useEffect(() => {
    setCookie('last_tab', activeTab, 30);
    setCookiesSnapshot(listAppCookies());
  }, [activeTab]);

  const isAdmin = hasAdminAccess(currentUser);
  const isBanned = Boolean(
    currentUser?.bannedUntil && new Date(currentUser.bannedUntil).getTime() > Date.now()
  );
  const canCurrentUserUpload = Boolean(currentUser && currentUser.canUpload !== false && !isBanned);

  useEffect(() => {
    if (activeTab === 'admin' && !isAdmin) setActiveTab('home');
    if (activeTab === 'profile' && !currentUser) setActiveTab('home');
  }, [activeTab, isAdmin, currentUser]);

  const openProfile = useCallback((userId = null) => {
    setViewingProfileId(userId);
    setActiveTab('profile');
  }, []);

  const acceptCookies = () => {
    setCookie('cookie_consent', 'accepted', 180);
    setCookie('device_pref_theme', theme, 180);
    setCookieAccepted(true);
    setCookiesSnapshot(listAppCookies());
    showToast('已自動儲存網站 Cookie 偏好設定', 'success');
  };

  // 載入公開照片、按讚、留言與設定
  const fetchPublicData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setPhotos([]);
      setLoadingData(false);
      return;
    }

    try {
      const [
        { data: photoRows, error: photoErr },
        { data: settingRow },
        { data: likeRows },
        { data: commentRows },
      ] = await Promise.all([
        supabase.from('photos').select('*').order('uploaded_at', { ascending: false }),
        supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('photo_likes').select('photo_id, user_id'),
        supabase.from('photo_comments').select('*').order('created_at', { ascending: true }),
      ]);

      if (!photoErr && Array.isArray(photoRows)) {
        setPhotos(photoRows.map(mapPhotoRow));
      } else {
        setPhotos([]);
      }

      if (Array.isArray(likeRows)) {
        const groupedLikes = {};
        for (const r of likeRows) {
          if (!groupedLikes[r.photo_id]) groupedLikes[r.photo_id] = [];
          groupedLikes[r.photo_id].push(r.user_id);
        }
        setLikesByPhoto(groupedLikes);
      }

      if (Array.isArray(commentRows)) {
        const groupedComments = {};
        for (const c of commentRows) {
          if (!groupedComments[c.photo_id]) groupedComments[c.photo_id] = [];
          groupedComments[c.photo_id].push(c);
        }
        setCommentsByPhoto(groupedComments);
      }

      if (settingRow) {
        setSettings({
          autoApproveMembers: Boolean(settingRow.auto_approve_members),
          strictColorCastThreshold: Number(settingRow.strict_color_cast_threshold ?? 34),
          minBrightnessThreshold: Number(settingRow.min_brightness_threshold ?? 58),
          maxSkinRatioThreshold: Number(settingRow.max_skin_ratio_threshold ?? 0.42),
        });
      }
    } catch {
      setPhotos([]);
    } finally {
      setLoadingData(false);
    }
  }, []);

  // 載入成員目錄（依 RLS 隱私權自動過濾）與封鎖名單
  const fetchMemberDirectoryAndBlocks = useCallback(async (uid) => {
    if (!supabase || !uid) return;
    const [{ data: dirRows }, { data: blockRows }] = await Promise.all([
      supabase.from('profiles').select('*').order('class_name', { ascending: true }),
      supabase.from('user_blocks').select('blocked_id').eq('blocker_id', uid),
    ]);
    if (Array.isArray(dirRows)) {
      setDirectoryProfiles(dirRows.map(mapProfileRow));
    }
    if (Array.isArray(blockRows)) {
      setBlockedUserIds(blockRows.map((b) => b.blocked_id));
    }
  }, []);

  // 載入管理員專屬資料
  const fetchAdminData = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    const [{ data: profileRows }, { data: logRows }] = await Promise.all([
      supabase.from('profiles').select('*').order('class_name', { ascending: true }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(120),
    ]);
    if (Array.isArray(profileRows)) {
      setUsers(profileRows.map(mapProfileRow));
    }
    if (Array.isArray(logRows)) {
      setAuditLogs(
        logRows.map((l) => ({
          id: l.id,
          action: l.action,
          detail: l.detail,
          actorEmail: l.actor_email,
          timestamp: l.created_at,
        }))
      );
    }
  }, [isAdmin]);

  const syncSessionUser = useCallback(
    async (sessionUser) => {
      setAuthUser(sessionUser || null);
      if (!sessionUser || !supabase) {
        setCurrentUser(null);
        setBlockedUserIds([]);
        setDirectoryProfiles([]);
        return;
      }

      const { data: profileRow, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', sessionUser.id)
        .maybeSingle();

      if (error) {
        console.warn('讀取 profiles 失敗：', error.message);
        return;
      }

      if (profileRow) {
        const mapped = mapProfileRow(profileRow);
        setCurrentUser(mapped);
        setPendingGoogleProfile(null);
        setAuthModalOpen(false);
        setCookie('session_email', mapped.email, 30);
        setCookie('session_name', `${mapped.lastName}${mapped.firstName}`, 30);
        setCookie('session_role', mapped.role, 30);
        setCookiesSnapshot(listAppCookies());
        await supabase
          .from('profiles')
          .update({ last_login_at: new Date().toISOString() })
          .eq('id', sessionUser.id);
        fetchMemberDirectoryAndBlocks(sessionUser.id);
      } else {
        const meta = sessionUser.user_metadata || {};
        const fullName = meta.full_name || meta.name || '';
        setCurrentUser(null);
        setPendingGoogleProfile({
          id: sessionUser.id,
          email: (sessionUser.email || '').toLowerCase(),
          lastName: meta.family_name || fullName.slice(0, 1) || '',
          firstName: meta.given_name || fullName.slice(1) || '',
          picture: meta.avatar_url || meta.picture || '',
        });
        setAuthModalOpen(true);
      }
    },
    [fetchMemberDirectoryAndBlocks]
  );

  useEffect(() => {
    fetchPublicData();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      syncSessionUser(data?.session?.user || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSessionUser(session?.user || null);
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, [fetchPublicData, syncSessionUser]);

  useEffect(() => {
    if (isAdmin) {
      fetchAdminData();
    } else {
      setUsers(currentUser ? [currentUser] : []);
    }
  }, [isAdmin, currentUser, fetchAdminData]);

  const appendAuditLog = async (action, detail) => {
    if (!supabase || !currentUser) return;
    await supabase.from('audit_logs').insert({
      action,
      detail,
      actor_email: currentUser.email,
      actor_id: currentUser.id,
    });
    if (isAdmin) fetchAdminData();
  };

  const loginWithGoogle = async () => {
    if (!supabase) {
      showToast('尚未設定 Supabase 連線環境變數', 'error');
      return;
    }
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { access_type: 'offline', prompt: 'select_account' },
      },
    });
    if (error) showToast(`Google 登入失敗：${error.message}`, 'error');
  };

  const loginWithEmailOtp = async (email) => {
    if (!supabase) return false;
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      showToast('請輸入有效的電子郵件', 'error');
      return false;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: cleaned,
      options: {
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    });
    if (error) {
      showToast(`寄送驗證信失敗：${error.message}`, 'error');
      return false;
    }
    showToast(`已寄送登入驗證連結至 ${cleaned}，請前往收信點擊即可自動登入`, 'success');
    return true;
  };

  // 完成首次註冊（班級 901-908、座號 1-99 或 導師）
  const completeRegistration = async ({ className, seatNumber, lastName, firstName, email }) => {
    if (!supabase || !authUser) {
      showToast('登入工作階段已失效，請重新登入', 'error');
      return false;
    }
    if (!isValidClassName(className, false)) {
      showToast('班級僅限 901 至 908', 'error');
      return false;
    }
    if (!isValidSeatValue(seatNumber, false)) {
      showToast('座號請輸入 1-99 的數字', 'error');
      return false;
    }
    if (!lastName.trim() || !firstName.trim()) {
      showToast('請完整填寫姓與名', 'error');
      return false;
    }

    const cleanedEmail = (email || authUser.email || '').trim().toLowerCase();
    const isOwner = cleanedEmail === OWNER_EMAIL;

    const payload = {
      id: authUser.id,
      email: cleanedEmail,
      class_name: className.trim(),
      seat_number: String(seatNumber).trim(),
      last_name: lastName.trim(),
      first_name: firstName.trim(),
      role: isOwner ? ROLES.OWNER : ROLES.USER,
      avatar_type: pendingGoogleProfile?.picture ? 'image' : 'preset',
      avatar_value: pendingGoogleProfile?.picture || 'preset-campus-teal',
      privacy_level: 'public',
      last_login_at: new Date().toISOString(),
    };

    const { data, error } = await supabase.from('profiles').insert(payload).select().single();
    if (error) {
      showToast(`註冊失敗：${error.message}`, 'error');
      return false;
    }

    const mapped = mapProfileRow(data);
    setCurrentUser(mapped);
    setPendingGoogleProfile(null);
    setAuthModalOpen(false);
    setCookie('session_email', mapped.email, 30);
    setCookie('session_name', `${mapped.lastName}${mapped.firstName}`, 30);
    setCookie('session_role', mapped.role, 30);
    setCookiesSnapshot(listAppCookies());

    await supabase.from('audit_logs').insert({
      action: '註冊新帳戶',
      detail: `${mapped.className}-${mapped.seatNumber} ${mapped.lastName}${mapped.firstName} (${mapped.email})`,
      actor_email: mapped.email,
      actor_id: mapped.id,
    });

    showToast('註冊完成，歡迎加入汐中904！', 'success');
    fetchPublicData();
    fetchMemberDirectoryAndBlocks(mapped.id);
    return true;
  };

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setAuthUser(null);
    setCurrentUser(null);
    setViewingProfileId(null);
    setBlockedUserIds([]);
    setDirectoryProfiles([]);
    deleteCookie('session_email');
    deleteCookie('session_name');
    deleteCookie('session_role');
    setCookiesSnapshot(listAppCookies());
    setActiveTab('home');
    showToast('已安全登出帳戶', 'info');
  };

  // 更新個人中心資料／裁剪後頭像／封面圖／隱私權（管理員以上可自由修改班級座號）
  const updateProfile = async (patch) => {
    if (!supabase || !currentUser) return false;
    const allowFree = isAdmin;

    if (patch.className !== undefined && !isValidClassName(patch.className, allowFree)) {
      showToast('班級僅限 901 至 908（自由輸入需管理員權限以上）', 'error');
      return false;
    }
    if (patch.seatNumber !== undefined && !isValidSeatValue(patch.seatNumber, allowFree)) {
      showToast('座號請輸入 1-99 的數字', 'error');
      return false;
    }

    const dbPatch = {};
    if (patch.className !== undefined) dbPatch.class_name = String(patch.className).trim();
    if (patch.seatNumber !== undefined) dbPatch.seat_number = String(patch.seatNumber).trim();
    if (patch.lastName !== undefined) dbPatch.last_name = patch.lastName.trim();
    if (patch.firstName !== undefined) dbPatch.first_name = patch.firstName.trim();
    if (patch.bio !== undefined) dbPatch.bio = patch.bio;
    if (patch.privacyLevel !== undefined) dbPatch.privacy_level = patch.privacyLevel;

    if (patch.avatarFile) {
      const path = `${currentUser.id}/avatar-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from('avatars')
        .upload(path, patch.avatarFile, { upsert: false, contentType: 'image/jpeg' });
      if (upErr) {
        showToast(`頭像上傳失敗：${upErr.message}`, 'error');
        return false;
      }
      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
      dbPatch.avatar_type = 'image';
      dbPatch.avatar_value = pub.publicUrl;
    } else if (patch.avatar) {
      dbPatch.avatar_type = patch.avatar.type;
      dbPatch.avatar_value = patch.avatar.value;
    }

    if (patch.coverFile) {
      const path = `${currentUser.id}/cover-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from('avatars')
        .upload(path, patch.coverFile, { upsert: false, contentType: 'image/jpeg' });
      if (upErr) {
        showToast(`封面照片上傳失敗：${upErr.message}`, 'error');
        return false;
      }
      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
      dbPatch.cover_url = pub.publicUrl;
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(dbPatch)
      .eq('id', currentUser.id)
      .select()
      .single();

    if (error) {
      showToast(`更新失敗：${error.message}`, 'error');
      return false;
    }

    const mapped = mapProfileRow(data);
    setCurrentUser(mapped);
    setDirectoryProfiles((prev) => prev.map((p) => (p.id === mapped.id ? mapped : p)));
    setCookie('session_name', `${mapped.lastName}${mapped.firstName}`, 30);
    setCookiesSnapshot(listAppCookies());
    showToast('個人資料已儲存', 'success');
    return true;
  };

  // 批次上傳多張照片（預設皆為待審核，未通過檢測仍可上傳但紀錄 passesChecks）
  const uploadPhotosBatch = async (items) => {
    if (!supabase || !currentUser) {
      setAuthModalOpen(true);
      throw new Error('請先登入帳戶再上傳照片');
    }
    if (!canCurrentUserUpload) {
      throw new Error(isBanned ? '您的帳戶目前處於暫時封禁狀態' : '您的上傳權限已被管理員移除');
    }

    const batchId = `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const uploadedRecords = [];

    for (const item of items) {
      const { file, inspection, title, description, category, groupTag, postPrivacy } = item;
      const safeExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const storagePath = `${currentUser.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

      const { error: storageErr } = await supabase.storage
        .from('campus-photos')
        .upload(storagePath, file, { contentType: file.type || 'image/jpeg' });

      if (storageErr) {
        throw new Error(`「${file.name}」上傳失敗：${storageErr.message}`);
      }

      const { data: urlData } = supabase.storage.from('campus-photos').getPublicUrl(storagePath);
      const publicUrl = urlData?.publicUrl || '';
      const passesChecks = Boolean(inspection?.allPassed);

      // 上傳照片之後一律默認為待審核
      const status = PHOTO_STATUS.PENDING;

      const { data: inserted, error: dbErr } = await supabase
        .from('photos')
        .insert({
          file_name: file.name,
          title: title.trim() || file.name.replace(/\.[^.]+$/, ''),
          description: description.trim(),
          category: category || '學校',
          group_tag: groupTag || '個人',
          batch_id: items.length > 1 ? batchId : null,
          status,
          post_privacy: postPrivacy || 'public',
          is_archived: false,
          passes_checks: passesChecks,
          uploader_id: currentUser.id,
          uploader_name: `${currentUser.lastName}${currentUser.firstName}`,
          uploader_email: currentUser.email,
          uploader_class: currentUser.className,
          uploader_seat: String(currentUser.seatNumber),
          storage_path: storagePath,
          public_url: publicUrl,
          thumbnail_url: publicUrl,
          review_note: '待管理員審核',
          metadata: inspection.metadata,
          checks: inspection.checks,
        })
        .select()
        .single();

      if (dbErr) {
        throw new Error(`「${file.name}」資料庫寫入失敗：${dbErr.message}`);
      }

      uploadedRecords.push(mapPhotoRow(inserted));
    }

    setPhotos((prev) => [...uploadedRecords, ...prev]);
    await appendAuditLog('上傳照片', `上傳 ${uploadedRecords.length} 張照片（預設待審核）`);
    showToast(`已成功送出 ${uploadedRecords.length} 張照片，目前為待審核狀態`, 'success');
    return uploadedRecords;
  };

  // FB 互動：按讚／取消讚
  const togglePhotoLike = async (photoId) => {
    if (!supabase || !currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const existing = (likesByPhoto[photoId] || []).includes(currentUser.id);
    if (existing) {
      await supabase.from('photo_likes').delete().eq('photo_id', photoId).eq('user_id', currentUser.id);
      setLikesByPhoto((prev) => ({
        ...prev,
        [photoId]: (prev[photoId] || []).filter((id) => id !== currentUser.id),
      }));
    } else {
      await supabase.from('photo_likes').insert({ photo_id: photoId, user_id: currentUser.id });
      setLikesByPhoto((prev) => ({
        ...prev,
        [photoId]: [...(prev[photoId] || []), currentUser.id],
      }));
    }
  };

  // FB 互動：留言
  const addPhotoComment = async (photoId, content) => {
    if (!supabase || !currentUser) {
      setAuthModalOpen(true);
      return false;
    }
    const text = content.trim();
    if (!text) return false;
    const { data, error } = await supabase
      .from('photo_comments')
      .insert({
        photo_id: photoId,
        user_id: currentUser.id,
        author_name: `${currentUser.lastName}${currentUser.firstName}`,
        author_class: `${currentUser.className}-${currentUser.seatNumber}`,
        content: text,
      })
      .select()
      .single();
    if (error) {
      showToast(`留言失敗：${error.message}`, 'error');
      return false;
    }
    setCommentsByPhoto((prev) => ({
      ...prev,
      [photoId]: [...(prev[photoId] || []), data],
    }));
    return true;
  };

  const deletePhotoComment = async (photoId, commentId) => {
    if (!supabase || !currentUser) return;
    await supabase.from('photo_comments').delete().eq('id', commentId);
    setCommentsByPhoto((prev) => ({
      ...prev,
      [photoId]: (prev[photoId] || []).filter((c) => c.id !== commentId),
    }));
  };

  // 個人封鎖／解除封鎖他人
  const blockUser = async (targetUserId) => {
    if (!supabase || !currentUser || targetUserId === currentUser.id) return;
    const { error } = await supabase
      .from('user_blocks')
      .insert({ blocker_id: currentUser.id, blocked_id: targetUserId });
    if (error && error.code !== '23505') {
      showToast(`封鎖失敗：${error.message}`, 'error');
      return;
    }
    setBlockedUserIds((prev) => (prev.includes(targetUserId) ? prev : [...prev, targetUserId]));
    showToast('已封鎖該成員，您將不再看到對方的貼文', 'info');
  };

  const unblockUser = async (targetUserId) => {
    if (!supabase || !currentUser) return;
    await supabase
      .from('user_blocks')
      .delete()
      .eq('blocker_id', currentUser.id)
      .eq('blocked_id', targetUserId);
    setBlockedUserIds((prev) => prev.filter((id) => id !== targetUserId));
    showToast('已解除封鎖', 'success');
  };

  // 使用者調整自己貼文的隱私權或封存狀態
  const updateOwnPhotoSettings = async (photoId, patch) => {
    if (!supabase || !currentUser) return false;
    const target = photos.find((p) => p.id === photoId);
    if (!target || (target.uploaderId !== currentUser.id && !isAdmin)) return false;

    const dbPatch = {};
    if (patch.postPrivacy !== undefined) dbPatch.post_privacy = patch.postPrivacy;
    if (patch.isArchived !== undefined) dbPatch.is_archived = Boolean(patch.isArchived);

    const { error } = await supabase.from('photos').update(dbPatch).eq('id', photoId);
    if (error) {
      showToast(`更新貼文設定失敗：${error.message}`, 'error');
      return false;
    }
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, ...patch } : p))
    );
    showToast(
      patch.isArchived === true
        ? '貼文已封存（僅自己可在個人中心查看）'
        : patch.isArchived === false
        ? '貼文已解除封存'
        : '貼文隱私權已更新',
      'success'
    );
    return true;
  };

  const resolvePhotoFullUrl = async (photo) => photo?.staticPreviewUrl || photo?.thumbnailUrl || '';

  // 管理員操作（含自由修改班級座號、5 級角色調整）
  const adminUpdateUserRole = async (userId, nextRole) => {
    if (!supabase || !isAdmin) return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.email.toLowerCase() === OWNER_EMAIL) return;
    if ((ROLE_LEVEL[currentUser.role] || 1) <= (ROLE_LEVEL[target.role] || 1) && currentUser.email.toLowerCase() !== OWNER_EMAIL) {
      showToast('無法調整權限高於或等於自己的成員', 'error');
      return;
    }
    const { error } = await supabase.from('profiles').update({ role: nextRole }).eq('id', userId);
    if (error) {
      showToast(`權限調整失敗：${error.message}`, 'error');
      return;
    }
    await appendAuditLog('調整權限', `將 ${target.email} 權限變更為 ${nextRole}`);
    showToast('已更新帳戶權限', 'success');
  };

  const adminUpdateUserClassSeat = async (userId, className, seatNumber) => {
    if (!supabase || !isAdmin) return;
    const isEditingSelf = userId === currentUser?.id;
    if (!isEditingSelf) {
      if (!isValidClassName(className, false)) {
        showToast('編輯其他成員時，班級僅限 901 至 908', 'error');
        return;
      }
      if (!isValidSeatValue(seatNumber, false)) {
        showToast('編輯其他成員時，座號請輸入 1-99 的數字', 'error');
        return;
      }
    }
    const { error } = await supabase
      .from('profiles')
      .update({ class_name: String(className).trim(), seat_number: String(seatNumber).trim() })
      .eq('id', userId);
    if (error) {
      showToast(`更新失敗：${error.message}`, 'error');
      return;
    }
    await appendAuditLog('修改班級座號', `更新 ${userId} -> ${className}-${seatNumber}`);
    showToast('已更新成員班級與座號', 'success');
  };

  const adminToggleUploadPermission = async (userId) => {
    if (!supabase || !isAdmin) return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.email.toLowerCase() === OWNER_EMAIL) return;
    const nextAllowed = target.canUpload === false;
    const { error } = await supabase.from('profiles').update({ can_upload: nextAllowed }).eq('id', userId);
    if (error) {
      showToast(`操作失敗：${error.message}`, 'error');
      return;
    }
    await appendAuditLog('上傳權限異動', `${nextAllowed ? '恢復' : '移除'} ${target.email} 的上傳權限`);
    showToast(nextAllowed ? '已恢復上傳權限' : '已移除上傳權限', 'success');
  };

  const adminBanUser = async (userId, days, reason = '') => {
    if (!supabase || !isAdmin) return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.email.toLowerCase() === OWNER_EMAIL) return;
    const bannedUntil = days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null;
    const { error } = await supabase
      .from('profiles')
      .update({ banned_until: bannedUntil, ban_reason: days > 0 ? reason : '' })
      .eq('id', userId);
    if (error) {
      showToast(`操作失敗：${error.message}`, 'error');
      return;
    }
    await appendAuditLog(
      days > 0 ? '暫時封禁帳戶' : '解除封禁',
      `${target.email}${days > 0 ? ` 封禁 ${days} 天（原因：${reason || '未填寫'}）` : ''}`
    );
    showToast(days > 0 ? `已暫時封禁 ${days} 天` : '已解除封禁', 'success');
  };

  const adminDeleteUser = async (userId) => {
    if (!supabase || !isAdmin) return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.email.toLowerCase() === OWNER_EMAIL) return;
    const { error } = await supabase.from('profiles').delete().eq('id', userId);
    if (error) {
      showToast(`移除失敗：${error.message}`, 'error');
      return;
    }
    await appendAuditLog('移除帳戶', `已移除 ${target.email}`);
    showToast('已移除該帳戶資料', 'success');
  };

  const adminReviewPhoto = async (photoId, status, reviewNote = '') => {
    if (!supabase || !isAdmin) return;
    const target = photos.find((p) => p.id === photoId);
    if (!target) return;
    const note = reviewNote || (status === PHOTO_STATUS.APPROVED ? '審核通過' : '未通過審核');
    const { error } = await supabase
      .from('photos')
      .update({ status, review_note: note })
      .eq('id', photoId);
    if (error) {
      showToast(`審核失敗：${error.message}`, 'error');
      return;
    }
    setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, status, reviewNote: note } : p)));
    await appendAuditLog('審核照片', `${target.title} -> ${status}`);
    showToast('照片審核狀態已更新', 'success');
  };

  const deletePhoto = async (photoId) => {
    if (!supabase) return;
    const target = photos.find((p) => p.id === photoId);
    if (!target) return;
    if (!isAdmin && target.uploaderId !== currentUser?.id) return;

    if (target.storagePath) {
      await supabase.storage.from('campus-photos').remove([target.storagePath]);
    }
    const { error } = await supabase.from('photos').delete().eq('id', photoId);
    if (error) {
      showToast(`刪除失敗：${error.message}`, 'error');
      return;
    }
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    await appendAuditLog('刪除照片', `已刪除 ${target.title}`);
    showToast('照片已刪除', 'info');
  };

  const updateSettings = async (patch) => {
    if (!supabase || !isAdmin) return;
    const next = { ...settings, ...patch };
    const { error } = await supabase
      .from('app_settings')
      .update({
        auto_approve_members: Boolean(next.autoApproveMembers),
        strict_color_cast_threshold: Number(next.strictColorCastThreshold),
        min_brightness_threshold: Number(next.minBrightnessThreshold),
        max_skin_ratio_threshold: Number(next.maxSkinRatioThreshold),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    if (error) {
      showToast(`儲存設定失敗：${error.message}`, 'error');
      return;
    }
    setSettings(next);
    await appendAuditLog('更新系統設定', '已更新影像品質檢測閾值');
    showToast('系統設定已儲存至 Supabase', 'success');
  };

  const value = {
    activeTab,
    setActiveTab,
    viewingProfileId,
    setViewingProfileId,
    openProfile,
    users,
    directoryProfiles,
    photos,
    likesByPhoto,
    commentsByPhoto,
    blockedUserIds,
    settings,
    auditLogs,
    loadingData,
    currentUser,
    isAdmin,
    isBanned,
    canCurrentUserUpload,
    authModalOpen,
    setAuthModalOpen,
    pendingGoogleProfile,
    setPendingGoogleProfile,
    cookieAccepted,
    cookiesSnapshot,
    acceptCookies,
    theme,
    toggleTheme,
    toast,
    showToast,
    loginWithGoogle,
    loginWithEmailOtp,
    completeRegistration,
    logout,
    updateProfile,
    uploadPhotosBatch,
    updateOwnPhotoSettings,
    togglePhotoLike,
    addPhotoComment,
    deletePhotoComment,
    blockUser,
    unblockUser,
    resolvePhotoFullUrl,
    adminUpdateUserRole,
    adminUpdateUserClassSeat,
    adminToggleUploadPermission,
    adminBanUser,
    adminDeleteUser,
    adminReviewPhoto,
    deletePhoto,
    updateSettings,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp 必須在 AppProvider 內使用');
  return ctx;
}
