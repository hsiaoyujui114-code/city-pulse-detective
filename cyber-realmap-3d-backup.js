/* ==========================================================================
   雙北漫遊：都會行蹤 — 純 MapLibre GL JS 5.24.1 單引擎 3D（都加版＋完整遊戲模式）
   獨立副本 cyber-realmap-3d-backup.js（徹底移除 Leaflet，全 WebGL GeoJSON）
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
const GAME_MODE_ZOOM = 20.6; // 對齊 Alan 截圖指定大小（Z 20.6 · 比例尺 3m）
const GAME_MODE_PITCH = 55; // 對齊 Alan 截圖指定立體傾角 55°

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

// 大地標高度標籤清單
const MAJOR_LANDMARK_HEIGHTS = [
  { name: '台北 101', height: 508, lat: 25.03396, lon: 121.56447 },
  { name: '南山廣場', height: 272, lat: 25.03425, lon: 121.56686 },
  { name: '新光摩天樓', height: 244, lat: 25.04628, lon: 121.51525 },
  { name: '國泰置地廣場', height: 212, lat: 25.04015, lon: 121.56665 },
  { name: '圓山大飯店', height: 87, lat: 25.07865, lon: 121.52625 },
  { name: '中正紀念堂', height: 70, lat: 25.03468, lon: 121.52186 },
  { name: '台北車站', height: 48, lat: 25.04780, lon: 121.51700 }
];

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

// 36 個走訪紅點（座標 100% 依清單保留不動）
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
  seven: '#16a34a', familymart: '#0284c7', pxmart: '#2563eb', wanjiafu: '#ea580c',
  lejiakang: '#d97706', mcdonalds: '#dc2626', starbucks: '#15803d', mosburger: '#b91c1c',
  watsons: '#0d9488', cosmed: '#f97316', coco: '#f59e0b', market: '#b45309',
  transport: '#0ea5e9', landmark: '#7c3aed'
};

const BRAND_LABELS = {
  seven: '7-Eleven', familymart: '全家 FamilyMart', pxmart: '全聯福利中心', wanjiafu: '萬家福',
  lejiakang: '樂家康', mcdonalds: '麥當勞', starbucks: '星巴克', mosburger: '摩斯漢堡',
  watsons: '屈臣氏', cosmed: '康是美', coco: 'CoCo 都可', market: '市場／夜市',
  transport: '交通樞紐', landmark: '特色地標'
};

// 全域運行狀態
let map = null;
let miniMap = null;
let miniMapReady = false;
let miniMapLastSyncKey = '';
let openedFullMapFromGame = false;
let activePopup = null;
let playerMarker = null;
let playerState = { lat: 25.04658, lon: 121.51700, heading: 0, ghost: false, walking: false };
let isGameMode = false;
let currentModalCase = null;
let currentNearbyStore = null;
let activeNavTarget = null; // { name, lat, lon, kind, refId, arrivedNotified }
let toastTimer = null;
let lastBlockToastMs = 0;
let selectedStoreBrand = 'all';
let isTerrainEnabled = false;
let terrainPausedForGameMode = false;
let isRainEnabled = false;
let currentDayNightMode = 'auto';
let searchIndex = [];

// 連續移動、視角旋轉與搖桿狀態
const pressedKeys = new Set();
const joystickVec = { x: 0, y: 0, active: false };
let camRotateDir = 0; // -1 左轉, +1 右轉, 0 靜止
let moveRafId = null;
let lastMoveFrameMs = 0;

// 全部圖層開關狀態（預設節制，全部可開關）
const layerVisibility = {
  cases: true,
  transit: true,
  stores: true,
  special: true,
  landmarkHeights: true,
  streetMicro: true,
  simCrowd: true,
  stops36: false,
  sectors: false,
  liveTransit: false,
  // 2026-12-17 都加版 PMTiles 圖層
  boundary: true,
  placeLabels: true,
  railLines: true,
  highwayRef: true,
  waterwayLabels: true,
  peakLabels: true,
  trees3d: true,
  busStops: false,
  shops: false,
  bikeLane: false,
  youbike: false,
  parking: false,
  toilet: false,
  streetLamps: false,
  iconSchool: false,
  iconTemple: false,
  iconHospital: false,
  buildingLine: false,
  poiLabels: false
};

// 即時交通狀態（poll 10,000 ms、tick 1,000 ms，僅呼叫 source.setData）
const liveTransitState = {
  pollTimer: null,
  tickTimer: null,
  mode: 'offline',
  lastOkMs: 0,
  buses: [],
  rails: []
};

// 模擬路人（上限 12）與車輛（上限 8）狀態
const simCrowdState = {
  timer: null,
  npcs: [],
  vehicles: []
};

// 下雨特效狀態（上限 120 滴，30fps）
const rainState = {
  rafId: null,
  lastDrawMs: 0,
  drops: []
};

// 背包與錢包狀態
let backpackState = { money: 200, tokens: 0, items: [] };

// 共用資料快取（只讀）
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
  } catch (e) {}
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
  } catch (e) {}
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
  } catch (e) {}
  updateWalletHud();
}

function saveBackpackState() {
  try {
    localStorage.setItem(BACKPACK_STORAGE_KEY, JSON.stringify(backpackState));
  } catch (e) {}
  updateWalletHud();
}

function updateWalletHud() {
  const hud = document.getElementById('walletHudText');
  if (hud) hud.textContent = `$${backpackState.money}・🪙 ${backpackState.tokens}`;
  const summary = document.getElementById('backpackWalletSummary');
  if (summary) summary.textContent = `餘額：$${backpackState.money} ・ 代幣：🪙 ${backpackState.tokens}`;
  const shopSub = document.getElementById('storeShopSubtitle');
  if (shopSub && currentNearbyStore) {
    shopSub.textContent = `${currentNearbyStore.name} ｜ 餘額：$${backpackState.money} ・ 代幣：🪙 ${backpackState.tokens}`;
  }
}

function showToast(msg) {
  const el = document.getElementById('navToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ──────────────────────────────────────────
// 3. 純 MapLibre 3D 底圖樣式（2026-12-17 都加版全圖層，無建築陰影、無 building-roof）
// ──────────────────────────────────────────
function buildPure3DStyle() {
  const mobile = isCoarsePointerOrSmallScreen();
  const poiExclSub = ['literal', ['school', 'university', 'college', 'kindergarten', 'place_of_worship', 'temple', 'church', 'mosque', 'shrine', 'chapel', 'cathedral', 'monastery', 'pagoda', 'religious', 'hospital', 'clinic', 'doctors']];

  return {
    version: 8,
    sources: {
      merged: {
        type: 'vector',
        url: getMapLibre3DTileUrl(),
        attribution: '© OpenStreetMap contributors'
      },
      'terrain-dem': {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 15,
        attribution: 'Terrain: AWS Open Data Terrarium'
      }
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#f2efe9' } },
      {
        id: 'park-overview', type: 'fill', source: 'merged', 'source-layer': 'park',
        maxzoom: 12, filter: ['<', ['get', 'area'], 300000],
        paint: { 'fill-color': '#a9cba0', 'fill-opacity': 0.85 }
      },
      {
        id: 'park', type: 'fill', source: 'merged', 'source-layer': 'park',
        minzoom: 12,
        paint: { 'fill-color': '#a9cba0', 'fill-opacity': 0.85 }
      },
      // 水體嚴格在公園之上
      {
        id: 'water', type: 'fill', source: 'merged', 'source-layer': 'water',
        paint: { 'fill-color': '#a3c6e8', 'fill-opacity': 0.9 }
      },
      // 區界線
      {
        id: 'boundary', type: 'line', source: 'merged', 'source-layer': 'boundary',
        layout: { visibility: 'visible' },
        paint: {
          'line-color': '#8a7f9e',
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 1.8],
          'line-dasharray': [3, 2],
          'line-opacity': 0.65
        }
      },
      // 人行道（依真實公尺比例指數縮放，加強量感與邊緣對比，Z15.5+ 浮現）
      {
        id: 'road-sidewalk', type: 'line', source: 'merged', 'source-layer': 'road',
        minzoom: 15.5,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#cfc6b6',
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 15.5, 0, 16.5, 0.96],
          'line-width': [
            'interpolate', ['exponential', 2], ['zoom'],
            16, ['match', ['get', 'class'], 'major', 16.5, 'secondary', 11.5, 7.6],
            20.6, ['match', ['get', 'class'], 'major', 385, 'secondary', 265, 170]
          ]
        }
      },
      // 柏油路汽車道（依真實台北道路寬度指數縮放，保留外側人行道與行道樹空間，避免車道吞沒路樹）
      {
        id: 'road', type: 'line', source: 'merged', 'source-layer': 'road',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': [
            'interpolate', ['linear'], ['zoom'],
            15.5, ['match', ['get', 'class'], 'major', '#b3aa97', 'secondary', '#c6bfae', '#d8d2c4'],
            17.2, ['match', ['get', 'class'], 'major', '#475569', 'secondary', '#525f73', '#64748b']
          ],
          'line-width': [
            'interpolate', ['exponential', 2], ['zoom'],
            10, ['match', ['get', 'class'], 'major', 1.2, 'secondary', 0.8, 0.5],
            14, ['match', ['get', 'class'], 'major', 3.2, 'secondary', 2.1, 1.3],
            16, ['match', ['get', 'class'], 'major', 11.5, 'secondary', 7.6, 4.8],
            20.6, ['match', ['get', 'class'], 'major', 265, 'secondary', 175, 110]
          ]
        }
      },
      // 汽車道虛線標線（約 0.15m 實寬標線，Z17+ 顯示）
      {
        id: 'road-lane-markings', type: 'line', source: 'merged', 'source-layer': 'road',
        minzoom: 17,
        filter: ['in', ['get', 'class'], ['literal', ['major', 'secondary']]],
        paint: {
          'line-color': ['match', ['get', 'class'], 'major', '#facc15', '#e2e8f0'],
          'line-opacity': 0.85,
          'line-dasharray': [4, 4],
          'line-width': ['interpolate', ['exponential', 2], ['zoom'], 17, 0.8, 20.6, 3.5]
        }
      },
      // 路燈（LOD 優化：Z15.5+ 顯示路燈點、Z16.2+ 顯示暖黃光暈，全開也不卡，嚴格置於 building-3d 下方，預設 OFF）
      {
        id: 'street-lamp-glow', type: 'circle', source: 'merged', 'source-layer': 'street_lamp',
        minzoom: 16.2,
        layout: { visibility: 'none' },
        paint: { 'circle-radius': 10, 'circle-color': '#fde047', 'circle-opacity': 0.30, 'circle-blur': 0.7 }
      },
      {
        id: 'street-lamp-dot', type: 'circle', source: 'merged', 'source-layer': 'street_lamp',
        minzoom: 15.5,
        layout: { visibility: 'none' },
        paint: { 'circle-radius': 3.8, 'circle-color': '#fef08a', 'circle-opacity': 0.85, 'circle-stroke-color': '#f59e0b', 'circle-stroke-width': 1 }
      },
      // 3D 像素立體行道樹（具樹幹與多層光影樹冠，告別平貼綠圓點，自動碰撞防密擠）
      {
        id: 'tree-3d', type: 'symbol', source: 'merged', 'source-layer': 'tree',
        minzoom: 16.5,
        layout: {
          visibility: 'visible',
          'icon-image': 'pixel-tree-3d',
          'icon-anchor': 'bottom',
          'icon-size': ['interpolate', ['exponential', 2], ['zoom'], 16.5, 0.24, 18.5, 0.54, 20.6, 1.32],
          'icon-allow-overlap': false,
          'icon-padding': 16
        }
      },
      // 隱藏式 2D 建築底面碰撞層（只測地面 footprint，避免 3D 高樓屋頂傾斜投影誤擋街道）
      {
        id: 'building-footprint-hit', type: 'fill', source: 'merged', 'source-layer': 'building',
        minzoom: 12.5,
        paint: { 'fill-color': '#000000', 'fill-opacity': 0.001 }
      },
      // 單層 8 類彩色 3D 建築（100% 不透明，徹底遮住底下的公車專用道、屋頂樹點與地面圓點，杜絕穿透屋頂！）
      {
        id: 'building-3d', type: 'fill-extrusion', source: 'merged', 'source-layer': 'building',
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
          'fill-extrusion-opacity': 1.0,
          'fill-extrusion-vertical-gradient': true
        }
      },
      // 3D 建築邊線（預設 OFF，可手動開關）
      {
        id: 'building-line', type: 'line', source: 'merged', 'source-layer': 'building',
        minzoom: 15,
        layout: { visibility: 'none' },
        paint: { 'line-color': '#5c4f42', 'line-width': 0.6, 'line-opacity': 0.45 }
      },
      // 台鐵／高鐵線（source-layer: rail_line，預設 ON）
      {
        id: 'rail-casing', type: 'line', source: 'merged', 'source-layer': 'rail_line',
        layout: { visibility: 'visible', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#ffffff', 'line-opacity': 0.8,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.6, 14, 4, 18, 6]
        }
      },
      {
        id: 'rail-line', type: 'line', source: 'merged', 'source-layer': 'rail_line',
        layout: { visibility: 'visible', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'colour'], 'line-opacity': 0.95,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.4, 14, 2.4, 18, 4]
        }
      },
      {
        id: 'rail-label', type: 'symbol', source: 'merged', 'source-layer': 'rail_line',
        minzoom: 12,
        filter: ['!=', ['get', 'name'], ''],
        layout: { visibility: 'visible', 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 11.5, 'symbol-spacing': 450 },
        paint: { 'text-color': '#6e4a2f', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.5 }
      },
      // 自行車道（預設 OFF）
      {
        id: 'bike-lane', type: 'line', source: 'merged', 'source-layer': 'bike_lane',
        minzoom: 12,
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#1d9e75', 'line-opacity': 0.9,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.5, 16, 3.5, 18, 5]
        }
      },
      // 分級路名（強制貼合柏油路面 pitch-alignment:'map' 並加大間距，杜絕路名重複 3~4 次浮在建築屋頂上！）
      {
        id: 'road-label-major', type: 'symbol', source: 'merged', 'source-layer': 'road',
        minzoom: 11.5,
        filter: ['all', ['==', ['get', 'class'], 'major'], ['!=', ['get', 'name'], '']],
        layout: { visibility: mobile ? 'none' : 'visible', 'symbol-placement': 'line', 'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map', 'text-max-angle': 25, 'text-field': ['get', 'name'], 'text-size': 13, 'symbol-spacing': 620, 'text-padding': 12, 'symbol-sort-key': 3 },
        paint: { 'text-color': '#3f3a32', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.8 }
      },
      {
        id: 'road-label-secondary', type: 'symbol', source: 'merged', 'source-layer': 'road',
        minzoom: 13.5,
        filter: ['all', ['==', ['get', 'class'], 'secondary'], ['!=', ['get', 'name'], '']],
        layout: { visibility: mobile ? 'none' : 'visible', 'symbol-placement': 'line', 'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map', 'text-max-angle': 25, 'text-field': ['get', 'name'], 'text-size': 12, 'symbol-spacing': 560, 'text-padding': 12, 'symbol-sort-key': 4 },
        paint: { 'text-color': '#4f483f', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      {
        id: 'road-label-minor', type: 'symbol', source: 'merged', 'source-layer': 'road',
        minzoom: 15.8,
        filter: ['all', ['==', ['get', 'class'], 'minor'], ['!=', ['get', 'name'], '']],
        layout: { visibility: mobile ? 'none' : 'visible', 'symbol-placement': 'line', 'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map', 'text-max-angle': 25, 'text-field': ['get', 'name'], 'text-size': 11, 'symbol-spacing': 500, 'text-padding': 12, 'symbol-sort-key': 5 },
        paint: { 'text-color': '#5c5349', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.5 }
      },
      // 高速公路／交流道編號（預設 ON）
      {
        id: 'highway-ref-label', type: 'symbol', source: 'merged', 'source-layer': 'road',
        minzoom: 11,
        filter: ['all', ['==', ['get', 'class'], 'major'], ['!=', ['get', 'ref'], '']],
        layout: { visibility: 'visible', 'symbol-placement': 'line', 'text-field': ['get', 'ref'], 'text-size': 11, 'symbol-spacing': 500 },
        paint: { 'text-color': '#ffffff', 'text-halo-color': '#3f7a3f', 'text-halo-width': 2.2 }
      },
      // 河名／溪流標籤（預設 ON）
      {
        id: 'waterway-label-river', type: 'symbol', source: 'merged', 'source-layer': 'waterway',
        minzoom: 11,
        filter: ['==', ['get', 'class'], 'river'],
        layout: { visibility: 'visible', 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 13, 'symbol-spacing': 400 },
        paint: { 'text-color': '#2f6f9f', 'text-halo-color': '#eef5fb', 'text-halo-width': 1.6 }
      },
      {
        id: 'waterway-label-stream', type: 'symbol', source: 'merged', 'source-layer': 'waterway',
        minzoom: 14,
        filter: ['!=', ['get', 'class'], 'river'],
        layout: { visibility: 'visible', 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 11, 'symbol-spacing': 300 },
        paint: { 'text-color': '#3d7fa8', 'text-halo-color': '#eef5fb', 'text-halo-width': 1.4 }
      },
      // 區名／地名標籤 1-3（預設 ON）
      {
        id: 'place-label-1', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 10,
        filter: ['all', ['==', ['get', 'cat'], 'place'], ['==', ['get', 'rank'], 1]],
        layout: {
          visibility: 'visible', 'text-field': ['get', 'name'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 10, 13, 13, 17],
          'text-max-width': 9, 'text-padding': 4, 'symbol-sort-key': 0
        },
        paint: { 'text-color': '#5b4a38', 'text-halo-color': '#f7f4ec', 'text-halo-width': 2 }
      },
      {
        id: 'place-label-2', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 12,
        filter: ['all', ['==', ['get', 'cat'], 'place'], ['==', ['get', 'rank'], 2]],
        layout: { visibility: 'visible', 'text-field': ['get', 'name'], 'text-size': 13, 'text-max-width': 9, 'text-padding': 3, 'symbol-sort-key': 1 },
        paint: { 'text-color': '#6b5844', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.8 }
      },
      {
        id: 'place-label-3', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 13.5,
        filter: ['all', ['==', ['get', 'cat'], 'place'], ['==', ['get', 'rank'], 3]],
        layout: { visibility: 'visible', 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-max-width': 8, 'text-padding': 2, 'symbol-sort-key': 2 },
        paint: { 'text-color': '#7a6a58', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.5 }
      },
      // 山名（預設 ON）
      {
        id: 'peak-label', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 12,
        filter: ['==', ['get', 'cat'], 'natural'],
        layout: { visibility: 'visible', 'text-field': ['concat', '▲ ', ['get', 'name']], 'text-size': 12, 'text-max-width': 9, 'text-padding': 2 },
        paint: { 'text-color': '#4a5d3a', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      // 圖磚公車站牌（智慧 LOD：Z16.8+ 顯示點、Z17.2+ 顯示站名，避免全開時遠景擠滿幾千個標籤，預設 OFF）
      {
        id: 'bus-stop-dot', type: 'circle', source: 'merged', 'source-layer': 'bus_stop',
        minzoom: 16.8,
        layout: { visibility: 'none' },
        paint: { 'circle-radius': 3, 'circle-color': '#2f6fed', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.2 }
      },
      {
        id: 'bus-stop-label', type: 'symbol', source: 'merged', 'source-layer': 'bus_stop',
        minzoom: 17.2,
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 0.6], 'text-max-width': 8, 'text-padding': 8 },
        paint: { 'text-color': '#2456b8', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.4 }
      },
      // 圖磚店面與餐廳（徹底清掉屋頂密集橘點，僅保留精選文字標籤且大幅拉大碰撞間距，預設 OFF）
      {
        id: 'shop-dot', type: 'circle', source: 'merged', 'source-layer': 'shop',
        minzoom: 22,
        filter: ['==', ['get', 'rank'], 0],
        layout: { visibility: 'none' },
        paint: { 'circle-radius': 1.5, 'circle-color': '#d97706', 'circle-opacity': 0.0 }
      },
      {
        id: 'shop-label-2', type: 'symbol', source: 'merged', 'source-layer': 'shop',
        minzoom: 17.5,
        filter: ['all', ['<=', ['get', 'rank'], 2], ['!=', ['get', 'cat'], 'convenience']],
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 0.55], 'text-max-width': 7, 'text-padding': 12, 'text-allow-overlap': false, 'symbol-sort-key': 30 },
        paint: { 'text-color': '#8a4d00', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.4 }
      },
      {
        id: 'shop-label-3', type: 'symbol', source: 'merged', 'source-layer': 'shop',
        minzoom: 18.8,
        filter: ['any', ['==', ['get', 'rank'], 3], ['==', ['get', 'cat'], 'convenience']],
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 10.5, 'text-anchor': 'top', 'text-offset': [0, 0.55], 'text-max-width': 7, 'text-padding': 14, 'text-allow-overlap': false, 'symbol-sort-key': 40 },
        paint: { 'text-color': '#8a4d00', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.4 }
      },
      // YouBike（智慧 LOD：Z16.2+ 顯示點、Z17.2+ 顯示站名，預設 OFF）
      {
        id: 'youbike-dot', type: 'circle', source: 'merged', 'source-layer': 'youbike',
        minzoom: 16.2,
        layout: { visibility: 'none' },
        paint: { 'circle-radius': 4, 'circle-color': '#f2c200', 'circle-stroke-color': '#7a6200', 'circle-stroke-width': 1.2 }
      },
      {
        id: 'youbike-label', type: 'symbol', source: 'merged', 'source-layer': 'youbike',
        minzoom: 17.2,
        layout: { visibility: 'none', 'text-field': ['concat', '🚲 ', ['get', 'name']], 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 0.6], 'text-max-width': 9, 'text-padding': 8 },
        paint: { 'text-color': '#7a6200', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.4 }
      },
      // 停車場（智慧 LOD：Z16.5+，預設 OFF）
      {
        id: 'parking-dot', type: 'circle', source: 'merged', 'source-layer': 'parking',
        minzoom: 16.5,
        layout: { visibility: 'none' },
        paint: { 'circle-radius': 5, 'circle-color': '#2456b8', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.2 }
      },
      {
        id: 'parking-label', type: 'symbol', source: 'merged', 'source-layer': 'parking',
        minzoom: 16.5,
        layout: { visibility: 'none', 'text-field': 'P', 'text-size': 9, 'text-allow-overlap': true },
        paint: { 'text-color': '#ffffff' }
      },
      // 廁所（智慧 LOD：Z17.0+，預設 OFF）
      {
        id: 'toilet-label', type: 'symbol', source: 'merged', 'source-layer': 'toilet',
        minzoom: 17.0,
        layout: { visibility: 'none', 'text-field': '🚻', 'text-size': 14, 'text-allow-overlap': false, 'text-padding': 6 },
        paint: { 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.2 }
      },
      // 學校／廟宇／醫院細分類圖示標籤（預設 OFF）
      {
        id: 'icon-label-school', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 13.5,
        filter: ['in', ['get', 'sub'], ['literal', ['school', 'university', 'college', 'kindergarten']]],
        layout: { visibility: 'none', 'text-field': ['concat', '🏫 ', ['get', 'name']], 'text-size': 12, 'text-max-width': 9, 'text-padding': 2 },
        paint: { 'text-color': '#1d4fa1', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      {
        id: 'icon-label-temple', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 13.5,
        filter: ['in', ['get', 'sub'], ['literal', ['place_of_worship', 'temple', 'church', 'mosque', 'shrine', 'chapel', 'cathedral', 'monastery', 'pagoda', 'religious']]],
        layout: { visibility: 'none', 'text-field': ['concat', '⛩️ ', ['get', 'name']], 'text-size': 12, 'text-max-width': 9, 'text-padding': 2 },
        paint: { 'text-color': '#a11d1d', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      {
        id: 'icon-label-hospital', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 13,
        filter: ['in', ['get', 'sub'], ['literal', ['hospital', 'clinic', 'doctors']]],
        layout: { visibility: 'none', 'text-field': ['concat', '🏥 ', ['get', 'name']], 'text-size': 12, 'text-max-width': 9, 'text-padding': 2 },
        paint: { 'text-color': '#b81d6e', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      // 3D 一般地標文字 POI 1-3（預設 OFF）
      {
        id: 'poi-label-1', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 11,
        filter: ['all', ['==', ['get', 'rank'], 1], ['!=', ['get', 'cat'], 'place'], ['!', ['in', ['get', 'sub'], poiExclSub]]],
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 13, 'text-max-width': 9, 'text-padding': 2, 'symbol-sort-key': ['get', 'rank'] },
        paint: { 'text-color': '#3d362e', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.8 }
      },
      {
        id: 'poi-label-2', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 13,
        filter: ['all', ['==', ['get', 'rank'], 2], ['!=', ['get', 'cat'], 'place'], ['!=', ['get', 'cat'], 'natural'], ['!', ['in', ['get', 'sub'], poiExclSub]]],
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 12, 'text-max-width': 9, 'text-padding': 2, 'symbol-sort-key': ['get', 'rank'] },
        paint: { 'text-color': '#4a4238', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      {
        id: 'poi-label-3', type: 'symbol', source: 'merged', 'source-layer': 'poi',
        minzoom: 14.5,
        filter: ['all', ['==', ['get', 'rank'], 3], ['!=', ['get', 'cat'], 'place'], ['!', ['in', ['get', 'sub'], poiExclSub]]],
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 11, 'text-max-width': 8, 'text-padding': 2, 'symbol-sort-key': ['get', 'rank'] },
        paint: { 'text-color': '#5a5148', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.4 }
      }
    ]
  };
}

// ──────────────────────────────────────────
// 4. GeoJSON 資料轉換器
// ──────────────────────────────────────────
function buildCasesGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: CASES_LIST.filter(c => typeof c.lat === 'number' && typeof c.lon === 'number').map(c => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(c.lat, c.lon) },
      properties: { id: c.id, title: c.title || c.id, district: c.district || c.sectorName || '', difficulty: c.difficulty || '' }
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

const snappedStoreCache = new Map();
const snappedCaseCache = new Map();

function hasRenderedBuildingFootprints() {
  if (!map || !map.getLayer('building-footprint-hit')) return false;
  try {
    const hits = map.queryRenderedFeatures({ layers: ['building-footprint-hit'] });
    return hits && hits.length > 0;
  } catch (_) {
    return false;
  }
}

function snapPointOffBuildingRoof(lat, lon) {
  if (!isPointInsideBuildingFootprint(lat, lon, 8)) return null;
  // 先找最近人行道／路邊，再退回離建築外緣 ≥8px 的開闊街道（半徑 12m~58m）
  const radii = [0.00012, 0.00022, 0.00034, 0.00046, 0.00056];
  for (let pass = 0; pass < 2; pass++) {
    for (let rIdx = 0; rIdx < radii.length; rIdx++) {
      const r = radii[rIdx];
      for (let a = 0; a < 12; a++) {
        const ang = (a * Math.PI * 2) / 12;
        const cLat = lat + Math.sin(ang) * r;
        const cLon = lon + Math.cos(ang) * r * 1.1;
        const ok = pass === 0
          ? isPointOnSidewalk(cLat, cLon)
          : !isPointInsideBuildingFootprint(cLat, cLon, 8);
        if (ok) return { lat: cLat, lon: cLon };
      }
    }
  }
  return null;
}

function snapVisibleStoresOffRoof() {
  if (!map || map.getZoom() < 15.8 || !hasRenderedBuildingFootprints()) return;
  const bounds = map.getBounds();
  if (!bounds) return;
  let changed = false;
  for (let i = 0; i < STORES_LIST.length; i++) {
    const s = STORES_LIST[i];
    if (typeof s.lat !== 'number' || typeof s.lon !== 'number') continue;
    const key = s.id || s.name;
    if (snappedStoreCache.has(key)) continue;
    if (!bounds.contains([s.lon, s.lat])) continue;
    const nudged = snapPointOffBuildingRoof(s.lat, s.lon);
    if (nudged) {
      s.lat = nudged.lat;
      s.lon = nudged.lon;
      changed = true;
    }
    snappedStoreCache.set(key, true);
  }
  if (changed) {
    const src = map.getSource('stores-src');
    if (src) src.setData(buildStoresGeoJSON(selectedStoreBrand));
  }
}

function snapVisibleCasesOffRoof() {
  if (!map || map.getZoom() < 15.8 || !hasRenderedBuildingFootprints()) return;
  const bounds = map.getBounds();
  if (!bounds) return;
  let changed = false;
  for (let i = 0; i < CASES_LIST.length; i++) {
    const c = CASES_LIST[i];
    if (typeof c.lat !== 'number' || typeof c.lon !== 'number') continue;
    const key = c.id;
    if (snappedCaseCache.has(key)) continue;
    if (!bounds.contains([c.lon, c.lat])) continue;
    const nudged = snapPointOffBuildingRoof(c.lat, c.lon);
    if (nudged) {
      c.lat = nudged.lat;
      c.lon = nudged.lon;
      changed = true;
    }
    snappedCaseCache.set(key, true);
  }
  if (changed) {
    const src = map.getSource('cases-src');
    if (src) src.setData(buildCasesGeoJSON());
  }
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
      properties: { kind: 'photo', id: p.id, name: p.name, label: `📷 ${p.name}`, sector: p.sector || '', desc: p.desc || '', photo: p.photo || '', color: '#f59e0b' }
    });
  });
  SHUANGBEI_LEARNING_VENUES.forEach(v => {
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(v.lat, v.lon) },
      properties: { kind: 'venue', id: v.id, name: v.name, label: `${v.icon} ${v.name}`, sector: v.sector, addr: v.addr, toolName: v.toolName, task: v.task, color: '#06b6d4' }
    });
  });
  ACCESSIBLE_BUILDINGS.forEach(b => {
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(b.lat, b.lon) },
      properties: { kind: 'entrance', id: b.id, name: b.name, label: `${b.icon} ${b.name}`, buildingType: b.type, lat: b.lat, lon: b.lon, color: '#a855f7' }
    });
  });
  return { type: 'FeatureCollection', features };
}

function buildStops36GeoJSON() {
  return {
    type: 'FeatureCollection',
    features: MAP3D_STOPS.map(s => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: s.lngLat },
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
      properties: { id: s.id, name: s.name, desc: s.desc || '', color: s.col || '#38bdf8' }
    }))
  };
}

function buildLandmarkHeightsGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: MAJOR_LANDMARK_HEIGHTS.map(l => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(l.lat, l.lon) },
      properties: { name: l.name, height: l.height }
    }))
  };
}

// ──────────────────────────────────────────
// 5. 掛載遊戲 GeoJSON 圖層與點擊事件（絕不對 building-3d 綁 click）
// ──────────────────────────────────────────
function addAllGameGeoJSONLayers() {
  const transitData = buildTransitGeoJSON();
  const emptyFC = { type: 'FeatureCollection', features: [] };

  // 導航虛線（Nav Route Line）與我的 GPS 標記
  map.addSource('nav-route-src', { type: 'geojson', data: emptyFC });
  map.addLayer({
    id: 'nav-route-line',
    type: 'line',
    source: 'nav-route-src',
    filter: ['==', ['geometry-type'], 'LineString'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#06b6d4', 'line-width': 4.5, 'line-dasharray': [2, 2], 'line-opacity': 0.95 }
  });
  map.addLayer({
    id: 'nav-route-target',
    type: 'circle',
    source: 'nav-route-src',
    filter: ['==', ['geometry-type'], 'Point'],
    paint: { 'circle-radius': 10, 'circle-color': '#22d3ee', 'circle-opacity': 0.85, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 }
  });

  map.addSource('my-gps-src', { type: 'geojson', data: emptyFC });
  map.addLayer({
    id: 'my-gps-circle',
    type: 'circle',
    source: 'my-gps-src',
    paint: { 'circle-radius': 8, 'circle-color': '#3b82f6', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 }
  });

  // 大地標高度標籤（僅於總覽層級 Z11.5~16.5 顯示，街道近景自動隱藏避免浮在牆面或屋頂上！）
  map.addSource('landmark-heights-src', { type: 'geojson', data: buildLandmarkHeightsGeoJSON() });
  map.addLayer({
    id: 'landmark-height-label',
    type: 'symbol',
    source: 'landmark-heights-src',
    minzoom: 11.5,
    maxzoom: 16.5,
    layout: {
      visibility: 'visible',
      'text-field': ['concat', '🗼 ', ['get', 'name'], ' ', ['to-string', ['get', 'height']], 'm'],
      'text-size': 12.5,
      'text-anchor': 'bottom',
      'text-offset': [0, -0.4],
      'text-max-width': 11,
      'text-padding': 2
    },
    paint: { 'text-color': '#1e293b', 'text-halo-color': '#fef08a', 'text-halo-width': 2 }
  });

  // 四軌路線與車站（圓點置於 building-3d 下方，且街道近景 Z16.5+ 自動隱藏總覽大圓點與站名避免壓在台北車站屋頂上！）
  const beforeBldgTop = map.getLayer('building-3d') ? 'building-3d' : undefined;
  map.addSource('transit-lines-src', { type: 'geojson', data: transitData.lines });
  map.addSource('transit-stations-src', { type: 'geojson', data: transitData.stations });

  map.addLayer({
    id: 'transit-lines-casing', type: 'line', source: 'transit-lines-src',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': ['+', ['get', 'width'], 2.2], 'line-opacity': 0.78 }
  }, beforeBldgTop);
  map.addLayer({
    id: 'transit-lines', type: 'line', source: 'transit-lines-src',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-opacity': 0.92 }
  }, beforeBldgTop);
  map.addLayer({
    id: 'transit-stations-circle', type: 'circle', source: 'transit-stations-src', minzoom: 11, maxzoom: 16.5,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 16, 6.5],
      'circle-color': '#ffffff', 'circle-stroke-color': ['get', 'color'], 'circle-stroke-width': 2.2
    }
  }, beforeBldgTop);
  map.addLayer({
    id: 'transit-stations-label', type: 'symbol', source: 'transit-stations-src', minzoom: 13, maxzoom: 16.5,
    layout: { 'text-field': ['concat', ['get', 'code'], ' ', ['get', 'name']], 'text-size': 11, 'text-offset': [0, 1.15], 'text-anchor': 'top', 'text-optional': true, 'text-padding': 6, 'text-allow-overlap': false, 'symbol-sort-key': 2 },
    paint: { 'text-color': '#0f172a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 }
  });

  // 377 店家（強制貼地 pitch-alignment:'map' 且於街道層級自動排除／外推至路邊，絕不浮在建築屋頂上！）
  const beforeBldg = beforeBldgTop;
  map.addSource('stores-src', { type: 'geojson', data: buildStoresGeoJSON('all') });
  map.addLayer({
    id: 'stores-circle', type: 'symbol', source: 'stores-src', minzoom: 15.5,
    layout: {
      'icon-image': 'icon-store-3d',
      'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'map',
      'icon-size': ['interpolate', ['exponential', 2], ['zoom'], 15.5, 0.08, 18, 0.24, 20.6, 0.85],
      'icon-allow-overlap': false,
      'icon-padding': 6
    }
  }, beforeBldg);
  map.addLayer({
    id: 'stores-label', type: 'symbol', source: 'stores-src', minzoom: 17.8,
    layout: { 'text-field': ['get', 'name'], 'text-size': 10.5, 'text-offset': [0, 1.15], 'text-anchor': 'top', 'text-pitch-alignment': 'map', 'text-max-width': 7, 'text-padding': 16, 'text-allow-overlap': false, 'text-optional': true, 'symbol-sort-key': 25 },
    paint: { 'text-color': '#1e293b', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 }
  }, beforeBldg);

  // 5 照片點 + 4 學習場館 + 9 建築入口（預設 ON）
  map.addSource('special-src', { type: 'geojson', data: buildSpecialGeoJSON() });
  map.addLayer({
    id: 'special-circle', type: 'circle', source: 'special-src',
    paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5.5, 16, 8.5], 'circle-color': ['get', 'color'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 }
  });
  map.addLayer({
    id: 'special-label', type: 'symbol', source: 'special-src', minzoom: 14,
    layout: { 'text-field': ['get', 'label'], 'text-size': 11, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-max-width': 10, 'text-padding': 6, 'text-allow-overlap': false, 'text-optional': true, 'symbol-sort-key': 8 },
    paint: { 'text-color': '#312e81', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 }
  });

  // （已統一精簡：移除 6 層重複雕刻擠出層，改回單層 8 類彩色建築＋Cool Map 即時太陽側光，確保全開也不卡）

  // 繪製復古像素 RPG 小人（16×16 像素格放大至 64×64，支援 frame 0 站立／1 左擺手邁步／2 右擺手邁步）
  const drawPixelCharacterCanvas = (cfg, frame = 0) => {
    const scale = 4; // 16×16 -> 64×64
    const c = document.createElement('canvas');
    c.width = 16 * scale;
    c.height = 16 * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const O = '#2d2a38'; // 深色像素外框
    const S = cfg.skin || '#f6c7a8'; // 膚色
    const H = cfg.hair;
    const H2 = cfg.hairShade || cfg.hair;
    const J = cfg.jacket;
    const I = cfg.inner || '#e2e8f0';
    const P = cfg.pants || '#3b4252';
    const B = cfg.shoes || '#26232e';
    const K = cfg.hat || null;

    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    };

    // 頭部外框與頭髮
    px(4, 1, 8, 1, O);
    px(3, 2, 10, 6, O);
    px(4, 2, 8, 5, H);
    px(4, 2, 8, 2, H2);
    if (K) {
      px(3, 1, 10, 2, O);
      px(4, 1, 8, 2, K);
      px(3, 3, 10, 1, K);
    }
    if (cfg.style === 'long' || cfg.style === 'bob') {
      px(3, 5, 2, cfg.style === 'long' ? 6 : 3, O);
      px(11, 5, 2, cfg.style === 'long' ? 6 : 3, O);
      px(3, 5, 1, cfg.style === 'long' ? 5 : 2, H);
      px(12, 5, 1, cfg.style === 'long' ? 5 : 2, H);
    } else if (cfg.style === 'twintail') {
      px(2, 4, 2, 5, H);
      px(12, 4, 2, 5, H);
    } else if (cfg.style === 'spiky') {
      px(5, 0, 2, 1, H);
      px(9, 0, 2, 1, H);
    }

    // 臉部與像素小眼睛
    px(4, 5, 8, 4, S);
    px(4, 4, 2, 2, H);
    px(10, 4, 2, 1, H);
    px(5, 6, 1, 2, O);
    px(10, 6, 1, 2, O);
    px(4, 8, 8, 1, O);
    if (cfg.glasses) {
      px(4, 6, 3, 1, '#38bdf8');
      px(9, 6, 3, 1, '#38bdf8');
    }

    // 身體／外套＋內搭
    px(4, 9, 8, 4, O);
    px(4, 9, 8, 4, J);
    px(7, 9, 2, 4, I);
    if (cfg.plaid) {
      px(5, 10, 1, 1, '#ef4444');
      px(10, 10, 1, 1, '#ef4444');
      px(5, 12, 1, 1, '#ef4444');
      px(10, 12, 1, 1, '#ef4444');
    }

    // 雙手擺動動畫（frame 0 垂放 / frame 1 左手前擺上揚・右手後擺 / frame 2 右手前擺上揚・左手後擺）
    if (frame === 1) {
      px(2, 9, 2, 3, O); px(2, 9, 1, 2, J); px(2, 11, 1, 1, S); // 左手前擺
      px(12, 10, 2, 3, O); px(12, 10, 1, 2, J); px(13, 12, 1, 1, S); // 右手後擺
    } else if (frame === 2) {
      px(2, 10, 2, 3, O); px(2, 10, 1, 2, J); px(2, 12, 1, 1, S); // 左手後擺
      px(12, 9, 2, 3, O); px(13, 9, 1, 2, J); px(13, 11, 1, 1, S); // 右手前擺
    } else {
      px(3, 9, 1, 4, O); px(3, 10, 1, 2, S);
      px(12, 9, 1, 4, O); px(12, 10, 1, 2, S);
    }

    // 雙腳邁步動畫（配合擺手交替前後跨步）
    if (frame === 1) {
      px(4, 13, 3, 2, O); px(5, 13, 2, 2, P); px(4, 14, 3, 1, B); // 左腳微抬
      px(9, 13, 3, 3, O); px(9, 13, 2, 2, P); px(9, 15, 3, 1, B); // 右腳著地
    } else if (frame === 2) {
      px(4, 13, 3, 3, O); px(5, 13, 2, 2, P); px(4, 15, 3, 1, B); // 左腳著地
      px(9, 13, 3, 2, O); px(9, 13, 2, 2, P); px(9, 14, 3, 1, B); // 右腳微抬
    } else {
      px(4, 13, 8, 2, O);
      px(5, 13, 2, 2, P);
      px(9, 13, 2, 2, P);
      px(4, 15, 3, 1, B);
      px(9, 15, 3, 1, B);
    }

    return c;
  };

  // 繪製復古像素風小車／計程車／公車（20×14 像素放大至 80×56，比例剛好貼合馬路車道）
  const drawPixelVehicleCanvas = (kind) => {
    const scale = 3;
    const c = document.createElement('canvas');
    c.width = 24 * scale;
    c.height = 16 * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const O = '#1e293b';
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    };

    if (kind === 'bus') {
      // 台北像素低地板公車（白＋藍綠條紋）
      px(2, 3, 20, 10, O);
      px(3, 4, 18, 8, '#f8fafc');
      px(3, 5, 18, 3, '#38bdf8'); // 車窗
      px(8, 5, 1, 3, '#1e293b');
      px(14, 5, 1, 3, '#1e293b');
      px(3, 9, 18, 1, '#10b981'); // 綠條紋
      px(3, 10, 18, 2, '#0284c7'); // 藍下擺
      px(5, 12, 3, 2, O);
      px(16, 12, 3, 2, O);
      px(6, 12, 1, 1, '#cbd5e1');
      px(17, 12, 1, 1, '#cbd5e1');
    } else {
      const body = kind === 'taxi' ? '#facc15' : (kind === 'white' ? '#f1f5f9' : '#3b82f6');
      const roof = kind === 'taxi' ? '#fde047' : (kind === 'white' ? '#ffffff' : '#60a5fa');
      if (kind === 'taxi') {
        px(10, 2, 4, 2, O);
        px(11, 2, 2, 1, '#ffffff'); // TAXI 燈
      }
      px(6, 4, 12, 4, O);
      px(7, 5, 10, 3, roof);
      px(8, 5, 3, 2, '#334155'); // 前窗
      px(12, 5, 4, 2, '#334155'); // 後窗
      px(3, 7, 18, 5, O);
      px(4, 8, 16, 3, body);
      px(4, 9, 2, 1, '#fef08a'); // 頭燈
      px(18, 9, 2, 1, '#ef4444'); // 尾燈
      px(6, 11, 3, 2, O);
      px(15, 11, 3, 2, O);
      px(7, 11, 1, 1, '#cbd5e1');
      px(16, 11, 1, 1, '#cbd5e1');
    }
    return c;
  };

  // 12 位長相、髮型、服裝完全不同的像素 RPG 台北路人
  const PIXEL_NPC_PROFILES = [
    { hair: '#6b4c3b', hairShade: '#8b634b', jacket: '#3b4252', inner: '#e2e8f0', pants: '#475569', plaid: true, style: 'short' },
    { hair: '#1e293b', hairShade: '#334155', jacket: '#f472b6', inner: '#ffffff', pants: '#3b82f6', style: 'long' },
    { hair: '#451a03', hairShade: '#78350f', jacket: '#10b981', inner: '#fef08a', pants: '#334155', style: 'bob' },
    { hair: '#0f766e', hairShade: '#14b8a6', jacket: '#f59e0b', inner: '#ffffff', pants: '#1e3a8a', style: 'spiky' },
    { hair: '#b45309', hairShade: '#d97706', jacket: '#6366f1', inner: '#f8fafc', pants: '#1f2937', glasses: true, style: 'short' },
    { hair: '#7c2d12', hairShade: '#9a3412', jacket: '#ef4444', inner: '#fde68a', pants: '#4b5563', style: 'twintail' },
    { hair: '#334155', hairShade: '#475569', jacket: '#0ea5e9', inner: '#f1f5f9', pants: '#1e293b', hat: '#1e293b', style: 'short' },
    { hair: '#eab308', hairShade: '#facc15', jacket: '#ec4899', inner: '#ffffff', pants: '#334155', style: 'bob' },
    { hair: '#581c87', hairShade: '#7e22ce', jacket: '#14b8a6', inner: '#f8fafc', pants: '#312e81', style: 'long' },
    { hair: '#1f2937', hairShade: '#374151', jacket: '#d97706', inner: '#fef3c7', pants: '#3f3f46', glasses: true, style: 'short' },
    { hair: '#991b1b', hairShade: '#dc2626', jacket: '#2563eb', inner: '#ffffff', pants: '#1e293b', style: 'spiky' },
    { hair: '#94a3b8', hairShade: '#cbd5e1', jacket: '#4f46e5', inner: '#e0e7ff', pants: '#1f2937', style: 'bob' }
  ];

  PIXEL_NPC_PROFILES.forEach((prof, idx) => {
    [1, 2].forEach(f => {
      const id = `pixel-npc-${idx}-f${f}`;
      if (!map.hasImage(id)) {
        const c = drawPixelCharacterCanvas(prof, f);
        map.addImage(id, c.getContext('2d').getImageData(0, 0, c.width, c.height), { pixelRatio: 2 });
      }
    });
  });

  ['taxi', 'white', 'blue', 'bus'].forEach(kind => {
    const id = `pixel-veh-${kind}`;
    if (!map.hasImage(id)) {
      const c = drawPixelVehicleCanvas(kind);
      map.addImage(id, c.getContext('2d').getImageData(0, 0, c.width, c.height), { pixelRatio: 2 });
    }
  });

  // 註冊主角 3 格像素動畫（站立／左擺手邁步／右擺手邁步）供移動時即時切換擺手
  const heroCfg = {
    hair: '#5c4033', hairShade: '#7c5844', hat: '#1e293b',
    jacket: '#c2a67d', inner: '#1d4ed8', pants: '#334155', plaid: false, style: 'short'
  };
  window.__PIXEL_HERO_FRAMES__ = [
    drawPixelCharacterCanvas(heroCfg, 0).toDataURL('image/png'),
    drawPixelCharacterCanvas(heroCfg, 1).toDataURL('image/png'),
    drawPixelCharacterCanvas(heroCfg, 2).toDataURL('image/png')
  ];
  window.__PIXEL_HERO_DATA_URL__ = window.__PIXEL_HERO_FRAMES__[0];

  // 註冊 160×160 預留圖示（案件地標、超商、捷運出口、候車亭、郵筒、消防栓）
  const registerBadgeIcon = (id, bg, border, emoji) => {
    if (map.hasImage(id)) return;
    const size = 160;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 54, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, size / 2, size / 2 + 4);
    const imgData = ctx.getImageData(0, 0, size, size);
    map.addImage(id, imgData, { pixelRatio: 2 });
  };
  registerBadgeIcon('icon-case-pin-3d', '#dc2626', '#fef08a', '🔍');
  registerBadgeIcon('icon-store-3d', '#16a34a', '#ffffff', '🏪');
  registerBadgeIcon('icon-micro-exit', '#1d4ed8', '#ffffff', '🚇');
  registerBadgeIcon('icon-micro-shelter', '#0f766e', '#fef08a', '🚏');
  registerBadgeIcon('icon-micro-postbox', '#15803d', '#ef4444', '📮');
  registerBadgeIcon('icon-micro-hydrant', '#dc2626', '#ffffff', '🧯');

  const load3DSpriteIcon = (id, relUrl) => {
    const absUrl = new URL(relUrl, window.location.href).href;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        if (!map) return;
        const c = document.createElement('canvas');
        c.width = 160;
        c.height = 160;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 160, 160);
        const imgData = ctx.getImageData(0, 0, 160, 160);
        if (map.hasImage(id)) map.updateImage(id, imgData);
        else map.addImage(id, imgData, { pixelRatio: 2 });
        map.triggerRepaint();
      } catch (_) {}
    };
    img.src = absUrl;
  };
  load3DSpriteIcon('icon-case-pin-3d', 'assets/case-pin-3d.png');
  load3DSpriteIcon('icon-store-3d', 'assets/store-3d.png');
  load3DSpriteIcon('icon-micro-exit', 'assets/mrt-exit-3d.png');
  load3DSpriteIcon('icon-micro-shelter', 'assets/bus-shelter-3d.png');
  load3DSpriteIcon('icon-micro-postbox', 'assets/postbox-3d.png');
  load3DSpriteIcon('icon-micro-hydrant', 'assets/hydrant-3d.png');

  // 註冊 64×64 像素立體行道樹圖示（含地面陰影、樹幹、三層光影圓樹冠，告別平面綠貼紙）
  const registerPixelTreeSprite = () => {
    if (!map || map.hasImage('pixel-tree-3d')) return;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * 4, y * 4, w * 4, h * 4); };
    // 地面陰影
    px(4, 14, 8, 2, 'rgba(15,23,42,0.28)');
    // 樹幹（深棕外框＋亮木色）
    px(6, 10, 4, 5, '#4a2e1b');
    px(7, 10, 2, 5, '#7c4d2b');
    px(7, 11, 1, 3, '#9a653e');
    // 樹冠外框與深綠底層
    px(4, 2, 8, 9, '#1f4d28');
    px(3, 3, 10, 7, '#1f4d28');
    px(2, 5, 12, 4, '#1f4d28');
    // 中層翠綠
    px(4, 3, 8, 7, '#2f7a3d');
    px(3, 4, 10, 5, '#2f7a3d');
    // 亮部樹冠高光（受光面）
    px(4, 3, 6, 4, '#4aa356');
    px(5, 2, 5, 3, '#68bf6e');
    px(5, 3, 3, 2, '#8cd689');
    map.addImage('pixel-tree-3d', ctx.getImageData(0, 0, 64, 64), { pixelRatio: 2 });
  };
  registerPixelTreeSprite();

  // 50 宗案件（3D 紅金放大鏡立體地標，貼地防浮屋頂，預設 ON）
  map.addSource('cases-src', { type: 'geojson', data: buildCasesGeoJSON() });
  map.addLayer({
    id: 'cases-circle', type: 'symbol', source: 'cases-src',
    layout: {
      'icon-image': 'icon-case-pin-3d',
      'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'map',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 10, 0.32, 16, 0.56, 20.6, 0.85],
      'icon-allow-overlap': false,
      'icon-padding': 4
    }
  });
  map.addLayer({
    id: 'cases-label', type: 'symbol', source: 'cases-src', minzoom: 12,
    layout: { 'text-field': ['get', 'id'], 'text-size': 11, 'text-offset': [0, 0.35], 'text-anchor': 'top', 'text-pitch-alignment': 'map', 'text-padding': 8, 'text-allow-overlap': false, 'text-optional': true, 'symbol-sort-key': 1 },
    paint: { 'text-color': '#991b1b', 'text-halo-color': '#fef9c3', 'text-halo-width': 2 }
  });

  // 移植物件：原版虛擬台北地圖《街道微細節》（斑馬線、停止線、路口黃網格、導盲磚、捷運出口、公車候車亭、郵筒與消防栓，全 GPU WebGL GeoJSON）
  const microCrossings = [
    [[25.04654, 121.51662], [25.04628, 121.51660]], [[25.04650, 121.51738], [25.04624, 121.51736]],
    [[25.04622, 121.51676], [25.04620, 121.51724]], [[25.04664, 121.51595], [25.04638, 121.51589]],
    [[25.04635, 121.51598], [25.04631, 121.51618]], [[25.04692, 121.51492], [25.04668, 121.51488]],
    [[25.04670, 121.51480], [25.04666, 121.51525]], [[25.04480, 121.51670], [25.04480, 121.51740]],
    [[25.04550, 121.51670], [25.04550, 121.51740]], [[25.04670, 121.51320], [25.04670, 121.51420]],
    [[25.04600, 121.51320], [25.04600, 121.51420]], [[25.04680, 121.51860], [25.04680, 121.51950]],
    [[25.04610, 121.51860], [25.04610, 121.51950]], [[25.04230, 121.50800], [25.04230, 121.50890]],
    [[25.04250, 121.50660], [25.04250, 121.50710]], [[25.04350, 121.50650], [25.04350, 121.50710]]
  ];
  const microStopLines = [
    [[25.04640, 121.51648], [25.04627, 121.51647]], [[25.04652, 121.51752], [25.04638, 121.51751]],
    [[25.04614, 121.51680], [25.04613, 121.51720]], [[25.04668, 121.51585], [25.04642, 121.51578]],
    [[25.04652, 121.51638], [25.04626, 121.51632]], [[25.04230, 121.50780], [25.04270, 121.50780]]
  ];
  const microYellowBoxes = [
    [[25.0462, 121.5164], [25.0468, 121.5176]], [[25.0461, 121.5133], [25.0467, 121.5140]],
    [[25.0453, 121.5167], [25.0457, 121.5173]], [[25.0421, 121.5079], [25.0427, 121.5088]]
  ];
  const microTactiles = [
    [[25.0468, 121.5172], [25.0432, 121.5172]], [[25.0468, 121.5168], [25.0432, 121.5168]],
    [[25.0461, 121.5125], [25.0461, 121.5195]], [[25.0427, 121.5042], [25.0427, 121.5082]]
  ];
  const microFurniture = MICRO_FURNITURE_LIST;

  // 台北真實公車專用道走廊（紅磚色專用道鋪面＋公車專用道標字，覆蓋忠孝西路、中華路、民權東西路、南京東西路、信義路、仁愛路、羅斯福路、松江路、敦化南北路）
  const taipeiBusLanes = [
    { name: '忠孝西路公車專用道', coords: [[121.5112, 25.0468], [121.5170, 25.0465], [121.5228, 25.0462]] },
    { name: '中華路一段公車專用道', coords: [[121.5085, 25.0390], [121.5085, 25.0435], [121.5095, 25.0472]] },
    { name: '民權西路／東路公車專用道', coords: [[121.5115, 25.0629], [121.5225, 25.0629], [121.5335, 25.0628], [121.5445, 25.0625]] },
    { name: '南京西路／東路公車專用道', coords: [[121.5180, 25.0522], [121.5330, 25.0521], [121.5440, 25.0520], [121.5640, 25.0518]] },
    { name: '仁愛路公車專用道', coords: [[121.5185, 25.0385], [121.5335, 25.0380], [121.5490, 25.0376], [121.5640, 25.0375]] },
    { name: '信義路公車專用道', coords: [[121.5185, 25.0338], [121.5335, 25.0334], [121.5490, 25.0331], [121.5640, 25.0329]] },
    { name: '羅斯福路公車專用道', coords: [[121.5178, 25.0320], [121.5255, 25.0220], [121.5345, 25.0135], [121.5405, 25.0020]] },
    { name: '松江路公車專用道', coords: [[121.5330, 25.0450], [121.5331, 25.0560], [121.5332, 25.0675]] },
    { name: '敦化南北路公車專用道', coords: [[121.5490, 25.0260], [121.5490, 25.0420], [121.5490, 25.0580]] }
  ];
  map.addSource('bus-dedicated-lane-src', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: taipeiBusLanes.map(l => ({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: l.coords },
        properties: { name: l.name }
      }))
    }
  });
  map.addLayer({
    id: 'bus-dedicated-lane',
    type: 'line',
    source: 'bus-dedicated-lane-src',
    minzoom: 15.5,
    layout: { 'line-cap': 'butt', 'line-join': 'round' },
    paint: {
      'line-color': '#b91c1c',
      'line-opacity': 0.62,
      // 真實台北公車專用道寬約 3.5m（Z20.6 ≈ 78px）
      'line-width': ['interpolate', ['exponential', 2], ['zoom'], 15.5, 2.3, 18, 13, 20.6, 78]
    }
  }, map.getLayer('building-3d') ? 'building-3d' : undefined);
  map.addLayer({
    id: 'bus-dedicated-lane-label',
    type: 'symbol',
    source: 'bus-dedicated-lane-src',
    minzoom: 17.5,
    layout: {
      'symbol-placement': 'line',
      'text-field': '🚌 公車專用道',
      'text-size': 10.5,
      'symbol-spacing': 320
    },
    paint: { 'text-color': '#fef08a', 'text-halo-color': '#7f1d1d', 'text-halo-width': 1.5 }
  });

  map.addSource('street-micro-crossings-src', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: microCrossings.map(seg => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: [toLngLat(seg[0][0], seg[0][1]), toLngLat(seg[1][0], seg[1][1])] }, properties: {} })) }
  });
  map.addLayer({
    id: 'street-micro-crossings', type: 'line', source: 'street-micro-crossings-src', minzoom: 16,
    paint: {
      'line-color': '#ffffff',
      'line-opacity': 0.96,
      'line-dasharray': [0.55, 0.45],
      'line-width': ['interpolate', ['exponential', 2], ['zoom'], 16, 4, 18.5, 11, 20.6, 22]
    }
  }, map.getLayer('building-3d') ? 'building-3d' : undefined);

  map.addSource('street-micro-stoplines-src', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: microStopLines.map(seg => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: [toLngLat(seg[0][0], seg[0][1]), toLngLat(seg[1][0], seg[1][1])] }, properties: {} })) }
  });
  map.addLayer({
    id: 'street-micro-stoplines', type: 'line', source: 'street-micro-stoplines-src', minzoom: 16.8,
    paint: { 'line-color': '#ffffff', 'line-opacity': 0.9, 'line-width': ['interpolate', ['linear'], ['zoom'], 16.8, 2, 20.6, 5] }
  }, map.getLayer('building-3d') ? 'building-3d' : undefined);

  map.addSource('street-micro-yellowbox-src', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: microYellowBoxes.map(b => ({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [[[b[0][1], b[0][0]], [b[1][1], b[0][0]], [b[1][1], b[1][0]], [b[0][1], b[1][0]], [b[0][1], b[0][0]]]]
        },
        properties: {}
      }))
    }
  });
  map.addLayer({
    id: 'street-micro-yellowbox', type: 'line', source: 'street-micro-yellowbox-src', minzoom: 16.5,
    paint: { 'line-color': '#facc15', 'line-opacity': 0.85, 'line-width': 2.5, 'line-dasharray': [2, 2] }
  }, map.getLayer('building-3d') ? 'building-3d' : undefined);

  map.addSource('street-micro-tactile-src', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: microTactiles.map(seg => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: [toLngLat(seg[0][0], seg[0][1]), toLngLat(seg[1][0], seg[1][1])] }, properties: {} })) }
  });
  map.addLayer({
    id: 'street-micro-tactile', type: 'line', source: 'street-micro-tactile-src', minzoom: 17.5,
    paint: { 'line-color': '#eab308', 'line-opacity': 0.78, 'line-dasharray': [1, 1], 'line-width': ['interpolate', ['linear'], ['zoom'], 17.5, 1.5, 20.6, 4] }
  }, map.getLayer('building-3d') ? 'building-3d' : undefined);

  map.addSource('street-micro-furniture-src', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: microFurniture.map(f => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: toLngLat(f.lat, f.lon) },
        properties: { icon: f.icon, label: f.label }
      }))
    }
  });
  // 街景設施（捷運出口 Z1~M6、候車亭、郵筒、消防栓）提高出口標籤優先權，讓台北車站周邊清楚顯示出口編號
  map.addLayer({
    id: 'street-micro-furniture', type: 'symbol', source: 'street-micro-furniture-src', minzoom: 15.8,
    layout: {
      'icon-image': ['get', 'icon'],
      'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'map',
      // 依真實高度等比縮放（top-level zoom interpolate）：消防栓 0.85m、郵筒 1.35m、候車亭 3.0m、捷運出口 4.2m
      'icon-size': [
        'interpolate', ['exponential', 2], ['zoom'],
        15.8, ['match', ['get', 'icon'], 'icon-micro-hydrant', 0.02, 'icon-micro-postbox', 0.03, 'icon-micro-shelter', 0.05, 'icon-micro-exit', 0.08, 0.04],
        18.5, ['match', ['get', 'icon'], 'icon-micro-hydrant', 0.06, 'icon-micro-postbox', 0.09, 'icon-micro-shelter', 0.19, 'icon-micro-exit', 0.28, 0.12],
        20.6, ['match', ['get', 'icon'], 'icon-micro-hydrant', 0.24, 'icon-micro-postbox', 0.38, 'icon-micro-shelter', 0.78, 'icon-micro-exit', 1.15, 0.50]
      ],
      'icon-allow-overlap': false,
      'icon-padding': 2,
      'text-field': ['get', 'label'],
      'text-size': 11,
      'text-offset': [0, 0.35],
      'text-anchor': 'top',
      'text-pitch-alignment': 'map',
      'text-optional': false,
      'text-padding': 4,
      'symbol-sort-key': 2
    },
    paint: { 'text-color': '#1e3a8a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 }
  }, beforeBldg);

  // 模擬路人（瀏覽模式 Z16.5+ 與遊戲模式 Z20.6 皆清楚可辨識，走人行道／路邊）與車輛（小黃／轎車／公車，走柏油車道）
  map.addSource('sim-npcs-src', { type: 'geojson', data: emptyFC });
  map.addSource('sim-vehicles-src', { type: 'geojson', data: emptyFC });
  map.addLayer({
    id: 'sim-npcs-icon', type: 'symbol', source: 'sim-npcs-src',
    layout: {
      visibility: layerVisibility.simCrowd ? 'visible' : 'none',
      'icon-image': ['get', 'iconId'],
      'icon-anchor': 'bottom',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 15.5, 0.55, 17.5, 0.85, 20.6, 1.18],
      'icon-allow-overlap': false,
      'icon-padding': 4
    }
  }, beforeBldg);
  map.addLayer({
    id: 'sim-vehicles-icon', type: 'symbol', source: 'sim-vehicles-src',
    layout: {
      visibility: layerVisibility.simCrowd ? 'visible' : 'none',
      'icon-image': ['get', 'iconId'],
      'icon-anchor': 'bottom',
      'icon-size': [
        'interpolate', ['linear'], ['zoom'],
        15.5, ['match', ['get', 'iconId'], 'pixel-veh-bus', 0.85, 0.65],
        17.5, ['match', ['get', 'iconId'], 'pixel-veh-bus', 1.35, 1.0],
        20.6, ['match', ['get', 'iconId'], 'pixel-veh-bus', 2.45, 1.65]
      ],
      'icon-allow-overlap': false,
      'icon-padding': 6
    }
  }, beforeBldg);

  // 36 走訪紅點（預設 OFF）
  map.addSource('stops36-src', { type: 'geojson', data: buildStops36GeoJSON() });
  map.addLayer({
    id: 'stops36-circle', type: 'circle', source: 'stops36-src',
    layout: { visibility: 'none' },
    paint: { 'circle-radius': 10, 'circle-color': '#dc2626', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 }
  });
  map.addLayer({
    id: 'stops36-label', type: 'symbol', source: 'stops36-src',
    layout: { visibility: 'none', 'text-field': ['get', 'label'], 'text-size': 10.5, 'text-allow-overlap': true },
    paint: { 'text-color': '#ffffff' }
  });

  // 41 行政區（預設 OFF）
  map.addSource('sectors-src', { type: 'geojson', data: buildSectorsGeoJSON() });
  map.addLayer({
    id: 'sectors-circle', type: 'circle', source: 'sectors-src',
    layout: { visibility: 'none' },
    paint: { 'circle-radius': 8, 'circle-color': '#0284c7', 'circle-opacity': 0.85, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 }
  });
  map.addLayer({
    id: 'sectors-label', type: 'symbol', source: 'sectors-src',
    layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top' },
    paint: { 'text-color': '#0c4a6e', 'text-halo-color': '#ffffff', 'text-halo-width': 2 }
  });

  // 即時公車（真實約 10m 公車比例，隨縮放指數縮放）與列車（預設 OFF）
  map.addSource('live-buses-src', { type: 'geojson', data: emptyFC });
  map.addSource('live-rail-src', { type: 'geojson', data: emptyFC });
  map.addLayer({
    id: 'live-buses-circle', type: 'symbol', source: 'live-buses-src',
    layout: {
      visibility: 'none',
      'icon-image': 'pixel-veh-bus',
      'icon-anchor': 'bottom',
      'icon-size': ['interpolate', ['exponential', 2], ['zoom'], 12, 0.25, 16, 0.45, 18, 0.72, 20.6, 2.45],
      'icon-allow-overlap': true
    }
  });
  map.addLayer({
    id: 'live-buses-label', type: 'symbol', source: 'live-buses-src', minzoom: 15.5,
    layout: { visibility: 'none', 'text-field': ['get', 'routeName'], 'text-size': 10, 'text-offset': [0, -1.1], 'text-anchor': 'bottom', 'text-optional': true },
    paint: { 'text-color': '#064e3b', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 }
  });
  map.addLayer({
    id: 'live-rail-circle', type: 'circle', source: 'live-rail-src',
    layout: { visibility: 'none' },
    paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 5, 16, 8], 'circle-color': ['get', 'color'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 }
  });
  map.addLayer({
    id: 'live-rail-label', type: 'symbol', source: 'live-rail-src', minzoom: 13.5,
    layout: { visibility: 'none', 'text-field': ['get', 'trainNo'], 'text-size': 10.5, 'text-offset': [0, -1.2], 'text-anchor': 'bottom', 'text-optional': true },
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
  const clickableLayers = [
    'cases-circle', 'cases-label',
    'stores-circle', 'stores-label',
    'special-circle', 'special-label',
    'stops36-circle', 'stops36-label',
    'transit-stations-circle', 'transit-stations-label',
    'sectors-circle', 'sectors-label',
    'live-buses-circle', 'live-rail-circle'
  ];
  clickableLayers.forEach(id => {
    map.on('mouseenter', id, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', id, () => { map.getCanvas().style.cursor = ''; });
  });

  // 50 案件
  const onCaseClick = (e) => {
    const feat = e.features && e.features[0];
    if (feat) openCaseBriefModal(feat.properties.id);
  };
  map.on('click', 'cases-circle', onCaseClick);
  map.on('click', 'cases-label', onCaseClick);

  // 377 店家（提供設為導航或現場購買）
  const onStoreClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    const coords = feat.geometry.coordinates;
    const dist = calcDistanceMeters(playerState.lat, playerState.lon, coords[1], coords[0]);
    const storeObj = STORES_LIST.find(s => (s.id || s.name) === p.id) || { id: p.id, name: p.name, lat: coords[1], lon: coords[0], supply: p.supply, addr: p.addr };
    const actionBtn = dist < 45
      ? `<button type="button" class="popup-action-btn" onclick="openStoreShopById('${escapeHtml(p.id)}')">🏪 進入現場購買</button>`
      : `<button type="button" class="popup-action-btn" onclick="setNavTarget('${escapeHtml(p.name)}', ${coords[1]}, ${coords[0]}, 'store', '${escapeHtml(p.id)}')">🧭 設為導航目標</button>`;
    showPopup(coords, `
      <div class="popup-title">🏪 ${escapeHtml(p.name)}</div>
      <div class="popup-meta"><b>品牌：</b>${escapeHtml(p.brandLabel)}${p.category ? ' · ' + escapeHtml(p.category) : ''}</div>
      ${p.addr ? `<div class="popup-meta"><b>地址：</b>${escapeHtml(p.addr)}</div>` : ''}
      ${p.supply ? `<div class="popup-meta"><b>補給品：</b>${escapeHtml(p.supply)}</div>` : ''}
      <div class="popup-meta"><b>距離調查員：</b>約 ${dist.toLocaleString()} 公尺</div>
      ${actionBtn}
    `);
    if (dist < 45) currentNearbyStore = storeObj;
  };
  map.on('click', 'stores-circle', onStoreClick);
  map.on('click', 'stores-label', onStoreClick);

  // 照片點／學習場館／建築入口
  const onSpecialClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    const coords = feat.geometry.coordinates;
    if (p.kind === 'photo') {
      const photoHtml = p.photo
        ? `<img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" style="width:100%;border-radius:6px;margin-top:6px;">`
        : `<div class="popup-badge sim">📷 照片拍攝中（實地走訪補圖）</div>`;
      showPopup(coords, `<div class="popup-title">📷 ${escapeHtml(p.name)}</div><div class="popup-meta">${escapeHtml(p.sector)}</div><div class="popup-meta">${escapeHtml(p.desc)}</div>${photoHtml}`);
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
      showPopup(coords, `
        <div class="popup-title">${escapeHtml(p.label)}</div>
        <div class="popup-meta"><b>距離大門：</b>約 ${dist.toLocaleString()} 公尺</div>
        <div class="popup-badge ${dist <= 25 ? 'live' : 'sim'}">${dist <= 25 ? '✅ 已抵達大門範圍（≤25m）' : '🚶 請步行至大門 25m 內'}</div>
      `);
    }
  };
  map.on('click', 'special-circle', onSpecialClick);
  map.on('click', 'special-label', onSpecialClick);

  // 36 紅點
  const onStop36Click = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    showPopup(feat.geometry.coordinates, `<div class="popup-title">📍 ${escapeHtml(p.label)} ${escapeHtml(p.name)}</div><div class="popup-meta">實地走訪路線站點</div>`);
  };
  map.on('click', 'stops36-circle', onStop36Click);
  map.on('click', 'stops36-label', onStop36Click);

  // 車站
  const onStationClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    showPopup(feat.geometry.coordinates, `<div class="popup-title">🚉 ${escapeHtml(p.code)} ${escapeHtml(p.name)}</div><div class="popup-meta">${escapeHtml(p.system)} · ${escapeHtml(p.lineName)}</div>`);
  };
  map.on('click', 'transit-stations-circle', onStationClick);
  map.on('click', 'transit-stations-label', onStationClick);

  // 行政區
  const onSectorClick = (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    showPopup(feat.geometry.coordinates, `<div class="popup-title">🗺️ ${escapeHtml(p.name)}</div><div class="popup-meta">${escapeHtml(p.desc)}</div>`);
  };
  map.on('click', 'sectors-circle', onSectorClick);
  map.on('click', 'sectors-label', onSectorClick);

  // 即時公車與列車
  map.on('click', 'live-buses-circle', (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    const isStale = Boolean(p.stale);
    showPopup(feat.geometry.coordinates, `
      <div class="popup-title">🚌 ${escapeHtml(p.routeName)} 路公車</div>
      <div class="popup-meta"><b>車牌：</b>${escapeHtml(p.plate)}</div>
      <div class="popup-meta"><b>時速：</b>${Math.round(Number(p.speed) || 0)} km/h</div>
      <div class="popup-badge ${isStale ? 'stale' : (p.mode === 'live' ? 'live' : 'sim')}">${isStale ? '🔴 資料過期' : (p.mode === 'live' ? '🟢 官方即時 GPS' : '🟡 離線班距推算')}</div>
    `);
  });

  map.on('click', 'live-rail-circle', (e) => {
    const feat = e.features && e.features[0];
    if (!feat) return;
    const p = feat.properties;
    const isStale = Boolean(p.stale);
    showPopup(feat.geometry.coordinates, `
      <div class="popup-title">🚄 ${escapeHtml(p.system)} ${escapeHtml(p.trainNo)}</div>
      <div class="popup-meta"><b>路線：</b>${escapeHtml(p.lineName)}</div>
      <div class="popup-meta"><b>巡航時速：</b>${Math.round(Number(p.speed) || 0)} km/h</div>
      <div class="popup-badge ${isStale ? 'stale' : 'sim'}">${isStale ? '🔴 推算過期' : '🟡 班距／時刻表推算'}</div>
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
  landmarkHeights: ['landmark-height-label'],
  streetMicro: [
    'bus-dedicated-lane', 'bus-dedicated-lane-label',
    'street-micro-crossings', 'street-micro-stoplines', 'street-micro-yellowbox',
    'street-micro-tactile', 'street-micro-furniture'
  ],
  simCrowd: ['sim-npcs-icon', 'sim-vehicles-icon'],
  stops36: ['stops36-circle', 'stops36-label'],
  sectors: ['sectors-circle', 'sectors-label'],
  liveTransit: ['live-buses-circle', 'live-buses-label', 'live-rail-circle', 'live-rail-label'],
  // 2026-12-17 都加版 PMTiles 圖層
  boundary: ['boundary'],
  placeLabels: ['place-label-1', 'place-label-2', 'place-label-3'],
  railLines: ['rail-casing', 'rail-line', 'rail-label'],
  highwayRef: ['highway-ref-label'],
  waterwayLabels: ['waterway-label-river', 'waterway-label-stream'],
  peakLabels: ['peak-label'],
  trees3d: ['tree-3d'],
  busStops: ['bus-stop-dot', 'bus-stop-label'],
  shops: ['shop-dot', 'shop-label-2', 'shop-label-3'],
  bikeLane: ['bike-lane'],
  youbike: ['youbike-dot', 'youbike-label'],
  parking: ['parking-dot', 'parking-label'],
  toilet: ['toilet-label'],
  streetLamps: ['street-lamp-glow', 'street-lamp-dot'],
  iconSchool: ['icon-label-school'],
  iconTemple: ['icon-label-temple'],
  iconHospital: ['icon-label-hospital'],
  buildingLine: ['building-line'],
  poiLabels: ['poi-label-1', 'poi-label-2', 'poi-label-3']
};

function setLayerGroupVisible(groupKey, visible) {
  layerVisibility[groupKey] = Boolean(visible);
  const ids = LAYER_GROUPS[groupKey] || [];
  if (map) {
    ids.forEach(id => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    });
    // 關閉「377 連鎖門市」時，徹底隱藏門市點與文字、清除開啟中的門市 Popup，並同步過濾 PMTiles shop 層內的便利商店／連鎖咖啡避免殘留「7-Eleven」
    if (groupKey === 'stores') {
      const notChainStore = ['all',
        ['!=', ['get', 'cat'], 'convenience'],
        ['!', ['in', ['get', 'name'], ['literal', ['7-Eleven', '7-ELEVEN', '統一超商', '全家', '全家便利商店', 'FamilyMart', '萊爾富', 'OK超商', '星巴克', 'Starbucks']]]]
      ];
      if (map.getLayer('shop-dot')) {
        map.setFilter('shop-dot', visible
          ? ['==', ['get', 'rank'], 1]
          : ['all', ['==', ['get', 'rank'], 1], notChainStore]);
      }
      if (map.getLayer('shop-label-2')) {
        map.setFilter('shop-label-2', visible
          ? ['all', ['<=', ['get', 'rank'], 2], ['!=', ['get', 'cat'], 'convenience']]
          : ['all', ['<=', ['get', 'rank'], 2], notChainStore]);
      }
      if (map.getLayer('shop-label-3')) {
        map.setFilter('shop-label-3', visible
          ? ['any', ['==', ['get', 'rank'], 3], ['==', ['get', 'cat'], 'convenience']]
          : ['all', ['==', ['get', 'rank'], 3], notChainStore]);
      }
      if (!visible) {
        if (activePopup) {
          activePopup.remove();
          activePopup = null;
        }
      } else {
        snapVisibleStoresOffRoof();
      }
      map.triggerRepaint();
    }
  }
  if (groupKey === 'cases' && miniMap && miniMap.getLayer('mini-cases-dot')) {
    miniMap.setLayoutProperty('mini-cases-dot', 'visibility', visible ? 'visible' : 'none');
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
    if (visible) startLiveTransit();
    else stopLiveTransit();
  }
  if (groupKey === 'simCrowd') {
    if (visible) startSimCrowd();
    else stopSimCrowd();
  }
}

// ──────────────────────────────────────────
// 7. 地形起伏、日夜切換與輕量下雨特效
// ──────────────────────────────────────────
function toggleTerrain(forceState) {
  if (!map || !map.isStyleLoaded()) return;
  isTerrainEnabled = typeof forceState === 'boolean' ? forceState : !isTerrainEnabled;
  try {
    if (isTerrainEnabled) {
      map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 });
    } else {
      map.setTerrain(null);
    }
  } catch (e) {
    isTerrainEnabled = false;
  }
  const btn = document.getElementById('btnToggleTerrain');
  const tag = document.getElementById('terrainStateTag');
  const hudRow = document.getElementById('hudTerrainRow');
  if (btn) btn.classList.toggle('active', isTerrainEnabled);
  if (tag) tag.textContent = isTerrainEnabled ? 'ON' : 'OFF';
  if (hudRow) hudRow.hidden = !isTerrainEnabled;
  showToast(isTerrainEnabled ? '⛰️ 已開啟真實 3D 地形起伏（AWS Terrarium DEM）' : '⛰️ 已關閉 3D 地形起伏');
}

function resolveDayNightPhase(mode) {
  if (mode !== 'auto') return mode;
  const h = new Date().getHours();
  if (h >= 6 && h < 17) return 'day';
  if (h >= 17 && h < 19) return 'dusk';
  return 'night';
}

function applyDayNightTheme(mode) {
  currentDayNightMode = mode || 'auto';
  if (!map) return;
  const phase = resolveDayNightPhase(currentDayNightMode);

  const presets = {
    day: {
      bg: '#f2efe9', park: '#a9cba0', water: '#a3c6e8',
      roadMajor: '#b3aa97', roadSec: '#c6bfae', roadMinor: '#d8d2c4',
      bldgOpacity: 1.0, lightColor: '#ffffff', intensity: 0.45,
      lampOpacity: 0.45, lampRadius: 3.2, glowOpacity: 0.14, glowRadius: 7
    },
    dusk: {
      bg: '#dfd0bc', park: '#86a77e', water: '#7ea2c9',
      roadMajor: '#9a8c78', roadSec: '#b0a38f', roadMinor: '#c5b9a6',
      bldgOpacity: 1.0, lightColor: '#ffbe76', intensity: 0.52,
      lampOpacity: 0.8, lampRadius: 4.5, glowOpacity: 0.28, glowRadius: 10
    },
    night: {
      bg: '#0b1220', park: '#183024', water: '#102847',
      roadMajor: '#334155', roadSec: '#243145', roadMinor: '#1b2638',
      bldgOpacity: 0.98, lightColor: '#3b82f6', intensity: 0.28,
      lampOpacity: 1.0, lampRadius: 5.2, glowOpacity: 0.45, glowRadius: 13
    }
  };
  const cfg = presets[phase] || presets.day;

  const setP = (m, layerId, prop, val) => {
    if (m && m.getLayer(layerId)) {
      try { m.setPaintProperty(layerId, prop, val); } catch (_) {}
    }
  };

  setP(map, 'background', 'background-color', cfg.bg);
  setP(map, 'park', 'fill-color', cfg.park);
  setP(map, 'park-overview', 'fill-color', cfg.park);
  setP(map, 'water', 'fill-color', cfg.water);
  const asphaltMajor = phase === 'night' ? '#1e293b' : (phase === 'dusk' ? '#3b4454' : '#475569');
  const asphaltSec = phase === 'night' ? '#243145' : (phase === 'dusk' ? '#475569' : '#525f73');
  const asphaltMinor = phase === 'night' ? '#1b2638' : (phase === 'dusk' ? '#525f73' : '#64748b');
  setP(map, 'road-sidewalk', 'line-color', phase === 'night' ? '#334155' : (phase === 'dusk' ? '#c8bfb0' : '#ddd6c7'));
  setP(map, 'road', 'line-color', [
    'interpolate', ['linear'], ['zoom'],
    15.5, ['match', ['get', 'class'], 'major', cfg.roadMajor, 'secondary', cfg.roadSec, cfg.roadMinor],
    17.2, ['match', ['get', 'class'], 'major', asphaltMajor, 'secondary', asphaltSec, asphaltMinor]
  ]);
  setP(map, 'building-3d', 'fill-extrusion-opacity', cfg.bldgOpacity);
  // Cool Map 吸血鬼地圖風格：依太陽時間計算即時立體太陽方位與側光陰影感（零額外幾何耗能）
  const sunSlider = document.getElementById('sunHourSlider');
  const hour = sunSlider ? Number(sunSlider.value) : (phase === 'night' ? 20 : (phase === 'dusk' ? 17 : 14));
  const azimuth = Math.round(95 + ((Math.max(6, Math.min(22, hour)) - 6) / 16) * 190); // 東→南→西太陽軌跡
  const polar = phase === 'night' ? 35 : Math.round(25 + Math.abs(hour - 12.5) * 7.5);
  if (typeof map.setLight === 'function') {
    try { map.setLight({ anchor: 'map', position: [1.5, azimuth, Math.min(78, polar)], color: cfg.lightColor, intensity: phase === 'night' ? 0.32 : 0.65 }); } catch (_) {}
  }

  if (miniMap && miniMapReady) {
    setP(miniMap, 'mini-background', 'background-color', cfg.bg);
    setP(miniMap, 'mini-park', 'fill-color', cfg.park);
    setP(miniMap, 'mini-water', 'fill-color', cfg.water);
    setP(miniMap, 'mini-road', 'line-color', ['match', ['get', 'class'], 'major', cfg.roadMajor, 'secondary', cfg.roadSec, cfg.roadMinor]);
    if (typeof miniMap.setLight === 'function') {
      try { miniMap.setLight({ anchor: 'viewport', color: cfg.lightColor, intensity: cfg.intensity }); } catch (_) {}
    }
  }

  setP(map, 'street-lamp-dot', 'circle-opacity', cfg.lampOpacity);
  setP(map, 'street-lamp-dot', 'circle-radius', cfg.lampRadius);
  setP(map, 'street-lamp-glow', 'circle-opacity', cfg.glowOpacity);
  setP(map, 'street-lamp-glow', 'circle-radius', cfg.glowRadius);

  // 夜間模式同步路名與地名標籤為「亮色字＋深藍光暈」，徹底消除黑夜白斜條反差問題！
  const isNight = phase === 'night';
  const roadLabelColor = isNight ? '#e2e8f0' : '#3f3a32';
  const roadLabelHalo = isNight ? '#0f172a' : '#f7f4ec';
  ['road-label-major', 'road-label-secondary', 'road-label-minor', 'rail-label'].forEach(lid => {
    setP(map, lid, 'text-color', roadLabelColor);
    setP(map, lid, 'text-halo-color', roadLabelHalo);
  });
  ['place-label-1', 'place-label-2', 'place-label-3'].forEach(lid => {
    setP(map, lid, 'text-color', isNight ? '#f8fafc' : '#2d261f');
    setP(map, lid, 'text-halo-color', isNight ? '#0f172a' : '#f7f4ec');
  });
  ['waterway-label-river', 'waterway-label-stream'].forEach(lid => {
    setP(map, lid, 'text-color', isNight ? '#7dd3fc' : '#2f6f9f');
    setP(map, lid, 'text-halo-color', isNight ? '#0f172a' : '#eef5fb');
  });
  setP(map, 'street-micro-furniture', 'text-color', isNight ? '#93c5fd' : '#1e3a8a');
  setP(map, 'street-micro-furniture', 'text-halo-color', isNight ? '#0f172a' : '#ffffff');

  if (phase === 'night' && !layerVisibility.streetLamps) {
    setLayerGroupVisible('streetLamps', true);
  }
}

function toggleRainEffect(forceState) {
  isRainEnabled = typeof forceState === 'boolean' ? forceState : !isRainEnabled;
  const canvas = document.getElementById('rainCanvas');
  const btn = document.getElementById('btnToggleRain');
  const tag = document.getElementById('rainStateTag');
  if (btn) btn.classList.toggle('active', isRainEnabled);
  if (tag) tag.textContent = isRainEnabled ? 'ON' : 'OFF';

  if (!canvas) return;
  if (!isRainEnabled) {
    canvas.hidden = true;
    if (rainState.rafId) {
      cancelAnimationFrame(rainState.rafId);
      rainState.rafId = null;
    }
    return;
  }

  canvas.hidden = false;
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  const MAX_DROPS = 120; // 嚴守效能紅線：雨滴上限 120
  rainState.drops = Array.from({ length: MAX_DROPS }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    len: 10 + Math.random() * 12,
    vy: 11 + Math.random() * 7,
    vx: -1.8
  }));

  const ctx = canvas.getContext('2d');
  const drawRain = (ts) => {
    if (!isRainEnabled) return;
    rainState.rafId = requestAnimationFrame(drawRain);
    if (ts - rainState.lastDrawMs < 33) return; // 30fps 節流
    rainState.lastDrawMs = ts;

    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) resize();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < rainState.drops.length; i++) {
      const d = rainState.drops[i];
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.vx, d.y + d.len);
      d.x += d.vx;
      d.y += d.vy;
      if (d.y > canvas.height) {
        d.y = -d.len;
        d.x = Math.random() * (canvas.width + 60);
      }
    }
    ctx.stroke();
  };
  rainState.rafId = requestAnimationFrame(drawRain);
}

// ──────────────────────────────────────────
// 8. 整合搜尋框與我的位置 GPS（遊戲模式絕不瞬移玩家！）
// ──────────────────────────────────────────
const MICRO_FURNITURE_LIST = [
  // 捷運與地下街出口（精準對齊忠孝西路一段南北側人行道緣，絕不落在建築屋頂上！）
  { icon: 'icon-micro-exit', label: 'Z1 出口', searchName: '台北車站 Z1 出口', lat: 25.04642, lon: 121.51660 },
  { icon: 'icon-micro-exit', label: 'Z2 出口', searchName: '台北車站 Z2 出口', lat: 25.04642, lon: 121.51615 },
  { icon: 'icon-micro-exit', label: 'Z4 出口', searchName: '台北車站 Z4 出口', lat: 25.04640, lon: 121.51695 },
  { icon: 'icon-micro-exit', label: 'M3 出口', searchName: '台北車站 M3 出口', lat: 25.04668, lon: 121.51845 },
  { icon: 'icon-micro-exit', label: 'M4 出口', searchName: '台北車站 M4 出口', lat: 25.04670, lon: 121.51775 },
  { icon: 'icon-micro-exit', label: 'M5 出口', searchName: '台北車站 M5 出口', lat: 25.04642, lon: 121.51740 },
  { icon: 'icon-micro-exit', label: 'M6 出口', searchName: '台北車站 M6 出口', lat: 25.04640, lon: 121.51815 },
  { icon: 'icon-micro-exit', label: '西門 1 出口', searchName: '西門站 1 號出口', lat: 25.04232, lon: 121.50780 },
  { icon: 'icon-micro-exit', label: '西門 6 出口', searchName: '西門站 6 號出口', lat: 25.04238, lon: 121.50830 },
  // 智慧公車候車亭（對齊忠孝西路中央公車島／路緣）
  { icon: 'icon-micro-shelter', label: '北車西向候車亭', lat: 25.04660, lon: 121.51625 },
  { icon: 'icon-micro-shelter', label: '北車東向候車亭', lat: 25.04652, lon: 121.51775 },
  { icon: 'icon-micro-shelter', label: '館前路候車亭', lat: 25.04560, lon: 121.51702 },
  { icon: 'icon-micro-shelter', label: '西門站候車亭', lat: 25.04280, lon: 121.50855 },
  // 郵筒與消防栓（對齊人行道緣）
  { icon: 'icon-micro-postbox', label: '中華郵政雙色郵筒', lat: 25.04638, lon: 121.51672 },
  { icon: 'icon-micro-postbox', label: '重慶南路郵筒', lat: 25.04500, lon: 121.51365 },
  { icon: 'icon-micro-postbox', label: '西門郵筒', lat: 25.04225, lon: 121.50755 },
  { icon: 'icon-micro-hydrant', label: '消防栓', lat: 25.04638, lon: 121.51608 },
  { icon: 'icon-micro-hydrant', label: '消防栓', lat: 25.04490, lon: 121.51688 },
  { icon: 'icon-micro-hydrant', label: '消防栓', lat: 25.04252, lon: 121.50730 }
];

function buildSearchIndex() {
  const items = [];
  MICRO_FURNITURE_LIST.forEach((f, idx) => {
    if (f.icon === 'icon-micro-exit') {
      items.push({ kind: 'exit', id: `exit_${idx}`, name: f.searchName || f.label, sub: `捷運出口 · ${f.label}`, lat: f.lat, lon: f.lon });
    }
  });
  CASES_LIST.forEach(c => {
    if (typeof c.lat === 'number' && typeof c.lon === 'number') {
      items.push({ kind: 'case', id: c.id, name: `${c.id} ${c.title}`, sub: `案件 · ${c.district || ''}`, lat: c.lat, lon: c.lon });
    }
  });
  STORES_LIST.forEach(s => {
    if (typeof s.lat === 'number' && typeof s.lon === 'number') {
      items.push({ kind: 'store', id: s.id || s.name, name: s.name, sub: `門市 · ${s.addr || BRAND_LABELS[s.brand] || ''}`, lat: s.lat, lon: s.lon });
    }
  });
  SECTORS_LIST.forEach(s => {
    if (typeof s.lat === 'number' && typeof s.lon === 'number') {
      items.push({ kind: 'sector', id: s.id, name: `${s.id} ${s.name}`, sub: `行政特區 · ${s.desc || ''}`, lat: s.lat, lon: s.lon });
    }
  });
  MAP3D_STOPS.forEach(s => {
    items.push({ kind: 'stop36', id: s.label, name: `紅點 ${s.label} ${s.name}`, sub: '36 走訪站點', lat: s.lngLat[1], lon: s.lngLat[0] });
  });
  const seenSt = new Set();
  MRT_LIST.forEach(line => {
    const groups = Array.isArray(line.branches) && line.branches.length ? line.branches.map(b => b.stations || []) : [line.stations || []];
    groups.forEach(list => list.forEach(st => {
      if (typeof st.lat === 'number' && typeof st.lon === 'number' && !seenSt.has(st.code || st.name)) {
        seenSt.add(st.code || st.name);
        items.push({ kind: 'station', id: st.code || st.name, name: `${st.code || ''} ${st.name}`.trim(), sub: `捷運車站 · ${line.name || line.lineCode}`, lat: st.lat, lon: st.lon });
      }
    }));
  });
  if (TRA_NET && Array.isArray(TRA_NET.stations)) {
    TRA_NET.stations.forEach(st => {
      if (typeof st.lat === 'number' && typeof st.lon === 'number') {
        items.push({ kind: 'station', id: st.id || st.name, name: st.name, sub: '臺鐵車站', lat: st.lat, lon: st.lon });
      }
    });
  }
  if (THSR_NET && Array.isArray(THSR_NET.stations)) {
    THSR_NET.stations.forEach(st => {
      if (typeof st.lat === 'number' && typeof st.lon === 'number') {
        items.push({ kind: 'station', id: st.id || st.name, name: st.name, sub: '高鐵車站', lat: st.lat, lon: st.lon });
      }
    });
  }
  searchIndex = items;
}

function handleSearchSelection(item) {
  const resultsBox = document.getElementById('searchResultsBox');
  const input = document.getElementById('mapSearchInput');
  if (resultsBox) resultsBox.hidden = true;
  if (input) input.value = '';

  if (isGameMode) {
    // 遊戲模式絕不瞬移玩家，只設定導航目標虛線！
    setNavTarget(item.name, item.lat, item.lon, item.kind, item.id);
    return;
  }
  if (map) {
    map.flyTo({ center: toLngLat(item.lat, item.lon), zoom: item.kind === 'sector' ? 14.5 : 16.5, duration: 850 });
  }
  if (item.kind === 'case') openCaseBriefModal(item.id);
  else showToast(`🔍 鏡頭已對焦【${item.name}】`);
}

function requestMyGpsLocation() {
  if (!navigator.geolocation) {
    showToast('⚠️ 瀏覽器不支援 GPS 定位');
    return;
  }
  showToast('📡 正在取得真實 GPS 位置…');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      const dist = calcDistanceMeters(playerState.lat, playerState.lon, lat, lon);
      const src = map && map.getSource('my-gps-src');
      if (src) {
        src.setData({
          type: 'FeatureCollection',
          features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(lat, lon) }, properties: {} }]
        });
      }
      if (!isGameMode && map) {
        map.flyTo({ center: toLngLat(lat, lon), zoom: 16, duration: 900 });
      }
      showPopup(toLngLat(lat, lon), `
        <div class="popup-title">📡 您的真實 GPS 位置</div>
        <div class="popup-meta">座標：${lat.toFixed(5)}, ${lon.toFixed(5)}</div>
        <div class="popup-meta">距離遊戲調查員：約 ${dist.toLocaleString()} 公尺</div>
        <div class="popup-meta">${isGameMode ? '（遊戲模式不瞬移玩家，僅標記參考）' : ''}</div>
      `);
    },
    () => showToast('⚠️ 無法取得 GPS 定位權限或訊號'),
    { enableHighAccuracy: true, timeout: 6000 }
  );
}

// ──────────────────────────────────────────
// 9. 導航虛線（Nav Route Line）與走進店家購買系統
// ──────────────────────────────────────────
function setNavTarget(name, lat, lon, kind, refId) {
  activeNavTarget = { name, lat, lon, kind: kind || 'point', refId: refId || '', arrivedNotified: false };
  updateNavRouteVisual();
  const dist = calcDistanceMeters(playerState.lat, playerState.lon, lat, lon);
  showToast(`🧭 已設定導航目標【${name}】（距約 ${dist.toLocaleString()}m，請沿虛線步行前往）`);
}
window.setNavTarget = setNavTarget;

function clearNavTarget() {
  activeNavTarget = null;
  const src = map && map.getSource('nav-route-src');
  if (src) src.setData({ type: 'FeatureCollection', features: [] });
  const row = document.getElementById('hudNavRow');
  if (row) row.hidden = true;
}

function updateNavRouteVisual() {
  if (!activeNavTarget || !map) return;
  const src = map.getSource('nav-route-src');
  const dist = calcDistanceMeters(playerState.lat, playerState.lon, activeNavTarget.lat, activeNavTarget.lon);

  if (src) {
    const startLL = toLngLat(playerState.lat, playerState.lon);
    const endLL = toLngLat(activeNavTarget.lat, activeNavTarget.lon);
    let lineCoords = [startLL, endLL];
    // 距離超過 60m 時改走棋盤格 L 型街廓折線（優先挑不壓建築的轉折角），視覺更貼合台北街道！
    if (dist > 60) {
      const c1 = { lat: playerState.lat, lon: activeNavTarget.lon };
      const c2 = { lat: activeNavTarget.lat, lon: playerState.lon };
      const c1Blocked = isPointInsideBuildingFootprint(c1.lat, c1.lon, 6);
      const corner = c1Blocked ? c2 : c1;
      lineCoords = [startLL, toLngLat(corner.lat, corner.lon), endLL];
    }
    src.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: lineCoords },
          properties: {}
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: endLL },
          properties: {}
        }
      ]
    });
  }

  const row = document.getElementById('hudNavRow');
  const status = document.getElementById('hudNavStatus');
  if (row) row.hidden = false;
  if (status) status.textContent = `${activeNavTarget.name} (${dist}m)`;

  if (dist < 35 && !activeNavTarget.arrivedNotified) {
    activeNavTarget.arrivedNotified = true;
    showToast(`🎉 已抵達導航目標【${activeNavTarget.name}】！`);
    if (activeNavTarget.kind === 'case' && activeNavTarget.refId) {
      openCaseBriefModal(activeNavTarget.refId);
    } else if (activeNavTarget.kind === 'store' && activeNavTarget.refId) {
      openStoreShopById(activeNavTarget.refId);
    }
  }
}

function parseStoreSupplyItems(store) {
  const results = [];
  if (store && store.supply) {
    const parts = String(store.supply).split(/[、,，]/).map(s => s.trim()).filter(Boolean);
    parts.forEach((raw, idx) => {
      const m = raw.match(/^(.*?)\s*[（(]\$?(\d+)[）)]$/);
      if (m) {
        results.push({ id: `supply_${store.id || store.name}_${idx}`, name: m[1].trim(), price: Number(m[2]), desc: '門市現場補給品' });
      } else {
        results.push({ id: `supply_${store.id || store.name}_${idx}`, name: raw, price: 0, desc: '現場免費情報／補給' });
      }
    });
  }
  ITEMS_CATALOG.forEach(item => {
    if (item.store && store && store.name && store.name.includes(item.store.replace(/^7-Eleven\s*/i, ''))) {
      results.push({ id: item.id, name: `${item.name}（${item.use}）`, price: item.price, desc: item.priceSource || '調查道具' });
    }
  });
  if (!results.length) {
    ITEMS_CATALOG.slice(0, 4).forEach(item => {
      results.push({ id: item.id, name: `${item.name}（${item.use}）`, price: item.price, desc: item.priceSource || '日常調查道具' });
    });
  }
  return results;
}

function checkNearbyStore() {
  let nearest = null;
  let minD = 45; // 距離 < 45m 浮現進入購買按鈕
  for (let i = 0; i < STORES_LIST.length; i++) {
    const s = STORES_LIST[i];
    if (typeof s.lat !== 'number' || typeof s.lon !== 'number') continue;
    if (Math.abs(s.lat - playerState.lat) > 0.001 || Math.abs(s.lon - playerState.lon) > 0.001) continue;
    const d = calcDistanceMeters(playerState.lat, playerState.lon, s.lat, s.lon);
    if (d < minD) {
      minD = d;
      nearest = s;
    }
  }
  currentNearbyStore = nearest;
  const banner = document.getElementById('nearbyStoreBanner');
  const txt = document.getElementById('nearbyStoreText');
  if (banner && txt) {
    if (nearest) {
      txt.textContent = `🏪 ${nearest.name}（距 ${minD}m）`;
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }
}

function openStoreShopModal(store) {
  if (!store) return;
  const dist = calcDistanceMeters(playerState.lat, playerState.lon, store.lat, store.lon);
  if (dist >= 45) {
    showToast(`🚶 距離【${store.name}】尚有 ${dist}m，請走近至 45m 內購買！`);
    return;
  }
  currentNearbyStore = store;
  document.getElementById('storeShopTitle').textContent = `🏪 ${store.name}`;
  updateWalletHud();

  const items = parseStoreSupplyItems(store);
  const ownedSet = new Set(backpackState.items);
  const body = document.getElementById('storeShopBody');
  body.innerHTML = items.map(it => {
    const owned = ownedSet.has(it.id);
    const hasPrice = typeof it.price === 'number';
    const isFree = hasPrice && it.price === 0;
    const canAfford = hasPrice && backpackState.money >= it.price;
    const disabled = owned || !hasPrice || !canAfford;
    const label = owned ? '✅ 已持有' : (!hasPrice ? '價錢待定' : (isFree ? '免費領取' : (canAfford ? `購買 $${it.price}` : `餘額不足 ($${it.price})`)));
    return `
      <div class="backpack-item">
        <div>
          <div class="backpack-item-name">${escapeHtml(it.name)}</div>
          <div class="backpack-item-desc">${escapeHtml(it.desc)}</div>
        </div>
        <button type="button" class="backpack-buy-btn" data-shop-item="${escapeHtml(it.id)}" data-shop-price="${hasPrice ? it.price : ''}" data-shop-name="${escapeHtml(it.name)}" ${disabled ? 'disabled' : ''}>
          ${escapeHtml(label)}
        </button>
      </div>
    `;
  }).join('');

  body.querySelectorAll('[data-shop-item]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-shop-item');
      const priceStr = btn.getAttribute('data-shop-price');
      const name = btn.getAttribute('data-shop-name');
      if (priceStr === '') return;
      const price = Number(priceStr);
      if (backpackState.items.includes(id)) return;
      if (backpackState.money < price) {
        showToast('💸 金錢不足，無法購買！');
        return;
      }
      backpackState.money -= price;
      backpackState.items.push(id);
      saveBackpackState();
      showToast(price > 0 ? `🛍️ 已購買【${name}】（-$${price}）` : `📋 已領取【${name}】`);
      openStoreShopModal(store);
    });
  });

  document.getElementById('storeShopModal').hidden = false;
}

function openStoreShopById(storeId) {
  const s = STORES_LIST.find(item => (item.id || item.name) === storeId);
  if (s) openStoreShopModal(s);
}
window.openStoreShopById = openStoreShopById;

function closeStoreShopModal() {
  document.getElementById('storeShopModal').hidden = true;
}

// ──────────────────────────────────────────
// 10. 玩家附近模擬路人（上限 12）與車輛（上限 8，嚴格限於街道生成與移動，絕不上屋頂）
// ──────────────────────────────────────────
function isPointInsideBuildingFootprint(lat, lon, padPx = 6) {
  if (!map) return false;
  const hitLayer = map.getLayer('building-footprint-hit') ? 'building-footprint-hit' : null;
  if (!hitLayer) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const p = typeof padPx === 'number' ? padPx : 6;
    const bbox = [[pt.x - p, pt.y - p], [pt.x + p, pt.y + p]];
    const hits = map.queryRenderedFeatures(bbox, { layers: [hitLayer] });
    return hits && hits.length > 0;
  } catch (e) {
    return false;
  }
}

function isPointOnRoad(lat, lon) {
  if (!map || !map.getLayer('road')) return false;
  if (map.getZoom() < 15.5) return false;
  if (isPointInsideBuildingFootprint(lat, lon, 7)) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const bbox = [[pt.x - 4, pt.y - 4], [pt.x + 4, pt.y + 4]];
    const hits = map.queryRenderedFeatures(bbox, { layers: ['road'] });
    return hits && hits.length > 0;
  } catch (e) {
    return false;
  }
}

function isPointOnSidewalk(lat, lon) {
  if (!map) return false;
  if (map.getZoom() < 15.5 || !map.getLayer('road-sidewalk')) return false;
  if (isPointInsideBuildingFootprint(lat, lon, 7)) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const swHits = map.queryRenderedFeatures([[pt.x - 4, pt.y - 4], [pt.x + 4, pt.y + 4]], { layers: ['road-sidewalk'] });
    const rdHits = map.getLayer('road')
      ? map.queryRenderedFeatures([[pt.x - 3, pt.y - 3], [pt.x + 3, pt.y + 3]], { layers: ['road'] })
      : [];
    // 嚴格在人行道外側帶上、不在柏油車道中央、且與建築底面保持 ≥7px 距離
    return swHits.length > 0 && rdHits.length === 0;
  } catch (e) {
    return false;
  }
}

function spawnSimEntity(type, slotIdx, existingList) {
  // 配合 450ms 節流更新率等比調整步距（視覺移動速度不變，CPU 查詢量極低）
  const speed = type === 'vehicle' ? 0.000062 : 0.000020;
  const vehPool = ['pixel-veh-taxi', 'pixel-veh-white', 'pixel-veh-blue', 'pixel-veh-bus'];
  const iconId = type === 'vehicle'
    ? vehPool[(slotIdx || 0) % vehPool.length]
    : `pixel-npc-${(slotIdx || 0) % 12}-f1`;
  let lat = playerState.lat;
  let lon = playerState.lon;
  let placed = false;
  const others = Array.isArray(existingList) ? existingList : [];

  // 嚴格分流：路人只允許生在「人行道帶」、車輛只允許生在「柏油車道」，皆絕不落廣場或建築邊緣
  if (map && map.getZoom() >= 15.5) {
    for (let tries = 0; tries < 44; tries++) {
      const angle = Math.random() * Math.PI * 2;
      const distDeg = 0.00010 + Math.random() * 0.00062;
      const candLat = playerState.lat + Math.sin(angle) * distDeg;
      const candLon = playerState.lon + Math.cos(angle) * distDeg * 1.1;
      const okZone = type === 'npc'
        ? isPointOnSidewalk(candLat, candLon)
        : isPointOnRoad(candLat, candLon);
      if (!okZone) continue;
      const tooClose = others.some(o => o && calcDistanceMeters(candLat, candLon, o.lat, o.lon) < 15);
      if (!tooClose) {
        lat = candLat;
        lon = candLon;
        placed = true;
        break;
      }
    }
  }
  if (!placed) {
    // 安全保底：路人嚴格沿忠孝西路南北兩側人行道緣、車輛嚴格在忠孝西路柏油車道中央，絕不落廣場或建築屋頂
    const along = ((slotIdx || 0) - 5) * 0.00013;
    lat = type === 'npc' ? (25.04637 + ((slotIdx || 0) % 2) * 0.00034) : 25.04654;
    lon = 121.51700 + along;
  }
  // 預設沿東西向或南北向道路走，減少斜切穿進人行道或廣場
  const cardinalDirs = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const dir = cardinalDirs[Math.floor(Math.random() * cardinalDirs.length)];
  return {
    lat, lon,
    dLat: Math.sin(dir) * speed,
    dLon: Math.cos(dir) * speed,
    iconId
  };
}

function initSimCrowdEntities() {
  simCrowdState.npcs = [];
  for (let i = 0; i < 12; i++) {
    simCrowdState.npcs.push(spawnSimEntity('npc', i, simCrowdState.npcs));
  }
  simCrowdState.vehicles = [];
  for (let i = 0; i < 6; i++) {
    simCrowdState.vehicles.push(spawnSimEntity('vehicle', i, simCrowdState.vehicles));
  }
}

let simCrowdTickCount = 0;

function tickSimCrowd() {
  if (!layerVisibility.simCrowd || !map || document.hidden) return;
  if (!simCrowdState.npcs.length) initSimCrowdEntities();
  simCrowdTickCount++;
  const canCheckZone = map.getZoom() >= 15.5;

  const updateList = (arr, type) => {
    const checkZone = type === 'npc' ? isPointOnSidewalk : isPointOnRoad;
    for (let i = 0; i < arr.length; i++) {
      const e = arr[i];
      const nextLat = e.lat + e.dLat;
      const nextLon = e.lon + e.dLon;
      // 每 450ms 全量檢查 18 隻角色（總計僅 ~40 次微查詢/秒），嚴格防止計程車開進廣場或路人走進車道／建築邊緣
      const nextOk = !canCheckZone || checkZone(nextLat, nextLon);
      if (!nextOk) {
        // 嘗試左轉 90°、右轉 90° 或掉頭 180°，挑選仍在合法帶內的合法方向
        const turns = [Math.PI / 2, -Math.PI / 2, Math.PI];
        let turned = false;
        for (let t = 0; t < turns.length; t++) {
          const cos = Math.cos(turns[t]), sin = Math.sin(turns[t]);
          const ndLat = e.dLat * cos - e.dLon * sin;
          const ndLon = e.dLat * sin + e.dLon * cos;
          if (!canCheckZone || checkZone(e.lat + ndLat, e.lon + ndLon)) {
            e.dLat = ndLat;
            e.dLon = ndLon;
            e.lat += ndLat;
            e.lon += ndLon;
            turned = true;
            break;
          }
        }
        if (!turned) {
          e.dLat = -e.dLat;
          e.dLon = -e.dLon;
        }
      } else {
        e.lat = nextLat;
        e.lon = nextLon;
      }
      const dist = calcDistanceMeters(playerState.lat, playerState.lon, e.lat, e.lon);
      const curInvalid = canCheckZone && !checkZone(e.lat, e.lon);
      if (dist > 110 || curInvalid) {
        arr[i] = spawnSimEntity(type, i, arr);
      }
    }
  };

  updateList(simCrowdState.npcs, 'npc');
  updateList(simCrowdState.vehicles, 'vehicle');

  simCrowdState.stepPhase = (simCrowdState.stepPhase || 0) === 1 ? 2 : 1;
  const npcSrc = map.getSource('sim-npcs-src');
  if (npcSrc) {
    npcSrc.setData({
      type: 'FeatureCollection',
      features: simCrowdState.npcs.map((n, idx) => {
        const phase = ((idx + simCrowdState.stepPhase) % 2) + 1;
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: toLngLat(n.lat, n.lon) },
          properties: { id: `npc_${idx}`, iconId: `pixel-npc-${idx % 12}-f${phase}` }
        };
      })
    });
  }
  const vehSrc = map.getSource('sim-vehicles-src');
  if (vehSrc) {
    vehSrc.setData({
      type: 'FeatureCollection',
      features: simCrowdState.vehicles.map((v, idx) => ({
        type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(v.lat, v.lon) }, properties: { id: `veh_${idx}`, iconId: v.iconId || 'pixel-veh-taxi' }
      }))
    });
  }
}

function startSimCrowd() {
  stopSimCrowd();
  initSimCrowdEntities();
  tickSimCrowd();
  simCrowdState.timer = setInterval(tickSimCrowd, 450);
}

function stopSimCrowd() {
  if (simCrowdState.timer) {
    clearInterval(simCrowdState.timer);
    simCrowdState.timer = null;
  }
}

// ──────────────────────────────────────────
// 11. 即時公車與列車（poll 10s / tick 1s，僅 setData）
// ──────────────────────────────────────────
function buildOfflineFallbackRails() {
  liveTransitState.rails = [];
  MRT_LIST.slice(0, 6).forEach((line, idx) => {
    const sts = Array.isArray(line.branches) && line.branches.length ? line.branches[0].stations : (line.stations || []);
    if (sts.length >= 2) {
      liveTransitState.rails.push({
        id: `MRT-${line.lineCode}-${idx + 1}`, system: '捷運', lineName: line.name || line.lineCode,
        trainNo: `${line.lineCode}-10${idx + 1}`, color: line.color || '#0284c7',
        stations: sts, segIdx: Math.min(Math.floor(sts.length / 2), sts.length - 2), t: 0.3, dir: 1, speed: 48
      });
    }
  });
}

function buildOfflineFallbackFleet() {
  liveTransitState.buses = [
    { id: 'SIM-307-1', routeName: '307', plate: '班距推算-01', lat: 25.0462, lon: 121.5172, dLat: 0.00004, dLon: 0.00018, speed: 28, mode: 'offline' },
    { id: 'SIM-307-2', routeName: '307', plate: '班距推算-02', lat: 25.0138, lon: 121.4640, dLat: 0.00014, dLon: 0.00016, speed: 32, mode: 'offline' },
    { id: 'SIM-262-1', routeName: '262', plate: '班距推算-03', lat: 25.0418, lon: 121.5332, dLat: 0.00002, dLon: 0.00019, speed: 26, mode: 'offline' },
    { id: 'SIM-299-1', routeName: '299', plate: '班距推算-04', lat: 25.0445, lon: 121.5090, dLat: 0.00001, dLon: 0.00017, speed: 25, mode: 'offline' },
    { id: 'SIM-R26-1', routeName: '紅26', plate: '班距推算-05', lat: 25.1715, lon: 121.4410, dLat: 0.00012, dLon: -0.00012, speed: 24, mode: 'offline' },
    { id: 'SIM-220-1', routeName: '中山幹線', plate: '班距推算-06', lat: 25.0630, lon: 121.5225, dLat: 0.00018, dLon: 0.00001, speed: 30, mode: 'offline' }
  ];
  buildOfflineFallbackRails();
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
            id: b.busId || b.plate || 'BUS', routeName: b.routeName || '市區公車',
            plate: b.plate || b.busId || '—', lat: Number(b.lat), lon: Number(b.lon),
            dLat: 0, dLon: 0, speed: Number(b.speed) || 22, mode: 'live'
          })).filter(b => Number.isFinite(b.lat) && Number.isFinite(b.lon));
          if (!liveTransitState.rails.length) buildOfflineFallbackRails();
          liveTransitState.mode = 'live';
          liveTransitState.lastOkMs = Date.now();
          pushLiveTransitToSources();
          return;
        }
      }
    } catch (e) {}
  }
  if (!liveTransitState.buses.length || !liveTransitState.rails.length) buildOfflineFallbackFleet();
  else {
    liveTransitState.mode = 'offline';
    liveTransitState.lastOkMs = Date.now();
  }
  pushLiveTransitToSources();
}

function tickLiveTransitOnce() {
  if (!layerVisibility.liveTransit || !map) return;
  liveTransitState.buses.forEach(b => {
    if (b.mode === 'offline') {
      b.lat += b.dLat;
      b.lon += b.dLon;
      if (b.lat < 24.94 || b.lat > 25.19) b.dLat = -b.dLat;
      if (b.lon < 121.38 || b.lon > 121.62) b.dLon = -b.dLon;
    }
  });
  liveTransitState.rails.forEach(r => {
    if (!r.stations || r.stations.length < 2) return;
    r.t += 0.04 * r.dir;
    if (r.t >= 1) { r.t = 0; if (r.segIdx < r.stations.length - 2) r.segIdx++; else { r.dir = -1; r.t = 1; } }
    else if (r.t <= 0) { r.t = 1; if (r.segIdx > 0) r.segIdx--; else { r.dir = 1; r.t = 0; } }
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
        type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(b.lat, b.lon) },
        properties: { id: b.id, routeName: b.routeName, plate: b.plate, speed: b.speed, mode: b.mode, stale: isStale }
      }))
    });
  }
  const railSrc = map.getSource('live-rail-src');
  if (railSrc) {
    railSrc.setData({
      type: 'FeatureCollection',
      features: liveTransitState.rails.map(r => {
        const a = r.stations[r.segIdx], b = r.stations[r.segIdx + 1] || a;
        return {
          type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(a.lat + (b.lat - a.lat) * r.t, a.lon + (b.lon - a.lon) * r.t) },
          properties: { id: r.id, system: r.system, lineName: r.lineName, trainNo: r.trainNo, color: r.color, speed: r.speed, stale: isStale }
        };
      })
    });
  }
  const hudEl = document.getElementById('hudTransitStatus');
  if (hudEl) hudEl.textContent = `${liveTransitState.mode === 'live' ? '官方即時' : '離線推算'} · 公車 ${liveTransitState.buses.length} · 軌道 ${liveTransitState.rails.length}`;
}

function startLiveTransit() {
  stopLiveTransit();
  pollLiveTransitOnce();
  liveTransitState.pollTimer = setInterval(pollLiveTransitOnce, 10000);
  liveTransitState.tickTimer = setInterval(tickLiveTransitOnce, 1000);
}

function stopLiveTransit() {
  if (liveTransitState.pollTimer) { clearInterval(liveTransitState.pollTimer); liveTransitState.pollTimer = null; }
  if (liveTransitState.tickTimer) { clearInterval(liveTransitState.tickTimer); liveTransitState.tickTimer = null; }
  const hudEl = document.getElementById('hudTransitStatus');
  if (hudEl) hudEl.textContent = '關閉中';
}

// ──────────────────────────────────────────
// 12. 完整遊戲模式、建築碰撞（B8）、虛擬搖桿與連續平滑移動
// ──────────────────────────────────────────
function initPlayerMarker() {
  const wrap = document.createElement('div');
  wrap.className = 'player-avatar-marker';
  const heroSrc = window.__PIXEL_HERO_DATA_URL__ || 'assets/player-detective-3d.png';
  wrap.innerHTML = `
    <div class="player-heading-ring"><div class="player-heading-arrow"></div></div>
    <div class="player-avatar-core">
      <img class="player-3d-sprite" src="${heroSrc}" alt="都會調查員像素 RPG 角色" draggable="false">
      <span class="player-ghost-badge" aria-hidden="true">👻</span>
    </div>
  `;
  wrap.title = '都會調查員（WASD／方向鍵／搖桿步行，G 鍵幽靈模式）';
  wrap.addEventListener('click', () => {
    showPopup(toLngLat(playerState.lat, playerState.lon), `
      <div class="popup-title">${playerState.ghost ? '👻 天眼幽靈巡航中' : '🕵️ 都會調查員'}</div>
      <div class="popup-meta">座標：${playerState.lat.toFixed(5)}, ${playerState.lon.toFixed(5)}</div>
      <div class="popup-meta">模式：${isGameMode ? '🎮 遊戲模式（街道跟隨・建築碰撞）' : '🗺️ 瀏覽模式'}</div>
    `);
  });

  playerMarker = new maplibregl.Marker({ element: wrap, anchor: 'bottom' })
    .setLngLat(toLngLat(playerState.lat, playerState.lon))
    .addTo(map);
  updatePlayerRealWorldScale();
}

function updatePlayerRealWorldScale() {
  if (!playerMarker || !map) return;
  const z = map.getZoom();
  // 台北緯度 25.05°N：每公尺對應像素數 ≈ 22.4 * 2^(z - 20.6)；主角真實身高 1.7m（遠景保底 28px 方便辨識）
  const pxPerMeter = 22.4 * Math.pow(2, z - 20.6);
  const targetH = Math.round(Math.max(28, Math.min(82, 1.75 * pxPerMeter)));
  const el = playerMarker.getElement();
  const core = el.querySelector('.player-avatar-core');
  el.style.width = `${targetH + 4}px`;
  el.style.height = `${targetH + 6}px`;
  if (core) {
    core.style.width = `${targetH}px`;
    core.style.height = `${targetH}px`;
  }
}

function isCollidingWithBuilding(lat, lon) {
  if (playerState.ghost || !map) return false;
  const hitLayer = map.getLayer('building-footprint-hit')
    ? 'building-footprint-hit'
    : (map.getLayer('building-3d') ? 'building-3d' : null);
  if (!hitLayer) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const bbox = [[pt.x - 6, pt.y - 6], [pt.x + 6, pt.y + 6]];
    const hits = map.queryRenderedFeatures(bbox, { layers: [hitLayer] });
    return hits && hits.length > 0;
  } catch (e) {
    return false;
  }
}

function ensurePlayerOnOpenStreet() {
  if (playerState.ghost || !map || !hasRenderedBuildingFootprints()) return false;
  if (!isCollidingWithBuilding(playerState.lat, playerState.lon)) return false;
  // 若出生點或舊存檔座標落在建築底面內，優先移至最近人行道／街道，絕不站在屋頂上！
  const radii = [0.00012, 0.00024, 0.00040, 0.00060, 0.00085, 0.00110];
  for (let pass = 0; pass < 2; pass++) {
    for (let rIdx = 0; rIdx < radii.length; rIdx++) {
      const r = radii[rIdx];
      for (let a = 0; a < 12; a++) {
        const ang = (a * Math.PI * 2) / 12;
        const candLat = playerState.lat + Math.sin(ang) * r;
        const candLon = playerState.lon + Math.cos(ang) * r * 1.1;
        const ok = pass === 0
          ? (isPointOnSidewalk(candLat, candLon) || isPointOnRoad(candLat, candLon))
          : !isPointInsideBuildingFootprint(candLat, candLon, 8);
        if (ok) {
          playerState.lat = candLat;
          playerState.lon = candLon;
          if (playerMarker) playerMarker.setLngLat(toLngLat(candLat, candLon));
          if (isGameMode) map.jumpTo({ center: toLngLat(candLat, candLon) });
          saveState();
          return true;
        }
      }
    }
  }
  return false;
}

function tryMovePlayerStep(dLat, dLon) {
  if (Math.abs(dLat) < 1e-9 && Math.abs(dLon) < 1e-9) return false;

  // 更新朝向角度（0°=正北、90°=正東）
  playerState.heading = (Math.atan2(dLon, dLat) * 180 / Math.PI + 360) % 360;
  if (playerMarker) {
    const el = playerMarker.getElement();
    const ring = el.querySelector('.player-heading-ring');
    const visualHeading = (playerState.heading - (map ? map.getBearing() : 0) + 360) % 360;
    if (ring) {
      ring.style.transform = `rotate(${Math.round(visualHeading)}deg)`;
    }
    const sprite = el.querySelector('.player-3d-sprite');
    if (sprite) {
      // 往左走時 3D 人物自然水平轉身面向左邊
      sprite.style.transform = (visualHeading > 180 && visualHeading < 360) ? 'scaleX(-1)' : 'scaleX(1)';
    }
  }

  let targetLat = Math.max(24.88, Math.min(25.22, playerState.lat + dLat));
  let targetLon = Math.max(121.30, Math.min(121.90, playerState.lon + dLon));

  // B8 建築碰撞檢測 + 沿牆滑動
  if (isCollidingWithBuilding(targetLat, targetLon)) {
    const slideXOk = !isCollidingWithBuilding(playerState.lat, targetLon);
    const slideYOk = !isCollidingWithBuilding(targetLat, playerState.lon);
    if (slideXOk) {
      targetLat = playerState.lat;
    } else if (slideYOk) {
      targetLon = playerState.lon;
    } else {
      const now = Date.now();
      if ((pressedKeys.size > 0 || joystickVec.active) && now - lastBlockToastMs > 1800) {
        lastBlockToastMs = now;
        showToast('🧱 建築擋路，請繞道而行');
      }
      return false;
    }
  }

  playerState.lat = targetLat;
  playerState.lon = targetLon;
  if (playerMarker) {
    playerMarker.setLngLat(toLngLat(targetLat, targetLon));
  }
  if (map && (isGameMode || pressedKeys.size > 0 || joystickVec.active)) {
    map.jumpTo({ center: toLngLat(targetLat, targetLon) });
  }
  updateNavRouteVisual();
  checkNearbyStore();
  return true;
}

let playerWalkAnimTimer = null;
let playerWalkFrameIdx = 1;

function setWalkingVisual(isWalking) {
  if (playerState.walking === isWalking) return;
  playerState.walking = isWalking;
  if (playerMarker) {
    const el = playerMarker.getElement();
    el.classList.toggle('walking', isWalking);
    const sprite = el.querySelector('.player-3d-sprite');
    const frames = window.__PIXEL_HERO_FRAMES__;
    if (isWalking && sprite && Array.isArray(frames) && frames.length >= 3) {
      if (playerWalkAnimTimer) clearInterval(playerWalkAnimTimer);
      playerWalkFrameIdx = 1;
      sprite.src = frames[playerWalkFrameIdx];
      playerWalkAnimTimer = setInterval(() => {
        if (!playerState.walking) return;
        playerWalkFrameIdx = playerWalkFrameIdx === 1 ? 2 : 1;
        sprite.src = frames[playerWalkFrameIdx];
      }, 150);
    } else {
      if (playerWalkAnimTimer) {
        clearInterval(playerWalkAnimTimer);
        playerWalkAnimTimer = null;
      }
      if (sprite && Array.isArray(frames) && frames[0]) {
        sprite.src = frames[0];
      }
    }
  }
}

function startContinuousMoveLoop() {
  if (moveRafId) return;
  lastMoveFrameMs = performance.now();

  const step = (now) => {
    const dt = Math.min(0.05, Math.max(0.008, (now - lastMoveFrameMs) / 1000));
    lastMoveFrameMs = now;

    let vx = 0;
    let vy = 0;
    if (pressedKeys.has('w') || pressedKeys.has('arrowup')) vy += 1;
    if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) vy -= 1;
    if (pressedKeys.has('d') || pressedKeys.has('arrowright')) vx += 1;
    if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) vx -= 1;

    if (joystickVec.active) {
      vx += joystickVec.x;
      vy += -joystickVec.y; // 螢幕 Y 往下為正，地圖緯度往上為正
    }

    let rotDir = camRotateDir;
    if (pressedKeys.has('q')) rotDir -= 1;
    if (pressedKeys.has('e')) rotDir += 1;
    if (rotDir !== 0 && map) {
      const nextBearing = (map.getBearing() + rotDir * 95 * dt + 360) % 360;
      map.jumpTo({ bearing: nextBearing });
      updateCameraHUD();
    }

    const mag = Math.hypot(vx, vy);
    if (mag > 0.08) {
      const nx = vx / Math.max(1, mag);
      const ny = vy / Math.max(1, mag);
      // 依地圖 bearing 旋轉移動向量，讓「往前」永遠對應畫面正上方
      const bearingRad = map ? (map.getBearing() * Math.PI / 180) : 0;
      const cosB = Math.cos(bearingRad);
      const sinB = Math.sin(bearingRad);
      const worldLon = nx * cosB + ny * sinB;
      const worldLat = -nx * sinB + ny * cosB;

      const isShift = pressedKeys.has('shift');
      const speedDegPerSec = playerState.ghost ? (isShift ? 0.0038 : 0.0018) : 0.00022; // Z20.6 街道視角流暢步行手感
      setWalkingVisual(true);
      tryMovePlayerStep(worldLat * speedDegPerSec * dt, worldLon * speedDegPerSec * 1.1 * dt);
      moveRafId = requestAnimationFrame(step);
    } else if (joystickVec.active || pressedKeys.size > 0 || camRotateDir !== 0) {
      // 搖桿或旋轉鈕正被按住時保持迴圈存活，推開或旋轉瞬間立刻平滑回應
      setWalkingVisual(false);
      moveRafId = requestAnimationFrame(step);
    } else {
      setWalkingVisual(false);
      saveState();
      moveRafId = null;
    }
  };
  moveRafId = requestAnimationFrame(step);
}

function toggleGameMode(forceState) {
  isGameMode = typeof forceState === 'boolean' ? forceState : !isGameMode;
  const btn = document.getElementById('btnToggleGameMode');
  const hudMode = document.getElementById('hudMode');
  const joy = document.getElementById('joystickContainer');

  if (btn) {
    btn.classList.toggle('game-active', isGameMode);
    btn.textContent = isGameMode ? '🎮 遊戲模式 ON' : (openedFullMapFromGame ? '🎮 回到遊戲' : '🗺️ 瀏覽模式');
  }
  if (hudMode) {
    hudMode.textContent = isGameMode
      ? '🎮 遊戲模式（街道跟隨）'
      : (openedFullMapFromGame ? '🗺️ 全圖總覽（遊戲暫停中）' : '🗺️ 瀏覽模式');
  }
  if (joy) joy.hidden = !isGameMode;

  const returnBtn = document.getElementById('returnToGameBtn');
  const hintPill = document.getElementById('minimapHintPill');
  const minimapWidget = document.getElementById('minimapWidget');
  const btnMinimap = document.getElementById('btnToggleMinimap');

  if (playerMarker) {
    playerMarker.getElement().classList.toggle('game-scale', isGameMode);
  }

  if (isGameMode) {
    openedFullMapFromGame = false;
    if (returnBtn) returnBtn.hidden = true;
    if (hintPill) hintPill.textContent = '🗺️ 點擊看大地圖';
    // 效能優化：街道近距遊戲模式暫時關閉 3D 山脈高程起伏以省下 35~50% GPU，退回瀏覽模式自動恢復
    if (isTerrainEnabled && map) {
      terrainPausedForGameMode = true;
      try { map.setTerrain(null); } catch (_) {}
    }
    if (minimapWidget && minimapWidget.classList.contains('collapsed')) {
      minimapWidget.classList.remove('collapsed');
      if (btnMinimap) btnMinimap.textContent = '−';
      ensureMini3DMap();
    }
    if (map) {
      map.flyTo({ center: toLngLat(playerState.lat, playerState.lon), zoom: GAME_MODE_ZOOM, pitch: GAME_MODE_PITCH, duration: 900 });
      map.once('moveend', () => {
        ensurePlayerOnOpenStreet();
        if (layerVisibility.simCrowd) {
          initSimCrowdEntities();
          tickSimCrowd();
        }
      });
    }
    if (!layerVisibility.simCrowd) setLayerGroupVisible('simCrowd', true);
    if (!layerVisibility.trees3d) setLayerGroupVisible('trees3d', true);
    checkNearbyStore();
    showToast('🎮 已進入遊戲模式：點擊右上角小地圖可隨時展開完整大地圖');
  } else {
    if (terrainPausedForGameMode && isTerrainEnabled && map) {
      terrainPausedForGameMode = false;
      try { map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 }); } catch (_) {}
    }
    if (returnBtn) returnBtn.hidden = !openedFullMapFromGame;
    if (hintPill) hintPill.textContent = '🎮 點擊回遊戲';
    if (map) {
      map.easeTo({ pitch: 45, zoom: Math.min(map.getZoom(), 16.5), duration: 550 });
    }
    showToast(openedFullMapFromGame
      ? '🗺️ 已展開完整地圖樣式（點上方「🎮 回到遊戲視角」或小地圖即可回遊戲）'
      : '🗺️ 已切回瀏覽模式：可自由拖曳與全雙北跳轉');
  }
}
window.toggleGameMode = toggleGameMode;

function openFullMapFromGame() {
  if (isGameMode) {
    openedFullMapFromGame = true;
    toggleGameMode(false);
  } else {
    openedFullMapFromGame = false;
    toggleGameMode(true);
  }
}
window.openFullMapFromGame = openFullMapFromGame;

function initVirtualJoystick() {
  const base = document.getElementById('joystickBase');
  const knob = document.getElementById('joystickKnob');
  if (!base || !knob) return;

  const maxR = 34;
  let dragging = false;
  let center = { x: 0, y: 0 };

  const startDrag = (clientX, clientY) => {
    const rect = base.getBoundingClientRect();
    center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    dragging = true;
    joystickVec.active = true;
    moveDrag(clientX, clientY);
    startContinuousMoveLoop();
  };

  const moveDrag = (clientX, clientY) => {
    if (!dragging) return;
    let dx = clientX - center.x;
    let dy = clientY - center.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    joystickVec.x = dx / maxR;
    joystickVec.y = dy / maxR;
    if (Math.hypot(joystickVec.x, joystickVec.y) > 0.08) {
      startContinuousMoveLoop();
    }
  };

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    joystickVec.active = false;
    joystickVec.x = 0;
    joystickVec.y = 0;
    knob.style.transform = 'translate(0px, 0px)';
  };

  let activePointerId = null;
  const onPointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    activePointerId = e.pointerId;
    try { base.setPointerCapture && base.setPointerCapture(e.pointerId); } catch (_) {}
    startDrag(e.clientX, e.clientY);
  };
  base.addEventListener('pointerdown', onPointerDown);
  base.addEventListener('pointermove', (e) => {
    if (dragging && (activePointerId === null || e.pointerId === activePointerId)) {
      moveDrag(e.clientX, e.clientY);
    }
  });
  window.addEventListener('pointermove', (e) => {
    if (dragging && (activePointerId === null || e.pointerId === activePointerId)) {
      moveDrag(e.clientX, e.clientY);
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (activePointerId === null || e.pointerId === activePointerId) {
      activePointerId = null;
      endDrag();
    }
  });
  window.addEventListener('pointercancel', () => {
    activePointerId = null;
    endDrag();
  });
  // 相容舊版觸控與滑鼠拖曳回退（確保手機與自動化測試都能推得動）
  base.addEventListener('mousedown', (e) => {
    if (dragging) return;
    e.preventDefault();
    startDrag(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    if (dragging && activePointerId === null) moveDrag(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', () => {
    if (dragging && activePointerId === null) endDrag();
  });
  base.addEventListener('touchstart', (e) => {
    if (!e.touches || !e.touches.length) return;
    e.preventDefault();
    const t = e.touches[0];
    startDrag(t.clientX, t.clientY);
  }, { passive: false });
  window.addEventListener('touchmove', (e) => {
    if (!dragging || !e.touches || !e.touches.length) return;
    const t = e.touches[0];
    moveDrag(t.clientX, t.clientY);
  }, { passive: true });
  window.addEventListener('touchend', () => {
    if (dragging && activePointerId === null) endDrag();
  });
}

function toggleGhostMode() {
  playerState.ghost = !playerState.ghost;
  if (!playerState.ghost) {
    // 關閉幽靈模式時，若停在建築／屋頂內立刻自動移回最近街道，絕不卡在屋頂上！
    ensurePlayerOnOpenStreet();
  }
  if (playerMarker) {
    const el = playerMarker.getElement();
    el.classList.toggle('ghost', playerState.ghost);
  }
  const btn = document.getElementById('btnToggleGhost');
  if (btn) {
    btn.classList.toggle('active', playerState.ghost);
    btn.textContent = playerState.ghost ? '👻 幽靈 ON' : '👻 幽靈';
  }
  const hud = document.getElementById('hudPlayerStatus');
  if (hud) {
    hud.textContent = playerState.ghost ? '👻 天眼幽靈巡航 (Shift 加速)' : '🚶 實體步行 (建築碰撞 ON)';
  }
  showToast(playerState.ghost ? '👻 已開啟幽靈天眼巡航模式（無碰撞・Shift 加速）' : '🚶 已切回實體步行模式（建築碰撞 ON）');
}

// ──────────────────────────────────────────
// 13. 右上角 3D 縮小版小地圖（Minimap，共享本地 PMTiles，300ms 低更新率）
// ──────────────────────────────────────────
function buildMini3DStyle() {
  const phase = resolveDayNightPhase(currentDayNightMode);
  const bgColor = phase === 'night' ? '#162032' : (phase === 'dusk' ? '#e5d4c0' : '#f2efe9');
  return {
    version: 8,
    sources: {
      merged: {
        type: 'vector',
        url: getMapLibre3DTileUrl()
      }
    },
    layers: [
      { id: 'mini-background', type: 'background', paint: { 'background-color': bgColor } },
      { id: 'mini-park', type: 'fill', source: 'merged', 'source-layer': 'park', paint: { 'fill-color': '#a9cba0', 'fill-opacity': 0.85 } },
      { id: 'mini-water', type: 'fill', source: 'merged', 'source-layer': 'water', paint: { 'fill-color': '#a3c6e8', 'fill-opacity': 0.9 } },
      {
        id: 'mini-road', type: 'line', source: 'merged', 'source-layer': 'road',
        paint: {
          'line-color': ['match', ['get', 'class'], 'major', '#b3aa97', 'secondary', '#c6bfae', '#d8d2c4'],
          'line-width': ['match', ['get', 'class'], 'major', 2.2, 'secondary', 1.4, 0.8]
        }
      },
      {
        id: 'mini-rail', type: 'line', source: 'merged', 'source-layer': 'rail_line',
        paint: {
          'line-color': ['match', ['get', 'kind'], 'hsr', '#e66e00', 'rail', '#7a5233', '#0284c7'],
          'line-width': 1.6,
          'line-opacity': 0.85
        }
      },
      // 效能優化：小地圖使用 2D 平面彩色建築（不重複做 3D 擠出），立即省下 ~40% GPU 算力！
      {
        id: 'mini-building-3d', type: 'fill', source: 'merged', 'source-layer': 'building',
        minzoom: 12.5,
        paint: {
          'fill-color': [
            'match', ['get', 'kind'],
            ['apartments', 'residential', 'house', 'detached', 'terrace', 'semidetached_house', 'bungalow', 'dormitory', 'static_caravan', 'houseboat'], '#f2a65a',
            ['school', 'university', 'kindergarten', 'college'], '#2f6fed',
            ['temple', 'church', 'chapel', 'cathedral', 'mosque', 'religious', 'shrine', 'monastery', 'place_of_worship', 'wayside_shrine', 'pagoda'], '#d92b2b',
            ['commercial', 'office', 'retail', 'hotel', 'kiosk', 'supermarket', 'mall', 'restaurant', 'marketplace', 'department_store', '(department_store'], '#8b5cf6',
            ['industrial', 'warehouse', 'factory', 'manufacture', 'hangar', 'storage_tank', 'silo', 'data_center'], '#64748b',
            ['civic', 'public', 'government', 'train_station', 'transportation', 'fire_station', 'police', 'library', 'museum', 'theatre', 'stadium', 'grandstand', 'pavilion', 'sports_hall', 'sports_centre', 'bridge', 'toll_booth', 'civil', 'public_transport', 'bus_station', 'railway', 'infrastructure', 'train_station;yes'], '#0e9594',
            ['hospital', 'clinic', '醫院建築'], '#ec4899',
            '#d9d3c7'
          ],
          'fill-opacity': 0.88
        }
      }
    ]
  };
}

function ensureMini3DMap() {
  const widget = document.getElementById('minimapWidget');
  const container = document.getElementById('minimapMap');
  if (!container || (widget && widget.classList.contains('collapsed'))) return;
  if (miniMap) {
    try { miniMap.resize(); } catch (e) {}
    return;
  }
  if (typeof maplibregl === 'undefined') return;

  miniMap = new maplibregl.Map({
    container: 'minimapMap',
    style: buildMini3DStyle(),
    center: toLngLat(playerState.lat, playerState.lon),
    zoom: 14.8,
    pitch: 0,
    bearing: map ? map.getBearing() : 0,
    interactive: false,
    attributionControl: false,
    antialias: false,
    fadeDuration: 0,
    maxTileCacheSize: 20,
    pixelRatio: 1
  });

  miniMap.on('load', () => {
    miniMapReady = true;
    miniMap.addSource('mini-cases-src', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: CASES_LIST.filter(c => typeof c.lat === 'number' && typeof c.lon === 'number').map(c => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: toLngLat(c.lat, c.lon) },
          properties: { id: c.id }
        }))
      }
    });
    miniMap.addLayer({
      id: 'mini-cases-dot',
      type: 'circle',
      source: 'mini-cases-src',
      paint: { 'circle-radius': 3.5, 'circle-color': '#ef4444', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1 }
    });

    miniMap.addSource('mini-nav-src', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    miniMap.addLayer({
      id: 'mini-nav-line',
      type: 'line',
      source: 'mini-nav-src',
      paint: { 'line-color': '#0284c7', 'line-width': 2.5, 'line-dasharray': [2, 2] }
    });
    miniMap.addLayer({
      id: 'mini-nav-target',
      type: 'circle',
      source: 'mini-nav-src',
      filter: ['==', '$type', 'Point'],
      paint: { 'circle-radius': 4, 'circle-color': '#06b6d4', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.2 }
    });

    miniMapLastSyncKey = '';
    const miniHint = document.getElementById('minimapLoadingHint');
    if (miniHint) miniHint.classList.add('hidden');
    applyDayNightTheme(currentDayNightMode || 'auto');
    renderMinimap();
  });
  miniMap.once('idle', () => {
    const miniHint = document.getElementById('minimapLoadingHint');
    if (miniHint) miniHint.classList.add('hidden');
  });
}

function renderMinimap() {
  if (document.hidden) return;
  const widget = document.getElementById('minimapWidget');
  if (widget && widget.classList.contains('collapsed')) return;

  if (!miniMap) {
    ensureMini3DMap();
    return;
  }

  const mapBearing = map ? map.getBearing() : 0;
  const marker = document.getElementById('minimapPlayerMarker');
  const arrow = document.getElementById('minimapPlayerArrow');
  if (marker) marker.classList.toggle('ghost', playerState.ghost);
  if (arrow) {
    const visualHeading = playerState.heading - mapBearing;
    arrow.style.transform = `rotate(${Math.round(visualHeading)}deg)`;
  }

  if (!miniMapReady) return;

  const navKey = activeNavTarget ? `${activeNavTarget.lat.toFixed(5)},${activeNavTarget.lon.toFixed(5)}` : '';
  const syncKey = `${playerState.lat.toFixed(5)},${playerState.lon.toFixed(5)},${Math.round(mapBearing)},${navKey}`;
  if (syncKey === miniMapLastSyncKey) return;
  miniMapLastSyncKey = syncKey;

  miniMap.jumpTo({
    center: toLngLat(playerState.lat, playerState.lon),
    zoom: 14.8,
    pitch: 0,
    bearing: mapBearing
  });

  const navSrc = miniMap.getSource('mini-nav-src');
  if (navSrc) {
    const features = activeNavTarget ? [
      {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: [toLngLat(playerState.lat, playerState.lon), toLngLat(activeNavTarget.lat, activeNavTarget.lon)]
        },
        properties: {}
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: toLngLat(activeNavTarget.lat, activeNavTarget.lon) },
        properties: {}
      }
    ] : [];
    navSrc.setData({ type: 'FeatureCollection', features });
  }
}

// ──────────────────────────────────────────
// 14. 鏡頭控制、遙測 HUD 與案件／背包彈窗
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
  if (!map || !map.getLayer('building-3d')) return;
  const el = document.getElementById('hud3DBuildingCount');
  if (!el) return;
  const minZ = isCoarsePointerOrSmallScreen() ? 13.5 : 12.5;
  if (map.getZoom() < minZ) {
    el.textContent = `放大至 Z${minZ} 顯示建築`;
    return;
  }
  try {
    const feats = map.queryRenderedFeatures({ layers: ['building-3d'] });
    // 去重跨圖磚切塊重複計數，避免數字在 28 -> 27,643 -> 2,324 間劇烈跳動
    const uniq = new Set();
    for (let i = 0; i < feats.length; i++) {
      const f = feats[i];
      if (f.id !== undefined && f.id !== null) {
        uniq.add(String(f.id));
      } else if (f.geometry && f.geometry.coordinates && f.geometry.coordinates[0] && f.geometry.coordinates[0][0]) {
        const pt = f.geometry.coordinates[0][0];
        if (Array.isArray(pt) && typeof pt[0] === 'number') {
          uniq.add(`${pt[0].toFixed(4)},${pt[1].toFixed(4)}`);
        }
      }
    }
    const count = uniq.size || feats.length;
    el.textContent = count > 0 ? `${count.toLocaleString()} 棟 (WebGL)` : '3D 建築載入中…';
  } catch (e) {
    el.textContent = '3D 建築已就緒';
  }
}

function setMap3DPitch(deg) {
  const target = Math.max(0, Math.min(60, Number(deg) || 0));
  if (map) map.easeTo({ pitch: target, duration: 320 });
  return target;
}

function resetMapOrientation() {
  if (!map) return;
  map.easeTo({ bearing: 0, duration: 320 });
  showToast('🧭 地圖方位已校準回正北 (0°)');
}
window.setMap3DPitch = setMap3DPitch;
window.resetMapOrientation = resetMapOrientation;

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

  const suspectsList = Array.isArray(c.suspects) && c.suspects.length ? c.suspects : (Array.isArray(c.characters) ? c.characters : []);
  const suspectsHtml = suspectsList.length
    ? suspectsList.map(s => typeof s === 'string' ? `<li>${escapeHtml(s)}</li>` : `<li><b>${escapeHtml(s.name || '關係人')}</b>${s.role ? `（${escapeHtml(s.role)}）` : ''}：${escapeHtml(s.alibi || s.note || s.desc || '')}</li>`).join('')
    : '<li>請至現場訪談目擊市民與商家。</li>';
  const stepsHtml = Array.isArray(c.investigationSteps) && c.investigationSteps.length
    ? `<ol style="padding-left:18px;">${c.investigationSteps.map(st => `<li>${escapeHtml(typeof st === 'string' ? st : (st.desc || st.title || ''))}</li>`).join('')}</ol>`
    : '';

  document.getElementById('caseModalBody').innerHTML = `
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

  document.getElementById('btnCaseFlyTo').hidden = isGameMode;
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
  const ownedList = backpackState.items.length
    ? `<div class="case-block"><div class="case-block-title">✅ 已持有道具與補給（${backpackState.items.length} 件）</div><div>${backpackState.items.map(id => {
        const it = ITEMS_CATALOG.find(x => x.id === id);
        return escapeHtml(it ? it.name : id);
      }).join('、')}</div></div>`
    : '';

  const itemsHtml = ITEMS_CATALOG.map(item => {
    const owned = ownedSet.has(item.id);
    const hasPrice = typeof item.price === 'number';
    const dist = (typeof item.storeLat === 'number' && typeof item.storeLon === 'number')
      ? calcDistanceMeters(playerState.lat, playerState.lon, item.storeLat, item.storeLon)
      : null;
    const canBuy = !owned && hasPrice && backpackState.money >= item.price && (dist === null || dist <= 60);
    const btnLabel = owned ? '✅ 已擁有' : (!hasPrice ? '價錢待定' : (dist !== null && dist > 60 ? `距門市 ${dist}m` : `購買 $${item.price}`));
    return `
      <div class="backpack-item">
        <div>
          <div class="backpack-item-name">${escapeHtml(item.name)}（${escapeHtml(item.use)}）</div>
          <div class="backpack-item-desc">${escapeHtml(item.priceSource || '')}</div>
        </div>
        <button type="button" class="backpack-buy-btn" data-buy-item="${escapeHtml(item.id)}" ${canBuy ? '' : 'disabled'}>${escapeHtml(btnLabel)}</button>
      </div>
    `;
  }).join('');

  body.innerHTML = `
    <div class="case-block">
      <div class="case-block-title">💰 錢包與代幣說明</div>
      <div>走近門市（&lt;45m）可現場購買補給與道具；代幣僅透過破案或問卷獲得。</div>
    </div>
    ${ownedList}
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
          showToast(`🚶 距離販售門市尚有 ${d}m，請親自步行前往！`);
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
// 15. UI 控件與事件綁定
// ──────────────────────────────────────────
function populateDropdowns() {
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
        if (isGameMode) {
          setNavTarget(s.name, s.lat, s.lon, 'sector', s.id);
        } else {
          map.flyTo({ center: toLngLat(s.lat, s.lon), zoom: 14.5, duration: 900 });
          showToast(`🧭 鏡頭已飛往【${s.name}】`);
        }
      }
      sectorSel.value = '';
    });
  }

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
      if (c) {
        if (isGameMode) {
          setNavTarget(`${c.id} ${c.title}`, c.lat, c.lon, 'case', c.id);
        } else if (map) {
          map.flyTo({ center: toLngLat(c.lat, c.lon), zoom: 16, duration: 850 });
        }
        openCaseBriefModal(c.id);
      }
      caseSel.value = '';
    });
  }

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
  document.getElementById('btnToggleGameMode').addEventListener('click', () => toggleGameMode());
  document.getElementById('btnMyLocation').addEventListener('click', requestMyGpsLocation);
  document.getElementById('btnClearNav').addEventListener('click', clearNavTarget);
  document.getElementById('btnEnterNearbyStore').addEventListener('click', () => openStoreShopModal(currentNearbyStore));

  document.getElementById('btnTogglePitch').addEventListener('click', () => {
    if (!map) return;
    const next = map.getPitch() > 5 ? 0 : 45;
    setMap3DPitch(next);
    showToast(next > 0 ? '📐 已切換至 3D 建築傾斜視角 (45°)' : '📐 已切換至平面正俯視 (0°)');
  });
  document.getElementById('btnResetNorth').addEventListener('click', resetMapOrientation);
  document.getElementById('btnToggleGhost').addEventListener('click', toggleGhostMode);
  document.getElementById('btnBackpack').addEventListener('click', openBackpackPanel);
  document.getElementById('btnToggleTerrain').addEventListener('click', () => toggleTerrain());
  document.getElementById('btnToggleRain').addEventListener('click', () => toggleRainEffect());
  document.getElementById('dayNightSelect').addEventListener('change', (e) => applyDayNightTheme(e.target.value));
  const sunSliderEl = document.getElementById('sunHourSlider');
  const sunLabelEl = document.getElementById('sunHourLabel');
  if (sunSliderEl) {
    sunSliderEl.addEventListener('input', () => {
      const h = Number(sunSliderEl.value);
      if (sunLabelEl) sunLabelEl.textContent = `${String(h).padStart(2, '0')}:00`;
      const phase = h >= 19 || h < 6 ? 'night' : (h >= 17 ? 'dusk' : 'day');
      const sel = document.getElementById('dayNightSelect');
      if (sel) sel.value = phase;
      applyDayNightTheme(phase);
    });
  }

  // 小地圖收合（手機預設收合）與點擊切換全螢幕大地圖樣式
  const minimapWidget = document.getElementById('minimapWidget');
  const btnMinimap = document.getElementById('btnToggleMinimap');
  const minimapStage = document.getElementById('minimapStage');
  const returnToGameBtn = document.getElementById('returnToGameBtn');
  if (isCoarsePointerOrSmallScreen() && minimapWidget) {
    minimapWidget.classList.add('collapsed');
    if (btnMinimap) btnMinimap.textContent = '+';
  }
  if (btnMinimap && minimapWidget) {
    btnMinimap.addEventListener('click', (e) => {
      e.stopPropagation();
      const collapsed = minimapWidget.classList.toggle('collapsed');
      btnMinimap.textContent = collapsed ? '+' : '−';
      if (!collapsed) {
        ensureMini3DMap();
        setTimeout(() => { if (miniMap) miniMap.resize(); renderMinimap(); }, 60);
      }
    });
  }
  if (minimapStage) {
    minimapStage.addEventListener('click', () => openFullMapFromGame());
    minimapStage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openFullMapFromGame();
      }
    });
  }
  if (returnToGameBtn) {
    returnToGameBtn.addEventListener('click', () => {
      openedFullMapFromGame = false;
      toggleGameMode(true);
    });
  }

  // 搜尋框輸入與篩選
  const searchInput = document.getElementById('mapSearchInput');
  const resultsBox = document.getElementById('searchResultsBox');
  if (searchInput && resultsBox) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        resultsBox.hidden = true;
        return;
      }
      const matches = searchIndex.filter(it => it.name.toLowerCase().includes(q) || it.sub.toLowerCase().includes(q)).slice(0, 12);
      if (!matches.length) {
        resultsBox.innerHTML = '<div class="search-result-item">找不到相符地點</div>';
      } else {
        resultsBox.innerHTML = matches.map((m, idx) => `
          <button type="button" class="search-result-item" data-search-idx="${idx}">
            <span>${escapeHtml(m.name)}</span>
            <span class="search-result-sub">${escapeHtml(m.sub)}</span>
          </button>
        `).join('');
        resultsBox.querySelectorAll('[data-search-idx]').forEach(btn => {
          btn.addEventListener('click', () => handleSearchSelection(matches[Number(btn.getAttribute('data-search-idx'))]));
        });
      }
      resultsBox.hidden = false;
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#searchWrap')) resultsBox.hidden = true;
    });
  }

  // Modal 關閉與動作按鈕
  document.getElementById('btnCloseCaseModal').addEventListener('click', closeCaseBriefModal);
  document.getElementById('btnCloseCaseModalFooter').addEventListener('click', closeCaseBriefModal);
  document.getElementById('btnCaseNavigate').addEventListener('click', () => {
    if (currentModalCase) {
      setNavTarget(`${currentModalCase.id} ${currentModalCase.title}`, currentModalCase.lat, currentModalCase.lon, 'case', currentModalCase.id);
      closeCaseBriefModal();
    }
  });
  document.getElementById('btnCaseFlyTo').addEventListener('click', () => {
    if (currentModalCase && map && !isGameMode) {
      map.flyTo({ center: toLngLat(currentModalCase.lat, currentModalCase.lon), zoom: 16.5, duration: 800 });
      closeCaseBriefModal();
    }
  });
  document.getElementById('btnCloseBackpackModal').addEventListener('click', closeBackpackPanel);
  document.getElementById('btnCloseStoreShopModal').addEventListener('click', closeStoreShopModal);

  ['caseBriefModal', 'backpackModal', 'storeShopModal'].forEach(id => {
    document.getElementById(id).addEventListener('click', (e) => {
      if (e.target.id === id) document.getElementById(id).hidden = true;
    });
  });

  // 行動版圖層面板開關
  const layersPanel = document.getElementById('layersPanel');
  document.getElementById('btnMobileLayers').addEventListener('click', () => layersPanel.classList.toggle('mobile-open'));
  document.getElementById('btnCloseLayers').addEventListener('click', () => layersPanel.classList.remove('mobile-open'));

  // 所有圖層切換按鈕
  document.querySelectorAll('[data-layer-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-layer-toggle');
      setLayerGroupVisible(key, !layerVisibility[key]);
    });
  });

  // 手機預設收合圖例與都加圖層折疊盒
  const isMob = isCoarsePointerOrSmallScreen();
  const legendDetails = document.getElementById('map3dLegendDetails');
  if (legendDetails) legendDetails.open = !isMob;
  const extraDetails = document.getElementById('pmtilesExtraDetails');
  if (extraDetails) extraDetails.open = !isMob;

  // 視角旋轉控制盤（支援點擊微轉、長按連續 360° 旋轉）
  const bindHoldRotateBtn = (id, dir) => {
    const el = document.getElementById(id);
    if (!el) return;
    let holdTimer = null;
    let didHold = false;
    const startHold = (e) => {
      e.preventDefault();
      didHold = false;
      holdTimer = setTimeout(() => {
        didHold = true;
        camRotateDir = dir;
        startContinuousMoveLoop();
      }, 150);
    };
    const stopHold = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (camRotateDir === dir) camRotateDir = 0;
      if (!didHold && map) {
        map.easeTo({ bearing: map.getBearing() + dir * 30, duration: 220 });
      }
      didHold = false;
    };
    el.addEventListener('pointerdown', startHold);
    el.addEventListener('pointerup', stopHold);
    el.addEventListener('pointerleave', () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (camRotateDir === dir) camRotateDir = 0;
    });
    el.addEventListener('pointercancel', () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (camRotateDir === dir) camRotateDir = 0;
    });
  };
  bindHoldRotateBtn('btnCamRotLeft', -1);
  bindHoldRotateBtn('btnCamRotRight', 1);
  const btnCamNorth = document.getElementById('btnCamRotNorth');
  if (btnCamNorth) btnCamNorth.addEventListener('click', resetMapOrientation);

  // 鍵盤連續移動（支援實體鍵碼 e.code，即使開啟注音／中文輸入法 WASD 與 Q/E/G 也能 100% 順暢移動！）
  const normalizeMoveKey = (e) => {
    const codeMap = {
      KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
      KeyQ: 'q', KeyE: 'e', KeyG: 'g',
      ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright',
      ShiftLeft: 'shift', ShiftRight: 'shift'
    };
    return codeMap[e.code] || (e.key ? e.key.toLowerCase() : '');
  };

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (e.key === 'Escape' || e.code === 'Escape') {
      closeCaseBriefModal();
      closeBackpackPanel();
      closeStoreShopModal();
      if (activePopup) activePopup.remove();
      return;
    }
    const k = normalizeMoveKey(e);
    if (k === 'g') {
      e.preventDefault();
      toggleGhostMode();
      return;
    }
    if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      if (k !== 'shift') e.preventDefault();
      pressedKeys.add(k);
      startContinuousMoveLoop();
    }
  });

  window.addEventListener('keyup', (e) => {
    pressedKeys.delete(normalizeMoveKey(e));
    if (e.key) pressedKeys.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    pressedKeys.clear();
    camRotateDir = 0;
    joystickVec.active = false;
    joystickVec.x = 0;
    joystickVec.y = 0;
    const knob = document.getElementById('joystickKnob');
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  });

  initVirtualJoystick();
}

// ──────────────────────────────────────────
// 16. 啟動純 MapLibre 3D 單引擎主程式
// ──────────────────────────────────────────
function initPureMapLibre3D() {
  if (typeof maplibregl === 'undefined' || typeof pmtiles === 'undefined') {
    showToast('⚠️ MapLibre GL JS 或 PMTiles 套件尚未載入');
    return;
  }

  loadBackpackState();
  buildSearchIndex();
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
    maxZoom: 23,
    interactive: true,
    keyboard: false, // 關閉 MapLibre 內建方向鍵攔截，避免點擊地圖後 WASD／方向鍵失效
    antialias: false,
    fadeDuration: 0,
    maxTileCacheSize: 50,
    localIdeographFontFamily: 'PingFang TC, Microsoft JhengHei, Noto Serif CJK TC, sans-serif',
    attributionControl: { compact: true, customAttribution: '© OpenStreetMap contributors' }
  });

  window.map = map;
  window.map3d = map;

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');

  const hideMapLoadingOverlay = () => {
    const ov = document.getElementById('mapLoadingOverlay');
    if (ov) {
      ov.classList.add('hidden');
      ov.hidden = true;
    }
  };

  let initialTilesRendered = false;
  let firstTileSeenAt = 0;
  let retryCount = 0;

  // 預熱 PMTiles Range 連線（避免 GitHub Pages CDN 首次冷啟動卡頓空白）
  const httpTileUrl = getMapLibre3DTileUrl().replace(/^pmtiles:\/\//, '');
  if (typeof fetch === 'function' && /^https?:/i.test(httpTileUrl)) {
    fetch(httpTileUrl, { headers: { Range: 'bytes=0-16383' }, mode: 'cors' }).catch(() => {});
  }

  const retryBtn = document.getElementById('btnRetryMapLoad');
  const loadingText = document.getElementById('mapLoadingText');
  const triggerTileReload = () => {
    retryCount++;
    if (loadingText) loadingText.textContent = `🔄 正在重新連線載入 3D 圖磚（第 ${retryCount} 次）…`;
    if (retryBtn) retryBtn.hidden = true;
    try {
      map.setStyle(buildPure3DStyle());
    } catch (_) {}
  };
  if (retryBtn) retryBtn.addEventListener('click', triggerTileReload);

  const finishInitialRender = () => {
    if (initialTilesRendered) return;
    initialTilesRendered = true;
    hideMapLoadingOverlay();
    ensurePlayerOnOpenStreet();
    snapVisibleStoresOffRoof();
    snapVisibleCasesOffRoof();
    updateCameraHUD();
    updateBuildingCountHUD();
    updatePlayerRealWorldScale();
    // 延後到首幀圖磚完全補齊後再啟動路人車流，避免 250ms setData 搶佔圖磚解碼
    if (layerVisibility.simCrowd && !simCrowdState.timer) {
      setTimeout(() => { if (layerVisibility.simCrowd) startSimCrowd(); }, 500);
    }
  };

  // 每 500ms 檢查視野內圖磚是否已補齊（等 map.areTilesLoaded() 或首塊後滿 2.5s 且建築數充足，避免只載入 28 棟就提早關閉遮罩）
  const startupPollTimer = setInterval(() => {
    if (!map) return;
    try {
      const bHits = map.getLayer('building-3d') ? map.queryRenderedFeatures({ layers: ['building-3d'] }) : [];
      const rHits = map.getLayer('road') ? map.queryRenderedFeatures({ layers: ['road'] }) : [];
      if (bHits.length > 0 || rHits.length > 0) {
        if (!firstTileSeenAt) firstTileSeenAt = Date.now();
        updateBuildingCountHUD();
        const allTilesReady = typeof map.areTilesLoaded === 'function' ? map.areTilesLoaded() : false;
        const settled = (Date.now() - firstTileSeenAt) > 2500 && (bHits.length >= 80 || rHits.length >= 20);
        if (allTilesReady || settled) {
          clearInterval(startupPollTimer);
          finishInitialRender();
        }
      }
    } catch (_) {}
  }, 500);

  // 若 15 秒仍完全沒畫出任何圖磚，才顯示手動重試按鈕（絕不中途取消正在下載的圖磚）
  setTimeout(() => {
    if (!initialTilesRendered) {
      if (loadingText) loadingText.textContent = '⚠️ 圖磚載入較慢，請點重試或稍候';
      if (retryBtn) retryBtn.hidden = false;
    }
  }, 15000);

  map.on('style.load', () => {
    if (!map.getSource('cases-src')) {
      addAllGameGeoJSONLayers();
      if (!playerMarker) initPlayerMarker();
      applyDayNightTheme(currentDayNightMode || 'auto');
    }
  });

  map.on('sourcedata', (e) => {
    if (e && e.sourceId === 'merged' && e.isSourceLoaded) {
      updateBuildingCountHUD();
      if (!initialTilesRendered) finishInitialRender();
    }
  });

  map.on('load', () => {
    addAllGameGeoJSONLayers();
    initPlayerMarker();
    applyDayNightTheme(currentDayNightMode || 'auto');
    updateCameraHUD();
    updateBuildingCountHUD();
    checkNearbyStore();
    renderMinimap();
  });

  map.on('idle', () => {
    updateBuildingCountHUD();
    if (!initialTilesRendered) finishInitialRender();
  });

  map.on('move', () => {
    updateCameraHUD();
    updatePlayerRealWorldScale();
  });
  map.on('styleimagemissing', (e) => {
    if (e && e.id === 'pixel-tree-3d' && !map.hasImage('pixel-tree-3d')) {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * 4, y * 4, w * 4, h * 4); };
      px(4, 14, 8, 2, 'rgba(15,23,42,0.28)');
      px(6, 10, 4, 5, '#4a2e1b'); px(7, 10, 2, 5, '#7c4d2b'); px(7, 11, 1, 3, '#9a653e');
      px(4, 2, 8, 9, '#1f4d28'); px(3, 3, 10, 7, '#1f4d28'); px(2, 5, 12, 4, '#1f4d28');
      px(4, 3, 8, 7, '#2f7a3d'); px(3, 4, 10, 5, '#2f7a3d');
      px(4, 3, 6, 4, '#4aa356'); px(5, 2, 5, 3, '#68bf6e'); px(5, 3, 3, 2, '#8cd689');
      map.addImage('pixel-tree-3d', ctx.getImageData(0, 0, 64, 64), { pixelRatio: 2 });
    }
  });

  map.on('moveend', () => {
    updateCameraHUD();
    updateBuildingCountHUD();
    updatePlayerRealWorldScale();
    snapVisibleStoresOffRoof();
    snapVisibleCasesOffRoof();
    saveState();
  });
  map.on('zoomend', () => {
    updateCameraHUD();
    updateBuildingCountHUD();
    updatePlayerRealWorldScale();
    if (map.getZoom() >= 15.8) {
      ensurePlayerOnOpenStreet();
      snapVisibleStoresOffRoof();
      snapVisibleCasesOffRoof();
    }
    // 瀏覽模式放大到街道層級（Z16+）時，確保出生點周邊馬路／人行道看得到路人與車輛
    if (layerVisibility.simCrowd && map.getZoom() >= 16) {
      if (!simCrowdState.timer) startSimCrowd();
      else tickSimCrowd();
    }
  });

  // 小地圖低更新率 450ms（搭配 2D 平面建築大幅省電省 GPU）
  setInterval(renderMinimap, 450);

  map.on('error', (e) => {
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
