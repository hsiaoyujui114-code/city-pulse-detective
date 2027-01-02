# 🧩 《把臺灣「袋」著走—雙北城市線上和實境解謎》
### 雙北漫遊偵探（都會調查員）— 雙北實景地圖・50 宗生活科學案件・實境解謎寶盒

- 🗺️ **正檔（2D 實景地圖・正式版）**：[https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap.html](https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap.html)
- 🏙️ **副檔（3D 體驗版・晴天找蔭／雨天騎樓／夜間亮路）**：[https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap-3d-backup.html](https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap-3d-backup.html)
- 🧭 **專題入口與都會沙盤**：[https://hsiaoyujui114-code.github.io/city-pulse-detective/](https://hsiaoyujui114-code.github.io/city-pulse-detective/)
- 📁 **50 宗案件全集**：[https://hsiaoyujui114-code.github.io/city-pulse-detective/cases.html](https://hsiaoyujui114-code.github.io/city-pulse-detective/cases.html)

> 🌐 **【跨電腦 AI 開發必讀】如果你是在其他電腦接手本專案的 AI**：  
> 請立即閱讀 [REMOTE_AI_INSTRUCTIONS.md](REMOTE_AI_INSTRUCTIONS.md)，內含 3 大模組（1. 地圖、2. 故事、3. 偵探代碼）之核心檔案速查表、四大憲法紅線與一鍵調度規範！

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-brightgreen)](https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap.html)
[![Map Data](https://img.shields.io/badge/Map%20Data-OpenStreetMap%20(OSM)-blue)](#-核心特色)
[![Multiplayer](https://img.shields.io/badge/Multiplayer-ws%20WebSocket-orange)](#-快速啟動單一主倉-city-pulse-detective)

---

## 🧩 實境解謎寶盒（六大老城站點入口）

《把臺灣「袋」著走—雙北城市線上和實境解謎》結合**線上雙北實景地圖**與**實體謎題寶盒**，邀請玩家扮演「都會調查員」，依循真實街廓一步一步步行、搭乘捷運與公車（不瞬移），走訪以下六大老城站點完成實地解謎：

1. **西門紅樓**（萬華區）— 八角樓與十字樓百年古蹟起點
2. **龍山寺**（萬華區）— 艋舺信仰中心與青草巷老街
3. **剝皮寮**（萬華區）— 清代街屋與拱廊歷史街區
4. **青山宮**（萬華區）— 艋舺靈安尊王百年廟宇
5. **迪化街／永樂市場**（大同區）— 大稻埕南北貨、中藥與布業聚落
6. **北門（承恩門）**（中正區）— 台北府城保存最完整的城門古蹟

> 正檔（`cyber-realmap.html`）、副檔（`cyber-realmap-3d-backup.html`）與入口頁（`index.html`）皆設有「**🧩 實境解謎寶盒**」按鈕，點開即可查看六站玩法並一鍵設為導航目標。

---

## 📦 單一主倉架構（四倉已整併至 `city-pulse-detective`）

> ✅ **2026-12-17 四倉合一整併**：原 `city-pulse-detective`、`taipei-metro-detective-rpg`、`taipei-detective-rpg`、`taipei-detective-core` 已全數整併至本倉 **`city-pulse-detective`** 作為唯一權威來源（Single Source of Truth）；其餘三倉保留自動轉址頁指向本倉 GitHub Pages，確保舊書籤與連結不中斷。

| 模組路徑 | 原所屬倉庫 | 內容說明 |
| :--- | :--- | :--- |
| 根目錄 `cyber-realmap.*`、`cyber-realmap-3d-backup.*`、`tiles/`、`vendor/`、`assets/`、`index.html`、`game.js`、`shared-data.js`、`server.js` | `city-pulse-detective` | 正檔 2D Leaflet 地圖 ＋ 副檔 3D MapLibre/PMTiles 體驗版、入口沙盤、共用資料與多人私服器 |
| `cases.json`、`cases.html`、`PROPOSAL.md`、`proposal.html`、`scripts/legacy-proposal/` | `taipei-detective-rpg` | 50 宗獨立研究案件全集、互動企劃書與歷史產生腳本 |
| `detective.html` | `taipei-metro-detective-rpg` | 偵探核心互動測試頁 |
| `src/`、`test/detective.test.js`、`public/`、`src/detective-server.js` | `taipei-detective-core` | 偵探核心引擎（案件／對話樹／鑑識／`EcoWallet`／`MapBridge`）與獨立 REST API 伺服器 |

> ⚙️ **自動化測試指令**：`npm test` 一次驗證地圖完整度（`tests/map-integrity.test.js`）與偵探核心 10 階段（`test/detective.test.js`）。  
> 🚀 **GitHub Pages 部署 (`ISSUE-07`)**：靜態網站由 **`main` 分支根目錄 (`/`)** 透過 GitHub Pages 發布，主網址為 `https://hsiaoyujui114-code.github.io/city-pulse-detective/`。

---

## 🤖 給接續開發的 AI Agent / AI Engineer（必讀入口與工作指南）

> **如果你是被指派接續本專案的 AI，請務必先閱讀以下核心文件，以 100% 掌握委託人的真實要求與絕對禁忌：**
> 
> 1. 📜 **[【歷次對話全誌大典】COMPLETE_CONVERSATION_CHRONICLE.md](./COMPLETE_CONVERSATION_CHRONICLE.md)**（實錄第 1~127 回合原始對話、時間戳記、技術交付成果與決策歷程；依據該檔最末章節「第 127 回合 (2026-11-05)」）
> 2. 📋 **[【AI 接手開發規格手冊】AI_HANDOFF_PROJECT_SPEC.md](./AI_HANDOFF_PROJECT_SPEC.md)**（含 15 大核心禁忌、1:1 雙北地圖規範、公車循徑系統與工作 SOP）
> 3. 💎 **[【完整企劃書官方 Markdown 版】PROJECT_PROPOSAL.md](./PROJECT_PROPOSAL.md)**（六年級獨立研究完整專案企劃書全文，含 50 宗大案、10 示範案、交通脈動戰略與三軌道具）
> 4. 🗺️ **[【全案技術實作規劃書】TECH_IMPLEMENTATION_PLAN.md](./TECH_IMPLEMENTATION_PLAN.md)**（企劃書每項功能 × 圖資 × 套件對照、16 週分期、需辦手續）
> 5. 🌐 **[線上獨立研究企劃書 (HTML 互動版)](https://hsiaoyujui114-code.github.io/city-pulse-detective/proposal.html)**：頂部按鈕「🤖 其他 AI 繼續製作」可一鍵複製最新交接提示詞！
> 
> ⚠️ **【委託人最高鐵則（絕不可違背）】**：
> - 🗺️ **地圖資料僅限 OpenStreetMap (OSM)**：絕不使用 NLSC 圖磚或描繪 NLSC 資料。
> - 🈲 **嚴格禁用「少年偵探」稱號**：一律稱呼「都會調查員」或「市民」。
> - 🈲 **嚴禁點地圖直接瞬移**：必須一步一步步行（鍵盤／虛擬搖桿、建築擋路），親自走到站牌搭公車或進捷運。
> - 🈲 **嚴禁商店連續並排**：每間店各自獨立座落於街角，物理間距 $\ge 38\text{m}$。
> - 🛑 **合併由 Alan 決定**：任何新 PR、正副檔合併或關閉既有 PR，皆須等 Alan 確認後再操作。

---

## 📖 專案簡介

本專案《把臺灣「袋」著走—雙北城市線上和實境解謎》融合**國小六年級獨立研究主題（環保減塑政策、雙北都會生活考據）**與**都市交通大數據推理玩法（TIB 交通情報局、悠遊卡刷卡時序、CCTV 監視器軌跡追蹤）**。

玩家扮演穿梭雙北街頭的都會調查員，透過真實 OpenStreetMap 雙北路網步行探索台北車站、西門町、萬華老城、大稻埕與雙北 41 個特區，補充門市補給、搭乘捷運與公車逐站移動，並以生活科學與時空物證破解 50 宗案件！

---

## ⚡ 核心特色

1. **雙軌地圖架構（全部採用 OpenStreetMap 圖資）**：
   - **正檔 1:1 真實街道地圖 (`cyber-realmap.html`)**：基於 Leaflet 1.9.4（Canvas 加速模式）與 OpenStreetMap (OSM) 街道圖資，呈現雙北真實道路、公車／捷運搭乘與 50 宗案件。
   - **副檔 3D 體驗版 (`cyber-realmap-3d-backup.html`)**：基於 MapLibre GL JS + 自建雙北 OpenStreetMap PMTiles（`tiles/shuangbei-full.pmtiles`）與 3D 立體高架橋，提供預設步行探索、晴天找蔭、雨天騎樓與夜間亮路。
   - **專題入口沙盤 (`index.html` / `game.js`)**：純 HTML5 Canvas 2D 互動入口與 41 特區快速總覽，與正檔、副檔共用錢包與背包（`DETECTIVE_BACKPACK_V1`）。
2. **雙北大眾運輸逐站搭乘**：
   - 拒絕瞬移直達！玩家須親自步行至捷運站（200 m 內）或公車站（100 m 內）刷卡進站／上車，逐站搭乘並在目標站點下車。
3. **情境化情報站 (TIB / CCTV)**：
   - 抵達北投分局與林巡官會面交談，解鎖四分割 CCTV 監控與悠遊卡進出站時序分析。
4. **多人同屏私服器（本地／待部署）**：
   - 基於 Node.js + WebSocket（`server.js`），本地啟動支援多人同屏步行動畫、頭頂氣泡與案件播報。

---

## 📂 專案文檔目錄 (AI 協作專用分類文檔庫)

完整文檔已統一整理於 [`docs/`](./docs/README.md) 資料夾中並進行結構化分類：

| 分類項目 | 文件路徑 | 重點說明 |
| :--- | :--- | :--- |
| **完整企劃書** | [💎 `PROJECT_PROPOSAL.md`](./PROJECT_PROPOSAL.md) | **【企劃全覽】** 官方 Markdown 完整版（16週研發、50案、10示範案、三軌道具） |
| **對話全誌** | [📜 `COMPLETE_CONVERSATION_CHRONICLE.md`](./COMPLETE_CONVERSATION_CHRONICLE.md) | **【歷史大典】** 第 1~127 回合原始對話全文、時間戳與技術成果（與上方導引一致） |
| **規格手冊** | [📋 `AI_HANDOFF_PROJECT_SPEC.md`](./AI_HANDOFF_PROJECT_SPEC.md) | **【交接首選】** 15 大核心禁忌、1:1 雙北地圖規範與工作 SOP |
| **導航總覽** | [📚 `docs/README.md`](./docs/README.md) | AI 協作文檔導航中樞與推薦閱讀順序 |
| **01. AI 交接** | [🤖 `docs/01_ai_handover/AI_HANDOVER.md`](./docs/01_ai_handover/AI_HANDOVER.md) | **【最重要】** 核心痛點、雙引擎切換、設計誡命與工作流 |
| **02. 系統規格** | [📋 `docs/02_project_spec/PROJECT_SPEC.md`](./docs/02_project_spec/PROJECT_SPEC.md) | 遊戲循環、數值體系、捷運站點配置、道具規格 |
| **03. 討論紀錄** | [📜 `docs/03_discussion_history/DISCUSSION_LOG.md`](./docs/03_discussion_history/DISCUSSION_LOG.md) | 第 1~98 回合歷史討論摘要（第 99~127 回合請直接閱讀 `COMPLETE_CONVERSATION_CHRONICLE.md`） |
| **04. 美術情境** | [🎨 `docs/04_art_and_style/ART_STYLE_GUIDE.md`](./docs/04_art_and_style/ART_STYLE_GUIDE.md) | 雲端 41 張概念圖分析與視覺基調 |
| **05. 真實地圖與Server** | [🌐 `docs/05_multiplayer_and_real_map/SERVER_AND_GIS_GUIDE.md`](./docs/05_multiplayer_and_real_map/SERVER_AND_GIS_GUIDE.md) | 多人 Server 架構與雙北真實道路 (OSM) 轉換 |

---

## 🚀 快速啟動（單一主倉 `city-pulse-detective`）

所有地圖、偵探核心（`src/`）、50 宗案件與私服器皆已整併於單一倉庫 **`city-pulse-detective`**，無需額外 clone 舊倉：

```bash
# 1. 取得唯一主倉
git clone https://github.com/hsiaoyujui114-code/city-pulse-detective.git
cd city-pulse-detective

# 2. 安裝相依套件（需要 Node.js 18+）並啟動本地伺服器 (Port 3000)
npm ci
npm start

# 3. 執行地圖完整度與偵探核心自動化測試
npm test
```

啟動後即可在瀏覽器開啟：
- 正檔 2D 地圖：`http://localhost:3000/cyber-realmap.html`
- 副檔 3D 體驗版：`http://localhost:3000/cyber-realmap-3d-backup.html`
- 專題入口沙盤：`http://localhost:3000/`
- 偵探核心工作台：`http://localhost:3000/detective`

### 線上試玩（GitHub Pages）
- 正檔（正式版）：[https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap.html](https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap.html)
- 副檔（3D 體驗版）：[https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap-3d-backup.html](https://hsiaoyujui114-code.github.io/city-pulse-detective/cyber-realmap-3d-backup.html)  
*(GitHub Pages 為純靜態託管，可單人完整體驗地圖、步行探索、案件與道具背包；多人即時連線需於本地執行 `npm start`)*
