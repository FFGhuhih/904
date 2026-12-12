# 汐中904 校園影像上傳與管理平台

專為 **汐止國中 904 班** 設計的現代化校園照片上傳、品質檢測與雲端歸檔網站。以 **React + Vite + Tailwind CSS + Supabase** 建置，支援 **GitHub Pages** 部署。

## 功能特色

- **主導覽分區**：
  - **首頁**：校園視覺氛圍主視覺、即時統計與四道檢測規範總覽。
  - **上傳**：拖曳上傳並即時執行四項檢測：
    1. 畫質必須 `>= 720p`（短邊至少 `720 px`）
    2. 夜間／過暗照片自動攔截（亮度與暗部比例檢測）
    3. 嚴重色偏自動攔截（RGB 通道偏移分析與色溫估算）
    4. 不雅影像風險初篩（YCbCr 膚色聚集比例初篩 + 管理面板人工覆核）
  - **檔案庫**：支援分類篩選、狀態篩選、關鍵字搜尋，點擊照片即可檢視完整詳細資料（EXIF、鏡頭、光圈、快門、ISO、GPS、解析度、百萬像素、RGB 分佈直方圖、清晰度評分、SHA-256 雜湊、雲端連結等）。
  - **管理面板**（僅擁有者 `ffghuhih@gmail.com` 與管理員可見）：
    - 查看所有註冊成員
    - 調整權限角色（一般成員／管理員）
    - 針對帳戶執行：移除上傳權限／恢復、暫時封禁（7 天）／解除封禁、移除帳戶
    - 審核照片（核准、退回並附備註、刪除）
    - 調整檢測閾值與自動核准設定
    - 檢視管理操作稽核紀錄
- **用戶中心**：調整頭像（上傳圖片至 Supabase Storage 或切換無 Emoji 校園主題色系頭像）、修改班級／座號／姓名／簡介、查看上傳紀錄與網站 Cookie 紀錄。
- **Google 登入與註冊**：
  - 透過 **Supabase Auth (Google OAuth / Email 驗證連結)** 登入，已連結帳戶自動登入。
  - 首次登入引導填寫：班級、座號（僅允許 `1`、`4-12`、`15-29`）、姓、名、電子郵件。

## Supabase 設定檢查清單

1. **執行資料庫與 Storage SQL**：
   - 於 Supabase Dashboard → **SQL Editor** 貼上並執行 [supabase/schema.sql](supabase/schema.sql)（已包含資料表、觸發器、RLS 安全性規則與 `campus-photos` / `avatars` Buckets）。
2. **啟用 Google OAuth Provider**：
   - 於 Supabase Dashboard → **Authentication → Providers → Google** 開啟 Google 登入，並填入 Google Cloud Console 的 Web OAuth Client ID 與 Client Secret。
   - 在 Google Cloud Console 的「已授權的重新導向 URI」加入 Supabase 回呼網址：`https://znxazhudssydkdbdldwc.supabase.co/auth/v1/callback`。
   - 於 Supabase Dashboard → **Authentication → URL Configuration** 的 **Redirect URLs** 加入您的本地測試網址（如 `http://localhost:5173`）與 GitHub Pages 網址（如 `https://<帳號>.github.io/<repo>/`）。

## 本地啟動與建置

```bash
npm install
npm run dev
npm run build
```

## 部署至 GitHub Pages

1. 本專案已內建 `.github/workflows/deploy.yml`。
2. 請注意 `.env` 預設已被 `.gitignore` 忽略；若要讓 GitHub Actions 建置時帶入公開的 Supabase 連線設定，請在 GitHub 儲存庫的 `Settings → Secrets and variables → Actions → Variables` 新增：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_OWNER_EMAIL`（設為 `ffghuhih@gmail.com`）
3. 在 `Settings → Pages → Build and deployment` 將 Source 設為 **GitHub Actions**，推送至 `main` 分支即可自動發布。
