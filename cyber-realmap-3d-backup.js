/* ==========================================================================
   雙北漫遊：都會行蹤 — 純 MapLibre GL JS 5.24.1 單引擎 3D 地圖核心
   (獨立副本 cyber-realmap-3d-backup.js，徹底移除 Leaflet，全 WebGL GeoJSON 渲染)
   ========================================================================== */
'use strict';

// ──────────────────────────────────────────
// 1. 常數、座標 Helper 與全域狀態
// ──────────────────────────────────────────
const STORAGE_KEY = 'CYBER_REALMAP_3D_PURE_V1';
const BACKPACK_STORAGE_KEY = 'DETECTIVE_BACKPACK_V1';
const DEFAULT_CENTER = { lat: 25.0478, lon: 121.5170 }; // 台北車站
const DEFAULT_ZOOM = 14.5;
const DEFAULT_PITCH = 45;
const DEFAULT_BEARING = 0;

const IS_STATIC_HOST = (typeof window !== 'undefined' && window.location)
  ? !['localhost', '127.0.0.1'].includes(window.location.hostname)
  : true;

function toLngLat(lat, lon) {
  return [lon, lat];
}

function isCoarsePointerOrSmallScreen() {
  if (typeof window === 'undefined') return false;
  return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth <= 820;
}

function getMapLibre3DTileUrl() {
  if (typeof window !== 'undefined' && window.location && window.location.href) {
    return 'pmtiles://' + new URL('tiles/shuangbei-full.pmtiles', window.location.href).href;
  }
  return 'pmtiles://tiles/shuangbei-full.pmtiles';
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function calcDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// 4 大微型科普學習場館
const SHUANGBEI_LEARNING_VENUES = [
  {
    id: 'venue_shilin_science',
    name: '國立臺灣科學教育館微型實驗台',
    sector: '士林特區',
    lat: 25.0958,
    lon: 121.5165,
    toolName: '日影幾何標竿與壓強板',
    task: '1~3 分鐘光影幾何動手做：利用垂直標竿投影比例推算太陽仰角與物體壓強。',
    addr: '士林區士商路 189 號',
    icon: '🏛️'
  },
  {
    id: 'venue_tpl_library',
    name: '台北市立圖書館總館知識中心',
    sector: '大安特區',
    lat: 25.0298,
    lon: 121.5368,
    toolName: '密碼破譯字典與歷史地籍圖',
    task: '1~3 分鐘文獻解讀：字頻統計與歷史地籍編碼比對。',
    addr: '大安區建國南路二段 125 號',
    icon: '📚'
  },
  {
    id: 'venue_tamsui_customs',
    name: '淡水海關碼頭故事館開港歷史館',
    sector: '淡水特區',
    lat: 25.1724,
    lon: 121.4371,
    toolName: '阿基米德排水量筒與開港日誌',
    task: '1~3 分鐘浮力量測：排水法測量不規則石磚密度 ρ = m/V。',
    addr: '淡水區中正路 259 號',
    icon: '⚓'
  },
  {
    id: 'venue_dadaocheng_herb',
    name: '大稻埕迪化街中藥博物館微型工坊',
    sector: '大同特區',
    lat: 25.0558,
    lon: 121.5098,
    toolName: '高精度分析天平與層析展開槽',
    task: '1~3 分鐘毛細現象動手做：濾紙層析分離植物色素與香料成分。',
    addr: '大同區迪化街一段',
    icon: '🧪'
  }
];

// 9 處可進入建築入口
const ACCESSIBLE_BUILDINGS = [
  { id: 'b_office', name: '都會調查員重慶南路事務所', type: 'office', icon: '🚪', lat: 25.0425, lon: 121.5072 },
  { id: 'b_shilin_sci', name: '士林國立臺灣科學教育館微型實驗台', type: 'venue', icon: '🏛️', lat: 25.0958, lon: 121.5165 },
  { id: 'b_tpl_lib', name: '台北市立圖書館總館微型文獻中心', type: 'venue', icon: '🏛️', lat: 25.0298, lon: 121.5368 },
  { id: 'b_tamsui_customs', name: '淡水海關碼頭故事館開港歷史館', type: 'venue', icon: '🏛️', lat: 25.1724, lon: 121.4371 },
  { id: 'b_dadaocheng_herb', name: '大稻埕迪化街中藥博物館微型工坊', type: 'venue', icon: '🏛️', lat: 25.0558, lon: 121.5098 },
  { id: 'b_fongda_cafe', name: '蜂大咖啡 西門老牌門市', type: 'cafe', icon: '☕', lat: 25.0430, lon: 121.5070 },
  { id: 'b_starbucks_cq', name: '星巴克 重慶漢口門市', type: 'cafe', icon: '☕', lat: 25.0440, lon: 121.5140 },
  { id: 'b_seven_main', name: '7-Eleven 站前旗艦門市', type: 'cvs', icon: '🏪', lat: 25.0468, lon: 121.5162 },
  { id: 'b_fm_ximen', name: '全家 FamilyMart 西門成都店', type: 'cvs', icon: '🏪', lat: 25.0422, lon: 121.5065 }
];

// A6 36 個走訪紅點（座標 100% 依清單保留不動）
const MAP3D_STOPS = [
  { label: '1-1', name: '第一趟 廣州街胡椒餅攤', lngLat: [121.5002, 25.0368] },
  { label: '1-2', name: '第一趟 剝皮寮', lngLat: [121.4997, 25.0373] },
  { label: '1-3', name: '第一趟 青山宮', lngLat: [121.4997, 25.0383] },
  { label: '1-4', name: '第一趟 清水巖', lngLat: [121.5010, 25.0366] },
  { label: '1-5', name: '第一趟 西門町', lngLat: [121.5081, 25.0422] },
  { label: '1-6', name: '第一趟 龍山寺（地標）', lngLat: [121.4995, 25.0355] },
  { label: '2-1', name: '第二趟 迪化街中藥行（05）', lngLat: [121.5108, 25.0555] },
  { label: '2-2', name: '第二趟 永樂布莊（19）', lngLat: [121.5105, 25.0550] },
  { label: '2-3', name: '第二趟 北門廣場（18）', lngLat: [121.5108, 25.0486] },
  { label: '2-4', name: '第二趟 台北郵局（49）', lngLat: [121.5114, 25.0477] },
  { label: '2-5', name: '第二趟 當代藝術館（40）', lngLat: [121.5195, 25.0500] },
  { label: '2-6', name: '第二趟 中山地下街（20，地下）', lngLat: [121.5195, 25.0530] },
  { label: '2-7', name: '第二趟 華山（44）', lngLat: [121.5294, 25.0448] },
  { label: '站', name: '台北車站', lngLat: [121.5170, 25.0478] },
  { label: '3-1', name: '第三趟 海關碼頭（07）', lngLat: [121.43195, 25.1745] },
  { label: '3-2', name: '第三趟 紅毛城（11）', lngLat: [121.43292, 25.17538] },
  { label: '3-3', name: '第三趟 偕醫館（17）', lngLat: [121.43853, 25.17182] },
  { label: '3-4', name: '第三趟 重建街防空洞（15）', lngLat: [121.4418, 25.1708] },
  { label: '3-5', name: '第三趟 渡船頭阿給老店（12）', lngLat: [121.4414, 25.16968] },
  { label: '4-1', name: '第四趟 北投旅館（08）', lngLat: [121.5138, 25.1392] },
  { label: '4-2', name: '第四趟 溫泉博物館（24）', lngLat: [121.50715, 25.13659] },
  { label: '4-3', name: '第四趟 科教館（09）', lngLat: [121.51671, 25.09612] },
  { label: '4-4', name: '第四趟 天文館（26）', lngLat: [121.51833, 25.09617] },
  { label: '4-5', name: '第四趟 士林夜市冰品攤（29）', lngLat: [121.5245, 25.0885] },
  { label: '5-1', name: '第五趟 林家花園（21）', lngLat: [121.4563, 25.0114] },
  { label: '5-2', name: '第五趟 林家花園（39）', lngLat: [121.4543, 25.0098] },
  { label: '5-3', name: '第五趟 製鼓館（32）', lngLat: [121.4510, 25.0345] },
  { label: '5-4', name: '第五趟 緬甸街（33）', lngLat: [121.50753, 24.98506] },
  { label: '5-5', name: '第五趟 世界豆漿大王（37）', lngLat: [121.51612, 25.01548] },
  { label: '5-6', name: '第五趟 空軍一村（34）', lngLat: [121.49880, 25.05764] },
  { label: '6-1', name: '第六趟 三峽染坊（46）', lngLat: [121.3695, 24.9335] },
  { label: '6-2', name: '第六趟 鶯歌陶瓷老街（47）', lngLat: [121.3495, 24.9525] },
  { label: '7-1', name: '第七趟 貓空纜車站（25）', lngLat: [121.588, 24.968] },
  { label: '7-2', name: '第七趟 黃金博物館（48）', lngLat: [121.85612, 25.10846] },
  { label: '7-3', name: '第七趟 醉月湖（50）', lngLat: [121.53767, 25.01997] },
  { label: '7-4', name: '第七趟 竹子湖花田（23）', lngLat: [121.535, 25.174] }
];

const BRAND_COLORS = {
  seven: '#16a34a',
  familymart: '#0284c7',
  pxmart: '#2563eb',
  wanjiafu: '#ea580c',
  lejiakang: '#d97706',
  mcdonalds: '#dc2626',
  starbucks: '#15803d',
  mosburger: '#b91c1c',
  watsons: '#0d9488',
  cosmed: '#f97316',
  coco: '#f59e0b',
  market: '#b45309',
  transport: '#0ea5e9',
  landmark: '#7c3aed'
};

const BRAND_LABELS = {
  seven: '7-Eleven',
  familymart: '全家 FamilyMart',
  pxmart: '全聯福利中心',
  wanjiafu: '萬家福',
  lejiakang: '樂家康',
  mcdonalds: '麥當勞',
  starbucks: '星巴克',
  mosburger: '摩斯漢堡',
  watsons: '屈臣氏',
  cosmed: '康是美',
  coco: 'CoCo 都可',
  market: '市場／夜市',
  transport: '交通樞紐',
  landmark: '特色地標'
};

// 全域運行狀態
let map = null;
let activePopup = null;
let playerMarker = null;
let playerState = { lat: 25.04545, lon: 121.51715, ghost: false };
let currentModalCase = null;
let toastTimer = null;
let selectedStoreBrand = 'all';

const layerVisibility = {
  cases: true,
  transit: true,
  stores: true,
  special: true,
  stops36: false,
  sectors: false,
  liveTransit: false,
  buildingLine: false,
  poiLabels: false
};

// 即時交通狀態（poll 10,000 ms、tick 1,000 ms，僅呼叫 source.setData）
const liveTransitState = {
  pollTimer: null,
  tickTimer: null,
  mode: 'offline', // 'live' | 'offline'
  lastOkMs: 0,
  buses: [],
  rails: []
};

// 背包與錢包狀態
let backpackState = { money: 200, tokens: 0, items: [] };

// 資料快取（來自 shared-data.js / transit-data.js）
const CASES_LIST = (typeof ALL_50_CASES !== 'undefined' && Array.isArray(ALL_50_CASES))
  ? ALL_50_CASES
  : ((typeof DEMO_10_CASES !== 'undefined' && Array.isArray(DEMO_10_CASES)) ? DEMO_10_CASES : []);
const STORES_LIST = (typeof REAL_WORLD_STORES !== 'undefined' && Array.isArray(REAL_WORLD_STORES)) ? REAL_WORLD_STORES : [];
const SECTORS_LIST = (typeof SHUANGBEI_41_SECTORS !== 'undefined' && Array.isArray(SHUANGBEI_41_SECTORS)) ? SHUANGBEI_41_SECTORS : [];
const PHOTO_LIST = (typeof PHOTO_SPOTS !== 'undefined' && Array.isArray(PHOTO_SPOTS)) ? PHOTO_SPOTS : [];
const ITEMS_CATALOG = (typeof DETECTIVE_ITEMS !== 'undefined' && Array.isArray(DETECTIVE_ITEMS)) ? DETECTIVE_ITEMS : [];
const MRT_LIST = (typeof SHUANGBEI_MRT_NETWORK !== 'undefined' && Array.isArray(SHUANGBEI_MRT_NETWORK)) ? SHUANGBEI_MRT_NETWORK : [];
const TRA_NET = (typeof SHUANGBEI_TRA_NETWORK !== 'undefined' && SHUANGBEI_TRA_NETWORK) ? SHUANGBEI_TRA_NETWORK : null;
const THSR_NET = (typeof SHUANGBEI_THSR_NETWORK !== 'undefined' && SHUANGBEI_THSR_NETWORK) ? SHUANGBEI_THSR_NETWORK : null;

// ──────────────────────────────────────────
// 2. 存檔與背包持久化
// ──────────────────────────────────────────
function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && typeof p.lat === 'number' && typeof p.lon === 'number' &&
        p.lat >= 24.5 && p.lat <= 25.5 && p.lon >= 121.0 && p.lon <= 122.2) {
      return p;
    }
  } catch (e) {
    // 忽略儲存異常
  }
  return null;
}

function saveState() {
  if (!map) return;
  try {
    const c = map.getCenter();
    const state = {
      version: 1,
      savedAt: Date.now(),
      lat: Number(c.lat.toFixed(6)),
      lon: Number(c.lng.toFixed(6)),
      zoom: Number(map.getZoom().toFixed(2)),
      pitch: Math.round(map.getPitch()),
      bearing: Math.round(map.getBearing()),
      playerLat: Number(playerState.lat.toFixed(6)),
      playerLon: Number(playerState.lon.toFixed(6))
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // 忽略無痕或配額異常
  }
}

function loadBackpackState() {
  const cfg = (typeof WALLET_CONFIG !== 'undefined' && WALLET_CONFIG) ? WALLET_CONFIG : { startingMoney: 200, startingTokens: 0 };
  backpackState = {
    money: typeof cfg.startingMoney === 'number' ? cfg.startingMoney : 200,
    tokens: typeof cfg.startingTokens === 'number' ? cfg.startingTokens : 0,
    items: []
  };
  try {
    const raw = localStorage.getItem(BACKPACK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.money === 'number') {
        backpackState.money = parsed.money;
        backpackState.tokens = typeof parsed.tokens === 'number' ? parsed.tokens : 0;
        backpackState.items = Array.isArray(parsed.items) ? parsed.items : [];
      }
    }
  } catch (e) {
    // 忽略異常
  }
  updateWalletHud();
}

function saveBackpackState() {
  try {
    localStorage.setItem(BACKPACK_STORAGE_KEY, JSON.stringify(backpackState));
  } catch (e) {
    // 忽略異常
  }
  updateWalletHud();
}

function updateWalletHud() {
  const hud = document.getElementById('walletHudText');
  if (hud) hud.textContent = `$${backpackState.money}・🪙 ${backpackState.tokens}`;
  const summary = document.getElementById('backpackWalletSummary');
  if (summary) summary.textContent = `餘額：$${backpackState.money} ・ 代幣：🪙 ${backpackState.tokens}`;
}

function showToast(msg) {
  const el = document.getElementById('navToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

// ──────────────────────────────────────────
// 3. 純 MapLibre 3D 底圖樣式（A2 單層 building-3d，water 嚴格在 park 之上）
// ──────────────────────────────────────────
function buildPure3DStyle() {
  const mobile = isCoarsePointerOrSmallScreen();
  return {
    version: 8,
    sources: {
      merged: {
        type: 'vector',
        url: getMapLibre3DTileUrl(),
        attribution: '© OpenStreetMap contributors'
      }
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': '#f2efe9' }
      },
      {
        id: 'park-overview',
        type: 'fill',
        source: 'merged',
        'source-layer': 'park',
        maxzoom: 12,
        filter: ['<', ['get', 'area'], 300000],
        paint: { 'fill-color': '#a9cba0', 'fill-opacity': 0.85 }
      },
      {
        id: 'park',
        type: 'fill',
        source: 'merged',
        'source-layer': 'park',
        minzoom: 12,
        paint: { 'fill-color': '#a9cba0', 'fill-opacity': 0.85 }
      },
      // 水體嚴格置於公園之上，避免淡水河口自然保留區把河塗綠
      {
        id: 'water',
        type: 'fill',
        source: 'merged',
        'source-layer': 'water',
        paint: { 'fill-color': '#a3c6e8', 'fill-opacity': 0.9 }
      },
      {
        id: 'road',
        type: 'line',
        source: 'merged',
        'source-layer': 'road',
        paint: {
          'line-color': ['match', ['get', 'class'], 'major', '#b3aa97', 'secondary', '#c6bfae', '#d8d2c4'],
          'line-width': [
            'interpolate', ['linear'], ['zoom'],
            10, ['match', ['get', 'class'], 'major', 1.2, 'secondary', 0.8, 0.5],
            14, ['match', ['get', 'class'], 'major', 3, 'secondary', 2, 1],
            18, ['match', ['get', 'class'], 'major', 7, 'secondary', 5, 2.5]
          ]
        }
      },
      // 單層 building-3d（不雙畫 building-roof，桌機 minzoom 12.5、手機 13.5）
      {
        id: 'building-3d',
        type: 'fill-extrusion',
        source: 'merged',
        'source-layer': 'building',
        minzoom: mobile ? 13.5 : 12.5,
        paint: {
          'fill-extrusion-color': [
            'match', ['get', 'kind'],
            ['apartments', 'residential', 'house', 'detached', 'terrace',
              'semidetached_house', 'bungalow', 'dormitory',
              'static_caravan', 'houseboat'], '#f2a65a',
            ['school', 'university', 'kindergarten', 'college'], '#2f6fed',
            ['temple', 'church', 'chapel', 'cathedral', 'mosque',
              'religious', 'shrine', 'monastery', 'place_of_worship',
              'wayside_shrine', 'pagoda'], '#d92b2b',
            ['commercial', 'office', 'retail', 'hotel', 'kiosk',
              'supermarket', 'mall', 'restaurant', 'marketplace',
              'department_store', '(department_store'], '#8b5cf6',
            ['industrial', 'warehouse', 'factory', 'manufacture',
              'hangar', 'storage_tank', 'silo', 'data_center'], '#64748b',
            ['civic', 'public', 'government', 'train_station',
              'transportation', 'fire_station', 'police', 'library',
              'museum', 'theatre', 'stadium', 'grandstand', 'pavilion',
              'sports_hall', 'sports_centre', 'bridge', 'toll_booth',
              'civil', 'public_transport', 'bus_station', 'railway',
              'infrastructure', 'train_station;yes'], '#0e9594',
            ['hospital', 'clinic', '醫院建築'], '#ec4899',
            '#d6c7a8'
          ],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.92,
          'fill-extrusion-vertical-gradient': !mobile
        }
      },
      // 3D 建築邊線（預設 OFF，可一鍵開關）
      {
        id: 'building-line',
        type: 'line',
        source: 'merged',
        'source-layer': 'building',
        minzoom: 13.5,
        layout: { visibility: 'none' },
        paint: { 'line-color': '#6b5d4f', 'line-width': 0.5, 'line-opacity': 0.5 }
      },
      // 分級路名（手機依護欄隱藏）
      {
        id: 'road-label-major',
        type: 'symbol',
        source: 'merged',
        'source-layer': 'road',
        minzoom: 12.5,
        filter: ['all', ['==', ['get', 'class'], 'major'], ['!=', ['get', 'name'], '']],
        layout: {
          visibility: mobile ? 'none' : 'visible',
          'symbol-placement': 'line',
          'text-field': ['get', 'name'],
          'text-size': 13,
          'symbol-spacing': 350
        },
        paint: { 'text-color': '#4a4238', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      {
        id: 'road-label-secondary',
        type: 'symbol',
        source: 'merged',
        'source-layer': 'road',
        minzoom: 14,
        filter: ['all', ['==', ['get', 'class'], 'secondary'], ['!=', ['get', 'name'], '']],
        layout: {
          visibility: mobile ? 'none' : 'visible',
          'symbol-placement': 'line',
          'text-field': ['get', 'name'],
          'text-size': 12,
          'symbol-spacing': 300
        },
        paint: { 'text-color': '#5a5148', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.5 }
      },
      {
        id: 'road-label-minor',
        type: 'symbol',
        source: 'merged',
        'source-layer': 'road',
        minzoom: 15.5,
        filter: ['all', ['==', ['get', 'class'], 'minor'], ['!=', ['get', 'name'], '']],
        layout: {
          visibility: mobile ? 'none' : 'visible',
          'symbol-placement': 'line',
          'text-field': ['get', 'name'],
          'text-size': 11,
          'symbol-spacing': 250
        },
        paint: { 'text-color': '#6b6156', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.4 }
      },
      // 3D 地標文字 POI 1-3（預設 OFF，可一鍵開關）
      {
        id: 'poi-label-1',
        type: 'symbol',
        source: 'merged',
        'source-layer': 'poi',
        minzoom: 12,
        filter: ['==', ['get', 'rank'], 1],
        layout: {
          visibility: 'none',
          'text-field': ['get', 'name'],
          'text-size': 13,
          'text-max-width': 9,
          'text-padding': 2,
          'symbol-sort-key': ['get', 'rank']
        },
        paint: { 'text-color': '#3d362e', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.8 }
      },
      {
        id: 'poi-label-2',
        type: 'symbol',
        source: 'merged',
        'source-layer': 'poi',
        minzoom: 14,
        filter: ['==', ['get', 'rank'], 2],
        layout: {
          visibility: 'none',
          'text-field': ['get', 'name'],
          'text-size': 12,
          'text-max-width': 9,
          'text-padding': 2,
          'symbol-sort-key': ['get', 'rank']
        },
        paint: { 'text-color': '#4a4238', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      {
        id: 'poi-label-3',
        type: 'symbol',
        source: 'merged',
        'source-layer': 'poi',
        minzoom: 15.5,
        filter: ['==', ['get', 'rank'], 3],
        layout: {
          visibility: 'none',
          'text-field': ['get', 'name'],
          'text-size': 11,
          'text-max-width': 8,
          'text-padding': 2,
          'symbol-sort-key': ['get', 'rank']
        },
        paint: { 'text-color': '#5a5148', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.4 }
      }
    ]
  };
}

// ──────────────────────────────────────────
// 4. GeoJSON 資料轉換器（A3 全 WebGL 渲染）
// ──────────────────────────────────────────
function buildCasesGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: CASES_LIST.filter(c => typeof c.lat === 'number' && typeof c.lon === 'number').map(c => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(c.lat, c.lon) },
      properties: {
        id: c.id,
        title: c.title || c.id,
        district: c.district || c.sectorName || '',
        difficulty: c.difficulty || ''
      }
    }))
  };
}

function buildTransitGeoJSON() {
  const lineFeatures = [];
  const stationFeatures = [];
  const seenStations = new Set();

  const pushStation = (name, code, lat, lon, color, system, lineName) => {
    if (typeof lat !== 'number' || typeof lon !== 'number') return;
    const key = `${system}:${code || name}`;
    if (seenStations.has(key)) return;
    seenStations.add(key);
    stationFeatures.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(lat, lon) },
      properties: { name, code: code || '', color, system, lineName }
    });
  };

  // MRT
  MRT_LIST.forEach(line => {
    const color = line.color || '#0284c7';
    const groups = Array.isArray(line.branches) && line.branches.length
      ? line.branches.map(b => b.stations || [])
      : [line.stations || []];
    groups.forEach(stList => {
      const coords = [];
      stList.forEach(st => {
        if (typeof st.lat === 'number' && typeof st.lon === 'number') {
          coords.push(toLngLat(st.lat, st.lon));
          pushStation(st.name, st.code, st.lat, st.lon, color, '捷運', line.name || line.lineCode);
        }
      });
      if (coords.length >= 2) {
        lineFeatures.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coords },
          properties: { name: line.name || line.lineCode, color, width: 3.2, system: 'MRT' }
        });
      }
    });
  });

  // TRA
  if (TRA_NET && Array.isArray(TRA_NET.stations)) {
    const coords = [];
    TRA_NET.stations.forEach(st => {
      if (typeof st.lat === 'number' && typeof st.lon === 'number') {
        coords.push(toLngLat(st.lat, st.lon));
        pushStation(st.name, st.id || 'TRA', st.lat, st.lon, '#1e293b', '臺鐵', st.line || '縱貫線');
      }
    });
    if (coords.length >= 2) {
      lineFeatures.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: coords },
        properties: { name: TRA_NET.name || '臺灣鐵路', color: '#1e293b', width: 3.6, system: 'TRA' }
      });
    }
  }

  // THSR
  if (THSR_NET && Array.isArray(THSR_NET.stations)) {
    const coords = [];
    THSR_NET.stations.forEach(st => {
      if (typeof st.lat === 'number' && typeof st.lon === 'number') {
        coords.push(toLngLat(st.lat, st.lon));
        pushStation(st.name, st.code || 'THSR', st.lat, st.lon, '#ea580c', '高鐵', '台灣高鐵');
      }
    });
    if (coords.length >= 2) {
      lineFeatures.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: coords },
        properties: { name: THSR_NET.name || '台灣高鐵', color: '#ea580c', width: 4.2, system: 'THSR' }
      });
    }
  }

  return {
    lines: { type: 'FeatureCollection', features: lineFeatures },
    stations: { type: 'FeatureCollection', features: stationFeatures }
  };
}

function buildStoresGeoJSON(brandFilter) {
  const list = brandFilter && brandFilter !== 'all'
    ? STORES_LIST.filter(s => s.brand === brandFilter)
    : STORES_LIST;
  return {
    type: 'FeatureCollection',
    features: list.filter(s => typeof s.lat === 'number' && typeof s.lon === 'number').map(s => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(s.lat, s.lon) },
      properties: {
        id: s.id || s.name,
        name: s.name || '',
        brand: s.brand || 'other',
        brandLabel: BRAND_LABELS[s.brand] || s.brand || '門市',
        color: BRAND_COLORS[s.brand] || '#0ea5e9',
        addr: s.addr || '',
        category: s.category || '',
        supply: s.supply || ''
      }
    }))
  };
}

function buildSpecialGeoJSON() {
  const features = [];
  PHOTO_LIST.forEach(p => {
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(p.lat, p.lon) },
      properties: {
        kind: 'photo',
        id: p.id,
        name: p.name,
        label: `📷 ${p.name}`,
        sector: p.sector || '',
        desc: p.desc || '',
        photo: p.photo || '',
        color: '#f59e0b'
      }
    });
  });
  SHUANGBEI_LEARNING_VENUES.forEach(v => {
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(v.lat, v.lon) },
      properties: {
        kind: 'venue',
        id: v.id,
        name: v.name,
        label: `${v.icon} ${v.name}`,
        sector: v.sector,
        addr: v.addr,
        toolName: v.toolName,
        task: v.task,
        color: '#06b6d4'
      }
    });
  });
  ACCESSIBLE_BUILDINGS.forEach(b => {
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(b.lat, b.lon) },
      properties: {
        kind: 'entrance',
        id: b.id,
        name: b.name,
        label: `${b.icon} ${b.name}`,
        buildingType: b.type,
        lat: b.lat,
        lon: b.lon,
        color: '#a855f7'
      }
    });
  });
  return { type: 'FeatureCollection', features };
}

function buildStops36GeoJSON() {
  return {
    type: 'FeatureCollection',
    features: MAP3D_STOPS.map(s => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: s.lngLat }, // 已是 [lon, lat]
      properties: { label: s.label, name: s.name }
    }))
  };
}

function buildSectorsGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: SECTORS_LIST.filter(s => typeof s.lat === 'number' && typeof s.lon === 'number').map(s => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(s.lat, s.lon) },
      properties: {
        id: s.id,
        name: s.name,
        desc: s.desc || '',
        color: s.col || '#38bdf8'
      }
    }))
  };
}

// ──────────────────────────────────────────
// 5. 掛載所有 GeoJSON 圖層與點擊事件（絕不對 building-3d 綁 click）
// ──────────────────────────────────────────
function addAllGameGeoJSONLayers() {
  const transitData = buildTransitGeoJSON();

  // 1) 四軌路線與車站（預設 ON）
  map.addSource('transit-lines-src', { type: 'geojson', data: transitData.lines });
  map.addSource('transit-stations-src', { type: 'geojson', data: transitData.stations });

  map.addLayer({
    id: 'transit-lines-casing',
    type: 'line',
    source: 'transit-lines-src',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': ['+', ['get', 'width'], 2.2], 'line-opacity': 0.78 }
  });
  map.addLayer({
    id: 'transit-lines',
    type: 'line',
    source: 'transit-lines-src',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-opacity': 0.92 }
  });
  map.addLayer({
    id: 'transit-stations-circle',
    type: 'circle',
    source: 'transit-stations-src',
    minzoom: 11,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 16, 6.5],
      'circle-color': '#ffffff',
      'circle-stroke-color': ['get', 'color'],
      'circle-stroke-width': 2.2
    }
  });
  map.addLayer({
    id: 'transit-stations-label',
    type: 'symbol',
    source: 'transit-stations-src',
    minzoom: 13,
    layout: {
      'text-field': ['concat', ['get', 'code'], ' ', ['get', 'name']],
      'text-size': 11,
      'text-offset': [0, 1.15],
      'text-anchor': 'top',
      'text-optional': true
    },
    paint: { 'text-color': '#0f172a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 }
  });

  // 2) 377 店家（minzoom 14.5，預設 ON）
  map.addSource('stores-src', { type: 'geojson', data: buildStoresGeoJSON('all') });
  map.addLayer({
    id: 'stores-circle',
    type: 'circle',
    source: 'stores-src',
    minzoom: 14.5,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 14.5, 4.5, 18, 7.5],
      'circle-color': ['get', 'color'],
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 1.5
    }
  });
  map.addLayer({
    id: 'stores-label',
    type: 'symbol',
    source: 'stores-src',
    minzoom: 15.8,
    layout: {
      'text-field': ['get', 'name'],
      'text-size': 10.5,
      'text-offset': [0, 1.1],
      'text-anchor': 'top',
      'text-max-width': 10,
      'text-optional': true
    },
    paint: { 'text-color': '#1e293b', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 }
  });

  // 3) 5 照片點 + 4 學習場館 + 9 建築入口（預設 ON）
  map.addSource('special-src', { type: 'geojson', data: buildSpecialGeoJSON() });
  map.addLayer({
    id: 'special-circle',
    type: 'circle',
    source: 'special-src',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5.5, 16, 8.5],
      'circle-color': ['get', 'color'],
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 2
    }
  });
  map.addLayer({
    id: 'special-label',
    type: 'symbol',
    source: 'special-src',
    minzoom: 13.5,
    layout: {
      'text-field': ['get', 'label'],
      'text-size': 11,
      'text-offset': [0, 1.2],
      'text-anchor': 'top',
      'text-max-width': 11,
      'text-optional': true
    },
    paint: { 'text-color': '#312e81', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 }
  });

  // 4) 50 宗案件（預設 ON，置於高層級確保好點）
  map.addSource('cases-src', { type: 'geojson', data: buildCasesGeoJSON() });
  map.addLayer({
    id: 'cases-circle',
    type: 'circle',
    source: 'cases-src',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 6.5, 16, 10],
      'circle-color': '#ef4444',
      'circle-stroke-color': '#fef08a',
      'circle-stroke-width': 2.2
    }
  });
  map.addLayer({
    id: 'cases-label',
    type: 'symbol',
    source: 'cases-src',
    minzoom: 12,
    layout: {
      'text-field': ['get', 'id'],
      'text-size': 11,
      'text-offset': [0, -1.35],
      'text-anchor': 'bottom',
      'text-optional': true
    },
    paint: { 'text-color': '#991b1b', 'text-halo-color': '#fef9c3', 'text-halo-width': 2 }
  });

  // 5) 36 走訪紅點（預設 OFF）
  map.addSource('stops36-src', { type: 'geojson', data: buildStops36GeoJSON() });
  map.addLayer({
    id: 'stops36-circle',
    type: 'circle',
    source: 'stops36-src',
    layout: { visibility: 'none' },
    paint: {
      'circle-radius': 10,
      'circle-color': '#dc2626',
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 2
    }
  });
  map.addLayer({
    id: 'stops36-label',
    type: 'symbol',
    source: 'stops36-src',
    layout: {
      visibility: 'none',
      'text-field': ['get', 'label'],
      'text-size': 10.5,
      'text-allow-overlap': true
    },
    paint: { 'text-color': '#ffffff' }
  });

  // 6) 41 行政特區（預設 OFF）
  map.addSource('sectors-src', { type: 'geojson', data: buildSectorsGeoJSON() });
  map.addLayer({
    id: 'sectors-circle',
    type: 'circle',
    source: 'sectors-src',
    layout: { visibility: 'none' },
    paint: {
      'circle-radius': 8,
      'circle-color': '#0284c7',
      'circle-opacity': 0.85,
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 2
    }
  });
  map.addLayer({
    id: 'sectors-label',
    type: 'symbol',
    source: 'sectors-src',
    layout: {
      visibility: 'none',
      'text-field': ['get', 'name'],
      'text-size': 12,
      'text-offset': [0, 1.2],
      'text-anchor': 'top'
    },
    paint: { 'text-color': '#0c4a6e', 'text-halo-color': '#ffffff', 'text-halo-width': 2 }
  });

  // 7) 即時公車與列車 GeoJSON（預設 OFF，啟動後僅 setData 更新）
  const emptyFC = { type: 'FeatureCollection', features: [] };
  map.addSource('live-buses-src', { type: 'geojson', data: emptyFC });
  map.addSource('live-rail-src', { type: 'geojson', data: emptyFC });

  map.addLayer({
    id: 'live-buses-circle',
    type: 'circle',
    source: 'live-buses-src',
    layout: { visibility: 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 16, 6.5],
      'circle-color': ['case', ['get', 'stale'], '#ef4444', ['==', ['get', 'mode'], 'live'], '#22c55e', '#f59e0b'],
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 1.4
    }
  });
  map.addLayer({
    id: 'live-buses-label',
    type: 'symbol',
    source: 'live-buses-src',
    minzoom: 15.5,
    layout: {
      visibility: 'none',
      'text-field': ['get', 'routeName'],
      'text-size': 10,
      'text-offset': [0, -1.1],
      'text-anchor': 'bottom',
      'text-optional': true
    },
    paint: { 'text-color': '#064e3b', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 }
  });

  map.addLayer({
    id: 'live-rail-circle',
    type: 'circle',
    source: 'live-rail-src',
    layout: { visibility: 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 5, 16, 8],
      'circle-color': ['get', 'color'],
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 2
    }
  });
  map.addLayer({
    id: 'live-rail-label',
    type: 'symbol',
    source: 'live-rail-src',
    minzoom: 13.5,
    layout: {
      visibility: 'none',
      'text-field': ['get', 'trainNo'],
      'text-size': 10.5,
      'text-offset': [0, -1.2],
      'text-anchor': 'bottom',
      'text-optional': true
    },
    paint: { 'text-color': '#0f172a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 }
  });

  bindInteractiveLayerEvents();
}

function showPopup(lngLat, html) {
  if (activePopup) activePopup.remove();
  activePopup = new maplibregl.Popup({ offset: 14, closeButton: true, maxWidth: '300px' })
    .setLngLat(lngLat)
    .setHTML(html)
    .addTo(map);
}

function bindInteractiveLayerEvents() {
  // 互動游標提示（不包含 building-3d！）
  const clickableLayers = [
    'cases-circle', 'cases-label',
    'stores-circle', 'stores-label',
    'special-circle', 'special-label',
    'stops36-circle', 'stops36-label',
    'transit-stations-circle', 'transit-stations-label',
    'sectors-circle', 'sectors-label',
    'live-buses-circle', 'live-rail-circle'
  ];

  clickableLayers.forEach(layerId => {
    map.on('mouseenter', layerId, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', layerId, () => { map.getCanvas().style.cursor = ''; });
  });

  // 1) 50 案件點擊 ➔ 開啟完整案件簡報 Modal
  const onCaseClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    openCaseBriefModal(feat.properties.id);
  };
  map.on('click', 'cases-circle', onCaseClick);
  map.on('click', 'cases-label', onCaseClick);

  // 2) 377 店家點擊
  const onStoreClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    const coords = feat.geometry.coordinates;
    const dist = calcDistanceMeters(playerState.lat, playerState.lon, coords[1], coords[0]);
    showPopup(coords, `
      <div class="popup-title">🏪 ${escapeHtml(p.name)}</div>
      <div class="popup-meta"><b>品牌／分類：</b>${escapeHtml(p.brandLabel)}${p.category ? ' · ' + escapeHtml(p.category) : ''}</div>
      ${p.addr ? `<div class="popup-meta"><b>地址：</b>${escapeHtml(p.addr)}</div>` : ''}
      ${p.supply ? `<div class="popup-meta"><b>現場補給：</b>${escapeHtml(p.supply)}</div>` : ''}
      <div class="popup-meta"><b>距離調查員：</b>約 ${dist.toLocaleString()} 公尺${dist <= 60 ? '（✅ 可現場選購）' : '（須親自步行至 60m 內）'}</div>
    `);
  };
  map.on('click', 'stores-circle', onStoreClick);
  map.on('click', 'stores-label', onStoreClick);

  // 3) 照片點／學習場館／建築入口點擊
  const onSpecialClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    const coords = feat.geometry.coordinates;
    if (p.kind === 'photo') {
      const photoHtml = p.photo
        ? `<img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" style="width:100%;border-radius:6px;margin-top:6px;">`
        : `<div class="popup-badge sim">📷 照片拍攝中（實地走訪補圖）</div>`;
      showPopup(coords, `
        <div class="popup-title">📷 ${escapeHtml(p.name)}</div>
        <div class="popup-meta">${escapeHtml(p.sector)}</div>
        <div class="popup-meta">${escapeHtml(p.desc)}</div>
        ${photoHtml}
      `);
    } else if (p.kind === 'venue') {
      const dist = calcDistanceMeters(playerState.lat, playerState.lon, coords[1], coords[0]);
      showPopup(coords, `
        <div class="popup-title">${escapeHtml(p.label)}</div>
        <div class="popup-meta"><b>地址：</b>${escapeHtml(p.addr)}</div>
        <div class="popup-meta"><b>可借教具：</b>${escapeHtml(p.toolName)}</div>
        <div class="popup-meta"><b>微型任務：</b>${escapeHtml(p.task)}</div>
        <div class="popup-meta"><b>距離調查員：</b>約 ${dist.toLocaleString()} 公尺</div>
      `);
    } else {
      const dist = calcDistanceMeters(playerState.lat, playerState.lon, coords[1], coords[0]);
      const canEnter = dist <= 25;
      showPopup(coords, `
        <div class="popup-title">${escapeHtml(p.label)}</div>
        <div class="popup-meta"><b>距離大門：</b>約 ${dist.toLocaleString()} 公尺</div>
        <div class="popup-badge ${canEnter ? 'live' : 'sim'}">${canEnter ? '✅ 已抵達大門感應範圍（≤25m）' : '🚶 請親自步行至大門 25m 內進入'}</div>
      `);
    }
  };
  map.on('click', 'special-circle', onSpecialClick);
  map.on('click', 'special-label', onSpecialClick);

  // 4) 36 走訪紅點點擊
  const onStop36Click = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    showPopup(feat.geometry.coordinates, `
      <div class="popup-title">📍 ${escapeHtml(p.label)} ${escapeHtml(p.name)}</div>
      <div class="popup-meta">實地走訪路線站點（與 50 案件標記獨立分層）</div>
    `);
  };
  map.on('click', 'stops36-circle', onStop36Click);
  map.on('click', 'stops36-label', onStop36Click);

  // 5) 車站點擊
  const onStationClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    showPopup(feat.geometry.coordinates, `
      <div class="popup-title">🚉 ${escapeHtml(p.code)} ${escapeHtml(p.name)}</div>
      <div class="popup-meta"><b>系統：</b>${escapeHtml(p.system)} · ${escapeHtml(p.lineName)}</div>
    `);
  };
  map.on('click', 'transit-stations-circle', onStationClick);
  map.on('click', 'transit-stations-label', onStationClick);

  // 6) 行政區點擊
  const onSectorClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    showPopup(feat.geometry.coordinates, `
      <div class="popup-title">🗺️ ${escapeHtml(p.name)}</div>
      <div class="popup-meta">${escapeHtml(p.desc)}</div>
    `);
  };
  map.on('click', 'sectors-circle', onSectorClick);
  map.on('click', 'sectors-label', onSectorClick);

  // 7) 即時公車點擊
  map.on('click', 'live-buses-circle', (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    const isStale = Boolean(p.stale);
    const badgeClass = isStale ? 'stale' : (p.mode === 'live' ? 'live' : 'sim');
    const badgeText = isStale ? '🔴 資料過期' : (p.mode === 'live' ? '🟢 官方即時 GPS' : '🟡 離線班距推算');
    showPopup(feat.geometry.coordinates, `
      <div class="popup-title">🚌 ${escapeHtml(p.routeName)} 路公車</div>
      <div class="popup-meta"><b>車牌：</b>${escapeHtml(p.plate)}</div>
      <div class="popup-meta"><b>時速：</b>${Math.round(Number(p.speed) || 0)} km/h</div>
      <div class="popup-badge ${badgeClass}">${badgeText}</div>
    `);
  });

  // 8) 即時列車點擊
  map.on('click', 'live-rail-circle', (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    const isStale = Boolean(p.stale);
    const badgeClass = isStale ? 'stale' : 'sim';
    const badgeText = isStale ? '🔴 推算過期' : '🟡 班距／時刻表推算';
    showPopup(feat.geometry.coordinates, `
      <div class="popup-title">🚄 ${escapeHtml(p.system)} ${escapeHtml(p.trainNo)}</div>
      <div class="popup-meta"><b>路線：</b>${escapeHtml(p.lineName)}</div>
      <div class="popup-meta"><b>巡航時速：</b>${Math.round(Number(p.speed) || 0)} km/h</div>
      <div class="popup-badge ${badgeClass}">${badgeText}</div>
    `);
  });
}

// ──────────────────────────────────────────
// 6. 圖層開關管理（全部一鍵可開關）
// ──────────────────────────────────────────
const LAYER_GROUPS = {
  cases: ['cases-circle', 'cases-label'],
  transit: ['transit-lines-casing', 'transit-lines', 'transit-stations-circle', 'transit-stations-label'],
  stores: ['stores-circle', 'stores-label'],
  special: ['special-circle', 'special-label'],
  stops36: ['stops36-circle', 'stops36-label'],
  sectors: ['sectors-circle', 'sectors-label'],
  liveTransit: ['live-buses-circle', 'live-buses-label', 'live-rail-circle', 'live-rail-label'],
  buildingLine: ['building-line'],
  poiLabels: ['poi-label-1', 'poi-label-2', 'poi-label-3']
};

function setLayerGroupVisible(groupKey, visible) {
  layerVisibility[groupKey] = Boolean(visible);
  const ids = LAYER_GROUPS[groupKey] || [];
  if (map && map.isStyleLoaded()) {
    ids.forEach(id => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    });
  }

  const btn = document.querySelector(`[data-layer-toggle="${groupKey}"]`);
  if (btn) {
    btn.classList.toggle('active', Boolean(visible));
    const tag = btn.querySelector('.state-tag');
    if (tag) tag.textContent = visible ? 'ON' : 'OFF';
  }

  if (groupKey === 'stores') {
    const row = document.getElementById('storeBrandFilterRow');
    if (row) row.style.display = visible ? 'flex' : 'none';
  }

  if (groupKey === 'liveTransit') {
    const hudRow = document.getElementById('hudTransitRow');
    if (hudRow) hudRow.hidden = !visible;
    if (visible) {
      startLiveTransit();
    } else {
      stopLiveTransit();
    }
  }
}

// ──────────────────────────────────────────
// 7. 即時公車與列車（GeoJSON source.setData，poll 10s / tick 1s，0 console error）
// ──────────────────────────────────────────
function buildOfflineFallbackFleet() {
  const buses = [
    { id: 'SIM-307-1', routeName: '307', plate: '班距推算-01', lat: 25.0462, lon: 121.5172, dLat: 0.00004, dLon: 0.00018, speed: 28, mode: 'offline' },
    { id: 'SIM-307-2', routeName: '307', plate: '班距推算-02', lat: 25.0138, lon: 121.4640, dLat: 0.00014, dLon: 0.00016, speed: 32, mode: 'offline' },
    { id: 'SIM-262-1', routeName: '262', plate: '班距推算-03', lat: 25.0418, lon: 121.5332, dLat: 0.00002, dLon: 0.00019, speed: 26, mode: 'offline' },
    { id: 'SIM-299-1', routeName: '299', plate: '班距推算-04', lat: 25.0445, lon: 121.5090, dLat: 0.00001, dLon: 0.00017, speed: 25, mode: 'offline' },
    { id: 'SIM-R26-1', routeName: '紅26', plate: '班距推算-05', lat: 25.1715, lon: 121.4410, dLat: 0.00012, dLon: -0.00012, speed: 24, mode: 'offline' },
    { id: 'SIM-220-1', routeName: '中山幹線', plate: '班距推算-06', lat: 25.0630, lon: 121.5225, dLat: 0.00018, dLon: 0.00001, speed: 30, mode: 'offline' }
  ];

  const rails = [];
  MRT_LIST.slice(0, 6).forEach((line, idx) => {
    const sts = Array.isArray(line.branches) && line.branches.length ? line.branches[0].stations : (line.stations || []);
    if (sts.length >= 2) {
      const startIdx = Math.min(Math.floor(sts.length / 2), sts.length - 2);
      rails.push({
        id: `MRT-${line.lineCode}-${idx + 1}`,
        system: '捷運',
        lineName: line.name || line.lineCode,
        trainNo: `${line.lineCode}-10${idx + 1}`,
        color: line.color || '#0284c7',
        stations: sts,
        segIdx: startIdx,
        t: 0.3,
        dir: 1,
        speed: 48
      });
    }
  });

  liveTransitState.buses = buses;
  liveTransitState.rails = rails;
  liveTransitState.mode = 'offline';
  liveTransitState.lastOkMs = Date.now();
}

async function pollLiveTransitOnce() {
  if (!layerVisibility.liveTransit) return;
  if (!IS_STATIC_HOST) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2500);
      const res = await fetch('/api/transit/live', { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && Array.isArray(data.buses) && data.buses.length > 0) {
          liveTransitState.buses = data.buses.slice(0, 300).map(b => ({
            id: b.busId || b.plate || 'BUS',
            routeName: b.routeName || '市區公車',
            plate: b.plate || b.busId || '—',
            lat: Number(b.lat),
            lon: Number(b.lon),
            dLat: 0,
            dLon: 0,
            speed: Number(b.speed) || 22,
            mode: 'live'
          })).filter(b => Number.isFinite(b.lat) && Number.isFinite(b.lon));
          if (!liveTransitState.rails.length) {
            const liveBuses = liveTransitState.buses;
            buildOfflineFallbackFleet();
            liveTransitState.buses = liveBuses;
            liveTransitState.mode = 'live';
          } else {
            liveTransitState.mode = 'live';
          }
          liveTransitState.lastOkMs = Date.now();
          pushLiveTransitToSources();
          return;
        }
      }
    } catch (e) {
      // 靜默降級至離線推算（0 console error）
    }
  }
  if (!liveTransitState.buses.length || !liveTransitState.rails.length) {
    buildOfflineFallbackFleet();
  } else {
    liveTransitState.mode = 'offline';
    liveTransitState.lastOkMs = Date.now();
  }
  pushLiveTransitToSources();
}

function tickLiveTransitOnce() {
  if (!layerVisibility.liveTransit || !map) return;

  // 離線公車平滑小步推進
  liveTransitState.buses.forEach(b => {
    if (b.mode === 'offline') {
      b.lat += b.dLat;
      b.lon += b.dLon;
      if (b.lat < 24.94 || b.lat > 25.19) b.dLat = -b.dLat;
      if (b.lon < 121.38 || b.lon > 121.62) b.dLon = -b.dLon;
    }
  });

  // 軌道列車沿站點平滑推進
  liveTransitState.rails.forEach(r => {
    if (!r.stations || r.stations.length < 2) return;
    r.t += 0.04 * r.dir;
    if (r.t >= 1) {
      r.t = 0;
      if (r.segIdx < r.stations.length - 2) {
        r.segIdx += 1;
      } else {
        r.dir = -1;
        r.t = 1;
      }
    } else if (r.t <= 0) {
      r.t = 1;
      if (r.segIdx > 0) {
        r.segIdx -= 1;
      } else {
        r.dir = 1;
        r.t = 0;
      }
    }
  });

  pushLiveTransitToSources();
}

function pushLiveTransitToSources() {
  if (!map || !map.isStyleLoaded()) return;
  const isStale = (Date.now() - liveTransitState.lastOkMs) > 45000;

  const busSrc = map.getSource('live-buses-src');
  if (busSrc) {
    busSrc.setData({
      type: 'FeatureCollection',
      features: liveTransitState.buses.map(b => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: toLngLat(b.lat, b.lon) },
        properties: {
          id: b.id,
          routeName: b.routeName,
          plate: b.plate,
          speed: b.speed,
          mode: b.mode,
          stale: isStale
        }
      }))
    });
  }

  const railSrc = map.getSource('live-rail-src');
  if (railSrc) {
    railSrc.setData({
      type: 'FeatureCollection',
      features: liveTransitState.rails.map(r => {
        const a = r.stations[r.segIdx];
        const b = r.stations[r.segIdx + 1] || a;
        const lat = a.lat + (b.lat - a.lat) * r.t;
        const lon = a.lon + (b.lon - a.lon) * r.t;
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: toLngLat(lat, lon) },
          properties: {
            id: r.id,
            system: r.system,
            lineName: r.lineName,
            trainNo: r.trainNo,
            color: r.color,
            speed: r.speed,
            stale: isStale
          }
        };
      })
    });
  }

  const hudEl = document.getElementById('hudTransitStatus');
  if (hudEl) {
    const tag = liveTransitState.mode === 'live' ? '官方即時' : '離線推算';
    hudEl.textContent = `${tag} · 公車 ${liveTransitState.buses.length} · 軌道 ${liveTransitState.rails.length}`;
  }
}

function startLiveTransit() {
  stopLiveTransit();
  pollLiveTransitOnce();
  liveTransitState.pollTimer = setInterval(pollLiveTransitOnce, 10000);
  liveTransitState.tickTimer = setInterval(tickLiveTransitOnce, 1000);
}

function stopLiveTransit() {
  if (liveTransitState.pollTimer) {
    clearInterval(liveTransitState.pollTimer);
    liveTransitState.pollTimer = null;
  }
  if (liveTransitState.tickTimer) {
    clearInterval(liveTransitState.tickTimer);
    liveTransitState.tickTimer = null;
  }
  const hudEl = document.getElementById('hudTransitStatus');
  if (hudEl) hudEl.textContent = '關閉中';
}

// ──────────────────────────────────────────
// 8. 玩家單一 Marker、WASD 實體步行與幽靈模式（0 瞬移）
// ──────────────────────────────────────────
function initPlayerMarker() {
  const el = document.createElement('div');
  el.className = 'player-avatar-marker';
  el.textContent = '🕵️';
  el.title = '都會調查員（WASD／方向鍵步行，G 鍵切換幽靈巡航）';
  el.addEventListener('click', () => {
    showPopup(toLngLat(playerState.lat, playerState.lon), `
      <div class="popup-title">${playerState.ghost ? '👻 天眼幽靈巡航中' : '🕵️ 都會調查員'}</div>
      <div class="popup-meta">座標：${playerState.lat.toFixed(5)}, ${playerState.lon.toFixed(5)}</div>
      <div class="popup-meta">使用 WASD／方向鍵實體移動（20m/步），按 G 切換幽靈模式。</div>
    `);
  });

  playerMarker = new maplibregl.Marker({ element: el })
    .setLngLat(toLngLat(playerState.lat, playerState.lon))
    .addTo(map);
}

function movePlayer(dLat, dLon) {
  const nextLat = Math.max(24.88, Math.min(25.22, playerState.lat + dLat));
  const nextLon = Math.max(121.30, Math.min(121.90, playerState.lon + dLon));
  playerState.lat = nextLat;
  playerState.lon = nextLon;
  if (playerMarker) {
    playerMarker.setLngLat(toLngLat(nextLat, nextLon));
  }
  if (map) {
    map.easeTo({ center: toLngLat(nextLat, nextLon), duration: 160 });
  }
  saveState();
}

function toggleGhostMode() {
  playerState.ghost = !playerState.ghost;
  if (playerMarker) {
    const el = playerMarker.getElement();
    el.classList.toggle('ghost', playerState.ghost);
    el.textContent = playerState.ghost ? '👻' : '🕵️';
  }
  const btn = document.getElementById('btnToggleGhost');
  if (btn) {
    btn.classList.toggle('active', playerState.ghost);
    btn.textContent = playerState.ghost ? '👻 幽靈 ON' : '👻 幽靈模式';
  }
  const hud = document.getElementById('hudPlayerStatus');
  if (hud) {
    hud.textContent = playerState.ghost ? '👻 天眼幽靈巡航 (Shift 加速)' : '🚶 實體步行 (20m/步)';
  }
  showToast(playerState.ghost ? '👻 已開啟幽靈天眼巡航模式（按 Shift 加速）' : '🚶 已切回實體步行模式（20m／步）');
}

// ──────────────────────────────────────────
// 9. 鏡頭控制（pitch 45° ↔ 0°、回正北 0°）與遙測 HUD
// ──────────────────────────────────────────
function updateCameraHUD() {
  if (!map) return;
  const c = map.getCenter();
  const z = map.getZoom();
  const pitch = Math.round(map.getPitch());
  const bearing = Math.round(map.getBearing());

  const coordsEl = document.getElementById('hudCoords');
  if (coordsEl) coordsEl.textContent = `${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`;

  const camEl = document.getElementById('hudCamera');
  if (camEl) camEl.textContent = `Z ${z.toFixed(1)} · 傾角 ${pitch}° · 方位 ${bearing}°`;

  const pitchTag = document.getElementById('pitchStateTag');
  if (pitchTag) pitchTag.textContent = `${pitch}°`;
  const pitchBtn = document.getElementById('btnTogglePitch');
  if (pitchBtn) pitchBtn.classList.toggle('active', pitch > 0);

  const bearingTag = document.getElementById('bearingStateTag');
  if (bearingTag) bearingTag.textContent = `${bearing}°`;
}

function updateBuildingCountHUD() {
  if (!map || !map.isStyleLoaded() || !map.getLayer('building-3d')) return;
  const el = document.getElementById('hud3DBuildingCount');
  if (!el) return;
  const minZ = isCoarsePointerOrSmallScreen() ? 13.5 : 12.5;
  if (map.getZoom() < minZ) {
    el.textContent = `放大至 Z${minZ} 顯示建築`;
    return;
  }
  try {
    const feats = map.queryRenderedFeatures({ layers: ['building-3d'] });
    el.textContent = `${feats.length.toLocaleString()} 棟 (WebGL)`;
  } catch (e) {
    el.textContent = '—';
  }
}

function setMap3DPitch(deg) {
  const target = Math.max(0, Math.min(60, Number(deg) || 0));
  if (map) {
    map.easeTo({ pitch: target, duration: 320 });
  }
  return target;
}

function resetMapOrientation() {
  if (!map) return;
  map.easeTo({ bearing: 0, duration: 320 });
  showToast('🧭 地圖方位已校準回正北 (0°)');
}

window.setMap3DPitch = setMap3DPitch;
window.resetMapOrientation = resetMapOrientation;

// ──────────────────────────────────────────
// 10. 50 宗案件簡報 Modal 與背包 Modal
// ──────────────────────────────────────────
function openCaseBriefModal(caseId) {
  const c = CASES_LIST.find(item => item.id === caseId);
  if (!c) return;
  currentModalCase = c;

  document.getElementById('caseModalId').textContent = c.id;
  document.getElementById('caseModalTitle').textContent = c.title || c.id;
  document.getElementById('caseModalSubtitle').textContent = [
    c.district || c.sectorName || '',
    c.difficulty ? `難度：${c.difficulty}` : '',
    c.subject ? `學科：${c.subject}` : ''
  ].filter(Boolean).join(' · ');

  const suspectsList = Array.isArray(c.suspects) && c.suspects.length
    ? c.suspects
    : (Array.isArray(c.characters) ? c.characters : []);
  const suspectsHtml = suspectsList.length
    ? suspectsList.map(s => {
        if (typeof s === 'string') return `<li>${escapeHtml(s)}</li>`;
        return `<li><b>${escapeHtml(s.name || '關係人')}</b>${s.role ? `（${escapeHtml(s.role)}）` : ''}：${escapeHtml(s.alibi || s.note || s.desc || '')}</li>`;
      }).join('')
    : '<li>請至現場訪談目擊市民與商家。</li>';

  const stepsHtml = Array.isArray(c.investigationSteps) && c.investigationSteps.length
    ? `<ol style="padding-left:18px;">${c.investigationSteps.map(st => `<li>${escapeHtml(typeof st === 'string' ? st : (st.desc || st.title || ''))}</li>`).join('')}</ol>`
    : '';

  const body = document.getElementById('caseModalBody');
  body.innerHTML = `
    <div class="case-block">
      <div class="case-block-title">📖 案情摘要與三幕經過</div>
      <div>${escapeHtml(c.brief || '')}</div>
      ${c.storyCause ? `<div style="margin-top:6px;"><b>【起因】</b>${escapeHtml(c.storyCause)}</div>` : ''}
      ${c.storyProcess ? `<div style="margin-top:4px;"><b>【經過】</b>${escapeHtml(c.storyProcess)}</div>` : ''}
      ${c.storyClimax ? `<div style="margin-top:4px;"><b>【破案關鍵】</b>${escapeHtml(c.storyClimax)}</div>` : ''}
    </div>
    <div class="case-block">
      <div class="case-block-title">🔬 108 課綱生活科學原理與安全實驗</div>
      ${c.scienceConcept ? `<div><b>核心原理：</b>${escapeHtml(c.scienceConcept)}</div>` : ''}
      ${c.curriculumMapping ? `<div style="margin-top:4px;"><b>課綱對應：</b>${escapeHtml(c.curriculumMapping)}</div>` : ''}
      ${c.safeClassroomKit ? `<div style="margin-top:4px;"><b>安全替代教具／DIY 實驗：</b>${escapeHtml(c.safeClassroomKit)}</div>` : ''}
    </div>
    <div class="case-block">
      <div class="case-block-title">🧑 涉案關係人與證詞</div>
      <ul style="padding-left:18px;">${suspectsHtml}</ul>
    </div>
    ${stepsHtml ? `<div class="case-block"><div class="case-block-title">🔍 調查步驟</div>${stepsHtml}</div>` : ''}
  `;

  document.getElementById('caseBriefModal').hidden = false;
}
window.openCaseBriefModal = openCaseBriefModal;

function closeCaseBriefModal() {
  document.getElementById('caseBriefModal').hidden = true;
}

function openBackpackPanel() {
  updateWalletHud();
  const body = document.getElementById('backpackModalBody');
  const ownedSet = new Set(backpackState.items);

  const itemsHtml = ITEMS_CATALOG.map(item => {
    const owned = ownedSet.has(item.id);
    const hasPrice = typeof item.price === 'number';
    const dist = (typeof item.storeLat === 'number' && typeof item.storeLon === 'number')
      ? calcDistanceMeters(playerState.lat, playerState.lon, item.storeLat, item.storeLon)
      : null;
    const canBuy = !owned && hasPrice && backpackState.money >= item.price && (dist === null || dist <= 60);
    const btnLabel = owned
      ? '✅ 已擁有'
      : (!hasPrice ? '價錢待定' : (dist !== null && dist > 60 ? `距門市 ${dist}m` : `購買 $${item.price}`));

    return `
      <div class="backpack-item">
        <div>
          <div class="backpack-item-name">${escapeHtml(item.name)}（${escapeHtml(item.use)}）</div>
          <div class="backpack-item-desc">${escapeHtml(item.priceSource || '')}</div>
        </div>
        <button type="button" class="backpack-buy-btn" data-buy-item="${escapeHtml(item.id)}" ${canBuy ? '' : 'disabled'}>
          ${escapeHtml(btnLabel)}
        </button>
      </div>
    `;
  }).join('');

  body.innerHTML = `
    <div class="case-block">
      <div class="case-block-title">💰 錢包與代幣說明</div>
      <div>錢包用於日常購買道具（須親自步行至販售門市 60m 內購買）；代幣僅可透過破案或問卷獲得。</div>
    </div>
    ${itemsHtml}
  `;

  body.querySelectorAll('[data-buy-item]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-buy-item');
      const item = ITEMS_CATALOG.find(it => it.id === id);
      if (!item || typeof item.price !== 'number') return;
      if (backpackState.items.includes(id) || backpackState.money < item.price) return;
      if (typeof item.storeLat === 'number' && typeof item.storeLon === 'number') {
        const d = calcDistanceMeters(playerState.lat, playerState.lon, item.storeLat, item.storeLon);
        if (d > 60) {
          showToast(`🚶 距離販售門市尚有 ${d}m，請親自步行至 60m 內購買！`);
          return;
        }
      }
      backpackState.money -= item.price;
      backpackState.items.push(id);
      saveBackpackState();
      showToast(`🎒 已購買【${item.name}】（-$${item.price}）`);
      openBackpackPanel();
    });
  });

  document.getElementById('backpackModal').hidden = false;
}
window.openBackpackPanel = openBackpackPanel;

function closeBackpackPanel() {
  document.getElementById('backpackModal').hidden = true;
}

// ──────────────────────────────────────────
// 11. UI 控件與鍵盤事件綁定
// ──────────────────────────────────────────
function populateDropdowns() {
  // 41 特區跳轉選單
  const sectorSel = document.getElementById('sectorJumpSelect');
  if (sectorSel) {
    SECTORS_LIST.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `${s.id} ${s.name}`;
      sectorSel.appendChild(opt);
    });
    sectorSel.addEventListener('change', () => {
      const s = SECTORS_LIST.find(item => item.id === sectorSel.value);
      if (s && map) {
        map.flyTo({ center: toLngLat(s.lat, s.lon), zoom: 14.5, duration: 900 });
        showToast(`🧭 鏡頭已飛往【${s.name}】`);
      }
      sectorSel.value = '';
    });
  }

  // 50 案件選單
  const caseSel = document.getElementById('caseJumpSelect');
  if (caseSel) {
    CASES_LIST.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.id} ${c.title}`;
      caseSel.appendChild(opt);
    });
    caseSel.addEventListener('change', () => {
      const c = CASES_LIST.find(item => item.id === caseSel.value);
      if (c && map) {
        map.flyTo({ center: toLngLat(c.lat, c.lon), zoom: 16, duration: 850 });
        openCaseBriefModal(c.id);
      }
      caseSel.value = '';
    });
  }

  // 店家品牌篩選選單
  const brandSel = document.getElementById('storeBrandSelect');
  if (brandSel) {
    const counts = {};
    STORES_LIST.forEach(s => { counts[s.brand] = (counts[s.brand] || 0) + 1; });
    Object.keys(counts).sort().forEach(b => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = `${BRAND_LABELS[b] || b} (${counts[b]})`;
      brandSel.appendChild(opt);
    });
    brandSel.addEventListener('change', () => {
      selectedStoreBrand = brandSel.value;
      const src = map && map.getSource('stores-src');
      if (src) src.setData(buildStoresGeoJSON(selectedStoreBrand));
    });
  }
}

function bindUIControls() {
  document.getElementById('btnTogglePitch').addEventListener('click', () => {
    if (!map) return;
    const next = map.getPitch() > 5 ? 0 : 45;
    setMap3DPitch(next);
    showToast(next > 0 ? '📐 已切換至 3D 建築傾斜視角 (45°)' : '📐 已切換至平面正俯視 (0°)');
  });

  document.getElementById('btnResetNorth').addEventListener('click', resetMapOrientation);
  document.getElementById('btnToggleGhost').addEventListener('click', toggleGhostMode);
  document.getElementById('btnBackpack').addEventListener('click', openBackpackPanel);

  document.getElementById('btnCloseCaseModal').addEventListener('click', closeCaseBriefModal);
  document.getElementById('btnCloseCaseModalFooter').addEventListener('click', closeCaseBriefModal);
  document.getElementById('btnCaseFlyTo').addEventListener('click', () => {
    if (currentModalCase && map) {
      map.flyTo({ center: toLngLat(currentModalCase.lat, currentModalCase.lon), zoom: 16.5, duration: 800 });
      closeCaseBriefModal();
    }
  });
  document.getElementById('btnCloseBackpackModal').addEventListener('click', closeBackpackPanel);

  // 點擊遮罩關閉 Modal
  document.getElementById('caseBriefModal').addEventListener('click', (e) => {
    if (e.target.id === 'caseBriefModal') closeCaseBriefModal();
  });
  document.getElementById('backpackModal').addEventListener('click', (e) => {
    if (e.target.id === 'backpackModal') closeBackpackPanel();
  });

  // 行動版圖層面板開關
  const layersPanel = document.getElementById('layersPanel');
  document.getElementById('btnMobileLayers').addEventListener('click', () => {
    layersPanel.classList.toggle('mobile-open');
  });
  document.getElementById('btnCloseLayers').addEventListener('click', () => {
    layersPanel.classList.remove('mobile-open');
  });

  // 所有圖層切換按鈕
  document.querySelectorAll('[data-layer-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-layer-toggle');
      setLayerGroupVisible(key, !layerVisibility[key]);
    });
  });

  // 手機預設收合圖例
  const legendDetails = document.getElementById('map3dLegendDetails');
  if (legendDetails) {
    legendDetails.open = !isCoarsePointerOrSmallScreen();
  }

  // 鍵盤控制：WASD / 方向鍵步行（無瞬移）、G 幽靈模式、Esc 關閉彈窗
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
      return;
    }
    if (e.key === 'Escape') {
      closeCaseBriefModal();
      closeBackpackPanel();
      if (activePopup) activePopup.remove();
      return;
    }
    if (e.key === 'g' || e.key === 'G') {
      e.preventDefault();
      toggleGhostMode();
      return;
    }

    // 20m 實體步距；幽靈模式 90m（Shift 加速 180m）
    const stepLat = playerState.ghost ? (e.shiftKey ? 0.0016 : 0.0008) : 0.00018;
    const stepLon = playerState.ghost ? (e.shiftKey ? 0.0018 : 0.0009) : 0.00020;

    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
      e.preventDefault();
      movePlayer(stepLat, 0);
    } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
      e.preventDefault();
      movePlayer(-stepLat, 0);
    } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
      e.preventDefault();
      movePlayer(0, -stepLon);
    } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
      e.preventDefault();
      movePlayer(0, stepLon);
    }
  });
}

// ──────────────────────────────────────────
// 12. 啟動純 MapLibre 3D 單引擎主程式
// ──────────────────────────────────────────
function initPureMapLibre3D() {
  if (typeof maplibregl === 'undefined' || typeof pmtiles === 'undefined') {
    showToast('⚠️ MapLibre GL JS 或 PMTiles 套件尚未載入，請確認網路或本機伺服器');
    return;
  }

  loadBackpackState();
  populateDropdowns();
  bindUIControls();

  const saved = loadSavedState();
  const initLat = saved ? saved.lat : DEFAULT_CENTER.lat;
  const initLon = saved ? saved.lon : DEFAULT_CENTER.lon;
  const initZoom = saved && typeof saved.zoom === 'number' ? saved.zoom : DEFAULT_ZOOM;
  const initPitch = saved && typeof saved.pitch === 'number' ? saved.pitch : DEFAULT_PITCH;
  const initBearing = saved && typeof saved.bearing === 'number' ? saved.bearing : DEFAULT_BEARING;
  if (saved && typeof saved.playerLat === 'number' && typeof saved.playerLon === 'number') {
    playerState.lat = saved.playerLat;
    playerState.lon = saved.playerLon;
  }

  const protocol = new pmtiles.Protocol();
  maplibregl.addProtocol('pmtiles', protocol.tile);

  map = new maplibregl.Map({
    container: 'map',
    style: buildPure3DStyle(),
    center: toLngLat(initLat, initLon),
    zoom: initZoom,
    pitch: initPitch,
    bearing: initBearing,
    minZoom: 9,
    maxZoom: 18.5,
    interactive: true,
    antialias: false,
    fadeDuration: 0,
    maxTileCacheSize: 50,
    localIdeographFontFamily: 'PingFang TC, Microsoft JhengHei, Noto Serif CJK TC, sans-serif',
    attributionControl: { compact: true, customAttribution: '© OpenStreetMap contributors' }
  });

  window.map = map;
  window.map3d = map;

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

  map.on('load', () => {
    addAllGameGeoJSONLayers();
    initPlayerMarker();
    updateCameraHUD();
    updateBuildingCountHUD();
  });

  map.on('move', updateCameraHUD);
  map.on('moveend', () => {
    updateCameraHUD();
    updateBuildingCountHUD();
    saveState();
  });
  map.on('zoomend', () => {
    updateCameraHUD();
    updateBuildingCountHUD();
  });

  map.on('error', (e) => {
    // 僅處理嚴重錯誤提示，避免非關鍵圖磚雜訊
    if (e && e.error && e.error.message && /Failed to fetch|404/i.test(e.error.message)) {
      showToast('⚠️ 3D 圖磚讀取受阻，請確認使用支援 Range 206 的 HTTP 伺服器');
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPureMapLibre3D);
  } else {
    initPureMapLibre3D();
  }
}
