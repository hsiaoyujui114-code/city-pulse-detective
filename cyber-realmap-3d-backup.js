/* ==========================================================================
   雙北漫遊：都會行蹤 — 3D 街道地圖重做版（純 MapLibre GL JS 5.24.1 單引擎）
   架構原則：乾淨模組化、不疊補丁、沿用 tiles/shuangbei-full.pmtiles
   ========================================================================== */
'use strict';

// ──────────────────────────────────────────────────────────────────────────
// 1. 常數、共用只讀資料與全域狀態
// ──────────────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'CYBER_REALMAP_3D_REBUILD_V2';
const BACKPACK_STORAGE_KEY = 'DETECTIVE_BACKPACK_V1';
const DEFAULT_CENTER = { lat: 25.0468, lon: 121.5170 }; // 台北車站南側忠孝西路
const DEFAULT_ZOOM = 15.5;
const DEFAULT_PITCH = 45;
const DEFAULT_BEARING = 0;
const GAME_MODE_ZOOM = 18.2;
const GAME_MODE_PITCH = 34;
const DEFAULT_PLAYER_SPAWN = { lat: 25.04668, lon: 121.51685 }; // 忠孝西路一段北側站前開闊廣場人行道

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

const MAJOR_LANDMARK_HEIGHTS = [
  { name: '台北 101', height: 508, lat: 25.03396, lon: 121.56447 },
  { name: '南山廣場', height: 272, lat: 25.03425, lon: 121.56686 },
  { name: '新光摩天樓', height: 244, lat: 25.04628, lon: 121.51525 },
  { name: '國泰置地廣場', height: 212, lat: 25.04015, lon: 121.56665 },
  { name: '圓山大飯店', height: 87, lat: 25.07865, lon: 121.52625 },
  { name: '中正紀念堂', height: 70, lat: 25.03468, lon: 121.52186 },
  { name: '台北車站', height: 48, lat: 25.04780, lon: 121.51700 }
];

const SHUANGBEI_LEARNING_VENUES = [
  { id: 'venue_shilin_science', name: '國立臺灣科學教育館微型實驗台', sector: '士林特區', lat: 25.0958, lon: 121.5165, addr: '士林區士商路 189 號', icon: '🏛️' },
  { id: 'venue_tpl_library', name: '台北市立圖書館總館知識中心', sector: '大安特區', lat: 25.0298, lon: 121.5368, addr: '大安區建國南路二段 125 號', icon: '📚' },
  { id: 'venue_tamsui_customs', name: '淡水海關碼頭故事館開港歷史館', sector: '淡水特區', lat: 25.1724, lon: 121.4371, addr: '淡水區中正路 259 號', icon: '⚓' },
  { id: 'venue_dadaocheng_herb', name: '大稻埕迪化街中藥博物館微型工坊', sector: '大同特區', lat: 25.0558, lon: 121.5098, addr: '大同區迪化街一段', icon: '🧪' }
];

const ACCESSIBLE_BUILDINGS = [
  { id: 'b_office', name: '都會調查員重慶南路事務所', icon: '🚪', lat: 25.0425, lon: 121.5072 },
  { id: 'b_seven_main', name: '7-Eleven 站前旗艦門市', icon: '🏪', lat: 25.0468, lon: 121.5162 },
  { id: 'b_fm_ximen', name: '全家 FamilyMart 西門成都店', icon: '🏪', lat: 25.0422, lon: 121.5065 },
  { id: 'b_starbucks_cq', name: '星巴克 重慶漢口門市', icon: '☕', lat: 25.0440, lon: 121.5140 },
  { id: 'b_fongda_cafe', name: '蜂大咖啡 西門老牌門市', icon: '☕', lat: 25.0430, lon: 121.5070 }
];

const MAP3D_STOPS = [
  { label: '1-1', name: '廣州街胡椒餅攤', lngLat: [121.5002, 25.0368] },
  { label: '1-2', name: '剝皮寮', lngLat: [121.4997, 25.0373] },
  { label: '1-3', name: '青山宮', lngLat: [121.4997, 25.0383] },
  { label: '1-4', name: '清水巖', lngLat: [121.5010, 25.0366] },
  { label: '1-5', name: '西門町', lngLat: [121.5081, 25.0422] },
  { label: '1-6', name: '龍山寺', lngLat: [121.4995, 25.0355] },
  { label: '2-1', name: '迪化街中藥行', lngLat: [121.5108, 25.0555] },
  { label: '2-2', name: '永樂布莊', lngLat: [121.5105, 25.0550] },
  { label: '2-3', name: '北門廣場', lngLat: [121.5108, 25.0486] },
  { label: '2-4', name: '台北郵局', lngLat: [121.5114, 25.0477] },
  { label: '2-5', name: '當代藝術館', lngLat: [121.5195, 25.0500] },
  { label: '2-6', name: '中山地下街', lngLat: [121.5195, 25.0530] },
  { label: '2-7', name: '華山', lngLat: [121.5294, 25.0448] },
  { label: '站', name: '台北車站', lngLat: [121.5170, 25.0478] },
  { label: '3-1', name: '海關碼頭', lngLat: [121.43195, 25.1745] },
  { label: '3-2', name: '紅毛城', lngLat: [121.43292, 25.17538] },
  { label: '3-3', name: '偕醫館', lngLat: [121.43853, 25.17182] },
  { label: '3-4', name: '重建街防空洞', lngLat: [121.4418, 25.1708] },
  { label: '3-5', name: '渡船頭阿給老店', lngLat: [121.4414, 25.16968] },
  { label: '4-1', name: '北投旅館', lngLat: [121.5138, 25.1392] },
  { label: '4-2', name: '溫泉博物館', lngLat: [121.50715, 25.13659] },
  { label: '4-3', name: '科教館', lngLat: [121.51671, 25.09612] },
  { label: '4-4', name: '天文館', lngLat: [121.51833, 25.09617] },
  { label: '4-5', name: '士林夜市冰品攤', lngLat: [121.5245, 25.0885] },
  { label: '5-1', name: '林家花園', lngLat: [121.4563, 25.0114] },
  { label: '5-2', name: '林家花園南門', lngLat: [121.4543, 25.0098] },
  { label: '5-3', name: '製鼓館', lngLat: [121.4510, 25.0345] },
  { label: '5-4', name: '緬甸街', lngLat: [121.50753, 24.98506] },
  { label: '5-5', name: '世界豆漿大王', lngLat: [121.51612, 25.01548] },
  { label: '5-6', name: '空軍一村', lngLat: [121.49880, 25.05764] },
  { label: '6-1', name: '三峽染坊', lngLat: [121.3695, 24.9335] },
  { label: '6-2', name: '鶯歌陶瓷老街', lngLat: [121.3495, 24.9525] },
  { label: '7-1', name: '貓空纜車站', lngLat: [121.588, 24.968] },
  { label: '7-2', name: '黃金博物館', lngLat: [121.85612, 25.10846] },
  { label: '7-3', name: '醉月湖', lngLat: [121.53767, 25.01997] },
  { label: '7-4', name: '竹子湖花田', lngLat: [121.535, 25.174] }
];

const MICRO_FURNITURE_LIST = [
  { icon: 'icon-micro-exit', label: 'Z1 出口', searchName: '台北車站 Z1 出口', lat: 25.04642, lon: 121.51660 },
  { icon: 'icon-micro-exit', label: 'Z2 出口', searchName: '台北車站 Z2 出口', lat: 25.04642, lon: 121.51615 },
  { icon: 'icon-micro-exit', label: 'Z4 出口', searchName: '台北車站 Z4 出口', lat: 25.04640, lon: 121.51695 },
  { icon: 'icon-micro-exit', label: 'M3 出口', searchName: '台北車站 M3 出口', lat: 25.04668, lon: 121.51845 },
  { icon: 'icon-micro-exit', label: 'M4 出口', searchName: '台北車站 M4 出口', lat: 25.04670, lon: 121.51775 },
  { icon: 'icon-micro-exit', label: 'M5 出口', searchName: '台北車站 M5 出口', lat: 25.04642, lon: 121.51740 },
  { icon: 'icon-micro-exit', label: 'M6 出口', searchName: '台北車站 M6 出口', lat: 25.04640, lon: 121.51815 },
  { icon: 'icon-micro-exit', label: '西門 1 出口', searchName: '西門站 1 號出口', lat: 25.04232, lon: 121.50780 },
  { icon: 'icon-micro-exit', label: '西門 6 出口', searchName: '西門站 6 號出口', lat: 25.04238, lon: 121.50830 },
  { icon: 'icon-micro-shelter', label: '北車西向候車亭', lat: 25.04660, lon: 121.51625 },
  { icon: 'icon-micro-shelter', label: '北車東向候車亭', lat: 25.04652, lon: 121.51775 },
  { icon: 'icon-micro-shelter', label: '館前路候車亭', lat: 25.04560, lon: 121.51702 },
  { icon: 'icon-micro-shelter', label: '西門站候車亭', lat: 25.04280, lon: 121.50855 },
  { icon: 'icon-micro-postbox', label: '中華郵政郵筒', lat: 25.04638, lon: 121.51672 },
  { icon: 'icon-micro-postbox', label: '重慶南路郵筒', lat: 25.04500, lon: 121.51365 },
  { icon: 'icon-micro-hydrant', label: '消防栓', lat: 25.04638, lon: 121.51608 },
  { icon: 'icon-micro-hydrant', label: '消防栓', lat: 25.04490, lon: 121.51688 }
];

const TAIPEI_BUS_LANES = [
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

const MICRO_CROSSINGS = [
  [[25.04654, 121.51662], [25.04628, 121.51660]], [[25.04650, 121.51738], [25.04624, 121.51736]],
  [[25.04622, 121.51676], [25.04620, 121.51724]], [[25.04664, 121.51595], [25.04638, 121.51589]],
  [[25.04692, 121.51492], [25.04668, 121.51488]], [[25.04480, 121.51670], [25.04480, 121.51740]],
  [[25.04550, 121.51670], [25.04550, 121.51740]], [[25.04230, 121.50800], [25.04230, 121.50890]]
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

// 全域狀態
let map = null;
let miniMap = null;
let miniMapReady = false;
let miniMapLastSyncKey = '';
let activePopup = null;
let playerMarker = null;
let isGameMode = false;
let openedFullMapFromGame = false;
let currentModalCase = null;
let currentNearbyStore = null;
let activeNavTarget = null;
let selectedStoreBrand = 'all';
let currentDayNightMode = 'day';
let isTerrainEnabled = false;
let terrainPausedForGameMode = false;
let isRainEnabled = false;
let toastTimer = null;
let lastBlockToastMs = 0;
let searchIndex = [];

const playerState = { lat: DEFAULT_PLAYER_SPAWN.lat, lon: DEFAULT_PLAYER_SPAWN.lon, heading: 0, ghost: false, walking: false };
let backpackState = { money: 200, tokens: 0, items: [] };
const pressedKeys = new Set();
const joystickVec = { x: 0, y: 0, active: false };
let camRotateDir = 0;
let moveRafId = null;
let lastMoveFrameMs = 0;
let playerWalkAnimTimer = null;
let playerWalkFrameIdx = 1;

// 量距離工具狀態
const measureState = { active: false, points: [] };

// 路人與車流狀態
const simCrowdState = { timer: null, vehTimer: null, lastVehTickMs: 0, npcs: [], vehicles: [], roadPolylines: [], lastRoadPoolRefreshMs: 0, stepPhase: 1 };

// 下雨特效狀態（預設 OFF）
const rainState = { rafId: null, lastDrawMs: 0, drops: [] };

// 屋頂淨化快取（依縮放層級分桶，進入街道近景時重新驗證避免 3D 建築立面穿幫）
const snappedStoreCache = new Map();
const snappedCaseCache = new Map();
const snappedFurnitureCache = new Map();
const storeOnRoofSet = new Set();
const caseOnRoofSet = new Set();
const lastSafePlayerPos = { lat: DEFAULT_PLAYER_SPAWN.lat, lon: DEFAULT_PLAYER_SPAWN.lon };
let lastSnapZoomBucket = 0;

// 圖層開關（核心 ON，其餘細節預設 OFF 依需求開啟）
const layerVisibility = {
  cases: true,
  stores: true,
  transit: true,
  trees3d: true,
  streetMicro: true,
  simCrowd: true,
  boundary: true,
  placeLabels: true,
  waterwayLabels: true,
  peakLabels: true,
  shops: false,
  busStops: false,
  youbike: false,
  bikeLane: false,
  parking: false,
  toilet: false,
  streetLamps: false,
  landmarkHeights: false,
  special: false,
  stops36: false,
  sectors: false,
  poiLabels: false,
  buildingLine: false
};

const LAYER_GROUPS = {
  cases: ['cases-circle', 'cases-label'],
  stores: ['stores-circle', 'stores-label', 'nearby-store-ring'],
  transit: ['transit-lines-casing', 'transit-lines', 'transit-stations-circle', 'transit-stations-label', 'rail-casing', 'rail-line', 'rail-label'],
  trees3d: ['clean-trees-layer'],
  streetMicro: ['bus-dedicated-lane', 'bus-dedicated-lane-label', 'street-micro-crossings', 'street-micro-furniture'],
  simCrowd: ['sim-crowd-webgl'],
  boundary: ['boundary'],
  placeLabels: ['place-label-1', 'place-label-2', 'place-label-3'],
  waterwayLabels: ['waterway-label-river', 'waterway-label-stream'],
  peakLabels: ['peak-label'],
  shops: ['shop-label-2', 'shop-label-3'],
  busStops: ['bus-stop-dot', 'bus-stop-label'],
  youbike: ['youbike-dot', 'youbike-label'],
  bikeLane: ['bike-lane'],
  parking: ['parking-dot', 'parking-label'],
  toilet: ['toilet-label'],
  streetLamps: ['street-lamp-glow', 'street-lamp-dot', 'night-street-lamp-glow', 'night-street-lamp-core'],
  landmarkHeights: ['landmark-height-label'],
  special: ['special-circle', 'special-label'],
  stops36: ['stops36-circle', 'stops36-label'],
  sectors: ['sectors-circle', 'sectors-label'],
  poiLabels: ['poi-label-1', 'poi-label-2', 'poi-label-3'],
  buildingLine: ['building-line']
};

// ──────────────────────────────────────────────────────────────────────────
// 2. 基礎工具函式
// ──────────────────────────────────────────────────────────────────────────
function toLngLat(lat, lon) { return [lon, lat]; }

function isMobileScreen() {
  return typeof window !== 'undefined' && window.innerWidth <= 900;
}

function getTileUrl() {
  if (typeof window !== 'undefined' && window.location && window.location.href) {
    return 'pmtiles://' + new URL('tiles/shuangbei-full.pmtiles', window.location.href).href;
  }
  return 'pmtiles://tiles/shuangbei-full.pmtiles';
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function calcDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatDistance(meters) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${meters} m`;
}

function showToast(msg) {
  const el = document.getElementById('navToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function showPopup(lngLat, html) {
  if (activePopup) activePopup.remove();
  activePopup = new maplibregl.Popup({ offset: 14, closeButton: true, maxWidth: '300px' })
    .setLngLat(lngLat).setHTML(html).addTo(map);
}

// ──────────────────────────────────────────────────────────────────────────
// 3. 空間幾何碰撞與街道精準放置引擎（杜絕屋頂標籤、車道樹點、亂走人車）
// ──────────────────────────────────────────────────────────────────────────
function hasRenderedBuildings() {
  if (buildingPolyCache.list.length > 0) return true;
  if (!map || !map.getLayer('building-footprint-hit')) return false;
  try {
    const hits = map.queryRenderedFeatures({ layers: ['building-footprint-hit'] });
    return hits && hits.length > 0;
  } catch (_) { return false; }
}

function isPointInsideBuilding(lat, lon, padPx = 6) {
  if (!map || !map.getLayer('building-footprint-hit')) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const hits = map.queryRenderedFeatures([[pt.x - padPx, pt.y - padPx], [pt.x + padPx, pt.y + padPx]], { layers: ['building-footprint-hit'] });
    return hits && hits.length > 0;
  } catch (_) { return false; }
}

// 直接偵測該點在螢幕空間是否落在 3D 擠出建築的屋頂或牆面上（杜絕標籤／圖釘印在屋頂牆上）
function isPointOn3DBuilding(lat, lon, padPx = 8) {
  if (!map || !map.getLayer('building-3d')) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const hits = map.queryRenderedFeatures([[pt.x - padPx, pt.y - padPx], [pt.x + padPx, pt.y + padPx]], { layers: ['building-3d'] });
    return hits && hits.length > 0;
  } catch (_) { return false; }
}

// 嚴格檢查：2D 建築底面 OR 3D 建築屋頂／牆面投影（杜絕任何物件或標籤印在建築上）
function isPointVisuallyOnBuilding(lat, lon, padPx = 10) {
  if (isPointInsideBuilding(lat, lon, padPx)) return true;
  if (isPointOn3DBuilding(lat, lon, Math.max(6, Math.round(padPx * 0.8)))) return true;
  return false;
}

// 純數學多邊形建築碰撞快取（直接解析 PMTiles building 向量多邊形，絕不受 WebGL 渲染幀延遲影響！）
const buildingPolyCache = { list: [], lastRefreshMs: 0, centerLat: 0, centerLon: 0 };

function pointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const intersect = ((yi > lat) !== (yj > lat)) && (lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function refreshBuildingPolygonsCache(force = false) {
  if (!map) return;
  const now = Date.now();
  const refLat = isGameMode ? playerState.lat : map.getCenter().lat;
  const refLon = isGameMode ? playerState.lon : map.getCenter().lng;
  const movedFar = calcDistanceMeters(refLat, refLon, buildingPolyCache.centerLat, buildingPolyCache.centerLon) > 45;
  if (!force && !movedFar && buildingPolyCache.list.length > 0 && now - buildingPolyCache.lastRefreshMs < 2000) return;

  buildingPolyCache.lastRefreshMs = now;
  buildingPolyCache.centerLat = refLat;
  buildingPolyCache.centerLon = refLon;

  const polys = [];
  const maxSpan = 0.0022; // 玩家周邊 ~240m 內的所有建築多邊形
  try {
    const feats = map.querySourceFeatures('merged', { sourceLayer: 'building' });
    const addPoly = (rings) => {
      if (!Array.isArray(rings) || !rings.length || !Array.isArray(rings[0]) || rings[0].length < 3) return;
      const outer = rings[0];
      let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
      for (let k = 0; k < outer.length; k++) {
        const pt = outer[k];
        if (pt[0] < minLon) minLon = pt[0];
        if (pt[0] > maxLon) maxLon = pt[0];
        if (pt[1] < minLat) minLat = pt[1];
        if (pt[1] > maxLat) maxLat = pt[1];
      }
      if (maxLat < refLat - maxSpan || minLat > refLat + maxSpan || maxLon < refLon - maxSpan || minLon > refLon + maxSpan) return;
      polys.push({ minLon, maxLon, minLat, maxLat, rings });
    };
    for (let i = 0; i < feats.length; i++) {
      const g = feats[i] && feats[i].geometry;
      if (!g) continue;
      if (g.type === 'Polygon') addPoly(g.coordinates);
      else if (g.type === 'MultiPolygon') {
        for (let m = 0; m < g.coordinates.length; m++) addPoly(g.coordinates[m]);
      }
    }
  } catch (_) {}
  if (polys.length > 0) buildingPolyCache.list = polys;
}

function isPointInBuildingPolygons(lat, lon) {
  const list = buildingPolyCache.list;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (lon < p.minLon || lon > p.maxLon || lat < p.minLat || lat > p.maxLat) continue;
    if (!pointInRing(lon, lat, p.rings[0])) continue;
    // 排除中庭天井（內洞）
    let inHole = false;
    for (let h = 1; h < p.rings.length; h++) {
      if (pointInRing(lon, lat, p.rings[h])) { inHole = true; break; }
    }
    if (!inHole) return true;
  }
  return false;
}

// 玩家純數學向量多邊形碰撞檢查（<0.02ms，60fps 零卡頓；僅在多邊形快取為空時才退回畫面查表）
function isPlayerFootprintBlocked(lat, lon) {
  if (!map || !map.getLayer('building-footprint-hit')) return false;
  refreshBuildingPolygonsCache(false);
  const useScreenFallback = buildingPolyCache.list.length === 0;
  const rLat = 0.000022; // ~2.4m
  const rLon = 0.000024;
  const pts = [
    [lat, lon],
    [lat + rLat, lon],
    [lat - rLat, lon],
    [lat, lon + rLon],
    [lat, lon - rLon]
  ];
  for (let i = 0; i < pts.length; i++) {
    if (isPointInBuildingPolygons(pts[i][0], pts[i][1])) return true;
    if (useScreenFallback && isPointInsideBuilding(pts[i][0], pts[i][1], 2)) return true;
  }
  return false;
}

function isPointInPark(lat, lon, padPx = 3) {
  if (!map) return false;
  const layers = ['park', 'park-overview'].filter(id => map.getLayer(id));
  if (!layers.length) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const hits = map.queryRenderedFeatures([[pt.x - padPx, pt.y - padPx], [pt.x + padPx, pt.y + padPx]], { layers });
    return hits && hits.length > 0;
  } catch (_) { return false; }
}

function isPointOnRoad(lat, lon, padPx = 3) {
  if (!map || !map.getLayer('road') || map.getZoom() < 15.5) return false;
  if (isPointInsideBuilding(lat, lon, 6)) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const hits = map.queryRenderedFeatures([[pt.x - padPx, pt.y - padPx], [pt.x + padPx, pt.y + padPx]], { layers: ['road'] });
    return hits && hits.length > 0;
  } catch (_) { return false; }
}

function isPointOnSidewalk(lat, lon, roadPadPx = 5, bldgPadPx = 10) {
  if (!map || !map.getLayer('road-sidewalk') || map.getZoom() < 15.8) return false;
  if (isPointInsideBuilding(lat, lon, bldgPadPx)) return false;
  try {
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    const sw = map.queryRenderedFeatures([[pt.x - 2, pt.y - 2], [pt.x + 2, pt.y + 2]], { layers: ['road-sidewalk'] });
    if (!sw.length) return false;
    const rd = map.getLayer('road')
      ? map.queryRenderedFeatures([[pt.x - roadPadPx, pt.y - roadPadPx], [pt.x + roadPadPx, pt.y + roadPadPx]], { layers: ['road'] })
      : [];
    return rd.length === 0;
  } catch (_) { return false; }
}

function findNearestStreetPoint(lat, lon, avoid3D = true) {
  const radii = [0.00009, 0.00016, 0.00025, 0.00036, 0.00050, 0.00068, 0.00090, 0.00125, 0.00165, 0.00205];
  // Pass 0: 嚴格人行道且不被 3D 建築立面覆蓋
  // Pass 1: 任何開闊道路／人行道且不被 3D 建築覆蓋
  // Pass 2: 避開 2D 建築底面（緊急逃生保底）
  for (let pass = 0; pass < 3; pass++) {
    for (let rIdx = 0; rIdx < radii.length; rIdx++) {
      const r = radii[rIdx];
      for (let a = 0; a < 16; a++) {
        const ang = (a * Math.PI * 2) / 16;
        const cLat = lat + Math.sin(ang) * r;
        const cLon = lon + Math.cos(ang) * r * 1.1;
        if (pass === 0) {
          if (isPointOnSidewalk(cLat, cLon, 4, 10) && (!avoid3D || !isPointOn3DBuilding(cLat, cLon, 8))) {
            return { lat: cLat, lon: cLon };
          }
        } else if (pass === 1) {
          if (!isPointInsideBuilding(cLat, cLon, 10) && (!avoid3D || !isPointOn3DBuilding(cLat, cLon, 8)) && (isPointOnSidewalk(cLat, cLon, 2, 8) || isPointOnRoad(cLat, cLon, 2))) {
            return { lat: cLat, lon: cLon };
          }
        } else {
          if (!isPlayerFootprintBlocked(cLat, cLon) && !isPointInsideBuilding(cLat, cLon, 8)) {
            return { lat: cLat, lon: cLon };
          }
        }
      }
    }
  }
  return null;
}

// 強制將視野內的 377 門市、50 案件與街景設施（出口／郵筒／候車亭）外推到開闊人行道，杜絕屋頂牆面貼字！
function snapVisiblePointsOffRoofs() {
  if (!map || map.getZoom() < 15.6 || !hasRenderedBuildings()) return;
  const bounds = map.getBounds();
  if (!bounds) return;

  // 縮放跨過街道近景門檻時重驗一次，確保遊戲模式 Z20.6 下零屋頂標籤
  const zBucket = map.getZoom() >= 18.0 ? 2 : 1;
  if (zBucket !== lastSnapZoomBucket) {
    lastSnapZoomBucket = zBucket;
    snappedStoreCache.clear();
    snappedCaseCache.clear();
    snappedFurnitureCache.clear();
  }

  let storesChanged = false;
  for (let i = 0; i < STORES_LIST.length; i++) {
    const s = STORES_LIST[i];
    if (typeof s.lat !== 'number' || typeof s.lon !== 'number') continue;
    const key = s.id || s.name;
    if (snappedStoreCache.has(key) || !bounds.contains([s.lon, s.lat])) continue;
    if (isPointVisuallyOnBuilding(s.lat, s.lon, 10)) {
      const nudged = findNearestStreetPoint(s.lat, s.lon, true);
      if (nudged) {
        s.lat = nudged.lat;
        s.lon = nudged.lon;
        storeOnRoofSet.delete(key);
        storesChanged = true;
      } else {
        storeOnRoofSet.add(key);
        storesChanged = true;
      }
    } else if (storeOnRoofSet.has(key)) {
      storeOnRoofSet.delete(key);
      storesChanged = true;
    }
    snappedStoreCache.set(key, true);
  }
  if (storesChanged) {
    const src = map.getSource('stores-src');
    if (src) src.setData(buildStoresGeoJSON(selectedStoreBrand));
    checkNearbyStore();
  }

  let casesChanged = false;
  for (let i = 0; i < CASES_LIST.length; i++) {
    const c = CASES_LIST[i];
    if (typeof c.lat !== 'number' || typeof c.lon !== 'number') continue;
    if (snappedCaseCache.has(c.id) || !bounds.contains([c.lon, c.lat])) continue;
    if (isPointVisuallyOnBuilding(c.lat, c.lon, 16)) {
      const nudged = findNearestStreetPoint(c.lat, c.lon, true);
      if (nudged && !isPointVisuallyOnBuilding(nudged.lat, nudged.lon, 10)) {
        c.lat = nudged.lat;
        c.lon = nudged.lon;
        caseOnRoofSet.delete(c.id);
        casesChanged = true;
      } else if (nudged) {
        c.lat = nudged.lat;
        c.lon = nudged.lon;
        caseOnRoofSet.delete(c.id);
        casesChanged = true;
      } else {
        caseOnRoofSet.add(c.id);
        casesChanged = true;
      }
    } else if (caseOnRoofSet.has(c.id)) {
      caseOnRoofSet.delete(c.id);
      casesChanged = true;
    }
    snappedCaseCache.set(c.id, true);
  }
  if (casesChanged) {
    const src = map.getSource('cases-src');
    if (src) src.setData(buildCasesGeoJSON());
  }

  // 街景微設施（捷運出口 Z1/Z4、郵筒、候車亭）同步外推離建築屋頂與牆面
  let furnChanged = false;
  for (let i = 0; i < MICRO_FURNITURE_LIST.length; i++) {
    const f = MICRO_FURNITURE_LIST[i];
    const key = `f_${i}`;
    if (snappedFurnitureCache.has(key) || !bounds.contains([f.lon, f.lat])) continue;
    if (isPointVisuallyOnBuilding(f.lat, f.lon, 9)) {
      const nudged = findNearestStreetPoint(f.lat, f.lon, true);
      if (nudged) {
        f.lat = nudged.lat;
        f.lon = nudged.lon;
        furnChanged = true;
      }
    }
    snappedFurnitureCache.set(key, true);
  }
  if (furnChanged) {
    const src = map.getSource('street-micro-furniture-src');
    if (src) {
      src.setData({
        type: 'FeatureCollection',
        features: MICRO_FURNITURE_LIST.map(f => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: toLngLat(f.lat, f.lon) },
          properties: { icon: f.icon, label: f.label }
        }))
      });
    }
  }
}

// 乾淨 3D 樹過濾器：樹只出現在「公園綠地」或「人行道／站前廣場緣」，嚴格剔除屋頂、牆邊、建築多邊形與柏油車道！
function refreshCleanTreesInView() {
  if (!map || !map.getSource('clean-trees-src')) return;
  const src = map.getSource('clean-trees-src');
  const z = map.getZoom();
  if (!layerVisibility.trees3d || z < 14.5) {
    src.setData({ type: 'FeatureCollection', features: [] });
    return;
  }
  try {
    refreshBuildingPolygonsCache(false);
    const rawTrees = map.querySourceFeatures('merged', { sourceLayer: 'tree' });
    const bounds = map.getBounds();
    const seen = new Set();
    const cleanFeatures = [];
    const isValidTreeSpot = (lat, lon) => {
      if (!bounds.contains([lon, lat])) return false;
      if (isPointInBuildingPolygons(lat, lon)) return false;
      if (isPointOnRoad(lat, lon, 4)) return false;
      if (isPointInsideBuilding(lat, lon, 6) || isPointOn3DBuilding(lat, lon, 5)) return false;
      return true;
    };
    const pushTree = (lat, lon) => {
      const k = `${lat.toFixed(4)},${lon.toFixed(4)}`;
      if (seen.has(k)) return false;
      if (!isValidTreeSpot(lat, lon)) return false;
      seen.add(k);
      cleanFeatures.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lon, lat] },
        properties: {}
      });
      return true;
    };

    // 1. 先納入 PMTiles 既有真實樹點
    for (let i = 0; i < rawTrees.length; i++) {
      const f = rawTrees[i];
      if (!f.geometry) continue;
      let lon, lat;
      if (f.geometry.type === 'Point') {
        [lon, lat] = f.geometry.coordinates;
      } else if (f.geometry.type === 'Polygon' && f.geometry.coordinates[0] && f.geometry.coordinates[0][0]) {
        [lon, lat] = f.geometry.coordinates[0][0];
      } else { continue; }
      pushTree(lat, lon);
      if (cleanFeatures.length >= 220) break;
    }

    // 2. 在可視公園綠地內均勻補植立體 3D 公園樹群（消除平面純綠公園，固定雜湊分布不閃爍）
    if (cleanFeatures.length < 180) {
      const parkLayers = ['park', 'park-overview'].filter(id => map.getLayer(id));
      if (parkLayers.length) {
        const parkFeats = map.queryRenderedFeatures({ layers: parkLayers });
        const stepDeg = z >= 17 ? 0.00024 : 0.00038;
        for (let p = 0; p < parkFeats.length && cleanFeatures.length < 180; p++) {
          const g = parkFeats[p].geometry;
          if (!g) continue;
          const ring = g.type === 'Polygon' ? g.coordinates[0] : (g.type === 'MultiPolygon' ? g.coordinates[0][0] : null);
          if (!ring || ring.length < 3) continue;
          let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
          for (let k = 0; k < ring.length; k++) {
            const pt = ring[k];
            if (pt[0] < minLon) minLon = pt[0];
            if (pt[0] > maxLon) maxLon = pt[0];
            if (pt[1] < minLat) minLat = pt[1];
            if (pt[1] > maxLat) maxLat = pt[1];
          }
          minLon = Math.max(minLon, bounds.getWest());
          maxLon = Math.min(maxLon, bounds.getEast());
          minLat = Math.max(minLat, bounds.getSouth());
          maxLat = Math.min(maxLat, bounds.getNorth());
          if (maxLon <= minLon || maxLat <= minLat) continue;
          const startLat = Math.ceil(minLat / stepDeg) * stepDeg;
          const startLon = Math.ceil(minLon / stepDeg) * stepDeg;
          for (let lat = startLat; lat <= maxLat && cleanFeatures.length < 180; lat += stepDeg) {
            for (let lon = startLon; lon <= maxLon && cleanFeatures.length < 180; lon += stepDeg * 1.1) {
              const jLat = lat + ((((Math.sin(lat * 4321 + lon * 1234) + 1) * 0.5) - 0.5) * stepDeg * 0.45);
              const jLon = lon + ((((Math.cos(lat * 1987 + lon * 3456) + 1) * 0.5) - 0.5) * stepDeg * 0.45);
              if (isPointInPark(jLat, jLon, 2)) pushTree(jLat, jLon);
            }
          }
        }
      }
    }

    // 3. 沿真實道路兩側人行道補植乾淨 3D 行道樹（間距 15m、上限 200 棵，確保任何街區皆綠蔭茂密且絕不上屋頂或車道）
    if (cleanFeatures.length < 150) {
      refreshSimRoadPool(simCrowdState.roadPolylines.length === 0);
      const pool = simCrowdState.roadPolylines || [];
      for (let i = 0; i < pool.length && cleanFeatures.length < 200; i++) {
        const poly = pool[i];
        const probeOffsets = poly.roadClass === 'major' ? [8.5, 11.0, 13.5] : (poly.roadClass === 'secondary' ? [6.2, 8.4] : [4.8, 6.4]);
        let acc = 7;
        for (let s = 0; s < poly.segLens.length && cleanFeatures.length < 200; s++) {
          const len = poly.segLens[s];
          const pA = poly.pts[s], pB = poly.pts[s + 1];
          const bearing = poly.segBearings[s];
          const rad = (bearing * Math.PI) / 180;
          while (acc < len && cleanFeatures.length < 200) {
            const u = acc / Math.max(1, len);
            const rawLat = pA[1] + (pB[1] - pA[1]) * u;
            const rawLon = pA[0] + (pB[0] - pA[0]) * u;
            const cosLat = Math.cos((rawLat * Math.PI) / 180);
            for (const sideSign of [1, -1]) {
              for (let oi = 0; oi < probeOffsets.length; oi++) {
                const offsetM = probeOffsets[oi] * sideSign;
                const lat = rawLat + (-Math.sin(rad) * offsetM) / 111320;
                const lon = rawLon + (Math.cos(rad) * offsetM) / (111320 * cosLat);
                if (pushTree(lat, lon)) break;
              }
              if (cleanFeatures.length >= 200) break;
            }
            acc += 15;
          }
          acc -= len;
        }
      }
    }
    src.setData({ type: 'FeatureCollection', features: cleanFeatures });
  } catch (_) {}
}

// 夜間沿路自動補齊溫暖路燈光暈（即使 PMTiles street_lamp 稀少區，瀏覽與遊戲模式夜間皆能清晰看見溫暖沿街路燈！）
function refreshNightStreetLamps() {
  if (!map || !map.getSource('night-street-lamps-src')) return;
  const src = map.getSource('night-street-lamps-src');
  if (!layerVisibility.streetLamps || map.getZoom() < 13.8) {
    src.setData({ type: 'FeatureCollection', features: [] });
    return;
  }
  try {
    refreshBuildingPolygonsCache(false);
    refreshSimRoadPool(simCrowdState.roadPolylines.length === 0);
    const bounds = map.getBounds();
    const lamps = [];
    const seen = new Set();
    const pool = simCrowdState.roadPolylines || [];
    for (let i = 0; i < pool.length; i++) {
      const poly = pool[i];
      let acc = 8;
      for (let s = 0; s < poly.segLens.length; s++) {
        const len = poly.segLens[s];
        const pA = poly.pts[s], pB = poly.pts[s + 1];
        const bearing = poly.segBearings[s];
        while (acc < len && lamps.length < 240) {
          const u = acc / Math.max(1, len);
          const rawLat = pA[1] + (pB[1] - pA[1]) * u;
          const rawLon = pA[0] + (pB[0] - pA[0]) * u;
          // 偏移到道路兩側路緣人行道（約 4.5m）
          const sideSign = (lamps.length % 2 === 0) ? 1 : -1;
          const rad = (bearing * Math.PI) / 180;
          const dLat = (-Math.sin(rad) * 4.5 * sideSign) / 111320;
          const dLon = (Math.cos(rad) * 4.5 * sideSign) / (111320 * Math.cos((rawLat * Math.PI) / 180));
          const lat = rawLat + dLat;
          const lon = rawLon + dLon;
          if (bounds.contains([lon, lat]) && !isPointInBuildingPolygons(lat, lon) && !isPointInsideBuilding(lat, lon, 6)) {
            const k = `${lat.toFixed(4)},${lon.toFixed(4)}`;
            if (!seen.has(k)) {
              seen.add(k);
              lamps.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: {} });
            }
          }
          acc += 26;
        }
        acc -= len;
      }
      if (lamps.length >= 240) break;
    }
    src.setData({ type: 'FeatureCollection', features: lamps });
  } catch (_) {}
}

// ──────────────────────────────────────────────────────────────────────────
// 4. 像素風精靈圖生成（主角、12 位不同造型路人、4 種車輛、立體行道樹）
// ──────────────────────────────────────────────────────────────────────────
function drawPixelCharacterCanvas(cfg, frame = 0) {
  const s = 4; // 16x16 -> 64x64
  const c = document.createElement('canvas');
  c.width = 16 * s; c.height = 16 * s;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const O = '#24212e', S = cfg.skin || '#f6c7a8', H = cfg.hair, J = cfg.jacket, I = cfg.inner || '#e2e8f0', P = cfg.pants || '#334155', B = cfg.shoes || '#1e1b26';
  const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * s, y * s, w * s, h * s); };

  px(4, 15, 8, 1, 'rgba(15,23,42,0.28)');
  if (cfg.hat) {
    px(4, 0, 8, 1, O); px(3, 1, 10, 2, cfg.hat); px(2, 2, 12, 1, O);
  }
  px(4, 1, 8, 1, O); px(3, 2, 10, 5, O);
  px(4, 2, 8, 3, H); px(4, 4, 8, 3, S);
  px(5, 5, 1, 1, O); px(10, 5, 1, 1, O);
  px(4, 7, 8, 5, O); px(5, 8, 6, 4, J); px(7, 8, 2, 3, I);

  // 擺手＋邁步動畫
  if (frame === 1) {
    px(2, 7, 2, 3, O); px(3, 8, 1, 2, J); px(12, 9, 2, 3, O); px(12, 10, 1, 2, S);
    px(5, 12, 2, 3, P); px(4, 14, 3, 1, B); px(9, 12, 2, 2, P); px(9, 13, 3, 1, B);
  } else if (frame === 2) {
    px(2, 9, 2, 3, O); px(3, 10, 1, 2, S); px(12, 7, 2, 3, O); px(12, 8, 1, 2, J);
    px(5, 12, 2, 2, P); px(4, 13, 3, 1, B); px(9, 12, 2, 3, P); px(9, 14, 3, 1, B);
  } else {
    px(3, 8, 1, 3, J); px(12, 8, 1, 3, J);
    px(5, 12, 2, 2, P); px(9, 12, 2, 2, P); px(5, 14, 2, 1, B); px(9, 14, 2, 1, B);
  }
  return c;
}

// 2.5D 俯視貼地像素車輛（車頭朝正北 y=0，含地面柔陰影、車頂立體反光、照後鏡與頭尾燈，透視與道路完全一致）
function drawPixelVehicleCanvas(kind) {
  const isBus = kind === 'bus';
  const w = isBus ? 20 : 18, h = isBus ? 40 : 28, s = 4;
  const c = document.createElement('canvas');
  c.width = w * s; c.height = h * s;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const px = (x, y, rw, rh, col) => { ctx.fillStyle = col; ctx.fillRect(x * s, y * s, rw * s, rh * s); };
  const O = '#1e293b';

  if (isBus) {
    // 柔邊偏右下方地面接觸陰影（立體接地感）
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath();
    ctx.roundRect(4 * s, 4 * s, 14.5 * s, 34.5 * s, 3 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.roundRect(5 * s, 5 * s, 14.5 * s, 34.5 * s, 3.5 * s);
    ctx.fill();

    // 照後鏡
    px(1, 5, 2, 1, O); px(16, 5, 2, 1, O);
    // 車身外框（車頭朝上 y=2）
    px(2, 2, 14, 34, O);
    // 台北低地板公車白綠塗裝＋立體側緣陰影
    px(3, 3, 12, 32, '#f1f5f9');
    px(3, 3, 2, 32, '#1e8449');
    px(13, 3, 2, 32, '#1e3a2a');
    px(3, 3, 12, 2, '#15803d');
    // 前擋風玻璃與高光
    px(4, 4, 10, 4, '#38bdf8');
    px(5, 4, 8, 1, '#e0f2fe');
    px(5, 32, 8, 2, '#334155');
    // 車頂冷氣壓縮機與天窗立體層次
    px(5, 11, 8, 6, '#e2e8f0'); px(6, 12, 6, 4, '#cbd5e1'); px(6, 12, 6, 1, '#ffffff');
    px(5, 21, 8, 6, '#e2e8f0'); px(6, 22, 6, 4, '#cbd5e1'); px(6, 22, 6, 1, '#ffffff');
    // 車頭燈（微光暈）與紅色煞車尾燈
    px(3, 2, 3, 1, '#fef08a'); px(12, 2, 3, 1, '#fef08a');
    px(3, 35, 3, 1, '#ef4444'); px(12, 35, 3, 1, '#ef4444');
  } else {
    const palette = {
      taxi:   { body: '#eab308', roof: '#ca8a04', hood: '#facc15', side: '#a16207' },
      white:  { body: '#e2e8f0', roof: '#cbd5e1', hood: '#f8fafc', side: '#94a3b8' },
      blue:   { body: '#3b82f6', roof: '#2563eb', hood: '#7fa8c0', side: '#1c3d5c' },
      silver: { body: '#94a3b8', roof: '#cbd5e1', hood: '#cbd5e1', side: '#64748b' }
    }[kind] || { body: '#e2e8f0', roof: '#cbd5e1', hood: '#f8fafc', side: '#94a3b8' };

    // 柔邊偏右下方地面接觸陰影
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath();
    ctx.roundRect(4.5 * s, 4 * s, 12.5 * s, 22.5 * s, 3 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
    ctx.beginPath();
    ctx.roundRect(5.5 * s, 5 * s, 12.2 * s, 22.2 * s, 3.5 * s);
    ctx.fill();

    // 四輪與兩側後視鏡
    px(2, 6, 1, 4, '#0f172a'); px(14, 6, 1, 4, '#0f172a');
    px(2, 18, 1, 4, '#0f172a'); px(14, 18, 1, 4, '#0f172a');
    px(1, 9, 2, 1, O); px(14, 9, 2, 1, O);
    // 車身外框
    px(3, 2, 11, 22, O);
    px(4, 3, 9, 20, palette.body);
    px(12, 3, 1, 20, palette.side); // 右側立體受影面
    // 引擎蓋與高光
    px(5, 3, 7, 4, palette.hood);
    // 前擋風玻璃（含斜向反光）
    px(5, 7, 7, 3, '#38bdf8'); px(6, 7, 5, 1, '#e0f2fe');
    // 車頂（微高光凸起）
    px(5, 10, 7, 7, palette.roof);
    px(6, 10, 5, 1, 'rgba(255,255,255,0.35)');
    if (kind === 'taxi') {
      px(7, 12, 3, 2, '#dc2626'); px(8, 12, 1, 1, '#fef08a');
    }
    // 後擋風玻璃
    px(5, 17, 7, 3, '#334155');
    // 頭燈與尾燈
    px(4, 2, 3, 1, '#fef08a'); px(10, 2, 3, 1, '#fef08a');
    px(4, 23, 3, 1, '#ef4444'); px(10, 23, 3, 1, '#ef4444');
  }
  return c;
}

function drawPixelTreeCanvas() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * 4, y * 4, w * 4, h * 4); };
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.beginPath(); ctx.ellipse(34, 58, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  px(6, 10, 4, 5, '#4a2e1b'); px(7, 10, 2, 5, '#7c4d2b'); px(7, 11, 1, 3, '#9a653e');
  px(4, 2, 8, 9, '#2e5233'); px(3, 3, 10, 7, '#2e5233'); px(2, 5, 12, 4, '#2e5233');
  px(4, 3, 8, 7, '#416e42'); px(3, 4, 10, 5, '#416e42');
  px(4, 3, 6, 4, '#527f4e'); px(5, 2, 5, 3, '#648c5a'); px(5, 3, 3, 2, '#7fa06e');
  return c;
}

// 程式化高精建築立面窗格材質（白天：樓層線＋玻璃反光＋陽台；夜晚：深色立面＋溫暖亮窗）
function drawBuildingFacadeTexture(baseHex, accentHex, isNight, seed) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // 細微建材紋理與樓層分隔帶
  const rows = 4, cols = 4;
  const cellW = size / cols, cellH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * cellH;
    ctx.fillStyle = isNight ? 'rgba(2, 6, 23, 0.35)' : 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(0, y, size, 3);
    ctx.fillStyle = isNight ? 'rgba(148, 163, 184, 0.08)' : 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(0, y + 3, size, 1.5);

    for (let col = 0; col < cols; col++) {
      const x = col * cellW;
      // 非週期雜湊，杜絕黃白藍棋盤格規律亮窗
      const hash = (((r * 73 + col * 137 + seed * 53) ^ (r * col * 19 + seed * 7)) >>> 0) % 37;
      const wx = x + 5, wy = y + 7, ww = cellW - 10, wh = cellH - 12;

      // 窗框細線（低飽和不發黑）
      ctx.fillStyle = isNight ? '#0f172a' : 'rgba(51, 65, 85, 0.24)';
      ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);

      if (isNight) {
        // 夜間約 28% 隨機自然亮滅、色溫不一（暖黃／淡橘／柔白／微冷白）
        const isLit = hash < 10;
        if (isLit) {
          const temps = ['#f5d08a', '#e8b86d', '#fff1d6', '#cbd5e1', '#f0c987'];
          ctx.fillStyle = temps[hash % temps.length];
          ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.fillRect(wx + 1, wy + 1, ww - 2, 2);
        } else {
          ctx.fillStyle = '#1b2330';
          ctx.fillRect(wx, wy, ww, wh);
        }
      } else {
        // 白天建築玻璃窗格（柔和低對比，台北車站等公共建築呈低飽和米灰石材感）
        ctx.fillStyle = accentHex;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(wx + 1, wy + 1, ww - 2, 3);
        ctx.fillStyle = 'rgba(51, 65, 85, 0.14)';
        ctx.fillRect(wx, wy + Math.floor(wh * 0.55), ww, 1);
        ctx.fillRect(wx + Math.floor(ww * 0.5), wy, 1, wh);
      }
    }
  }
  return c;
}

// 3 種寫實台北屋頂材質（0=素水泥女兒牆、1=偶發水塔與冷氣、2=台北常見低飽和鐵皮加蓋；徹底移除整齊白圓點＋深色方塊棋盤格！）
function drawVariedRooftopTexture(variant, isNight) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const baseCol = isNight ? '#242c38' : (variant === 2 ? '#b4aea2' : '#c6bfb2');
  ctx.fillStyle = baseCol;
  ctx.fillRect(0, 0, size, size);

  // 細微混凝土風化斑塊與女兒牆邊框
  ctx.fillStyle = isNight ? 'rgba(148,163,184,0.05)' : 'rgba(255,255,255,0.12)';
  ctx.fillRect(4, 4, 54, 48);
  ctx.fillStyle = isNight ? 'rgba(15,23,42,0.14)' : 'rgba(71,85,105,0.08)';
  ctx.fillRect(62, 58, 56, 56);
  ctx.strokeStyle = isNight ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.20)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  if (variant === 1) {
    // 單一角落低調不鏽鋼水塔與冷氣室外機（非重複圓點）
    ctx.fillStyle = isNight ? '#3b4758' : '#a9aeb3';
    ctx.beginPath(); ctx.arc(96, 30, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isNight ? '#2b3442' : '#8c8982';
    ctx.fillRect(20, 86, 22, 14);
  } else if (variant === 2) {
    // 台北老屋常見低飽和綠灰鐵皮加蓋（不刺眼、有條紋壓痕）
    ctx.fillStyle = isNight ? '#22332e' : '#6c7c72';
    ctx.fillRect(16, 18, 68, 52);
    ctx.strokeStyle = isNight ? 'rgba(15,23,42,0.35)' : 'rgba(45,58,52,0.22)';
    ctx.lineWidth = 1;
    for (let x = 22; x < 82; x += 6) {
      ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, 70); ctx.stroke();
    }
  }
  return c;
}

function getRooftopPatternExpr(isNight) {
  const p = isNight ? 'bldg-roof-night-' : 'bldg-roof-day-';
  return [
    'match', ['%', ['round', ['get', 'height']], 3],
    0, `${p}0`,
    1, `${p}1`,
    `${p}2`
  ];
}

function drawParkGrassTexture(isNight) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isNight ? '#1b3a29' : '#87a878';
  ctx.fillRect(0, 0, 128, 128);

  // 柔和草皮層次斑塊與陽光綠意（消除死板平面純綠）
  const patches = [
    [18, 22, 26, isNight ? 'rgba(34, 84, 58, 0.45)' : 'rgba(128, 179, 112, 0.42)'],
    [84, 34, 30, isNight ? 'rgba(20, 52, 36, 0.45)' : 'rgba(173, 212, 157, 0.40)'],
    [46, 86, 32, isNight ? 'rgba(22, 66, 44, 0.42)' : 'rgba(116, 168, 102, 0.36)'],
    [104, 102, 22, isNight ? 'rgba(36, 92, 62, 0.40)' : 'rgba(167, 208, 149, 0.38)']
  ];
  patches.forEach(([x, y, r, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  });

  // 淡雅碎石園路與樹蔭點綴
  ctx.strokeStyle = isNight ? 'rgba(100, 116, 139, 0.28)' : 'rgba(224, 216, 198, 0.48)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 64); ctx.quadraticCurveTo(42, 48, 84, 72); ctx.quadraticCurveTo(106, 84, 128, 64);
  ctx.stroke();

  // 草叢細節短紋
  ctx.fillStyle = isNight ? 'rgba(74, 222, 128, 0.14)' : 'rgba(55, 118, 59, 0.24)';
  for (let i = 0; i < 42; i++) {
    const gx = (i * 37 + 11) % 124;
    const gy = (i * 53 + 7) % 124;
    ctx.fillRect(gx, gy, 2, 4);
    ctx.fillRect(gx + 3, gy + 1, 2, 3);
  }
  return c;
}

function registerBuildingPatterns() {
  // 寫實版（2026-12-29，Alan：地圖畫質與真實度不像虛擬雙北）：
  // 台北真實街景色調——低樓老公寓米白/磚色/灰褐三種變化、中樓水泥灰、
  // 高樓玻璃藍灰；廟宇暗紅、學校淡黃、商辦灰藍，不再照種類上高飽和色。
  const defs = [
    { key: 'res',    dayBase: '#ddd3c0', dayWin: '#6a747c', nightBase: '#2b2f36', seed: 1 },
    { key: 'resB',   dayBase: '#d3c2ac', dayWin: '#646d74', nightBase: '#2e2c2c', seed: 11 },
    { key: 'resC',   dayBase: '#c6b69f', dayWin: '#5e6870', nightBase: '#2a2b30', seed: 12 },
    { key: 'concrete', dayBase: '#bebcb6', dayWin: '#606b74', nightBase: '#262c34', seed: 13 },
    { key: 'glass',  dayBase: '#95aab8', dayWin: '#526878', nightBase: '#1f2c3a', seed: 14 },
    { key: 'school', dayBase: '#d6ccb0', dayWin: '#6c7474', nightBase: '#2e2f2c', seed: 2 },
    { key: 'temple', dayBase: '#9c5648', dayWin: '#5c3e36', nightBase: '#332422', seed: 3 },
    { key: 'comm',   dayBase: '#b0b4b8', dayWin: '#5b6874', nightBase: '#252d38', seed: 4 },
    { key: 'ind',    dayBase: '#9ea2a4', dayWin: '#596268', nightBase: '#24282e', seed: 5 },
    { key: 'pub',    dayBase: '#d8d1c2', dayWin: '#9c9689', nightBase: '#2b2e30', seed: 6 },
    { key: 'med',    dayBase: '#d5d2ca', dayWin: '#68747c', nightBase: '#2c2f34', seed: 7 },
    { key: 'other',  dayBase: '#d4cab6', dayWin: '#687076', nightBase: '#2a2d32', seed: 8 }
  ];
  defs.forEach(d => {
    const dayId = `bldg-day-${d.key}`;
    if (!map.hasImage(dayId)) {
      const cv = drawBuildingFacadeTexture(d.dayBase, d.dayWin, false, d.seed);
      map.addImage(dayId, cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), { pixelRatio: 2 });
    }
    const nightId = `bldg-night-${d.key}`;
    if (!map.hasImage(nightId)) {
      const cv = drawBuildingFacadeTexture(d.nightBase, '#172033', true, d.seed);
      map.addImage(nightId, cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), { pixelRatio: 2 });
    }
  });
  [0, 1, 2].forEach(v => {
    const dId = `bldg-roof-day-${v}`;
    if (!map.hasImage(dId)) {
      const cv = drawVariedRooftopTexture(v, false);
      map.addImage(dId, cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), { pixelRatio: 2 });
    }
    const nId = `bldg-roof-night-${v}`;
    if (!map.hasImage(nId)) {
      const cv = drawVariedRooftopTexture(v, true);
      map.addImage(nId, cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), { pixelRatio: 2 });
    }
  });
  if (!map.hasImage('park-grass-day')) {
    const cv = drawParkGrassTexture(false);
    map.addImage('park-grass-day', cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), { pixelRatio: 2 });
  }
  if (!map.hasImage('park-grass-night')) {
    const cv = drawParkGrassTexture(true);
    map.addImage('park-grass-night', cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), { pixelRatio: 2 });
  }
}

function getBuildingPatternExpr(isNight) {
  const p = isNight ? 'bldg-night-' : 'bldg-day-';
  return [
    'case',
    ['>=', ['get', 'height'], 45], `${p}glass`,
    ['in', ['get', 'kind'], ['literal', ['temple','church','chapel','cathedral','mosque','religious','shrine','monastery','place_of_worship','pagoda']]], `${p}temple`,
    ['in', ['get', 'kind'], ['literal', ['school','university','kindergarten','college']]], `${p}school`,
    ['>=', ['get', 'height'], 25], `${p}concrete`,
    ['in', ['get', 'kind'], ['literal', ['commercial','office','retail','hotel','kiosk','supermarket','mall','restaurant','marketplace','department_store']]], `${p}comm`,
    ['in', ['get', 'kind'], ['literal', ['industrial','warehouse','factory','manufacture','hangar','storage_tank','silo','data_center']]], `${p}ind`,
    ['in', ['get', 'kind'], ['literal', ['civic','public','government','train_station','transportation','fire_station','police','library','museum','theatre','stadium','public_transport','bus_station','railway']]], `${p}pub`,
    ['in', ['get', 'kind'], ['literal', ['hospital','clinic','醫院建築']]], `${p}med`,
    ['==', ['%', ['round', ['get', 'height']], 3], 0], `${p}res`,
    ['==', ['%', ['round', ['get', 'height']], 3], 1], `${p}resB`,
    `${p}resC`
  ];
}

const simCrowdAtlas = { canvas: null, rects: {} };

function createSimCrowdWebGLLayer() {
  const MAX_QUADS = 64;
  const FLOATS_PER_VERT = 6; // x, y, z, u, v, alpha
  const vertexData = new Float32Array(MAX_QUADS * 6 * FLOATS_PER_VERT);

  return {
    id: 'sim-crowd-webgl',
    type: 'custom',
    renderingMode: '3d',
    onAdd(_map, gl) {
      const vsSrc = `
        attribute vec3 a_pos;
        attribute vec2 a_uv;
        attribute float a_alpha;
        uniform mat4 u_matrix;
        varying vec2 v_uv;
        varying float v_alpha;
        void main() {
          gl_Position = u_matrix * vec4(a_pos, 1.0);
          v_uv = a_uv;
          v_alpha = a_alpha;
        }
      `;
      const fsSrc = `
        precision mediump float;
        uniform sampler2D u_tex;
        varying vec2 v_uv;
        varying float v_alpha;
        void main() {
          vec4 c = texture2D(u_tex, v_uv);
          float a = c.a * v_alpha;
          if (a < 0.02) discard;
          gl_FragColor = vec4(c.rgb * a, a);
        }
      `;
      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return;
      }
      this.program = prog;
      this.uMatrix = gl.getUniformLocation(prog, 'u_matrix');
      this.uTex = gl.getUniformLocation(prog, 'u_tex');
      this.aPos = gl.getAttribLocation(prog, 'a_pos');
      this.aUv = gl.getAttribLocation(prog, 'a_uv');
      this.aAlpha = gl.getAttribLocation(prog, 'a_alpha');

      this.buffer = gl.createBuffer();
      if (typeof gl.createVertexArray === 'function') {
        this.vao = gl.createVertexArray();
        gl.bindVertexArray(this.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        const stride = FLOATS_PER_VERT * 4;
        gl.enableVertexAttribArray(this.aPos);
        gl.vertexAttribPointer(this.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(this.aUv);
        gl.vertexAttribPointer(this.aUv, 2, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(this.aAlpha);
        gl.vertexAttribPointer(this.aAlpha, 1, gl.FLOAT, false, stride, 20);
        gl.bindVertexArray(null);
      }

      this.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (simCrowdAtlas.canvas) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, simCrowdAtlas.canvas);
      }
      gl.bindTexture(gl.TEXTURE_2D, null);
    },
    render(gl, args) {
      if (!this.program || !this.texture || !layerVisibility.simCrowd || !map) return;
      const z = map.getZoom();
      if (z < 15.0) return;

      const mat = (args && args.defaultProjectionData && args.defaultProjectionData.mainMatrix)
        || (args && args.modelViewProjectionMatrix)
        || args;
      if (!mat) return;

      const rects = simCrowdAtlas.rects;
      let vIdx = 0;
      let drawnVehicles = 0;
      let drawnNpcs = 0;

      const pushVert = (x, y, zc, u, v, a) => {
        vertexData[vIdx++] = x;
        vertexData[vIdx++] = y;
        vertexData[vIdx++] = zc;
        vertexData[vIdx++] = u;
        vertexData[vIdx++] = v;
        vertexData[vIdx++] = a;
      };
      const pushQuad = (p0, p1, p2, p3, r, alpha) => {
        if (vIdx + 6 * FLOATS_PER_VERT > vertexData.length) return false;
        // Tri 1: TL, TR, BL | Tri 2: TR, BR, BL
        pushVert(p0[0], p0[1], p0[2], r.u0, r.v0, alpha);
        pushVert(p1[0], p1[1], p1[2], r.u1, r.v0, alpha);
        pushVert(p2[0], p2[1], p2[2], r.u0, r.v1, alpha);
        pushVert(p1[0], p1[1], p1[2], r.u1, r.v0, alpha);
        pushVert(p3[0], p3[1], p3[2], r.u1, r.v1, alpha);
        pushVert(p2[0], p2[1], p2[2], r.u0, r.v1, alpha);
        return true;
      };

      // 1. 同步繪製所有車輛（貼地真實公尺比例，零 Worker 延遲、零缺幀閃爍）
      const vehs = simCrowdState.vehicles || [];
      for (let i = 0; i < vehs.length; i++) {
        const v = vehs[i];
        if (!v) continue;
        const r = rects[v.iconId];
        if (!r) continue;
        const alpha = Math.max(0, Math.min(1, v.opacity == null ? 1 : v.opacity));
        if (alpha <= 0.01) continue;
        const mc = maplibregl.MercatorCoordinate.fromLngLat([v.lon, v.lat], 0);
        const mScale = mc.meterInMercatorCoordinateUnits();
        const halfW = (v.isBus ? 2.05 : 1.48) * mScale;
        const halfL = (v.isBus ? 5.45 : 2.85) * mScale;
        const rad = ((v.bearing || 0) * Math.PI) / 180;
        const fx = Math.sin(rad), fy = -Math.cos(rad);
        const rx = Math.cos(rad), ry = Math.sin(rad);
        const zc = 0.08 * mScale;
        const fl = [mc.x - rx * halfW + fx * halfL, mc.y - ry * halfW + fy * halfL, zc];
        const fr = [mc.x + rx * halfW + fx * halfL, mc.y + ry * halfW + fy * halfL, zc];
        const bl = [mc.x - rx * halfW - fx * halfL, mc.y - ry * halfW - fy * halfL, zc];
        const br = [mc.x + rx * halfW - fx * halfL, mc.y + ry * halfW - fy * halfL, zc];
        if (pushQuad(fl, fr, bl, br, r, alpha)) drawnVehicles++;
      }

      // 2. 同步繪製所有路人（精確垂直於相機視線的 1:1 告示牌，任何傾角皆直立不壓扁，且嚴格置於建築下方零缺幀）
      if (z >= 16.0) {
        const npcs = simCrowdState.npcs || [];
        const bRad = (map.getBearing() * Math.PI) / 180;
        const pRad = (map.getPitch() * Math.PI) / 180;
        const rx = Math.cos(bRad), ry = Math.sin(bRad);
        const ux = Math.sin(bRad) * Math.cos(pRad);
        const uy = -Math.cos(bRad) * Math.cos(pRad);
        const uz = Math.sin(pRad);
        const npcHeightM = z >= 18.2 ? 2.6 : (z >= 17.0 ? 3.5 : 4.5);
        const npcHalfWM = npcHeightM * 0.5;
        for (let i = 0; i < npcs.length; i++) {
          const n = npcs[i];
          if (!n) continue;
          const fIdx = (Math.floor((n.stepCount || 0) / 8) % 2) + 1;
          const iconId = `pixel-npc-${(n.skinIdx || 0) % 12}-f${fIdx}`;
          const r = rects[iconId];
          if (!r) continue;
          const alpha = Math.max(0, Math.min(1, n.opacity == null ? 1 : n.opacity));
          if (alpha <= 0.01) continue;
          const mc = maplibregl.MercatorCoordinate.fromLngLat([n.lon, n.lat], 0);
          const mScale = mc.meterInMercatorCoordinateUnits();
          const hw = npcHalfWM * mScale;
          const hh = npcHeightM * mScale;
          const botZ = 0.06 * mScale;
          const bl = [mc.x - rx * hw, mc.y - ry * hw, botZ];
          const br = [mc.x + rx * hw, mc.y + ry * hw, botZ];
          const tl = [bl[0] + ux * hh, bl[1] + uy * hh, botZ + uz * hh];
          const tr = [br[0] + ux * hh, br[1] + uy * hh, botZ + uz * hh];
          if (pushQuad(tl, tr, bl, br, r, alpha)) drawnNpcs++;
        }
      }

      simCrowdState.renderedFrames = (simCrowdState.renderedFrames || 0) + 1;
      simCrowdState.lastDrawnVehicles = drawnVehicles;
      simCrowdState.lastDrawnNpcs = drawnNpcs;

      const vertCount = vIdx / FLOATS_PER_VERT;
      if (vertCount === 0) return;

      gl.useProgram(this.program);
      gl.uniformMatrix4fv(this.uMatrix, false, mat);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.uniform1i(this.uTex, 0);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(false);

      if (this.vao && typeof gl.bindVertexArray === 'function') {
        gl.bindVertexArray(this.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertexData.subarray(0, vIdx), gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, vertCount);
        gl.bindVertexArray(null);
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertexData.subarray(0, vIdx), gl.DYNAMIC_DRAW);
        const stride = FLOATS_PER_VERT * 4;
        gl.enableVertexAttribArray(this.aPos);
        gl.vertexAttribPointer(this.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(this.aUv);
        gl.vertexAttribPointer(this.aUv, 2, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(this.aAlpha);
        gl.vertexAttribPointer(this.aAlpha, 1, gl.FLOAT, false, stride, 20);
        gl.drawArrays(gl.TRIANGLES, 0, vertCount);
        gl.disableVertexAttribArray(this.aPos);
        gl.disableVertexAttribArray(this.aUv);
        gl.disableVertexAttribArray(this.aAlpha);
      }
      gl.depthMask(true);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    },
    onRemove(_map, gl) {
      if (this.vao && typeof gl.deleteVertexArray === 'function') gl.deleteVertexArray(this.vao);
      if (this.buffer) gl.deleteBuffer(this.buffer);
      if (this.texture) gl.deleteTexture(this.texture);
      if (this.program) gl.deleteProgram(this.program);
    }
  };
}

function registerAllPixelSprites() {
  registerBuildingPatterns();
  const heroCfg = { hair: '#2c1e16', jacket: '#2563eb', inner: '#f8fafc', pants: '#1e293b', hat: '#475569' };
  window.__PIXEL_HERO_FRAMES__ = [
    drawPixelCharacterCanvas(heroCfg, 0).toDataURL('image/png'),
    drawPixelCharacterCanvas(heroCfg, 1).toDataURL('image/png'),
    drawPixelCharacterCanvas(heroCfg, 2).toDataURL('image/png')
  ];

  // 建立 1024x512 統一像素圖集（供同步 60fps WebGL Custom Layer 單次批次繪製車流與路人）
  const atlasW = 1024, atlasH = 512;
  const atlas = document.createElement('canvas');
  atlas.width = atlasW; atlas.height = atlasH;
  const actx = atlas.getContext('2d');
  actx.imageSmoothingEnabled = false;
  const rects = {};
  const packSprite = (id, cv, x, y) => {
    actx.drawImage(cv, x, y);
    rects[id] = {
      u0: x / atlasW,
      v0: y / atlasH,
      u1: (x + cv.width) / atlasW,
      v1: (y + cv.height) / atlasH
    };
  };

  const npcConfigs = [
    { hair: '#1e1b26', jacket: '#dc2626', pants: '#334155' },
    { hair: '#451a03', jacket: '#16a34a', pants: '#1e293b' },
    { hair: '#292524', jacket: '#f59e0b', pants: '#3f3f46' },
    { hair: '#3b0764', jacket: '#ec4899', pants: '#1e293b' },
    { hair: '#1c1917', jacket: '#0ea5e9', pants: '#334155', hat: '#0f172a' },
    { hair: '#78350f', jacket: '#8b5cf6', pants: '#1e293b' },
    { hair: '#0f172a', jacket: '#14b8a6', pants: '#475569' },
    { hair: '#57534e', jacket: '#ea580c', pants: '#27272a' },
    { hair: '#1e293b', jacket: '#eab308', pants: '#334155', hat: '#b45309' },
    { hair: '#3f3f46', jacket: '#6366f1', pants: '#1e293b' },
    { hair: '#713f12', jacket: '#f43f5e', pants: '#334155' },
    { hair: '#18181b', jacket: '#22c55e', pants: '#1e293b' }
  ];
  npcConfigs.forEach((cfg, i) => {
    [1, 2].forEach(f => {
      const id = `pixel-npc-${i}-f${f}`;
      const cv = drawPixelCharacterCanvas(cfg, f);
      packSprite(id, cv, 4 + i * 70, f === 1 ? 4 : 74);
    });
  });

  ['taxi', 'white', 'blue', 'silver', 'bus'].forEach((kind, i) => {
    const id = `pixel-veh-${kind}`;
    const cv = drawPixelVehicleCanvas(kind);
    packSprite(id, cv, 4 + i * 100, 152);
  });

  simCrowdAtlas.canvas = atlas;
  simCrowdAtlas.rects = rects;

  if (!map.hasImage('pixel-tree-3d')) {
    const cv = drawPixelTreeCanvas();
    map.addImage('pixel-tree-3d', cv.getContext('2d').getImageData(0, 0, 64, 64), { pixelRatio: 2 });
  }

  // 案件圖釘：醒目大紅水滴定位針＋金色外框（與綠色方框門市、藍色圓章出口 100% 區分）
  if (!map.hasImage('icon-case-pin-3d')) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 148;
    const ctx = c.getContext('2d');
    // 落地陰影
    ctx.beginPath(); ctx.ellipse(64, 138, 22, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15,23,42,0.42)'; ctx.fill();
    // 水滴外框
    ctx.beginPath();
    ctx.moveTo(64, 136);
    ctx.bezierCurveTo(22, 92, 16, 68, 16, 52);
    ctx.arc(64, 52, 48, Math.PI, 0, false);
    ctx.bezierCurveTo(112, 68, 106, 92, 64, 136);
    ctx.closePath();
    ctx.fillStyle = '#dc2626'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#fef08a'; ctx.stroke();
    // 內圈與符號
    ctx.beginPath(); ctx.arc(64, 52, 30, 0, Math.PI * 2);
    ctx.fillStyle = '#991b1b'; ctx.fill();
    ctx.font = 'bold 42px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔍', 64, 54);
    map.addImage('icon-case-pin-3d', ctx.getImageData(0, 0, 128, 148), { pixelRatio: 2 });
  }

  // 門市標記：高對比翠綠圓角方框招牌＋白色外框＋底部指標尖角
  if (!map.hasImage('icon-store-3d')) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 136;
    const ctx = c.getContext('2d');
    ctx.beginPath(); ctx.ellipse(64, 126, 20, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15,23,42,0.38)'; ctx.fill();
    // 底部尖角
    ctx.beginPath(); ctx.moveTo(50, 98); ctx.lineTo(64, 124); ctx.lineTo(78, 98); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
    // 圓角方形牌
    const r = 20, x = 18, y = 14, w = 92, h = 88;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    ctx.fillStyle = '#16a34a'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    // 頂部店招紅白條
    ctx.fillStyle = '#dcfce7'; ctx.fillRect(26, 22, 76, 10);
    ctx.font = 'bold 46px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏪', 64, 66);
    map.addImage('icon-store-3d', ctx.getImageData(0, 0, 128, 136), { pixelRatio: 2 });
  }

  // 街景地標（出口／候車亭／郵筒／消防栓）：清晰圓形徽章（與紅水滴案件、綠方框門市一眼區分）
  const registerBadge = (id, bg, border, emoji) => {
    if (map.hasImage(id)) return;
    const c = document.createElement('canvas'); c.width = 112; c.height = 116;
    const ctx = c.getContext('2d');
    ctx.beginPath(); ctx.ellipse(56, 106, 16, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15,23,42,0.35)'; ctx.fill();
    ctx.beginPath(); ctx.arc(56, 54, 42, 0, Math.PI * 2);
    ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = border; ctx.stroke();
    ctx.font = '44px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(emoji, 56, 56);
    map.addImage(id, ctx.getImageData(0, 0, 112, 116), { pixelRatio: 2 });
  };
  registerBadge('icon-micro-exit', '#1c3d5c', '#ffffff', '🚇');
  registerBadge('icon-micro-shelter', '#0f766e', '#fef08a', '🚏');
  registerBadge('icon-micro-postbox', '#15803d', '#ef4444', '📮');
  registerBadge('icon-micro-hydrant', '#dc2626', '#ffffff', '🧯');
}

// ──────────────────────────────────────────────────────────────────────────
// 5. 純 MapLibre 3D 底圖樣式（依種類上色 3D 建築、人行道、柏油車道、貼地路名）
// ──────────────────────────────────────────────────────────────────────────
function buildPure3DStyle() {
  const mobile = isMobileScreen();
  return {
    version: 8,
    sources: {
      merged: { type: 'vector', url: getTileUrl(), attribution: '© OpenStreetMap contributors' },
      'terrain-dem': {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        encoding: 'terrarium', tileSize: 256, maxzoom: 15, attribution: 'Terrain: AWS Terrarium'
      }
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#d6d2c6' } },
      { id: 'park-overview', type: 'fill', source: 'merged', 'source-layer': 'park', maxzoom: 12, filter: ['<', ['get', 'area'], 300000], paint: { 'fill-color': '#8fae7e', 'fill-opacity': 0.85 } },
      { id: 'park', type: 'fill', source: 'merged', 'source-layer': 'park', minzoom: 12, paint: { 'fill-color': '#8fae7e', 'fill-opacity': 0.85 } },
      { id: 'water', type: 'fill', source: 'merged', 'source-layer': 'water', paint: { 'fill-color': '#7fa8c0', 'fill-opacity': 0.9 } },
      {
        id: 'boundary', type: 'line', source: 'merged', 'source-layer': 'boundary',
        layout: { visibility: 'visible' },
        paint: { 'line-color': '#8a7f9e', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 1.8], 'line-dasharray': [3, 2], 'line-opacity': 0.65 }
      },
      // 人行道（Z15.5+ 浮現，真實公尺比例）
      {
        id: 'road-sidewalk', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 15.5,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#cfc9ba',
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 15.5, 0, 16.5, 0.96],
          'line-width': [
            'interpolate', ['exponential', 2], ['zoom'],
            16, ['match', ['get', 'class'], 'major', 16.5, 'secondary', 11.5, 7.6],
            20.6, ['match', ['get', 'class'], 'major', 385, 'secondary', 265, 170]
          ]
        }
      },
      // 柏油路汽車道（真實台北道路寬度比例）
      {
        id: 'road', type: 'line', source: 'merged', 'source-layer': 'road',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': [
            'interpolate', ['linear'], ['zoom'],
            15.5, ['match', ['get', 'class'], 'major', '#7a7e83', 'secondary', '#8b8f94', '#a3a6a9'],
            17.2, ['match', ['get', 'class'], 'major', '#5f646a', 'secondary', '#6d7278', '#82868b']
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
      // 車道虛線標線
      {
        id: 'road-lane-markings', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 17,
        filter: ['in', ['get', 'class'], ['literal', ['major', 'secondary']]],
        paint: {
          'line-color': ['match', ['get', 'class'], 'major', '#d9b84a', '#e2e8f0'],
          'line-opacity': 0.85, 'line-dasharray': [4, 4],
          'line-width': ['interpolate', ['exponential', 2], ['zoom'], 17, 0.8, 20.6, 3.5]
        }
      },
      // 路燈（預設 OFF，切到夜晚自動點亮並與沿街補光路燈聯動）
      {
        id: 'street-lamp-glow', type: 'circle', source: 'merged', 'source-layer': 'street_lamp', minzoom: 13.8,
        layout: { visibility: 'none' },
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.8, 6, 17, 13, 20.6, 22],
          'circle-color': '#e8c47a', 'circle-opacity': 0.28, 'circle-blur': 0.9
        }
      },
      {
        id: 'street-lamp-dot', type: 'circle', source: 'merged', 'source-layer': 'street_lamp', minzoom: 13.8,
        layout: { visibility: 'none' },
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.8, 2.6, 18, 5.0, 20.6, 7.2],
          'circle-color': '#fef9c3', 'circle-opacity': 0.98, 'circle-stroke-color': '#f59e0b', 'circle-stroke-width': 1.4
        }
      },
      // 台鐵／高鐵線（嚴格置於 3D 建築下方且近景自動隱去，絕不畫過屋頂！）
      {
        id: 'rail-casing', type: 'line', source: 'merged', 'source-layer': 'rail_line', maxzoom: 17.8,
        layout: { visibility: 'visible', 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffffff', 'line-opacity': 0.72, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.2, 14, 3.4, 17.5, 4.6] }
      },
      {
        id: 'rail-line', type: 'line', source: 'merged', 'source-layer': 'rail_line', maxzoom: 17.8,
        layout: { visibility: 'visible', 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['get', 'colour'], 'line-opacity': 0.84, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.3, 14, 2.0, 17.5, 3.0] }
      },
      // 保留 tree source-layer 解析供 clean-trees-layer 執行期過濾（極小透明不干擾畫面）
      {
        id: 'tree-source-keepalive', type: 'circle', source: 'merged', 'source-layer': 'tree', minzoom: 16.0,
        paint: { 'circle-radius': 1, 'circle-opacity': 0.001 }
      },
      // 2D 建築底面碰撞層（供精準碰撞與屋頂剔除使用）
      {
        id: 'building-footprint-hit', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 12.5,
        paint: { 'fill-color': '#000000', 'fill-opacity': 0.001 }
      },
      // 單層 8 類彩色 3D 建築（低飽和建築配色＋程式化窗格材質，100% 不透明流暢）
      {
        id: 'building-3d', type: 'fill-extrusion', source: 'merged', 'source-layer': 'building',
        minzoom: mobile ? 13.5 : 12.5,
        paint: {
          'fill-extrusion-color': [
            'match', ['get', 'kind'],
            ['apartments', 'residential', 'house', 'detached', 'terrace', 'semidetached_house', 'bungalow', 'dormitory'], '#ddd3c0',
            ['school', 'university', 'kindergarten', 'college'], '#e0d0a4',
            ['temple', 'church', 'chapel', 'cathedral', 'mosque', 'religious', 'shrine', 'monastery', 'place_of_worship', 'pagoda'], '#9c4a3c',
            ['commercial', 'office', 'retail', 'hotel', 'kiosk', 'supermarket', 'mall', 'restaurant', 'marketplace', 'department_store'], '#a8b0b8',
            ['industrial', 'warehouse', 'factory', 'manufacture', 'hangar', 'storage_tank', 'silo', 'data_center'], '#9aa0a3',
            ['civic', 'public', 'government', 'train_station', 'transportation', 'fire_station', 'police', 'library', 'museum', 'theatre', 'stadium', 'public_transport', 'bus_station', 'railway'], '#c4beb0',
            ['hospital', 'clinic', '醫院建築'], '#d8d5cc',
            '#d8cdb8'
          ],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 1.0,
          'fill-extrusion-vertical-gradient': true
        }
      },
      {
        id: 'building-line', type: 'line', source: 'merged', 'source-layer': 'building', minzoom: 15,
        layout: { visibility: 'none' },
        paint: { 'line-color': '#5c4f42', 'line-width': 0.6, 'line-opacity': 0.45 }
      },
      {
        id: 'rail-label', type: 'symbol', source: 'merged', 'source-layer': 'rail_line', minzoom: 12, maxzoom: 16.0,
        filter: ['!=', ['get', 'name'], ''],
        layout: { visibility: 'visible', 'symbol-placement': 'line', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'text-keep-upright': true, 'text-max-angle': 20, 'text-field': ['get', 'name'], 'text-size': 11, 'symbol-spacing': 560, 'text-padding': 16, 'text-allow-overlap': false },
        paint: { 'text-color': '#6e4a2f', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.8 }
      },
      // 自行車道（預設 OFF）
      {
        id: 'bike-lane', type: 'line', source: 'merged', 'source-layer': 'bike_lane', minzoom: 12,
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#1d9e75', 'line-opacity': 0.9, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.5, 16, 3.5, 18, 5] }
      },
      // 分級路名（viewport 正向水平可讀＋自動保持正向 text-keep-upright，清晰放大絕不倒置斜扁切碎）
      {
        id: 'road-label-major', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 11.5,
        filter: ['all', ['==', ['get', 'class'], 'major'], ['!=', ['get', 'name'], '']],
        layout: {
          visibility: mobile ? 'none' : 'visible',
          'symbol-placement': 'line', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'text-keep-upright': true,
          'text-max-angle': 20, 'text-field': ['get', 'name'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 12, 12, 16, 14, 19.5, 16],
          'symbol-spacing': 560, 'text-padding': 18, 'text-allow-overlap': false, 'symbol-sort-key': 3
        },
        paint: { 'text-color': '#1e293b', 'text-halo-color': '#ffffff', 'text-halo-width': 2.2 }
      },
      {
        id: 'road-label-secondary', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 13.5,
        filter: ['all', ['==', ['get', 'class'], 'secondary'], ['!=', ['get', 'name'], '']],
        layout: {
          visibility: mobile ? 'none' : 'visible',
          'symbol-placement': 'line', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'text-keep-upright': true,
          'text-max-angle': 20, 'text-field': ['get', 'name'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 14, 11.5, 17, 13.5, 19.5, 15],
          'symbol-spacing': 500, 'text-padding': 18, 'text-allow-overlap': false, 'symbol-sort-key': 4
        },
        paint: { 'text-color': '#334155', 'text-halo-color': '#ffffff', 'text-halo-width': 2.0 }
      },
      {
        id: 'road-label-minor', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 16.2,
        filter: ['all', ['==', ['get', 'class'], 'minor'], ['!=', ['get', 'name'], '']],
        layout: {
          visibility: mobile ? 'none' : 'visible',
          'symbol-placement': 'line', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'text-keep-upright': true,
          'text-max-angle': 20, 'text-field': ['get', 'name'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 16, 11.5, 19.5, 14],
          'symbol-spacing': 460, 'text-padding': 18, 'text-allow-overlap': false, 'symbol-sort-key': 5
        },
        paint: { 'text-color': '#475569', 'text-halo-color': '#ffffff', 'text-halo-width': 1.9 }
      },
      // 河川與橋名（強制面向鏡頭＋防重疊避讓）
      {
        id: 'waterway-label-river', type: 'symbol', source: 'merged', 'source-layer': 'waterway', minzoom: 11,
        filter: ['==', ['get', 'class'], 'river'],
        layout: { visibility: 'visible', 'symbol-placement': 'line', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'text-keep-upright': true, 'text-field': ['get', 'name'], 'text-size': 13, 'symbol-spacing': 450, 'text-padding': 10, 'text-allow-overlap': false },
        paint: { 'text-color': '#2f6f9f', 'text-halo-color': '#eef5fb', 'text-halo-width': 1.6 }
      },
      {
        id: 'waterway-label-stream', type: 'symbol', source: 'merged', 'source-layer': 'waterway', minzoom: 14,
        filter: ['!=', ['get', 'class'], 'river'],
        layout: { visibility: 'visible', 'symbol-placement': 'line', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'text-keep-upright': true, 'text-field': ['get', 'name'], 'text-size': 11, 'symbol-spacing': 360, 'text-padding': 10, 'text-allow-overlap': false },
        paint: { 'text-color': '#3d7fa8', 'text-halo-color': '#eef5fb', 'text-halo-width': 1.4 }
      },
      // 區名／地名（總覽層級 Z10~16.2，billboard 面向鏡頭＋自動避讓）
      {
        id: 'place-label-1', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 10, maxzoom: 15.8,
        filter: ['all', ['==', ['get', 'cat'], 'place'], ['==', ['get', 'rank'], 1]],
        layout: { visibility: 'visible', 'text-field': ['get', 'name'], 'text-size': 15, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 10, 'text-allow-overlap': false },
        paint: { 'text-color': '#2d261f', 'text-halo-color': '#f7f4ec', 'text-halo-width': 2.0 }
      },
      {
        id: 'place-label-2', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 12, maxzoom: 16.2,
        filter: ['all', ['==', ['get', 'cat'], 'place'], ['==', ['get', 'rank'], 2]],
        layout: { visibility: 'visible', 'text-field': ['get', 'name'], 'text-size': 13, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 10, 'text-allow-overlap': false },
        paint: { 'text-color': '#3d362e', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.8 }
      },
      {
        id: 'place-label-3', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 14, maxzoom: 16.2,
        filter: ['all', ['==', ['get', 'cat'], 'place'], ['==', ['get', 'rank'], 3]],
        layout: { visibility: 'visible', 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 10, 'text-allow-overlap': false },
        paint: { 'text-color': '#4a4238', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      // 山峰標籤
      {
        id: 'peak-label', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 11.5,
        filter: ['==', ['get', 'cat'], 'natural'],
        layout: { visibility: 'visible', 'text-field': ['concat', '⛰ ', ['get', 'name']], 'text-size': 11.5, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 8, 'text-allow-overlap': false },
        paint: { 'text-color': '#2f6b35', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.5 }
      },
      // 公車站（預設 OFF）
      {
        id: 'bus-stop-dot', type: 'circle', source: 'merged', 'source-layer': 'bus_stop', minzoom: 16.0,
        layout: { visibility: 'none' },
        paint: { 'circle-radius': 4, 'circle-color': '#2456b8', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.2 }
      },
      {
        id: 'bus-stop-label', type: 'symbol', source: 'merged', 'source-layer': 'bus_stop', minzoom: 17.2,
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-anchor': 'top', 'text-offset': [0, 0.6], 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 10, 'text-allow-overlap': false },
        paint: { 'text-color': '#2456b8', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      // 雙北所有餐廳店面（預設 OFF，正向 viewport 文字絕不倒置鏡像）
      {
        id: 'shop-label-2', type: 'symbol', source: 'merged', 'source-layer': 'shop', minzoom: 17.5,
        filter: ['all', ['<=', ['get', 'rank'], 2], ['!=', ['get', 'cat'], 'convenience']],
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 14, 'text-allow-overlap': false, 'symbol-sort-key': 30 },
        paint: { 'text-color': '#8a4d00', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      {
        id: 'shop-label-3', type: 'symbol', source: 'merged', 'source-layer': 'shop', minzoom: 18.6,
        filter: ['==', ['get', 'rank'], 3],
        layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 11, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 16, 'text-allow-overlap': false, 'symbol-sort-key': 40 },
        paint: { 'text-color': '#8a4d00', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 }
      },
      // YouBike / 停車場 / 廁所（預設 OFF）
      { id: 'youbike-dot', type: 'circle', source: 'merged', 'source-layer': 'youbike', minzoom: 16.0, layout: { visibility: 'none' }, paint: { 'circle-radius': 4, 'circle-color': '#f2c200', 'circle-stroke-color': '#7a6200', 'circle-stroke-width': 1.2 } },
      { id: 'youbike-label', type: 'symbol', source: 'merged', 'source-layer': 'youbike', minzoom: 17.2, layout: { visibility: 'none', 'text-field': ['concat', '🚲 ', ['get', 'name']], 'text-size': 11.5, 'text-anchor': 'top', 'text-offset': [0, 0.6], 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 10, 'text-allow-overlap': false }, paint: { 'text-color': '#7a6200', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 } },
      { id: 'parking-dot', type: 'circle', source: 'merged', 'source-layer': 'parking', minzoom: 16.2, layout: { visibility: 'none' }, paint: { 'circle-radius': 5, 'circle-color': '#2456b8', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.2 } },
      { id: 'parking-label', type: 'symbol', source: 'merged', 'source-layer': 'parking', minzoom: 16.2, layout: { visibility: 'none', 'text-field': 'P', 'text-size': 9, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-allow-overlap': true }, paint: { 'text-color': '#ffffff' } },
      { id: 'toilet-label', type: 'symbol', source: 'merged', 'source-layer': 'toilet', minzoom: 16.8, layout: { visibility: 'none', 'text-field': '🚻', 'text-size': 14, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-allow-overlap': false, 'text-padding': 8 }, paint: { 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.2 } },
      // 一般地標 POI（預設 OFF，billboard 面向鏡頭＋避讓）
      { id: 'poi-label-1', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 12, filter: ['all', ['==', ['get', 'rank'], 1], ['!=', ['get', 'cat'], 'place']], layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 12.5, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 10, 'text-allow-overlap': false }, paint: { 'text-color': '#3d362e', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.6 } },
      { id: 'poi-label-2', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 14, filter: ['all', ['==', ['get', 'rank'], 2], ['!=', ['get', 'cat'], 'place']], layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 10, 'text-allow-overlap': false }, paint: { 'text-color': '#4a4238', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.5 } },
      { id: 'poi-label-3', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 16, filter: ['all', ['==', ['get', 'rank'], 3], ['!=', ['get', 'cat'], 'place']], layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 11, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 10, 'text-allow-overlap': false }, paint: { 'text-color': '#5a5148', 'text-halo-color': '#f7f4ec', 'text-halo-width': 1.4 } }
    ]
  };
}

// ──────────────────────────────────────────────────────────────────────────
// 6. GeoJSON 建構與遊戲圖層掛載
// ──────────────────────────────────────────────────────────────────────────
function buildCasesGeoJSON() {
  return {
    type: 'FeatureCollection',
    features: CASES_LIST.filter(c => typeof c.lat === 'number' && typeof c.lon === 'number').map(c => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(c.lat, c.lon) },
      properties: {
        id: c.id, title: c.title || c.id, district: c.district || c.sectorName || '',
        difficulty: c.difficulty || '', onRoof: caseOnRoofSet.has(c.id)
      }
    }))
  };
}

function buildStoresGeoJSON(brandFilter) {
  const list = brandFilter && brandFilter !== 'all' ? STORES_LIST.filter(s => s.brand === brandFilter) : STORES_LIST;
  return {
    type: 'FeatureCollection',
    features: list.filter(s => typeof s.lat === 'number' && typeof s.lon === 'number').map(s => {
      const key = s.id || s.name;
      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: toLngLat(s.lat, s.lon) },
        properties: {
          id: key, name: s.name || '', brand: s.brand || 'other',
          brandLabel: BRAND_LABELS[s.brand] || s.brand || '門市',
          color: BRAND_COLORS[s.brand] || '#0ea5e9', addr: s.addr || '',
          supply: s.supply || '', onRoof: storeOnRoofSet.has(key)
        }
      };
    })
  };
}

function buildTransitGeoJSON() {
  const lineFeatures = [], stationFeatures = [], seenSt = new Set();
  const addNet = (lines, defaultWidth, defaultColor) => {
    lines.forEach(line => {
      const col = line.color || defaultColor;
      const groups = Array.isArray(line.branches) && line.branches.length ? line.branches.map(b => b.stations || []) : [line.stations || []];
      groups.forEach(sts => {
        const coords = sts.filter(s => typeof s.lat === 'number' && typeof s.lon === 'number').map(s => toLngLat(s.lat, s.lon));
        if (coords.length >= 2) {
          lineFeatures.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: { name: line.name || '', color: col, width: defaultWidth } });
        }
        sts.forEach(st => {
          const key = st.code || st.id || st.name;
          if (typeof st.lat === 'number' && typeof st.lon === 'number' && !seenSt.has(key)) {
            seenSt.add(key);
            stationFeatures.push({ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(st.lat, st.lon) }, properties: { code: st.code || '', name: st.name || '', color: col } });
          }
        });
      });
    });
  };
  addNet(MRT_LIST, 3.2, '#0284c7');
  if (TRA_NET && Array.isArray(TRA_NET.stations)) addNet([{ name: '臺鐵', color: '#1c3d5c', stations: TRA_NET.stations }], 2.8, '#1c3d5c');
  if (THSR_NET && Array.isArray(THSR_NET.stations)) addNet([{ name: '高鐵', color: '#ea580c', stations: THSR_NET.stations }], 3.0, '#ea580c');
  return { lines: { type: 'FeatureCollection', features: lineFeatures }, stations: { type: 'FeatureCollection', features: stationFeatures } };
}

function addAllGameLayers() {
  registerAllPixelSprites();
  const emptyFC = { type: 'FeatureCollection', features: [] };
  const beforeBldg = map.getLayer('building-3d') ? 'building-3d' : undefined;
  const transit = buildTransitGeoJSON();

  // 啟用程式化公園草地紋理（消除死板平面綠）與建築立面窗格材質（白天：清晰玻璃窗格＋樓層帶；夜晚自動切為溫暖亮窗）
  if (map.getLayer('park')) {
    try { map.setPaintProperty('park', 'fill-pattern', 'park-grass-day'); } catch (_) {}
  }
  if (map.getLayer('park-overview')) {
    try { map.setPaintProperty('park-overview', 'fill-pattern', 'park-grass-day'); } catch (_) {}
  }
  if (map.getLayer('building-3d')) {
    try { map.setPaintProperty('building-3d', 'fill-extrusion-pattern', getBuildingPatternExpr(false)); } catch (_) {}
  }
  // 建築屋頂設備薄層（女兒牆、冷氣機組、水塔、採光罩；Z >= 16.0 浮現，消除空白平板屋頂）
  if (!map.getLayer('building-roof-cap') && map.getLayer('building-3d')) {
    const afterBldg = map.getLayer('building-line') ? 'building-line' : undefined;
    map.addLayer({
      id: 'building-roof-cap', type: 'fill-extrusion', source: 'merged', 'source-layer': 'building',
      minzoom: 16.0,
      paint: {
        'fill-extrusion-pattern': getRooftopPatternExpr(false),
        'fill-extrusion-base': ['get', 'height'],
        'fill-extrusion-height': ['+', ['get', 'height'], 0.45],
        'fill-extrusion-opacity': 0.94,
        'fill-extrusion-vertical-gradient': false
      }
    }, afterBldg);
  }

  // 公車專用道（低飽和磚紅、細虛線紋理、置於建築下方且 maxzoom 18.0，絕不刺眼像雷射或切過建築）
  map.addSource('bus-dedicated-lane-src', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: TAIPEI_BUS_LANES.map(l => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: l.coords }, properties: { name: l.name } })) }
  });
  map.addLayer({
    id: 'bus-dedicated-lane', type: 'line', source: 'bus-dedicated-lane-src', minzoom: 15.5, maxzoom: 18.0,
    layout: { 'line-cap': 'butt', 'line-join': 'round' },
    paint: { 'line-color': '#944846', 'line-opacity': 0.25, 'line-dasharray': [2.5, 2.2], 'line-width': ['interpolate', ['linear'], ['zoom'], 15.5, 1.5, 18.0, 3.0] }
  }, beforeBldg);
  map.addLayer({
    id: 'bus-dedicated-lane-label', type: 'symbol', source: 'bus-dedicated-lane-src', minzoom: 16.0, maxzoom: 16.8,
    layout: { 'symbol-placement': 'line', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'text-keep-upright': true, 'text-max-angle': 20, 'text-field': '🚌 公車專用道', 'text-size': 10.5, 'symbol-spacing': 560, 'text-allow-overlap': false, 'text-padding': 14 },
    paint: { 'text-color': '#fef3c7', 'text-halo-color': '#6b2d30', 'text-halo-width': 1.5 }
  });

  // 夜間沿街溫暖路燈（縮小光暈不重疊＋細緻燈桿點）
  map.addSource('night-street-lamps-src', { type: 'geojson', data: emptyFC });
  map.addLayer({
    id: 'night-street-lamp-glow', type: 'circle', source: 'night-street-lamps-src', minzoom: 13.8,
    layout: { visibility: layerVisibility.streetLamps ? 'visible' : 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.8, 5, 16.5, 10, 19.5, 16],
      'circle-color': '#e8c47a', 'circle-opacity': 0.22, 'circle-blur': 0.85
    }
  }, beforeBldg);
  map.addLayer({
    id: 'night-street-lamp-core', type: 'circle', source: 'night-street-lamps-src', minzoom: 13.8,
    layout: { visibility: layerVisibility.streetLamps ? 'visible' : 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 13.8, 2.0, 17.5, 3.2, 20.6, 4.4],
      'circle-color': '#fef3c7', 'circle-opacity': 0.96, 'circle-stroke-color': '#475569', 'circle-stroke-width': 1.8
    }
  }, beforeBldg);

  // 斑馬線
  map.addSource('street-micro-crossings-src', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: MICRO_CROSSINGS.map(seg => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: [toLngLat(seg[0][0], seg[0][1]), toLngLat(seg[1][0], seg[1][1])] }, properties: {} })) }
  });
  map.addLayer({
    id: 'street-micro-crossings', type: 'line', source: 'street-micro-crossings-src', minzoom: 16,
    paint: { 'line-color': '#ffffff', 'line-opacity': 0.95, 'line-dasharray': [0.55, 0.45], 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 16, 4, 18.5, 11, 20.6, 22] }
  }, beforeBldg);

  // 捷運出口、候車亭、郵筒、消防栓（強制 viewport 正向直立，絕不倒置／鏡像／貼地變形）
  map.addSource('street-micro-furniture-src', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: MICRO_FURNITURE_LIST.map(f => ({ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(f.lat, f.lon) }, properties: { icon: f.icon, label: f.label } })) }
  });
  map.addLayer({
    id: 'street-micro-furniture', type: 'symbol', source: 'street-micro-furniture-src', minzoom: 15.8,
    layout: {
      'icon-image': ['get', 'icon'], 'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport',
      'icon-size': [
        'interpolate', ['linear'], ['zoom'],
        15.8, ['match', ['get', 'icon'], 'icon-micro-hydrant', 0.24, 'icon-micro-postbox', 0.28, 'icon-micro-shelter', 0.30, 'icon-micro-exit', 0.34, 0.28],
        18.5, ['match', ['get', 'icon'], 'icon-micro-hydrant', 0.34, 'icon-micro-postbox', 0.38, 'icon-micro-shelter', 0.42, 'icon-micro-exit', 0.46, 0.38],
        20.6, ['match', ['get', 'icon'], 'icon-micro-hydrant', 0.42, 'icon-micro-postbox', 0.48, 'icon-micro-shelter', 0.52, 'icon-micro-exit', 0.58, 0.48]
      ],
      'icon-allow-overlap': false, 'icon-padding': 6,
      'text-field': ['case', ['==', ['get', 'icon'], 'icon-micro-exit'], ['concat', ['get', 'label'], ' ▼'], ['get', 'label']], 'text-size': 11, 'text-offset': [0, 0.14], 'text-anchor': 'top',
      'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport',
      'text-optional': true, 'text-padding': 8, 'text-allow-overlap': false, 'symbol-sort-key': 2
    },
    paint: { 'text-color': '#1e3a8a', 'text-halo-color': '#ffffff', 'text-halo-width': 2.0 }
  });

  // 乾淨 3D 行道樹與公園樹群（Z14.5+ 即可清楚看見，置於建築下方且嚴格限公園綠地／人行道，100% 杜絕屋頂與車道樹點）
  map.addSource('clean-trees-src', { type: 'geojson', data: emptyFC });
  map.addLayer({
    id: 'clean-trees-layer', type: 'symbol', source: 'clean-trees-src', minzoom: 14.5,
    layout: {
      visibility: layerVisibility.trees3d ? 'visible' : 'none',
      'icon-image': 'pixel-tree-3d', 'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 14.5, 0.34, 16.5, 0.56, 18.2, 0.80, 20.6, 1.12],
      'icon-allow-overlap': false, 'icon-padding': 4
    }
  }, beforeBldg);

  // 捷運／台鐵／高鐵線與站（總覽層 Z10~18.2，進入遊戲模式近景街道自動隱藏避免地下直線橫穿街面與建築）
  map.addSource('transit-lines-src', { type: 'geojson', data: transit.lines });
  map.addSource('transit-stations-src', { type: 'geojson', data: transit.stations });
  map.addLayer({ id: 'transit-lines-casing', type: 'line', source: 'transit-lines-src', maxzoom: 18.2, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': ['+', ['get', 'width'], 2.2], 'line-opacity': 0.72 } }, beforeBldg);
  map.addLayer({ id: 'transit-lines', type: 'line', source: 'transit-lines-src', maxzoom: 18.2, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-opacity': 0.88 } }, beforeBldg);
  map.addLayer({ id: 'transit-stations-circle', type: 'circle', source: 'transit-stations-src', minzoom: 11, maxzoom: 16.2, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 16, 6.2], 'circle-color': '#ffffff', 'circle-stroke-color': ['get', 'color'], 'circle-stroke-width': 2.2 } }, beforeBldg);
  map.addLayer({ id: 'transit-stations-label', type: 'symbol', source: 'transit-stations-src', minzoom: 13, maxzoom: 16.2, layout: { 'text-field': ['concat', ['get', 'code'], ' ', ['get', 'name']], 'text-size': 11, 'text-offset': [0, 1.15], 'text-anchor': 'top', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-optional': true, 'text-padding': 8, 'text-allow-overlap': false }, paint: { 'text-color': '#0f172a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 } });

  // 走近門市即時發光定位環（讓底部門市距離提示 100% 對應地圖上清晰可見的門市位置）
  map.addSource('nearby-store-ring-src', { type: 'geojson', data: emptyFC });
  map.addLayer({
    id: 'nearby-store-ring', type: 'circle', source: 'nearby-store-ring-src',
    layout: { visibility: layerVisibility.stores ? 'visible' : 'none' },
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 16, 14, 18.5, 22, 20.6, 30],
      'circle-color': 'rgba(34, 197, 94, 0.24)',
      'circle-stroke-color': '#22c55e',
      'circle-stroke-width': 3.2
    }
  });

  // 377 連鎖門市（正向直立翠綠方框招牌，自動外推至人行道，清晰辨識且絕不貼屋頂倒置）
  map.addSource('stores-src', { type: 'geojson', data: buildStoresGeoJSON('all') });
  map.addLayer({
    id: 'stores-circle', type: 'symbol', source: 'stores-src', minzoom: 15.2,
    filter: ['!=', ['get', 'onRoof'], true],
    layout: {
      'icon-image': 'icon-store-3d', 'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 15.2, 0.34, 18, 0.48, 20.6, 0.62],
      'icon-allow-overlap': false, 'icon-padding': 6
    }
  });
  map.addLayer({
    id: 'stores-label', type: 'symbol', source: 'stores-src', minzoom: 16.5,
    filter: ['!=', ['get', 'onRoof'], true],
    layout: {
      'text-field': ['get', 'name'], 'text-size': 11.5, 'text-offset': [0, 0.45], 'text-anchor': 'top',
      'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport',
      'text-max-width': 9, 'text-padding': 12, 'text-allow-overlap': false, 'text-optional': true, 'symbol-sort-key': 15
    },
    paint: { 'text-color': '#065f46', 'text-halo-color': '#ffffff', 'text-halo-width': 2.0 }
  });

  // 50 宗案件標記（正向直立大紅水滴圖釘＋金色外框，清晰醒目且自動外推離屋頂）
  map.addSource('cases-src', { type: 'geojson', data: buildCasesGeoJSON() });
  map.addLayer({
    id: 'cases-circle', type: 'symbol', source: 'cases-src',
    filter: ['!=', ['get', 'onRoof'], true],
    layout: {
      'icon-image': 'icon-case-pin-3d', 'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 10, 0.38, 16, 0.56, 20.6, 0.72],
      'icon-allow-overlap': false, 'icon-padding': 6
    }
  });
  map.addLayer({
    id: 'cases-label', type: 'symbol', source: 'cases-src', minzoom: 12,
    filter: ['!=', ['get', 'onRoof'], true],
    layout: {
      'text-field': ['concat', '🚨 ', ['get', 'id']], 'text-size': 12, 'text-offset': [0, 0.4], 'text-anchor': 'top',
      'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport',
      'text-padding': 8, 'text-allow-overlap': false, 'text-optional': true, 'symbol-sort-key': 1
    },
    paint: { 'text-color': '#991b1b', 'text-halo-color': '#fef08a', 'text-halo-width': 2.2 }
  });

  // 同步 60fps WebGL Custom Layer 繪製路人與車流（置於建築下方，零 GeoJSON Worker 重建、零缺幀閃現！）
  if (!map.getLayer('sim-crowd-webgl')) {
    map.addLayer(createSimCrowdWebGLLayer(), beforeBldg);
  }

  // 搜尋目標定位光環（置於建築之上，搜尋任何景點／門市／案件絕不被 3D 建築遮住）
  map.addSource('search-target-src', { type: 'geojson', data: emptyFC });
  map.addLayer({
    id: 'search-target-ring', type: 'circle', source: 'search-target-src',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 14, 16, 22, 19, 28],
      'circle-color': 'rgba(56, 189, 248, 0.26)',
      'circle-stroke-color': '#38bdf8',
      'circle-stroke-width': 3.2
    }
  });
  map.addLayer({
    id: 'search-target-core', type: 'circle', source: 'search-target-src',
    paint: {
      'circle-radius': 6,
      'circle-color': '#fef08a',
      'circle-stroke-color': '#0284c7',
      'circle-stroke-width': 2.5
    }
  });

  // 導航虛線與 GPS 位置
  map.addSource('nav-route-src', { type: 'geojson', data: emptyFC });
  map.addLayer({ id: 'nav-route-line', type: 'line', source: 'nav-route-src', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#06b6d4', 'line-width': 4.5, 'line-dasharray': [2, 2], 'line-opacity': 0.95 } });
  map.addLayer({ id: 'nav-route-target', type: 'circle', source: 'nav-route-src', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 9, 'circle-color': '#22d3ee', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 } });

  map.addSource('my-gps-src', { type: 'geojson', data: emptyFC });
  map.addLayer({ id: 'my-gps-circle', type: 'circle', source: 'my-gps-src', paint: { 'circle-radius': 8, 'circle-color': '#3b82f6', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 } });

  // 量距離工具圖層
  map.addSource('measure-src', { type: 'geojson', data: emptyFC });
  map.addLayer({ id: 'measure-line', type: 'line', source: 'measure-src', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#f59e0b', 'line-width': 4, 'line-dasharray': [2, 1.5] } });
  map.addLayer({ id: 'measure-points', type: 'circle', source: 'measure-src', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 6, 'circle-color': '#fef08a', 'circle-stroke-color': '#b45309', 'circle-stroke-width': 2.2 } });
  map.addLayer({ id: 'measure-labels', type: 'symbol', source: 'measure-src', filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': ['get', 'label'], 'text-size': 11, 'text-offset': [0, -1.2], 'text-anchor': 'bottom', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-allow-overlap': true }, paint: { 'text-color': '#fef3c7', 'text-halo-color': '#78350f', 'text-halo-width': 2 } });

  // 選用總覽圖層（全部預設 OFF）
  map.addSource('landmark-heights-src', { type: 'geojson', data: { type: 'FeatureCollection', features: MAJOR_LANDMARK_HEIGHTS.map(l => ({ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(l.lat, l.lon) }, properties: { name: l.name, height: l.height } })) } });
  map.addLayer({ id: 'landmark-height-label', type: 'symbol', source: 'landmark-heights-src', minzoom: 11.5, maxzoom: 16.2, layout: { visibility: 'none', 'text-field': ['concat', '🗼 ', ['get', 'name'], ' ', ['to-string', ['get', 'height']], 'm'], 'text-size': 12, 'text-anchor': 'bottom', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 8, 'text-allow-overlap': false }, paint: { 'text-color': '#1e293b', 'text-halo-color': '#fef08a', 'text-halo-width': 2 } });

  const specialFeats = [
    ...PHOTO_LIST.map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(p.lat, p.lon) }, properties: { label: `📷 ${p.name}`, color: '#f59e0b' } })),
    ...SHUANGBEI_LEARNING_VENUES.map(v => ({ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(v.lat, v.lon) }, properties: { label: `${v.icon} ${v.name}`, color: '#06b6d4' } })),
    ...ACCESSIBLE_BUILDINGS.map(b => ({ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(b.lat, b.lon) }, properties: { label: `${b.icon} ${b.name}`, color: '#a855f7' } }))
  ];
  map.addSource('special-src', { type: 'geojson', data: { type: 'FeatureCollection', features: specialFeats } });
  map.addLayer({ id: 'special-circle', type: 'circle', source: 'special-src', layout: { visibility: 'none' }, paint: { 'circle-radius': 7, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'special-label', type: 'symbol', source: 'special-src', minzoom: 14, layout: { visibility: 'none', 'text-field': ['get', 'label'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 8, 'text-allow-overlap': false }, paint: { 'text-color': '#312e81', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 } });

  map.addSource('stops36-src', { type: 'geojson', data: { type: 'FeatureCollection', features: MAP3D_STOPS.map(s => ({ type: 'Feature', geometry: { type: 'Point', coordinates: s.lngLat }, properties: { label: s.label, name: s.name } })) } });
  map.addLayer({ id: 'stops36-circle', type: 'circle', source: 'stops36-src', layout: { visibility: 'none' }, paint: { 'circle-radius': 9, 'circle-color': '#dc2626', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'stops36-label', type: 'symbol', source: 'stops36-src', layout: { visibility: 'none', 'text-field': ['get', 'label'], 'text-size': 10, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-allow-overlap': true }, paint: { 'text-color': '#ffffff' } });

  map.addSource('sectors-src', { type: 'geojson', data: { type: 'FeatureCollection', features: SECTORS_LIST.filter(s => typeof s.lat === 'number' && typeof s.lon === 'number').map(s => ({ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(s.lat, s.lon) }, properties: { id: s.id, name: s.name } })) } });
  map.addLayer({ id: 'sectors-circle', type: 'circle', source: 'sectors-src', layout: { visibility: 'none' }, paint: { 'circle-radius': 8, 'circle-color': '#0284c7', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'sectors-label', type: 'symbol', source: 'sectors-src', layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-padding': 8, 'text-allow-overlap': false }, paint: { 'text-color': '#0c4a6e', 'text-halo-color': '#ffffff', 'text-halo-width': 2 } });

  bindLayerClicks();
}

function bindLayerClicks() {
  const onCaseClick = (e) => {
    if (measureState.active || !e.features || !e.features.length) return;
    openCaseBriefModal(e.features[0].properties.id);
  };
  const onStoreClick = (e) => {
    if (measureState.active || !e.features || !e.features.length) return;
    const p = e.features[0].properties;
    const coords = e.features[0].geometry.coordinates;
    const dist = calcDistanceMeters(playerState.lat, playerState.lon, coords[1], coords[0]);
    showPopup(coords, `
      <div class="popup-title">🏪 ${escapeHtml(p.name)}</div>
      <div class="popup-meta">${escapeHtml(p.brandLabel)} ｜ 距離主角約 ${dist}m</div>
      ${p.addr ? `<div class="popup-meta">${escapeHtml(p.addr)}</div>` : ''}
      <div class="popup-actions">
        <button class="popup-btn" onclick="window.setNavTarget('${escapeHtml(p.name)}', ${coords[1]}, ${coords[0]}, 'store', '${escapeHtml(p.id)}')">🧭 設為導航</button>
        ${dist <= 60 ? `<button class="popup-btn" onclick="window.openStoreShopById('${escapeHtml(p.id)}')">🛒 現場購買</button>` : ''}
      </div>
    `);
  };
  ['cases-circle', 'cases-label'].forEach(id => map.on('click', id, onCaseClick));
  ['stores-circle', 'stores-label'].forEach(id => map.on('click', id, onStoreClick));
  ['cases-circle', 'cases-label', 'stores-circle', 'stores-label'].forEach(id => {
    map.on('mouseenter', id, () => { if (!measureState.active) map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', id, () => { if (!measureState.active) map.getCanvas().style.cursor = ''; });
  });
}

// ──────────────────────────────────────────────────────────────────────────
// 7. 圖層開關管理（關閉時標記與彈窗絕不殘留）
// ──────────────────────────────────────────────────────────────────────────
function setLayerGroupVisible(groupKey, visible) {
  layerVisibility[groupKey] = Boolean(visible);
  const ids = LAYER_GROUPS[groupKey] || [];
  if (map) {
    ids.forEach(id => {
      if (map.getLayer(id)) {
        try { map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none'); } catch (_) {}
      }
    });
    if (groupKey === 'stores') {
      const notChain = ['all', ['!=', ['get', 'cat'], 'convenience'], ['!', ['in', ['get', 'name'], ['literal', ['7-Eleven', '7-ELEVEN', '統一超商', '全家', '全家便利商店', 'FamilyMart', '萊爾富', 'OK超商', '星巴克', 'Starbucks']]]]];
      if (map.getLayer('shop-label-2')) map.setFilter('shop-label-2', visible ? ['all', ['<=', ['get', 'rank'], 2], ['!=', ['get', 'cat'], 'convenience']] : ['all', ['<=', ['get', 'rank'], 2], notChain]);
      if (map.getLayer('shop-label-3')) map.setFilter('shop-label-3', visible ? ['==', ['get', 'rank'], 3] : ['all', ['==', ['get', 'rank'], 3], notChain]);
      if (!visible) {
        if (activePopup) { activePopup.remove(); activePopup = null; }
        const shopModal = document.getElementById('storeShopModal');
        if (shopModal) shopModal.hidden = true;
        if (activeNavTarget && activeNavTarget.kind === 'store') clearNavTarget();
      } else {
        snapVisiblePointsOffRoofs();
      }
      checkNearbyStore();
      const row = document.getElementById('storeBrandFilterRow');
      if (row) row.style.display = visible ? 'flex' : 'none';
    }
    if (groupKey === 'trees3d') refreshCleanTreesInView();
    if (groupKey === 'streetLamps') refreshNightStreetLamps();
    if (groupKey === 'simCrowd') {
      if (visible) startSimCrowd();
      else stopSimCrowd(true);
    }
    if (groupKey === 'cases' && miniMap && miniMap.getLayer('mini-cases-dot')) {
      miniMap.setLayoutProperty('mini-cases-dot', 'visibility', visible ? 'visible' : 'none');
    }
    map.triggerRepaint();
  }
  const btn = document.querySelector(`[data-layer-toggle="${groupKey}"]`);
  if (btn) {
    btn.classList.toggle('active', Boolean(visible));
    const tag = btn.querySelector('.state-tag');
    if (tag) tag.textContent = visible ? 'ON' : 'OFF';
  }
}

// ──────────────────────────────────────────────────────────────────────────
// 8. 像素路人（平滑人行道漫步＋淡入淡出）與真實車流引擎（24 輛車＋公車車體避牆＋畫面外平滑駛入）
// ──────────────────────────────────────────────────────────────────────────
const SIM_VEHICLE_MAX_COUNT = 24;
const SIM_NPC_MAX_COUNT = 20;

function isVehicleHullBlocked(lat, lon, bearingDeg, isBus) {
  const halfLenM = isBus ? 5.2 : 2.3;
  const rad = (bearingDeg * Math.PI) / 180;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const fLat = (Math.cos(rad) * halfLenM) / 111320;
  const fLon = (Math.sin(rad) * halfLenM) / (111320 * cosLat);
  const checkPts = [
    [lat, lon],
    [lat + fLat, lon + fLon],
    [lat - fLat, lon - fLon]
  ];
  for (let i = 0; i < checkPts.length; i++) {
    const [pLat, pLon] = checkPts[i];
    if (isPointInBuildingPolygons(pLat, pLon)) return true;
    if (map && map.getZoom() >= 16.0 && isPointVisibleOnScreen(pLat, pLon, 0) && isPointInsideBuilding(pLat, pLon, isBus ? 8 : 5)) return true;
  }
  return false;
}

function computeBearingDeg(lat1, lon1, lat2, lon2) {
  const dLat = lat2 - lat1;
  const dLon = (lon2 - lon1) * Math.cos((((lat1 + lat2) * 0.5) * Math.PI) / 180);
  if (Math.abs(dLat) < 1e-12 && Math.abs(dLon) < 1e-12) return 0;
  return ((Math.atan2(dLon, dLat) * 180) / Math.PI + 360) % 360;
}

function angleDiffDeg(a, b) {
  let d = ((b - a + 540) % 360) - 180;
  return d;
}

function stepBearingSmooth(cur, target, maxStepDeg) {
  const diff = angleDiffDeg(cur, target);
  if (Math.abs(diff) <= maxStepDeg) return (target + 360) % 360;
  return (cur + Math.sign(diff) * maxStepDeg + 360) % 360;
}

function offsetRightHandLane(lat, lon, bearingDeg, meters = 1.6) {
  const rad = (bearingDeg * Math.PI) / 180;
  // 台灣靠右行駛：行進方向 (cos(b) N, sin(b) E) 的右側法向量為 (-sin(b) N, +cos(b) E)
  const dLat = (-Math.sin(rad) * meters) / 111320;
  const dLon = (Math.cos(rad) * meters) / (111320 * Math.cos((lat * Math.PI) / 180));
  const oLat = lat + dLat;
  const oLon = lon + dLon;
  if (map && map.getZoom() >= 15.5) {
    if (isPointInsideBuilding(oLat, oLon, 8) || (isPointVisibleOnScreen(oLat, oLon, 0) && !isPointOnRoad(oLat, oLon, 2))) {
      return { lat, lon };
    }
  }
  return { lat: oLat, lon: oLon };
}

function isPointVisibleOnScreen(lat, lon, marginPx = 28) {
  if (!map) return false;
  try {
    const canvas = map.getCanvas();
    const w = canvas ? canvas.clientWidth : window.innerWidth;
    const h = canvas ? canvas.clientHeight : window.innerHeight;
    const pt = map.project(toLngLat(lat, lon));
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return false;
    return pt.x >= -marginPx && pt.x <= w + marginPx && pt.y >= -marginPx && pt.y <= h + marginPx;
  } catch (_) {
    return false;
  }
}

function buildRoadPolylineObj(id, coordsLngLat, roadClass, isBusLane) {
  if (!Array.isArray(coordsLngLat) || coordsLngLat.length < 2) return null;
  const pts = [];
  for (let i = 0; i < coordsLngLat.length; i++) {
    const c = coordsLngLat[i];
    if (!c || c.length < 2 || !Number.isFinite(c[0]) || !Number.isFinite(c[1])) continue;
    if (pts.length > 0 && calcDistanceMeters(pts[pts.length - 1][1], pts[pts.length - 1][0], c[1], c[0]) < 1.5) continue;
    pts.push([c[0], c[1]]);
  }
  if (pts.length < 2) return null;
  const segLens = [];
  const segBearings = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = calcDistanceMeters(pts[i][1], pts[i][0], pts[i + 1][1], pts[i + 1][0]);
    if (len < 0.5) continue;
    segLens.push(len);
    segBearings.push(computeBearingDeg(pts[i][1], pts[i][0], pts[i + 1][1], pts[i + 1][0]));
    totalLen += len;
  }
  if (segLens.length === 0 || totalLen < 25) return null;
  return { id, pts, segLens, segBearings, totalLen, roadClass: roadClass || 'secondary', isBusLane: Boolean(isBusLane) };
}

function refreshSimRoadPool(force = false) {
  if (!map) return;
  const now = Date.now();
  if (!force && simCrowdState.roadPolylines.length >= 6 && now - simCrowdState.lastRoadPoolRefreshMs < 2000) return;
  simCrowdState.lastRoadPoolRefreshMs = now;

  const refLat = isGameMode ? playerState.lat : map.getCenter().lat;
  const refLon = isGameMode ? playerState.lon : map.getCenter().lng;
  const seen = new Set();
  const list = [];
  let seq = 0;

  const addCandidate = (coords, cls, isBusLane) => {
    if (!Array.isArray(coords) || coords.length < 2) return;
    const p0 = coords[0], pN = coords[coords.length - 1];
    if (!p0 || !pN) return;
    const mid = coords[Math.floor(coords.length / 2)];
    const dMin = Math.min(
      calcDistanceMeters(refLat, refLon, p0[1], p0[0]),
      calcDistanceMeters(refLat, refLon, pN[1], pN[0]),
      calcDistanceMeters(refLat, refLon, mid[1], mid[0])
    );
    if (dMin > 460) return;
    const key = `${p0[0].toFixed(5)},${p0[1].toFixed(5)}->${pN[0].toFixed(5)},${pN[1].toFixed(5)}`;
    if (seen.has(key)) return;
    seen.add(key);
    const obj = buildRoadPolylineObj(`rd_${seq++}`, coords, cls, isBusLane);
    if (obj) list.push(obj);
  };

  // 1. 優先從 PMTiles road 圖層抽取玩家周邊真實可通行車道折線（像素級貼合柏油路面，絕不上人行道或穿牆）
  const nonDrivable = new Set(['footway', 'path', 'steps', 'cycleway', 'pedestrian', 'track', 'bridleway', 'corridor', 'service', 'living_street']);
  try {
    const rawRoads = map.querySourceFeatures('merged', { sourceLayer: 'road' });
    for (let i = 0; i < rawRoads.length; i++) {
      const f = rawRoads[i];
      if (!f || !f.geometry) continue;
      const cls = String((f.properties && (f.properties.class || f.properties.highway)) || 'secondary').toLowerCase();
      if (nonDrivable.has(cls)) continue;
      if (f.geometry.type === 'LineString') {
        addCandidate(f.geometry.coordinates, cls, cls === 'major');
      } else if (f.geometry.type === 'MultiLineString') {
        for (let k = 0; k < f.geometry.coordinates.length; k++) {
          addCandidate(f.geometry.coordinates[k], cls, cls === 'major');
        }
      }
      if (list.length >= 160) break;
    }
  } catch (_) {}

  // 2. 若圖磚剛啟動尚未吐出 road，才以台北車站真實主幹道座標暫時保底
  if (list.length === 0) {
    addCandidate([[121.5112, 25.04665], [121.5150, 25.04655], [121.5180, 25.04648], [121.5220, 25.04640]], 'major', true);
    addCandidate([[121.51695, 25.0432], [121.51695, 25.0450], [121.51695, 25.0465]], 'secondary', false);
    addCandidate([[121.51355, 25.0432], [121.51355, 25.0452], [121.51355, 25.0472]], 'major', false);
    addCandidate([[121.51910, 25.0432], [121.51910, 25.0452], [121.51910, 25.0472]], 'secondary', false);
  }

  simCrowdState.roadPolylines = list;
}

function evalVehiclePosOnPoly(poly, segIdx, distOnSeg, dir, laneOffsetM) {
  const pA = dir === 1 ? poly.pts[segIdx] : poly.pts[segIdx + 1];
  const pB = dir === 1 ? poly.pts[segIdx + 1] : poly.pts[segIdx];
  const segLen = Math.max(0.5, poly.segLens[segIdx]);
  const u = Math.max(0, Math.min(1, distOnSeg / segLen));
  const rawLat = pA[1] + (pB[1] - pA[1]) * u;
  const rawLon = pA[0] + (pB[0] - pA[0]) * u;
  const bearing = dir === 1 ? poly.segBearings[segIdx] : (poly.segBearings[segIdx] + 180) % 360;
  const pos = offsetRightHandLane(rawLat, rawLon, bearing, laneOffsetM);
  return { lat: pos.lat, lon: pos.lon, rawLat, rawLon, bearing };
}

function findConnectingRoad(lat, lon, curBearing, curPolyId, isBus) {
  const pool = simCrowdState.roadPolylines;
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < pool.length; i++) {
    const poly = pool[i];
    if (poly.id === curPolyId) continue;
    const ends = [
      { dir: 1, segIdx: 0, pt: poly.pts[0], bearing: poly.segBearings[0] },
      { dir: -1, segIdx: poly.segLens.length - 1, pt: poly.pts[poly.pts.length - 1], bearing: (poly.segBearings[poly.segLens.length - 1] + 180) % 360 }
    ];
    for (let k = 0; k < ends.length; k++) {
      const e = ends[k];
      const dist = calcDistanceMeters(lat, lon, e.pt[1], e.pt[0]);
      if (dist > 28) continue;
      const turnAbs = Math.abs(angleDiffDeg(curBearing, e.bearing));
      if (turnAbs > 115) continue; // 不在路口突兀原地 180° 迴轉
      let score = dist * 2.2 + turnAbs * 0.45;
      if (isBus && (poly.isBusLane || poly.roadClass === 'major')) score -= 12;
      if (score < bestScore) {
        bestScore = score;
        best = { poly, dir: e.dir, segIdx: e.segIdx, bearing: e.bearing };
      }
    }
  }
  return best;
}

function spawnRoadVehicle(slotIdx, existing, requireOffscreen = true) {
  refreshSimRoadPool();
  const pool = simCrowdState.roadPolylines;
  if (!pool.length || !map) return null;

  const kinds = ['taxi', 'white', 'blue', 'silver', 'bus'];
  const kind = kinds[slotIdx % kinds.length];
  const isBus = kind === 'bus';
  const iconId = `pixel-veh-${kind}`;
  const laneOffsetM = isBus ? 1.85 : 1.55;
  const speedMps = isBus ? (6.4 + Math.random() * 2.0) : (7.8 + Math.random() * 3.6);

  const refLat = isGameMode ? playerState.lat : map.getCenter().lat;
  const refLon = isGameMode ? playerState.lon : map.getCenter().lng;

  const offscreenCandidates = [];
  const outerRingCandidates = [];

  for (let i = 0; i < pool.length; i++) {
    const poly = pool[i];
    if (isBus && !poly.isBusLane && poly.roadClass !== 'major' && pool.some(p => p.isBusLane || p.roadClass === 'major')) {
      continue;
    }
    const entries = [
      { dir: 1, segIdx: 0, pt: poly.pts[0], bearing: poly.segBearings[0] },
      { dir: -1, segIdx: poly.segLens.length - 1, pt: poly.pts[poly.pts.length - 1], bearing: (poly.segBearings[poly.segLens.length - 1] + 180) % 360 }
    ];
    for (let k = 0; k < entries.length; k++) {
      const en = entries[k];
      const lat = en.pt[1], lon = en.pt[0];
      const dist = calcDistanceMeters(refLat, refLon, lat, lon);
      if (dist < 48 || dist > 420) continue;

      // 確認車輛行進方向朝向視野／玩家側，才會自然從畫面外駛進來
      const toRefBearing = computeBearingDeg(lat, lon, refLat, refLon);
      const headingDelta = Math.abs(angleDiffDeg(en.bearing, toRefBearing));
      if (headingDelta > 86) continue;

      const lanePos = offsetRightHandLane(lat, lon, en.bearing, laneOffsetM);
      if (isVehicleHullBlocked(lanePos.lat, lanePos.lon, en.bearing, isBus)) continue;
      if (existing.some(v => v && calcDistanceMeters(lanePos.lat, lanePos.lon, v.lat, v.lon) < 24)) continue;

      // 生成邊界外推 110px，確保長車身公車也絕不在畫面邊緣半截憑空出現！
      const visible = isPointVisibleOnScreen(lanePos.lat, lanePos.lon, 110);
      const cand = { poly, dir: en.dir, segIdx: en.segIdx, bearing: en.bearing, lat: lanePos.lat, lon: lanePos.lon, rawLat: lat, rawLon: lon, dist, headingDelta };
      if (!visible) {
        offscreenCandidates.push(cand);
      } else if (!requireOffscreen && dist >= 85) {
        outerRingCandidates.push(cand);
      }
    }
  }

  // 絕對優先從畫面外道路端點駛入；動態補充時嚴禁在可視畫面內憑空生車！
  const bucket = offscreenCandidates.length > 0 ? offscreenCandidates : (requireOffscreen ? [] : outerRingCandidates);
  if (bucket.length === 0) return null;

  bucket.sort((a, b) => (a.dist + a.headingDelta * 0.6) - (b.dist + b.headingDelta * 0.6));
  const pickIdx = Math.floor(Math.random() * Math.min(bucket.length, 8));
  const chosen = bucket[pickIdx];

  return {
    kind,
    iconId,
    isBus,
    laneOffsetM,
    poly: chosen.poly,
    segIdx: chosen.segIdx,
    distOnSeg: 0,
    dir: chosen.dir,
    speedMps,
    lat: chosen.lat,
    lon: chosen.lon,
    rawLat: chosen.rawLat,
    rawLon: chosen.rawLon,
    bearing: chosen.bearing,
    targetBearing: chosen.bearing,
    opacity: 0.0,
    exiting: false,
    spawnedOffscreen: offscreenCandidates.length > 0
  };
}

function spawnSimNpc(slotIdx, existing) {
  if (!map || map.getZoom() < 16.0 || !hasRenderedBuildings()) return null;
  const speed = 0.0000038; // 每 120ms 平滑邁步約 0.42m（≈3.5 km/h 自然步行）
  const refLat = isGameMode ? playerState.lat : map.getCenter().lat;
  const refLon = isGameMode ? playerState.lon : map.getCenter().lng;

  // 優先沿真實道路兩側人行道邊線生成並沿道路方向行走
  const pool = simCrowdState.roadPolylines || [];
  for (let t = 0; t < 48; t++) {
    let cLat, cLon, dirRad;
    if (pool.length > 0 && t < 30) {
      const poly = pool[Math.floor(Math.random() * pool.length)];
      const segIdx = Math.floor(Math.random() * poly.segLens.length);
      const u = 0.15 + Math.random() * 0.7;
      const pA = poly.pts[segIdx], pB = poly.pts[segIdx + 1];
      const rawLat = pA[1] + (pB[1] - pA[1]) * u;
      const rawLon = pA[0] + (pB[0] - pA[0]) * u;
      const bearing = poly.segBearings[segIdx];
      const rad = (bearing * Math.PI) / 180;
      const sideSign = Math.random() < 0.5 ? 1 : -1;
      const offsetM = (poly.roadClass === 'major' ? 10.5 : 7.0) * sideSign;
      cLat = rawLat + (-Math.sin(rad) * offsetM) / 111320;
      cLon = rawLon + (Math.cos(rad) * offsetM) / (111320 * Math.cos((rawLat * Math.PI) / 180));
      const walkBearing = (bearing + (Math.random() < 0.5 ? 0 : 180)) % 360;
      dirRad = ((90 - walkBearing) * Math.PI) / 180;
    } else {
      const ang = Math.random() * Math.PI * 2;
      const distDeg = 0.00014 + Math.random() * 0.00055;
      cLat = refLat + Math.sin(ang) * distDeg;
      cLon = refLon + Math.cos(ang) * distDeg * 1.1;
      const dirs = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
      dirRad = dirs[Math.floor(Math.random() * dirs.length)];
    }

    if (calcDistanceMeters(refLat, refLon, cLat, cLon) > 130) continue;
    if (isPointInBuildingPolygons(cLat, cLon)) continue;
    if (isPointOnRoad(cLat, cLon, 4)) continue;
    if (isPointInsideBuilding(cLat, cLon, 8) || isPointOn3DBuilding(cLat, cLon, 6)) continue;
    if (existing.some(o => o && calcDistanceMeters(cLat, cLon, o.lat, o.lon) < 12)) continue;
    return {
      skinIdx: slotIdx % 12,
      lat: cLat,
      lon: cLon,
      dLat: Math.sin(dirRad) * speed,
      dLon: Math.cos(dirRad) * speed,
      opacity: 0.0,
      exiting: false,
      stepCount: Math.floor(Math.random() * 4)
    };
  }
  return null;
}

function initSimCrowdEntities(preserveActiveVehicles = false) {
  simCrowdState.npcs = [];
  refreshSimRoadPool(true);
  for (let i = 0; i < SIM_NPC_MAX_COUNT; i++) {
    const ent = spawnSimNpc(i, simCrowdState.npcs);
    if (ent) simCrowdState.npcs.push(ent);
  }
  if (!preserveActiveVehicles) {
    simCrowdState.vehicles = [];
  } else {
    simCrowdState.vehicles = simCrowdState.vehicles.filter(v => v && calcDistanceMeters(playerState.lat, playerState.lon, v.lat, v.lon) <= 360);
  }
  for (let i = simCrowdState.vehicles.length; i < SIM_VEHICLE_MAX_COUNT; i++) {
    const veh = spawnRoadVehicle(i, simCrowdState.vehicles, false);
    if (veh) simCrowdState.vehicles.push(veh);
  }
  simCrowdState.lastVehTickMs = Date.now();
}

function tickSimVehicles() {
  if (!layerVisibility.simCrowd || !map || document.hidden) return;
  if (map.getZoom() < 15.0) return;

  const now = Date.now();
  const dt = Math.min(0.25, Math.max(0.02, (now - (simCrowdState.lastVehTickMs || now)) / 1000));
  simCrowdState.lastVehTickMs = now;

  if (simCrowdState.roadPolylines.length === 0) refreshSimRoadPool(true);

  const refLat = isGameMode ? playerState.lat : map.getCenter().lat;
  const refLon = isGameMode ? playerState.lon : map.getCenter().lng;
  const arr = simCrowdState.vehicles;

  for (let i = arr.length - 1; i >= 0; i--) {
    const v = arr[i];
    if (!v || !v.poly) { arr.splice(i, 1); continue; }

    // 同向跟車安全距離：前方 14m 內有同向車時自然減速，不互撞重疊
    let effSpeed = v.speedMps;
    for (let j = 0; j < arr.length; j++) {
      if (i === j || !arr[j]) continue;
      const o = arr[j];
      if (Math.abs(angleDiffDeg(v.bearing, o.bearing)) > 45) continue;
      const gap = calcDistanceMeters(v.lat, v.lon, o.lat, o.lon);
      if (gap < 15) {
        const toOther = computeBearingDeg(v.lat, v.lon, o.lat, o.lon);
        if (Math.abs(angleDiffDeg(v.bearing, toOther)) < 40) {
          effSpeed = Math.min(effSpeed, gap < 9 ? 0.35 : o.speedMps * 0.72);
        }
      }
    }

    // 嚴格沿道路折線前進（不橫移、不穿牆）
    let remaining = effSpeed * dt;
    let reachedDeadEnd = false;
    while (remaining > 0 && !reachedDeadEnd) {
      const segLen = Math.max(0.5, v.poly.segLens[v.segIdx]);
      const leftOnSeg = segLen - v.distOnSeg;
      if (remaining < leftOnSeg) {
        v.distOnSeg += remaining;
        remaining = 0;
      } else {
        remaining -= leftOnSeg;
        const nextSeg = v.segIdx + v.dir;
        if (nextSeg >= 0 && nextSeg < v.poly.segLens.length) {
          v.segIdx = nextSeg;
          v.distOnSeg = 0;
        } else {
          // 抵達此條路末端 → 嘗試無縫銜接路口相連的下一條道路
          const endPt = v.dir === 1 ? v.poly.pts[v.poly.pts.length - 1] : v.poly.pts[0];
          const conn = findConnectingRoad(endPt[1], endPt[0], v.targetBearing, v.poly.id, v.isBus);
          if (conn) {
            v.poly = conn.poly;
            v.dir = conn.dir;
            v.segIdx = conn.segIdx;
            v.distOnSeg = 0;
            v.targetBearing = conn.bearing;
          } else {
            v.distOnSeg = segLen;
            reachedDeadEnd = true;
          }
        }
      }
    }

    const evalPos = evalVehiclePosOnPoly(v.poly, v.segIdx, v.distOnSeg, v.dir, v.laneOffsetM);
    // 公車與一般車輛多點純數學避牆護欄（<0.01ms，60fps 零卡頓；定期補驗證路面貼合）
    const safeLat = evalPos.lat, safeLon = evalPos.lon;
    const radH = (evalPos.bearing * Math.PI) / 180;
    const halfLenM = v.isBus ? 5.2 : 2.3;
    const cosLatH = Math.max(0.2, Math.cos((safeLat * Math.PI) / 180));
    const fLatH = (Math.cos(radH) * halfLenM) / 111320;
    const fLonH = (Math.sin(radH) * halfLenM) / (111320 * cosLatH);
    const polyBlocked = isPointInBuildingPolygons(safeLat, safeLon)
      || isPointInBuildingPolygons(safeLat + fLatH, safeLon + fLonH)
      || isPointInBuildingPolygons(safeLat - fLatH, safeLon - fLonH);
    let offRoad = false;
    if (!polyBlocked && (!v.nextRoadCheckMs || now >= v.nextRoadCheckMs)) {
      v.nextRoadCheckMs = now + 380;
      if (map.getZoom() >= 16.0 && isPointVisibleOnScreen(safeLat, safeLon, 0) && !isPointOnRoad(safeLat, safeLon, 3)) {
        offRoad = true;
      }
    }
    if (polyBlocked || offRoad) {
      if (!isPointInBuildingPolygons(evalPos.rawLat, evalPos.rawLon)) {
        v.lat = evalPos.rawLat;
        v.lon = evalPos.rawLon;
      } else {
        v.exiting = true;
      }
    } else {
      v.lat = safeLat;
      v.lon = safeLon;
    }
    v.rawLat = evalPos.rawLat;
    v.rawLon = evalPos.rawLon;
    v.targetBearing = evalPos.bearing;
    v.bearing = stepBearingSmooth(v.bearing, v.targetBearing, 175 * dt);

    const distFromRef = calcDistanceMeters(refLat, refLon, v.lat, v.lon);
    const visible = isPointVisibleOnScreen(v.lat, v.lon, 96);

    if (reachedDeadEnd || (!visible && distFromRef > 280)) {
      if (!visible) {
        arr.splice(i, 1);
        continue;
      }
      // 還在畫面內遇死巷時平滑淡出，絕不突兀消失
      v.exiting = true;
    }

    if (v.exiting) {
      v.opacity = Math.max(0, v.opacity - dt * 1.4);
      if (v.opacity <= 0.02) {
        arr.splice(i, 1);
        continue;
      }
    } else if (v.opacity < 1) {
      v.opacity = Math.min(1, v.opacity + dt * 1.2);
    }
  }

  // 若車輛數低於目標（16 輛），每 300ms 最多從畫面外 110px 以外道路端點補 1 輛平滑駛入
  if (!simCrowdState.lastVehSpawnMs || now - simCrowdState.lastVehSpawnMs >= 260) {
    simCrowdState.lastVehSpawnMs = now;
    if (arr.length < SIM_VEHICLE_MAX_COUNT) {
      const replacement = spawnRoadVehicle(Math.floor(Math.random() * 100) + arr.length, arr, true);
      if (replacement) arr.push(replacement);
    }
  }
}

function tickSimCrowd(dtSec) {
  if (!layerVisibility.simCrowd || !map || document.hidden) return;
  if (map.getZoom() < 16.0 || !hasRenderedBuildings()) return;

  const now = Date.now();
  const dt = Math.min(0.12, Math.max(0.008, typeof dtSec === 'number' ? dtSec : ((now - (simCrowdState.lastNpcTickMs || now)) / 1000)));
  simCrowdState.lastNpcTickMs = now;
  const stepScale = dt / 0.12;

  const refLat = isGameMode ? playerState.lat : map.getCenter().lat;
  const refLon = isGameMode ? playerState.lon : map.getCenter().lng;
  const arr = simCrowdState.npcs;
  const canNpcStandFast = (lat, lon, deepCheck) => {
    if (isPointInBuildingPolygons(lat, lon)) return false;
    if (!deepCheck) return true;
    return !isPointOnRoad(lat, lon, 4) && !isPointInsideBuilding(lat, lon, 7) && !isPointOn3DBuilding(lat, lon, 6);
  };

  // 平滑 60fps 人行道漫步＋淡入淡出（零 Worker 重建、零缺幀閃現）
  for (let i = arr.length - 1; i >= 0; i--) {
    const e = arr[i];
    if (!e) { arr.splice(i, 1); continue; }
    e.stepCount = (e.stepCount || 0) + stepScale;
    const nLat = e.lat + e.dLat * stepScale;
    const nLon = e.lon + e.dLon * stepScale;
    const needDeep = !e.nextCheckMs || now >= e.nextCheckMs;
    if (needDeep) e.nextCheckMs = now + 280;
    if (!e.exiting && canNpcStandFast(nLat, nLon, needDeep)) {
      e.lat = nLat; e.lon = nLon;
    } else if (!e.exiting) {
      const turns = [Math.PI / 2, -Math.PI / 2, Math.PI, Math.PI / 4, -Math.PI / 4];
      let moved = false;
      for (let t = 0; t < turns.length; t++) {
        const cos = Math.cos(turns[t]), sin = Math.sin(turns[t]);
        const ndLat = e.dLat * cos - e.dLon * sin, ndLon = e.dLat * sin + e.dLon * cos;
        if (canNpcStandFast(e.lat + ndLat * stepScale, e.lon + ndLon * stepScale, true)) {
          e.dLat = ndLat; e.dLon = ndLon; e.lat += ndLat * stepScale; e.lon += ndLon * stepScale; moved = true; break;
        }
      }
      if (!moved) e.exiting = true;
    }

    if (calcDistanceMeters(refLat, refLon, e.lat, e.lon) > 135 || isPointInBuildingPolygons(e.lat, e.lon)) {
      e.exiting = true;
    }

    if (e.exiting) {
      e.opacity = Math.max(0, (e.opacity ?? 1) - dt * 1.15);
      if (e.opacity <= 0.02) {
        arr.splice(i, 1);
        continue;
      }
    } else if ((e.opacity ?? 0) < 1) {
      e.opacity = Math.min(1, (e.opacity ?? 0) + dt * 1.0);
    }
  }

  // 每 350ms 動態補足至 14 位平滑淡入人行道路人（不干擾主幀率）
  if (!simCrowdState.lastNpcSpawnMs || now - simCrowdState.lastNpcSpawnMs >= 350) {
    simCrowdState.lastNpcSpawnMs = now;
    if (arr.length < SIM_NPC_MAX_COUNT) {
      const nextEnt = spawnSimNpc(Math.floor(Math.random() * 12) + arr.length, arr);
      if (nextEnt) arr.push(nextEnt);
    }
  }
}

function startSimCrowd() {
  stopSimCrowd(false);
  initSimCrowdEntities(false);
  simCrowdState.lastVehTickMs = Date.now();
  simCrowdState.lastNpcTickMs = Date.now();
  simCrowdState.lastRafMs = performance.now();
  const loop = (nowPerf) => {
    if (!layerVisibility.simCrowd || !map) {
      simCrowdState.rafId = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.008, (nowPerf - (simCrowdState.lastRafMs || nowPerf)) / 1000));
    simCrowdState.lastRafMs = nowPerf;
    if (!document.hidden && map.getZoom() >= 15.0) {
      tickSimVehicles();
      tickSimCrowd(dt);
      map.triggerRepaint();
    }
    simCrowdState.rafId = requestAnimationFrame(loop);
  };
  simCrowdState.rafId = requestAnimationFrame(loop);
  if (typeof window !== 'undefined') window.__SIM_CROWD_STATE__ = simCrowdState;
}

function stopSimCrowd(clearData) {
  if (simCrowdState.timer) { clearInterval(simCrowdState.timer); simCrowdState.timer = null; }
  if (simCrowdState.vehTimer) { clearInterval(simCrowdState.vehTimer); simCrowdState.vehTimer = null; }
  if (simCrowdState.rafId) { cancelAnimationFrame(simCrowdState.rafId); simCrowdState.rafId = null; }
  if (clearData) {
    simCrowdState.npcs = [];
    simCrowdState.vehicles = [];
    if (map) map.triggerRepaint();
  }
}

// ──────────────────────────────────────────────────────────────────────────
// 9. 主角控制、建築碰撞、遊戲模式與虛擬搖桿（100% 支援中文輸入法 WASD）
// ──────────────────────────────────────────────────────────────────────────
function initPlayerMarker() {
  if (playerMarker || !map) return;
  const wrap = document.createElement('div');
  wrap.className = 'player-avatar-marker';
  const heroSrc = (window.__PIXEL_HERO_FRAMES__ && window.__PIXEL_HERO_FRAMES__[0]) || '';
  wrap.innerHTML = `
    <div class="player-heading-ring"><div class="player-heading-arrow"></div></div>
    <div class="player-avatar-core">
      <img class="player-3d-sprite" src="${heroSrc}" alt="都會調查員像素角色" draggable="false">
      <span class="player-ghost-badge" aria-hidden="true">👻</span>
    </div>
  `;
  wrap.addEventListener('click', () => {
    showPopup(toLngLat(playerState.lat, playerState.lon), `
      <div class="popup-title">${playerState.ghost ? '👻 幽靈巡航中' : '🕵️ 都會調查員'}</div>
      <div class="popup-meta">座標：${playerState.lat.toFixed(5)}, ${playerState.lon.toFixed(5)}</div>
      <div class="popup-meta">模式：${isGameMode ? '🎮 遊戲模式（街道步行）' : '🗺️ 瀏覽模式'}</div>
    `);
  });
  playerMarker = new maplibregl.Marker({ element: wrap, anchor: 'bottom' })
    .setLngLat(toLngLat(playerState.lat, playerState.lon))
    .addTo(map);
  updatePlayerScale();
}

function updatePlayerScale() {
  if (!playerMarker || !map) return;
  const pxPerMeter = 22.4 * Math.pow(2, map.getZoom() - GAME_MODE_ZOOM);
  const h = Math.round(Math.max(32, Math.min(68, 2.0 * pxPerMeter)));
  const el = playerMarker.getElement();
  el.style.width = `${h + 4}px`; el.style.height = `${h + 6}px`;
  const core = el.querySelector('.player-avatar-core');
  if (core) { core.style.width = `${h}px`; core.style.height = `${h}px`; }
}

function ensurePlayerOnOpenStreet() {
  if (playerState.ghost || !map || !hasRenderedBuildings()) return false;
  const blocked = isPlayerFootprintBlocked(playerState.lat, playerState.lon) || isPointOn3DBuilding(playerState.lat, playerState.lon, 6);
  if (!blocked) {
    lastSafePlayerPos.lat = playerState.lat;
    lastSafePlayerPos.lon = playerState.lon;
    return false;
  }
  const safeLast = !isPlayerFootprintBlocked(lastSafePlayerPos.lat, lastSafePlayerPos.lon) && !isPointOn3DBuilding(lastSafePlayerPos.lat, lastSafePlayerPos.lon, 6);
  const nudged = safeLast
    ? { lat: lastSafePlayerPos.lat, lon: lastSafePlayerPos.lon }
    : (findNearestStreetPoint(playerState.lat, playerState.lon, true) || findNearestStreetPoint(playerState.lat, playerState.lon, false));
  if (nudged) {
    playerState.lat = nudged.lat;
    playerState.lon = nudged.lon;
    lastSafePlayerPos.lat = nudged.lat;
    lastSafePlayerPos.lon = nudged.lon;
    if (playerMarker) playerMarker.setLngLat(toLngLat(nudged.lat, nudged.lon));
    if (isGameMode) map.jumpTo({ center: toLngLat(nudged.lat, nudged.lon) });
    return true;
  }
  return false;
}

let walkMinUntilMs = 0;
const tapImpulse = { vx: 0, vy: 0, untilMs: 0 };

function setWalkingVisual(walking) {
  if (walking) walkMinUntilMs = Math.max(walkMinUntilMs, Date.now() + 260);
  if (!walking && Date.now() < walkMinUntilMs) return;
  if (playerState.walking === walking) return;
  playerState.walking = walking;
  if (!playerMarker) return;
  const el = playerMarker.getElement();
  el.classList.toggle('walking', walking);
  const sprite = el.querySelector('.player-3d-sprite');
  const frames = window.__PIXEL_HERO_FRAMES__;
  if (walking && sprite && Array.isArray(frames) && frames.length >= 3) {
    if (playerWalkAnimTimer) clearInterval(playerWalkAnimTimer);
    playerWalkFrameIdx = 1; sprite.src = frames[1];
    playerWalkAnimTimer = setInterval(() => {
      if (!playerState.walking) return;
      playerWalkFrameIdx = playerWalkFrameIdx === 1 ? 2 : 1;
      sprite.src = frames[playerWalkFrameIdx];
    }, 135);
  } else {
    if (playerWalkAnimTimer) { clearInterval(playerWalkAnimTimer); playerWalkAnimTimer = null; }
    if (sprite && frames && frames[0]) sprite.src = frames[0];
  }
}

let lastMoveAuxCheckMs = 0;
let isContinuousCameraActive = false;

function tryMovePlayerStep(dLat, dLon, skipCameraJump = false) {
  if (Math.abs(dLat) < 1e-9 && Math.abs(dLon) < 1e-9) return false;
  playerState.heading = (Math.atan2(dLon, dLat) * 180 / Math.PI + 360) % 360;
  if (playerMarker) {
    const el = playerMarker.getElement();
    const vh = (playerState.heading - (map ? map.getBearing() : 0) + 360) % 360;
    const ring = el.querySelector('.player-heading-ring');
    if (ring) ring.style.transform = `rotate(${Math.round(vh)}deg)`;
    const sprite = el.querySelector('.player-3d-sprite');
    if (sprite) sprite.style.transform = (vh > 180 && vh < 360) ? 'scaleX(-1)' : 'scaleX(1)';
  }

  let tLat = Math.max(24.88, Math.min(25.22, playerState.lat + dLat));
  let tLon = Math.max(121.30, Math.min(121.90, playerState.lon + dLon));

  // 建築碰撞與沿牆滑動（純數學多邊形 <0.02ms，絕不進建築且永不卡頓！）
  if (!playerState.ghost && hasRenderedBuildings()) {
    const curBlocked = isPlayerFootprintBlocked(playerState.lat, playerState.lon);
    const midLat = (playerState.lat + tLat) * 0.5;
    const midLon = (playerState.lon + tLon) * 0.5;
    const targetBlocked = isPlayerFootprintBlocked(tLat, tLon) || isPlayerFootprintBlocked(midLat, midLon);

    if (curBlocked) {
      if (!isPlayerFootprintBlocked(tLat, tLon)) {
        // 目標點安全，直接放行脫困
      } else if (!isPlayerFootprintBlocked(lastSafePlayerPos.lat, lastSafePlayerPos.lon)) {
        tLat = lastSafePlayerPos.lat;
        tLon = lastSafePlayerPos.lon;
      } else {
        const rescue = findNearestStreetPoint(playerState.lat, playerState.lon, false);
        if (rescue) { tLat = rescue.lat; tLon = rescue.lon; }
        else return false;
      }
    } else if (targetBlocked) {
      const slideX = !isPlayerFootprintBlocked(playerState.lat, tLon);
      const slideY = !isPlayerFootprintBlocked(tLat, playerState.lon);
      if (slideX && Math.abs(dLon) > 1e-9) {
        tLat = playerState.lat;
      } else if (slideY && Math.abs(dLat) > 1e-9) {
        tLon = playerState.lon;
      } else {
        const hLat = playerState.lat + dLat * 0.35;
        const hLon = playerState.lon + dLon * 0.35;
        if (!isPlayerFootprintBlocked(hLat, hLon)) {
          tLat = hLat; tLon = hLon;
        } else {
          const now = Date.now();
          if (now - lastBlockToastMs > 1800) {
            lastBlockToastMs = now;
            showToast('🧱 建築擋路，請繞道而行');
          }
          return false;
        }
      }
    }
  }

  playerState.lat = tLat; playerState.lon = tLon;
  if (!playerState.ghost && hasRenderedBuildings() && !isPlayerFootprintBlocked(tLat, tLon)) {
    lastSafePlayerPos.lat = tLat;
    lastSafePlayerPos.lon = tLon;
  }
  if (playerMarker) playerMarker.setLngLat(toLngLat(tLat, tLon));
  if (!skipCameraJump && map && (isGameMode || pressedKeys.size > 0 || joystickVec.active || Date.now() < tapImpulse.untilMs)) {
    map.jumpTo({ center: toLngLat(tLat, tLon) });
  }
  const nowAux = Date.now();
  if (!isContinuousCameraActive || nowAux - lastMoveAuxCheckMs >= 220) {
    lastMoveAuxCheckMs = nowAux;
    updateNavRouteVisual();
    checkNearbyStore();
  }
  return true;
}

function startContinuousMoveLoop() {
  if (moveRafId) return;
  lastMoveFrameMs = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, Math.max(0.008, (now - lastMoveFrameMs) / 1000));
    lastMoveFrameMs = now;
    const nowWall = Date.now();
    let vx = 0, vy = 0;
    if (pressedKeys.has('w') || pressedKeys.has('arrowup')) vy += 1;
    if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) vy -= 1;
    if (pressedKeys.has('d') || pressedKeys.has('arrowright')) vx += 1;
    if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) vx -= 1;
    if (joystickVec.active) { vx += joystickVec.x; vy += -joystickVec.y; }

    // 短按平滑慣性補步（消除 W 小步瞬間跳動，同時維持明確的短按位移與完整走路動畫）
    if (vx === 0 && vy === 0 && nowWall < tapImpulse.untilMs) {
      vx = tapImpulse.vx;
      vy = tapImpulse.vy;
    }

    let rot = camRotateDir;
    if (pressedKeys.has('q')) rot -= 1;
    if (pressedKeys.has('e')) rot += 1;

    const mag = Math.hypot(vx, vy);
    const hasMove = mag > 0.05;
    const hasRot = rot !== 0 && Boolean(map);
    isContinuousCameraActive = hasMove || hasRot;

    let movedPos = false;
    if (hasMove) {
      const nx = vx / Math.max(1, mag), ny = vy / Math.max(1, mag);
      const bRad = map ? (map.getBearing() * Math.PI / 180) : 0;
      const worldLon = nx * Math.cos(bRad) + ny * Math.sin(bRad);
      const worldLat = -nx * Math.sin(bRad) + ny * Math.cos(bRad);
      const baseSpeed = joystickVec.active ? 0.00042 : 0.00034;
      const browseZoomBoost = (!isGameMode && map) ? Math.min(4.2, Math.max(1, Math.pow(2, Math.max(0, 18.0 - map.getZoom())))) : 1;
      const speed = playerState.ghost ? (pressedKeys.has('shift') ? 0.0038 : 0.0020) : (baseSpeed * browseZoomBoost);
      const gain = joystickVec.active ? Math.pow(Math.min(1, mag), 0.72) : 1;
      setWalkingVisual(true);
      movedPos = tryMovePlayerStep(worldLat * speed * gain * dt, worldLon * speed * gain * 1.1 * dt, true);
    }

    // 單一合併 map.jumpTo（同幀只觸發一次鏡頭更新，徹底消除 80ms 雙重卡頓！）
    if (map && (movedPos || hasRot)) {
      const camOpts = {};
      if (movedPos) camOpts.center = toLngLat(playerState.lat, playerState.lon);
      if (hasRot) camOpts.bearing = (map.getBearing() + rot * 115 * dt + 360) % 360;
      map.jumpTo(camOpts);
    }

    if (hasMove || joystickVec.active || pressedKeys.size > 0 || camRotateDir !== 0 || nowWall < walkMinUntilMs) {
      if (!hasMove && nowWall >= walkMinUntilMs) setWalkingVisual(false);
      moveRafId = requestAnimationFrame(step);
    } else {
      isContinuousCameraActive = false;
      setWalkingVisual(false);
      updateNavRouteVisual();
      checkNearbyStore();
      saveState();
      moveRafId = null;
    }
  };
  moveRafId = requestAnimationFrame(step);
}

function enterGameAtLocation(lat, lon) {
  if (typeof lat === 'number' && typeof lon === 'number') {
    const spot = findNearestStreetPoint(lat, lon, true) || findNearestStreetPoint(lat, lon, false) || { lat, lon };
    playerState.lat = spot.lat;
    playerState.lon = spot.lon;
    lastSafePlayerPos.lat = spot.lat;
    lastSafePlayerPos.lon = spot.lon;
    if (playerMarker) playerMarker.setLngLat(toLngLat(spot.lat, spot.lon));
  }
  openedFullMapFromGame = false;
  toggleGameMode(true);
}
window.enterGameAtLocation = enterGameAtLocation;

function toggleGameMode(force) {
  isGameMode = typeof force === 'boolean' ? force : !isGameMode;
  const btn = document.getElementById('btnToggleGameMode');
  const hudMode = document.getElementById('hudMode');
  const joy = document.getElementById('joystickContainer');
  const returnBtn = document.getElementById('returnToGameBtn');
  const hintPill = document.getElementById('minimapHintPill');

  if (btn) {
    btn.classList.toggle('game-active', isGameMode);
    btn.textContent = isGameMode ? '🎮 遊戲模式 ON' : (openedFullMapFromGame ? '🎮 回到遊戲' : '🗺️ 瀏覽模式');
  }
  if (hudMode) hudMode.textContent = isGameMode ? '🎮 遊戲模式（街道步行）' : (openedFullMapFromGame ? '🗺️ 大地圖總覽' : '🗺️ 瀏覽模式');
  if (joy) joy.hidden = !isGameMode;

  if (activePopup) { activePopup.remove(); activePopup = null; }
  if (isGameMode) {
    // 若使用者在瀏覽模式搜尋或拖移到新街區後直接切進遊戲模式（非從遊戲點小地圖偷看大地圖），就在當前瀏覽街區的開闊街道開走，絕不強制送回台北車站！
    if (!openedFullMapFromGame && map) {
      const c = map.getCenter();
      if (calcDistanceMeters(playerState.lat, playerState.lon, c.lat, c.lng) > 100) {
        const spot = findNearestStreetPoint(c.lat, c.lng, true) || findNearestStreetPoint(c.lat, c.lng, false) || { lat: c.lat, lon: c.lng };
        playerState.lat = spot.lat;
        playerState.lon = spot.lon;
        lastSafePlayerPos.lat = spot.lat;
        lastSafePlayerPos.lon = spot.lon;
        if (playerMarker) playerMarker.setLngLat(toLngLat(spot.lat, spot.lon));
      }
    }
    openedFullMapFromGame = false;
    if (returnBtn) returnBtn.hidden = true;
    if (hintPill) hintPill.textContent = '🗺️ 點擊看大地圖';
    if (isTerrainEnabled && map) { terrainPausedForGameMode = true; try { map.setTerrain(null); } catch (_) {} }
    if (map) {
      // 遊戲步行模式將超高樓視覺高度柔和封頂於 12m（屋頂設備層同步貼齊），杜絕摩天樓近裁面紫色大三角形破洞
      if (map.getLayer('building-3d')) {
        try { map.setPaintProperty('building-3d', 'fill-extrusion-height', ['min', ['get', 'height'], 12]); } catch (_) {}
      }
      if (map.getLayer('building-roof-cap')) {
        try {
          map.setPaintProperty('building-roof-cap', 'fill-extrusion-base', ['min', ['get', 'height'], 12]);
          map.setPaintProperty('building-roof-cap', 'fill-extrusion-height', ['+', ['min', ['get', 'height'], 12], 0.35]);
        } catch (_) {}
      }
      map.flyTo({ center: toLngLat(playerState.lat, playerState.lon), zoom: GAME_MODE_ZOOM, pitch: GAME_MODE_PITCH, duration: 700 });
      map.once('moveend', () => {
        refreshBuildingPolygonsCache(true);
        ensurePlayerOnOpenStreet();
        snapVisiblePointsOffRoofs();
        refreshCleanTreesInView();
        refreshSimRoadPool(true);
        if (layerVisibility.streetLamps) refreshNightStreetLamps();
        if (layerVisibility.simCrowd) { initSimCrowdEntities(true); tickSimCrowd(); tickSimVehicles(); }
        checkNearbyStore();
      });
    }
    checkNearbyStore();
    showToast('🎮 已進入遊戲模式（WASD／方向鍵／搖桿步行，點右上小地圖可看大地圖）');
  } else {
    if (map && map.getLayer('building-3d')) {
      try { map.setPaintProperty('building-3d', 'fill-extrusion-height', ['get', 'height']); } catch (_) {}
    }
    if (map && map.getLayer('building-roof-cap')) {
      try {
        map.setPaintProperty('building-roof-cap', 'fill-extrusion-base', ['get', 'height']);
        map.setPaintProperty('building-roof-cap', 'fill-extrusion-height', ['+', ['get', 'height'], 0.45]);
      } catch (_) {}
    }
    if (terrainPausedForGameMode && isTerrainEnabled && map) {
      terrainPausedForGameMode = false;
      try { map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 }); } catch (_) {}
    }
    if (returnBtn) returnBtn.hidden = !openedFullMapFromGame;
    if (hintPill) hintPill.textContent = '🎮 點擊切遊戲';
    checkNearbyStore();
    if (map) {
      map.easeTo({ pitch: 45, zoom: Math.min(map.getZoom(), 16.5), duration: 450 });
      map.once('moveend', () => { try { map.triggerRepaint(); } catch (_) {} });
    }
    showToast('🗺️ 已切回瀏覽模式');
  }
}

function toggleGhostMode() {
  playerState.ghost = !playerState.ghost;
  const btn = document.getElementById('btnToggleGhost');
  const st = document.getElementById('hudPlayerStatus');
  if (btn) btn.classList.toggle('ghost-active', playerState.ghost);
  if (st) st.textContent = playerState.ghost ? '👻 幽靈穿牆中' : '🚶 實體步行';
  if (playerMarker) playerMarker.getElement().classList.toggle('ghost', playerState.ghost);
  if (!playerState.ghost) ensurePlayerOnOpenStreet();
  showToast(playerState.ghost ? '👻 幽靈模式 ON（可穿牆巡航，再按 G 關閉）' : '🚶 已切回實體步行（自動移至開闊街道）');
}

// ──────────────────────────────────────────────────────────────────────────
// 10. 搜尋、導航線、量距離工具與 GPS
// ──────────────────────────────────────────────────────────────────────────
function buildSearchIndex() {
  const items = [];
  const addedLandmarks = new Set();
  const pushLandmark = (id, name, sub, lat, lon) => {
    if (typeof lat !== 'number' || typeof lon !== 'number' || !name) return;
    const key = `${name}|${lat.toFixed(4)}|${lon.toFixed(4)}`;
    if (addedLandmarks.has(key)) return;
    addedLandmarks.add(key);
    items.push({ kind: 'landmark', id, name, sub, lat, lon });
  };
  MAJOR_LANDMARK_HEIGHTS.forEach((l, idx) => pushLandmark(`lm_${idx}`, l.name, `重要地標 · 約 ${l.height}m`, l.lat, l.lon));
  PHOTO_LIST.forEach((p, idx) => pushLandmark(`photo_${idx}`, p.name, `實景照片景點 · ${p.district || ''}`, p.lat, p.lon));
  SHUANGBEI_LEARNING_VENUES.forEach((v, idx) => pushLandmark(`venue_${idx}`, v.name, '科普學習場館', v.lat, v.lon));
  ACCESSIBLE_BUILDINGS.forEach((b, idx) => pushLandmark(`acc_${idx}`, b.name, '可互動建築地標', b.lat, b.lon));
  MICRO_FURNITURE_LIST.forEach((f, idx) => {
    if (f.icon === 'icon-micro-exit') items.push({ kind: 'exit', id: `exit_${idx}`, name: f.searchName || f.label, sub: `捷運出口 · ${f.label}`, lat: f.lat, lon: f.lon });
  });
  CASES_LIST.forEach(c => { if (typeof c.lat === 'number') items.push({ kind: 'case', id: c.id, name: `${c.id} ${c.title}`, sub: `案件 · ${c.location || c.district || ''}`, lat: c.lat, lon: c.lon }); });
  STORES_LIST.forEach(s => { if (typeof s.lat === 'number') items.push({ kind: 'store', id: s.id || s.name, name: s.name, sub: `門市 · ${s.addr || BRAND_LABELS[s.brand] || ''}`, lat: s.lat, lon: s.lon }); });
  SECTORS_LIST.forEach(s => { if (typeof s.lat === 'number') items.push({ kind: 'sector', id: s.id, name: `${s.id} ${s.name}`, sub: '行政特區', lat: s.lat, lon: s.lon }); });
  const seen = new Set();
  MRT_LIST.forEach(line => {
    const groups = Array.isArray(line.branches) && line.branches.length ? line.branches.map(b => b.stations || []) : [line.stations || []];
    groups.forEach(g => g.forEach(st => {
      if (typeof st.lat === 'number' && !seen.has(st.code || st.name)) {
        seen.add(st.code || st.name);
        items.push({ kind: 'station', id: st.code || st.name, name: `${st.code || ''} ${st.name}`.trim(), sub: `捷運車站 · ${line.name || ''}`, lat: st.lat, lon: st.lon });
      }
    }));
  });
  if (TRA_NET && Array.isArray(TRA_NET.stations)) TRA_NET.stations.forEach(st => { if (typeof st.lat === 'number') items.push({ kind: 'station', id: st.id || st.name, name: st.name, sub: '臺鐵車站', lat: st.lat, lon: st.lon }); });
  if (THSR_NET && Array.isArray(THSR_NET.stations)) THSR_NET.stations.forEach(st => { if (typeof st.lat === 'number') items.push({ kind: 'station', id: st.id || st.name, name: st.name, sub: '高鐵車站', lat: st.lat, lon: st.lon }); });
  searchIndex = items;
}

function setNavTarget(name, lat, lon, kind, refId) {
  activeNavTarget = { name, lat, lon, kind: kind || 'point', refId: refId || '', arrivedNotified: false };
  updateNavRouteVisual();
  const dist = calcDistanceMeters(playerState.lat, playerState.lon, lat, lon);
  showToast(`🧭 已設定導航目標【${name}】（距約 ${formatDistance(dist)}，不瞬移）`);
}
window.setNavTarget = setNavTarget;

function clearNavTarget() {
  activeNavTarget = null;
  if (map && map.getSource('nav-route-src')) map.getSource('nav-route-src').setData({ type: 'FeatureCollection', features: [] });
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
    let coords = [startLL, endLL];
    if (dist > 60) {
      const c1 = { lat: playerState.lat, lon: activeNavTarget.lon };
      const c2 = { lat: activeNavTarget.lat, lon: playerState.lon };
      const corner = isPointInsideBuilding(c1.lat, c1.lon, 6) ? c2 : c1;
      coords = [startLL, toLngLat(corner.lat, corner.lon), endLL];
    }
    src.setData({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: {} },
        { type: 'Feature', geometry: { type: 'Point', coordinates: endLL }, properties: {} }
      ]
    });
  }
  const row = document.getElementById('hudNavRow');
  const st = document.getElementById('hudNavStatus');
  if (row) row.hidden = false;
  if (st) {
    const label = `${activeNavTarget.name} (${formatDistance(dist)})`;
    st.textContent = label;
    st.title = label;
  }
  if (dist < 35 && !activeNavTarget.arrivedNotified) {
    activeNavTarget.arrivedNotified = true;
    showToast(`🎉 已抵達導航目標【${activeNavTarget.name}】！`);
  }
}

// 量距離工具（點選多段真實公尺量測）
function toggleMeasureTool(force) {
  measureState.active = typeof force === 'boolean' ? force : !measureState.active;
  const btn = document.getElementById('btnMeasureTool');
  const bar = document.getElementById('measureBar');
  if (btn) btn.classList.toggle('measure-active', measureState.active);
  if (bar) bar.hidden = !measureState.active;
  if (map) map.getCanvas().style.cursor = measureState.active ? 'crosshair' : '';
  if (!measureState.active) clearMeasurePoints();
  else showToast('📏 量距離模式已開啟：點擊地圖即可量測真實公尺距離');
}

function updateMeasureVisual() {
  if (!map || !map.getSource('measure-src')) return;
  const pts = measureState.points;
  let total = 0;
  const features = [];
  pts.forEach((p, idx) => {
    if (idx > 0) total += calcDistanceMeters(pts[idx - 1].lat, pts[idx - 1].lon, p.lat, p.lon);
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toLngLat(p.lat, p.lon) },
      properties: { label: idx === 0 ? '起點' : formatDistance(total) }
    });
  });
  if (pts.length >= 2) {
    features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: pts.map(p => toLngLat(p.lat, p.lon)) }, properties: {} });
  }
  map.getSource('measure-src').setData({ type: 'FeatureCollection', features });
  const sum = document.getElementById('measureSummary');
  if (sum) sum.textContent = pts.length === 0 ? '📏 請點擊地圖新增量測點（0 點・0 m）' : `📏 已標記 ${pts.length} 點・總距離：${formatDistance(total)}`;
}

function clearMeasurePoints() {
  measureState.points = [];
  updateMeasureVisual();
}

// ──────────────────────────────────────────────────────────────────────────
// 11. 日夜主題（同步夜間亮窗＋路燈＋屋頂設備＋景深大氣霧效＋小地圖）、日照、地形與下雨
// ──────────────────────────────────────────────────────────────────────────
function applyDayNightTheme(mode) {
  currentDayNightMode = mode || 'day';
  if (!map) return;
  let phase = currentDayNightMode;
  if (phase === 'auto') {
    const h = new Date().getHours();
    phase = (h >= 6 && h < 17) ? 'day' : (h < 19 ? 'dusk' : 'night');
  }
  const presets = {
    day: { bg: '#cbc6b9', park: '#8fae7e', water: '#7fa8c0', roadMaj: '#767a7f', roadSec: '#888c91', roadMin: '#9ea1a4', sw: '#c5bfb0', aspMaj: '#5a5f66', aspSec: '#686d73', aspMin: '#7c8086', light: '#fff2dc', txt: '#33302b', halo: '#f3efe6', busCol: '#944846', busOp: 0.20, sky: '#bcd9ea', horizon: '#e6ece8', fog: '#dfe4dd' },
    dusk: { bg: '#ddd0be', park: '#85a47d', water: '#7b9ec2', roadMaj: '#988b79', roadSec: '#aea18e', roadMin: '#c2b6a4', sw: '#c5bcb0', aspMaj: '#3f4756', aspSec: '#4b5563', aspMin: '#5a6575', light: '#ffbe76', txt: '#33302b', halo: '#f7f4ec', busCol: '#853c3b', busOp: 0.18, sky: '#c98e70', horizon: '#e8c4a6', fog: '#d9c6b4' },
    night: { bg: '#131d2e', park: '#1c3a2a', water: '#133052', roadMaj: '#3b4c63', roadSec: '#2d3c52', roadMin: '#233044', sw: '#35455e', aspMaj: '#253348', aspSec: '#2d3c52', aspMin: '#233044', light: '#bae6fd', txt: '#f1f5f9', halo: '#0f172a', busCol: '#6b2d30', busOp: 0.14, sky: '#081224', horizon: '#182b4a', fog: '#111e33' }
  };
  const c = presets[phase] || presets.day;
  const isNight = phase === 'night';
  const setP = (m, id, prop, val) => { if (m && m.getLayer(id)) { try { m.setPaintProperty(id, prop, val); } catch (_) {} } };

  setP(map, 'background', 'background-color', c.bg);
  setP(map, 'park', 'fill-color', c.park);
  setP(map, 'park-overview', 'fill-color', c.park);
  setP(map, 'park', 'fill-pattern', isNight ? 'park-grass-night' : 'park-grass-day');
  setP(map, 'park-overview', 'fill-pattern', isNight ? 'park-grass-night' : 'park-grass-day');
  setP(map, 'water', 'fill-color', c.water);
  setP(map, 'road-sidewalk', 'line-color', c.sw);
  setP(map, 'bus-dedicated-lane', 'line-color', c.busCol);
  setP(map, 'bus-dedicated-lane', 'line-opacity', c.busOp);
  setP(map, 'road', 'line-color', [
    'interpolate', ['linear'], ['zoom'],
    15.5, ['match', ['get', 'class'], 'major', c.roadMaj, 'secondary', c.roadSec, c.roadMin],
    17.2, ['match', ['get', 'class'], 'major', c.aspMaj, 'secondary', c.aspSec, c.aspMin]
  ]);
  // 切換白天窗格／夜晚隨機亮窗與 3 種寫實屋頂材質
  setP(map, 'building-3d', 'fill-extrusion-pattern', getBuildingPatternExpr(isNight));
  setP(map, 'building-roof-cap', 'fill-extrusion-pattern', getRooftopPatternExpr(isNight));

  ['road-label-major', 'road-label-secondary', 'road-label-minor', 'rail-label', 'place-label-1', 'place-label-2', 'place-label-3'].forEach(lid => {
    setP(map, lid, 'text-color', c.txt);
    setP(map, lid, 'text-halo-color', c.halo);
  });
  setP(map, 'street-micro-furniture', 'text-color', isNight ? '#93c5fd' : '#1e3a8a');
  setP(map, 'street-micro-furniture', 'text-halo-color', isNight ? '#0f172a' : '#ffffff');

  // 大氣景深霧效與遠景天空漸層（MapLibre GL JS 5.x setSky）
  if (typeof map.setSky === 'function') {
    try {
      map.setSky({
        'sky-color': c.sky,
        'sky-horizon-blend': 0.55,
        'horizon-color': c.horizon,
        'horizon-fog-blend': 0.72,
        'fog-color': c.fog,
        'fog-ground-blend': 0.35
      });
    } catch (_) {}
  }

  const sunSlider = document.getElementById('sunHourSlider');
  const sunLabel = document.getElementById('sunHourLabel');
  if (sunSlider && sunLabel) {
    const curH = Number(sunSlider.value);
    if (isNight && curH < 19) { sunSlider.value = '20'; sunLabel.textContent = '20:00'; }
    else if (phase === 'dusk' && (curH < 17 || curH >= 19)) { sunSlider.value = '17'; sunLabel.textContent = '17:00'; }
    else if (phase === 'day' && (curH >= 17 || curH < 6)) { sunSlider.value = '14'; sunLabel.textContent = '14:00'; }
  }
  const hour = sunSlider ? Number(sunSlider.value) : (isNight ? 20 : 14);
  const azimuth = Math.round(95 + ((Math.max(6, Math.min(22, hour)) - 6) / 16) * 190);
  const polar = isNight ? 32 : Math.round(25 + Math.abs(hour - 12.5) * 7.5);
  try { map.setLight({ anchor: 'map', position: [1.5, azimuth, Math.min(78, polar)], color: c.light, intensity: isNight ? 0.52 : 0.44 }); } catch (_) {}

  if (miniMap && miniMapReady) {
    const miniBg = phase === 'night' ? '#0e1726' : (phase === 'dusk' ? '#dfd4c4' : '#e8eef5');
    const miniRoadMaj = phase === 'night' ? '#64748b' : '#475569';
    const miniRoadSec = phase === 'night' ? '#475569' : '#64748b';
    const miniRoadMin = phase === 'night' ? '#334155' : '#94a3b8';
    const miniBldg = phase === 'night' ? '#334155' : '#7b8fa6';
    setP(miniMap, 'mini-background', 'background-color', miniBg);
    setP(miniMap, 'mini-park', 'fill-color', phase === 'night' ? '#1e3a2a' : '#8fae7e');
    setP(miniMap, 'mini-water', 'fill-color', phase === 'night' ? '#1c3d5c' : '#7fa8c0');
    setP(miniMap, 'mini-road', 'line-color', ['match', ['get', 'class'], 'major', miniRoadMaj, 'secondary', miniRoadSec, miniRoadMin]);
    setP(miniMap, 'mini-bldg', 'fill-color', miniBldg);
  }
  if (phase === 'night') {
    setLayerGroupVisible('streetLamps', true);
    refreshSimRoadPool(true);
    refreshNightStreetLamps();
  } else if (phase === 'day' && layerVisibility.streetLamps) {
    setLayerGroupVisible('streetLamps', false);
  }
}

function toggleTerrain() {
  if (!map) return;
  isTerrainEnabled = !isTerrainEnabled;
  try { map.setTerrain(isTerrainEnabled && !isGameMode ? { source: 'terrain-dem', exaggeration: 1.4 } : null); } catch (_) { isTerrainEnabled = false; }
  const btn = document.getElementById('btnToggleTerrain');
  const tag = document.getElementById('terrainStateTag');
  if (btn) btn.classList.toggle('active', isTerrainEnabled);
  if (tag) tag.textContent = isTerrainEnabled ? 'ON' : 'OFF';
  showToast(isTerrainEnabled ? '⛰️ 已開啟 3D 地形起伏' : '⛰️ 已關閉 3D 地形起伏');
}

function toggleRainEffect() {
  isRainEnabled = !isRainEnabled;
  const cv = document.getElementById('rainCanvas');
  const btn = document.getElementById('btnToggleRain');
  const tag = document.getElementById('rainStateTag');
  if (btn) btn.classList.toggle('active', isRainEnabled);
  if (tag) tag.textContent = isRainEnabled ? 'ON' : 'OFF';
  if (!cv) return;
  if (!isRainEnabled) {
    cv.hidden = true;
    if (rainState.rafId) { cancelAnimationFrame(rainState.rafId); rainState.rafId = null; }
    return;
  }
  cv.hidden = false;
  cv.width = window.innerWidth; cv.height = window.innerHeight;
  rainState.drops = Array.from({ length: 100 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, l: 10 + Math.random() * 14, v: 9 + Math.random() * 8 }));
  const ctx = cv.getContext('2d');
  const draw = (now) => {
    if (!isRainEnabled) return;
    if (now - rainState.lastDrawMs >= 33) {
      rainState.lastDrawMs = now;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)'; ctx.lineWidth = 1.1; ctx.beginPath();
      rainState.drops.forEach(d => {
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y + d.l);
        d.y += d.v; d.x -= 1.5;
        if (d.y > cv.height) { d.y = -d.l; d.x = Math.random() * cv.width; }
      });
      ctx.stroke();
    }
    rainState.rafId = requestAnimationFrame(draw);
  };
  rainState.rafId = requestAnimationFrame(draw);
}

// ──────────────────────────────────────────────────────────────────────────
// 12. 小地圖（2D 高對比輕量高效、含捷運路網、自動同步夜間模式）
// ──────────────────────────────────────────────────────────────────────────
function ensureMiniMap() {
  const widget = document.getElementById('minimapWidget');
  if (!document.getElementById('minimapMap') || (widget && widget.classList.contains('collapsed'))) return;
  if (miniMap) { try { miniMap.resize(); } catch (_) {} return; }
  miniMap = new maplibregl.Map({
    container: 'minimapMap',
    style: {
      version: 8,
      sources: { merged: { type: 'vector', url: getTileUrl() } },
      layers: [
        { id: 'mini-background', type: 'background', paint: { 'background-color': '#e8eef5' } },
        { id: 'mini-park', type: 'fill', source: 'merged', 'source-layer': 'park', paint: { 'fill-color': '#8fae7e' } },
        { id: 'mini-water', type: 'fill', source: 'merged', 'source-layer': 'water', paint: { 'fill-color': '#7fa8c0' } },
        { id: 'mini-bldg', type: 'fill', source: 'merged', 'source-layer': 'building', paint: { 'fill-color': '#7b8fa6', 'fill-opacity': 0.72 } },
        { id: 'mini-road', type: 'line', source: 'merged', 'source-layer': 'road', paint: { 'line-color': ['match', ['get', 'class'], 'major', '#475569', 'secondary', '#64748b', '#94a3b8'], 'line-width': ['match', ['get', 'class'], 'major', 3.0, 'secondary', 1.8, 1.0] } }
      ]
    },
    center: toLngLat(playerState.lat, playerState.lon),
    zoom: 14.6, pitch: 0, bearing: map ? map.getBearing() : 0,
    interactive: false, attributionControl: false, antialias: false, fadeDuration: 0, pixelRatio: 1
  });
  miniMap.on('load', () => {
    miniMapReady = true;
    const transit = buildTransitGeoJSON();
    miniMap.addSource('mini-transit-src', { type: 'geojson', data: transit.lines });
    miniMap.addLayer({ id: 'mini-transit-lines', type: 'line', source: 'mini-transit-src', paint: { 'line-color': ['get', 'color'], 'line-width': 2.0, 'line-opacity': 0.85 } });
    miniMap.addSource('mini-cases-src', { type: 'geojson', data: buildCasesGeoJSON() });
    miniMap.addLayer({ id: 'mini-cases-dot', type: 'circle', source: 'mini-cases-src', paint: { 'circle-radius': 3.5, 'circle-color': '#ef4444', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1 } });
    const hint = document.getElementById('minimapLoadingHint');
    if (hint) hint.classList.add('hidden');
    try { miniMap.resize(); } catch (_) {}
    applyDayNightTheme(currentDayNightMode);
    renderMinimap();
  });
}

function renderMinimap() {
  if (document.hidden) return;
  const widget = document.getElementById('minimapWidget');
  if (widget && widget.classList.contains('collapsed')) return;
  if (!miniMap) { ensureMiniMap(); return; }
  const b = map ? map.getBearing() : 0;
  const arrow = document.getElementById('minimapPlayerArrow');
  if (arrow) arrow.style.transform = `rotate(${Math.round(playerState.heading - b)}deg)`;
  const marker = document.getElementById('minimapPlayerMarker');
  if (marker) marker.classList.toggle('ghost', playerState.ghost);
  if (!miniMapReady) return;
  const key = `${playerState.lat.toFixed(4)},${playerState.lon.toFixed(4)},${Math.round(b)}`;
  if (key !== miniMapLastSyncKey) {
    miniMapLastSyncKey = key;
    miniMap.jumpTo({ center: toLngLat(playerState.lat, playerState.lon), bearing: b });
  }
}

// ──────────────────────────────────────────────────────────────────────────
// 13. 案件卷宗彈窗、背包與走近商店購買
// ──────────────────────────────────────────────────────────────────────────
function openCaseBriefModal(caseId) {
  const c = CASES_LIST.find(x => x.id === caseId);
  if (!c) return;
  currentModalCase = c;
  document.getElementById('caseModalId').textContent = c.id;
  document.getElementById('caseModalTitle').textContent = c.title || c.id;
  document.getElementById('caseModalSubtitle').textContent = `${c.district || ''} ｜ ${c.difficulty || ''}`;
  document.getElementById('caseModalBody').innerHTML = `
    <p><strong>案發地點：</strong>${escapeHtml(c.location || c.district || '雙北都會區')}</p>
    <p><strong>案件摘要：</strong>${escapeHtml(c.summary || c.description || c.cause || '請前往現場勘查蒐證。')}</p>
    ${c.sciencePrinciple ? `<p><strong>🔬 科學原理：</strong>${escapeHtml(c.sciencePrinciple)}</p>` : ''}
  `;
  document.getElementById('caseBriefModal').hidden = false;
}

let lastNearbyStoreHighlightKey = '__init__';
function updateNearbyStoreHighlight(store) {
  if (!map || !map.getSource('nearby-store-ring-src')) return;
  const active = Boolean(store && isGameMode && layerVisibility.stores && typeof store.lat === 'number' && typeof store.lon === 'number');
  const nextKey = active ? `${store.id || store.name}|${store.lat.toFixed(5)}|${store.lon.toFixed(5)}` : '';
  if (nextKey === lastNearbyStoreHighlightKey) return;
  lastNearbyStoreHighlightKey = nextKey;
  const feats = active
    ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(store.lat, store.lon) }, properties: { name: store.name || '' } }]
    : [];
  map.getSource('nearby-store-ring-src').setData({ type: 'FeatureCollection', features: feats });
}

function checkNearbyStore() {
  const banner = document.getElementById('nearbyStoreBanner');
  if (!banner) return;
  // 非遊戲模式或關掉門市圖層時，購買提示、距離框與地圖發光環必須同步完全消失，絕不殘留！
  if (!isGameMode || !layerVisibility.stores) {
    currentNearbyStore = null;
    banner.hidden = true;
    updateNearbyStoreHighlight(null);
    return;
  }
  let nearest = null, minD = 45;
  STORES_LIST.forEach(s => {
    if (typeof s.lat !== 'number' || typeof s.lon !== 'number') return;
    // 排除交通站點／純地標，只提示真正可購買且「地圖畫面上清晰可見」的零售門市
    if (s.brand === 'transport' || s.brand === 'landmark') return;
    if (selectedStoreBrand && selectedStoreBrand !== 'all' && s.brand !== selectedStoreBrand) return;
    const key = s.id || s.name;
    if (storeOnRoofSet.has(key)) return;
    if (map && !isPointVisibleOnScreen(s.lat, s.lon, 10)) return;
    const d = calcDistanceMeters(playerState.lat, playerState.lon, s.lat, s.lon);
    if (d < minD) { minD = d; nearest = s; }
  });
  currentNearbyStore = nearest;
  updateNearbyStoreHighlight(nearest);
  if (nearest) {
    document.getElementById('nearbyStoreText').textContent = `🏪 ${nearest.name}（${minD}m）`;
    banner.hidden = false;
  } else {
    banner.hidden = true;
  }
}

function getStoreDifferentiatedItems(store) {
  const b = (store && store.brand) || 'other';
  if (b === 'seven' || b === 'familymart') {
    return [
      { id: 'cvs_water', name: '礦泉水', price: 25, desc: '補充步行體力（HP +15）', effect: '已飲用礦泉水，步行體力恢復 +15！' },
      { id: 'cvs_coffee', name: '現煮美式咖啡', price: 55, desc: '提神醒腦（專注度提升）', effect: '已飲用美式咖啡，調查專注度提升！' },
      { id: 'cvs_ph', name: '化學廣用試紙組', price: 45, desc: '檢測飲品酸鹼值（108課綱）', effect: '廣用試紙已就緒，可進行現場酸鹼鑑識！' },
      { id: 'cvs_loupe', name: '便攜鑑識放大鏡', price: 120, desc: '觀察細微指紋與纖維', effect: '放大鏡已啟用，微物跡證清晰度提升！' }
    ];
  }
  if (b === 'starbucks' || b === 'coco') {
    return [
      { id: 'cafe_latte', name: '手沖單品拿鐵', price: 95, desc: '精品咖啡補給（HP +25）', effect: '已享用拿鐵，體力恢復 +25！' },
      { id: 'cafe_filter', name: '層析濾紙展開包', price: 60, desc: '毛細現象色素分離試材', effect: '層析濾紙組已備妥，可分離色素殘留！' },
      { id: 'cafe_thermo', name: '電子探針溫度計', price: 180, desc: '量測飲品與環境溫度', effect: '探針溫度計已校準就緒！' }
    ];
  }
  if (b === 'watsons' || b === 'cosmed') {
    return [
      { id: 'pharm_swab', name: '無菌採證棉棒組', price: 35, desc: '採集現場微量檢體', effect: '採證棉棒組已準備完畢！' },
      { id: 'pharm_gloves', name: '無粉鑑識手套', price: 50, desc: '保護現場不破壞指紋', effect: '已戴上鑑識手套，現場勘查防護就緒！' },
      { id: 'pharm_uv', name: '365nm 紫外線手電筒', price: 280, desc: '檢驗防偽螢光與隱形油墨', effect: '365nm 紫光燈已開啟，可照出螢光跡證！' }
    ];
  }
  return [
    { id: 'mkt_tea', name: '在地古早味青草茶', price: 40, desc: '降火消暑（HP +20）', effect: '已飲用青草茶，體力恢復 +20！' },
    { id: 'mkt_tape', name: '雷射測距儀', price: 450, desc: '精準量測現場幾何距離', effect: '雷射測距儀已開機就緒！' },
    { id: 'mkt_cam', name: '高畫質鑑識數位相機', price: 1200, desc: '記錄案發現場高解析證據', effect: '鑑識數位相機已就緒，可拍攝現場物證！' }
  ];
}

function openStoreShopById(storeId) {
  const s = STORES_LIST.find(x => (x.id || x.name) === storeId) || currentNearbyStore;
  if (!s) return;
  currentNearbyStore = s;
  document.getElementById('storeShopTitle').textContent = `🏪 ${s.name}`;
  document.getElementById('storeShopSubtitle').textContent = `餘額：$${backpackState.money}（與正檔共用錢包） ・ 代幣：🪙 ${backpackState.tokens}`;
  const items = getStoreDifferentiatedItems(s);
  const body = document.getElementById('storeShopBody');
  body.innerHTML = items.map(it => `
    <div class="shop-item-row">
      <div><strong>${escapeHtml(it.name)}</strong><div style="font-size:11px;color:#94a3b8">${escapeHtml(it.desc)}</div></div>
      <button type="button" class="popup-btn" onclick="window.buyShopItem('${escapeHtml(it.id)}','${escapeHtml(it.name)}',${Number(it.price)},'${escapeHtml(it.effect)}')">$${Number(it.price)} 購買</button>
    </div>
  `).join('');
  document.getElementById('storeShopModal').hidden = false;
}
window.openStoreShopById = openStoreShopById;

window.buyShopItem = (id, name, price, effect) => {
  if (backpackState.money < price) { showToast('⚠️ 餘額不足'); return; }
  backpackState.money -= price;
  backpackState.items.push({ id, name, effect: effect || `已使用【${name}】！`, boughtAt: Date.now() });
  saveBackpackState();
  document.getElementById('storeShopSubtitle').textContent = `餘額：$${backpackState.money}（與正檔共用錢包） ・ 代幣：🪙 ${backpackState.tokens}`;
  showToast(`🛒 已購買【${name}】（餘額 $${backpackState.money}）`);
};

window.useBackpackItem = (idx) => {
  const item = backpackState.items[idx];
  if (!item) return;
  const msg = item.effect || `✨ 已使用【${item.name}】，調查專注度提升！`;
  backpackState.items.splice(idx, 1);
  saveBackpackState();
  openBackpackModal();
  showToast(msg);
};

function openBackpackModal() {
  document.getElementById('backpackWalletSummary').textContent = `餘額：$${backpackState.money}（與正檔共用錢包） ・ 代幣：🪙 ${backpackState.tokens}`;
  const body = document.getElementById('backpackModalBody');
  body.innerHTML = backpackState.items.length
    ? backpackState.items.map((i, idx) => `
      <div class="shop-item-row">
        <span>🎒 ${escapeHtml(i.name)}</span>
        <button type="button" class="popup-btn" onclick="window.useBackpackItem(${idx})">✨ 使用</button>
      </div>
    `).join('')
    : '<p style="color:#94a3b8">背包目前空空如也，走近門市即可依店型採購專屬補給與鑑識道具！</p>';
  document.getElementById('backpackModal').hidden = false;
}

// ──────────────────────────────────────────────────────────────────────────
// 14. HUD 更新、存檔與 UI 事件綁定
// ──────────────────────────────────────────────────────────────────────────
let lastHudCoordText = '';
let lastHudCamText = '';
function updateCameraHUD() {
  if (!map) return;
  const c = map.getCenter();
  const b = Math.round((map.getBearing() + 360) % 360);
  const p = Math.round(map.getPitch());
  const coordTxt = `${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`;
  const camTxt = `Z ${map.getZoom().toFixed(1)} · 傾角 ${p}° · 方位 ${b}°`;
  if (coordTxt !== lastHudCoordText) {
    lastHudCoordText = coordTxt;
    const elC = document.getElementById('hudCoords');
    if (elC) elC.textContent = coordTxt;
  }
  if (camTxt !== lastHudCamText) {
    lastHudCamText = camTxt;
    const elCam = document.getElementById('hudCamera');
    if (elCam) elCam.textContent = camTxt;
    const pt = document.getElementById('pitchStateTag'); if (pt) pt.textContent = `${p}°`;
    const bt = document.getElementById('bearingStateTag'); if (bt) bt.textContent = `${b}°`;
  }
}

// 穩定去重計算可視 3D 建築數（重載數字一致）
function updateBuildingCountHUD() {
  const el = document.getElementById('hud3DBuildingCount');
  if (!el || !map || !map.getLayer('building-3d')) return;
  try {
    const feats = map.queryRenderedFeatures({ layers: ['building-3d'] });
    const uniq = new Set();
    for (let i = 0; i < feats.length; i++) {
      const f = feats[i];
      if (f.id != null) uniq.add(String(f.id));
      else if (f.geometry && f.geometry.coordinates && f.geometry.coordinates[0] && f.geometry.coordinates[0][0]) {
        const pt = f.geometry.coordinates[0][0];
        uniq.add(`${Number(pt[0]).toFixed(5)},${Number(pt[1]).toFixed(5)}`);
      }
    }
    el.textContent = `${uniq.size.toLocaleString()} 棟`;
  } catch (_) {}
}

function saveState() {
  if (!map) return;
  try {
    const c = map.getCenter();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      lat: Number(c.lat.toFixed(6)), lon: Number(c.lng.toFixed(6)),
      zoom: Number(map.getZoom().toFixed(2)), pitch: Math.round(map.getPitch()), bearing: Math.round(map.getBearing()),
      playerLat: Number(playerState.lat.toFixed(6)), playerLon: Number(playerState.lon.toFixed(6))
    }));
  } catch (_) {}
}

function loadBackpackState() {
  const cfg = (typeof WALLET_CONFIG !== 'undefined' && WALLET_CONFIG) ? WALLET_CONFIG : { startingMoney: 200, startingTokens: 0 };
  backpackState = { money: cfg.startingMoney ?? 200, tokens: cfg.startingTokens ?? 0, items: [] };
  try {
    const raw = localStorage.getItem(BACKPACK_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p.money === 'number') backpackState = { money: p.money, tokens: p.tokens || 0, items: Array.isArray(p.items) ? p.items : [] };
    }
  } catch (_) {}
  const hud = document.getElementById('walletHudText');
  if (hud) hud.textContent = `$${backpackState.money}・🪙 ${backpackState.tokens}`;
}

function saveBackpackState() {
  try { localStorage.setItem(BACKPACK_STORAGE_KEY, JSON.stringify(backpackState)); } catch (_) {}
  const hud = document.getElementById('walletHudText');
  if (hud) hud.textContent = `$${backpackState.money}・🪙 ${backpackState.tokens}`;
}

function bindUIControls() {
  document.getElementById('btnToggleGameMode').addEventListener('click', () => toggleGameMode());
  document.getElementById('btnMeasureTool').addEventListener('click', () => toggleMeasureTool());
  document.getElementById('btnMeasureUndo').addEventListener('click', () => { measureState.points.pop(); updateMeasureVisual(); });
  document.getElementById('btnMeasureClear').addEventListener('click', clearMeasurePoints);
  document.getElementById('btnMeasureClose').addEventListener('click', () => toggleMeasureTool(false));
  document.getElementById('btnToggleGhost').addEventListener('click', toggleGhostMode);
  document.getElementById('btnBackpack').addEventListener('click', openBackpackModal);
  document.getElementById('btnClearNav').addEventListener('click', clearNavTarget);
  document.getElementById('btnEnterNearbyStore').addEventListener('click', () => openStoreShopById());
  document.getElementById('returnToGameBtn').addEventListener('click', () => toggleGameMode(true));

  // GPS 真實定位（絕不瞬移主角）
  document.getElementById('btnMyLocation').addEventListener('click', () => {
    if (!navigator.geolocation) { showToast('⚠️ 瀏覽器不支援 GPS'); return; }
    showToast('📡 正在取得 GPS 位置…');
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude: lat, longitude: lon } = pos.coords;
      const dist = calcDistanceMeters(playerState.lat, playerState.lon, lat, lon);
      if (map && map.getSource('my-gps-src')) {
        map.getSource('my-gps-src').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(lat, lon) }, properties: {} }] });
      }
      if (!isGameMode && map) map.flyTo({ center: toLngLat(lat, lon), zoom: 16, duration: 800 });
      showPopup(toLngLat(lat, lon), `<div class="popup-title">📡 真實 GPS 位置</div><div class="popup-meta">距離主角約 ${formatDistance(dist)}（絕不瞬移）</div>`);
    }, () => showToast('⚠️ 無法取得 GPS 權限'), { enableHighAccuracy: true, timeout: 6000 });
  });

  // 搜尋框
  const input = document.getElementById('mapSearchInput');
  const box = document.getElementById('searchResultsBox');
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { box.hidden = true; return; }
    const hits = searchIndex.filter(x => x.name.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q)).slice(0, 12);
    box.innerHTML = hits.length
      ? hits.map((h, i) => `<button type="button" class="search-item" data-idx="${i}"><span class="search-item-title">${escapeHtml(h.name)}</span><span class="search-item-sub">${escapeHtml(h.sub)}</span></button>`).join('')
      : '<div style="padding:10px;font-size:12px;color:#94a3b8">找不到符合項目</div>';
    box.querySelectorAll('.search-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = hits[Number(btn.dataset.idx)];
        box.hidden = true; input.value = '';
        if (map && map.getSource('search-target-src')) {
          map.getSource('search-target-src').setData({
            type: 'FeatureCollection',
            features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: toLngLat(item.lat, item.lon) }, properties: { name: item.name } }]
          });
        }
        if (isGameMode) { setNavTarget(item.name, item.lat, item.lon, item.kind, item.id); return; }
        map.flyTo({ center: toLngLat(item.lat, item.lon), zoom: item.kind === 'sector' ? 14.0 : 15.8, pitch: 35, duration: 750 });
        if (item.kind === 'case') {
          openCaseBriefModal(item.id);
        } else {
          showPopup(toLngLat(item.lat, item.lon), `
            <div class="popup-title">📍 ${escapeHtml(item.name)}</div>
            <div class="popup-meta">${escapeHtml(item.sub || '')}</div>
            <div class="popup-actions">
              <button class="popup-btn" onclick="window.enterGameAtLocation(${item.lat}, ${item.lon})">🎮 在此附近步行</button>
              <button class="popup-btn" onclick="window.setNavTarget('${escapeHtml(item.name)}', ${item.lat}, ${item.lon}, '${escapeHtml(item.kind || 'point')}', '${escapeHtml(item.id || '')}')">🧭 設為導航</button>
            </div>
          `);
          showToast(`🔍 已對焦【${item.name}】（點彈窗或切遊戲模式即可在此附近開走）`);
        }
      });
    });
    box.hidden = false;
  });
  document.addEventListener('click', e => { if (!e.target.closest('#searchWrap')) box.hidden = true; });

  // 下拉選單（41 特區 & 50 案件）
  const secSel = document.getElementById('sectorJumpSelect');
  SECTORS_LIST.forEach(s => { const o = document.createElement('option'); o.value = s.id; o.textContent = `${s.id} ${s.name}`; secSel.appendChild(o); });
  secSel.addEventListener('change', () => {
    const s = SECTORS_LIST.find(x => x.id === secSel.value);
    secSel.value = '';
    if (!s) return;
    if (isGameMode) setNavTarget(s.name, s.lat, s.lon, 'sector', s.id);
    else map.flyTo({ center: toLngLat(s.lat, s.lon), zoom: 14.2, pitch: 35, duration: 750 });
  });
  const caseSel = document.getElementById('caseJumpSelect');
  CASES_LIST.forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = `${c.id} ${c.title}`; caseSel.appendChild(o); });
  caseSel.addEventListener('change', () => {
    const id = caseSel.value; caseSel.value = '';
    if (id) openCaseBriefModal(id);
  });

  // 門市品牌篩選
  const brandSel = document.getElementById('storeBrandSelect');
  const counts = {};
  STORES_LIST.forEach(s => { counts[s.brand || 'other'] = (counts[s.brand || 'other'] || 0) + 1; });
  Object.keys(counts).sort((a, b) => counts[b] - counts[a]).forEach(b => {
    const o = document.createElement('option'); o.value = b; o.textContent = `${BRAND_LABELS[b] || b} (${counts[b]})`; brandSel.appendChild(o);
  });
  brandSel.addEventListener('change', () => {
    selectedStoreBrand = brandSel.value;
    if (map && map.getSource('stores-src')) map.getSource('stores-src').setData(buildStoresGeoJSON(selectedStoreBrand));
    checkNearbyStore();
  });

  // 圖層切換鈕
  document.querySelectorAll('[data-layer-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.layerToggle;
      setLayerGroupVisible(k, !layerVisibility[k]);
    });
  });

  // 環境工具（瀏覽 45° / 遊戲 34° / 平面 0°）
  document.getElementById('btnTogglePitch').addEventListener('click', () => {
    if (!map) return;
    const target3d = isGameMode ? GAME_MODE_PITCH : DEFAULT_PITCH;
    const next = map.getPitch() > 10 ? 0 : target3d;
    map.easeTo({ pitch: next, duration: 400 });
  });
  document.getElementById('btnResetNorth').addEventListener('click', () => { if (map) map.easeTo({ bearing: 0, duration: 400 }); });
  document.getElementById('dayNightSelect').addEventListener('change', e => applyDayNightTheme(e.target.value));
  document.getElementById('sunHourSlider').addEventListener('input', e => {
    const h = Number(e.target.value);
    document.getElementById('sunHourLabel').textContent = `${String(h).padStart(2, '0')}:00`;
    applyDayNightTheme(h >= 19 || h <= 5 ? 'night' : (h >= 17 ? 'dusk' : 'day'));
  });
  document.getElementById('btnToggleTerrain').addEventListener('click', toggleTerrain);
  document.getElementById('btnToggleRain').addEventListener('click', toggleRainEffect);

  // 小地圖
  document.getElementById('btnToggleMinimap').addEventListener('click', e => {
    e.stopPropagation();
    const w = document.getElementById('minimapWidget');
    w.classList.toggle('collapsed');
    e.target.textContent = w.classList.contains('collapsed') ? '+' : '−';
    if (!w.classList.contains('collapsed')) ensureMiniMap();
  });
  document.getElementById('minimapStage').addEventListener('click', () => {
    if (isGameMode) { openedFullMapFromGame = true; toggleGameMode(false); }
    else { openedFullMapFromGame = false; toggleGameMode(true); }
  });

  // 面板收合（桌機＋手機皆可收合，並動態調整 map.setPadding 避開右側面板）
  const syncMapRightPadding = () => {
    if (!map) return;
    const panel = document.getElementById('layersPanel');
    const isDesk = window.innerWidth > 900;
    const rightPad = (isDesk && panel && !panel.classList.contains('collapsed-desktop')) ? 284 : 12;
    try { map.setPadding({ top: 56, bottom: 38, left: 12, right: rightPad }); } catch (_) {}
  };
  document.getElementById('btnMobileLayers').addEventListener('click', () => document.getElementById('layersPanel').classList.toggle('open'));
  const deskPanelBtn = document.getElementById('btnDesktopToggleLayers');
  if (deskPanelBtn) {
    deskPanelBtn.addEventListener('click', () => {
      const panel = document.getElementById('layersPanel');
      if (!panel) return;
      if (window.innerWidth <= 900) panel.classList.toggle('open');
      else { panel.classList.toggle('collapsed-desktop'); syncMapRightPadding(); }
    });
  }
  document.getElementById('btnCloseLayers').addEventListener('click', () => {
    const panel = document.getElementById('layersPanel');
    if (!panel) return;
    if (window.innerWidth <= 900) panel.classList.remove('open');
    else { panel.classList.add('collapsed-desktop'); syncMapRightPadding(); }
  });
  window.addEventListener('resize', syncMapRightPadding);
  setTimeout(syncMapRightPadding, 600);

  // 彈窗按鈕
  const closeModals = () => {
    document.getElementById('caseBriefModal').hidden = true;
    document.getElementById('backpackModal').hidden = true;
    document.getElementById('storeShopModal').hidden = true;
  };
  ['btnCloseCaseModal', 'btnCloseCaseModalFooter', 'btnCloseBackpackModal', 'btnCloseStoreShopModal'].forEach(id => {
    document.getElementById(id).addEventListener('click', closeModals);
  });
  document.getElementById('btnCaseNavigate').addEventListener('click', () => {
    if (!currentModalCase) return;
    setNavTarget(`${currentModalCase.id} ${currentModalCase.title}`, currentModalCase.lat, currentModalCase.lon, 'case', currentModalCase.id);
    closeModals();
  });
  document.getElementById('btnCaseFlyTo').addEventListener('click', () => {
    if (!currentModalCase) return;
    if (isGameMode) setNavTarget(`${currentModalCase.id} ${currentModalCase.title}`, currentModalCase.lat, currentModalCase.lon, 'case', currentModalCase.id);
    else map.flyTo({ center: toLngLat(currentModalCase.lat, currentModalCase.lon), zoom: 15.8, pitch: 35, duration: 750 });
    closeModals();
  });

  // 右下 360° 旋轉盤（短按平滑轉 15°、長按連續平滑旋轉，絕不突兀跳 34°）
  const bindHoldRot = (id, dir) => {
    const el = document.getElementById(id);
    let active = false;
    let holdTimer = null;
    let didContinuous = false;
    const start = (e) => {
      e.preventDefault();
      active = true;
      didContinuous = false;
      if (holdTimer) clearTimeout(holdTimer);
      holdTimer = setTimeout(() => {
        if (!active) return;
        didContinuous = true;
        camRotateDir = dir;
        startContinuousMoveLoop();
      }, 160);
    };
    const stop = () => {
      if (!active) return;
      active = false;
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (camRotateDir === dir) camRotateDir = 0;
      if (!didContinuous && map) {
        map.easeTo({
          bearing: (map.getBearing() + dir * 12 + 360) % 360,
          duration: 200,
          easing: t => 1 - Math.pow(1 - t, 3)
        });
      }
    };
    el.addEventListener('mousedown', start); el.addEventListener('touchstart', start, { passive: false });
    window.addEventListener('mouseup', stop); window.addEventListener('touchend', stop);
  };
  bindHoldRot('btnCamRotLeft', -1); bindHoldRot('btnCamRotRight', 1);
  document.getElementById('btnCamRotNorth').addEventListener('click', () => { if (map) map.easeTo({ bearing: 0, duration: 320 }); });

  // 鍵盤（使用 e.code 實體鍵碼，開注音／中文輸入法 WASD 與 Q/E/G 依然 100% 靈敏；按下瞬間即時回饋絕不遲鈍）
  const normKey = (e) => ({
    KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyQ: 'q', KeyE: 'e', KeyG: 'g',
    ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright',
    ShiftLeft: 'shift', ShiftRight: 'shift'
  }[e.code] || (e.key ? e.key.toLowerCase() : ''));

  const qTapTimers = {};
  window.addEventListener('keydown', e => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
      if (e.key === 'Escape' || e.code === 'Escape') { e.target.blur(); box.hidden = true; }
      return;
    }
    if (e.key === 'Escape' || e.code === 'Escape') { closeModals(); if (activePopup) activePopup.remove(); return; }
    const k = normKey(e);
    if (k === 'g') { e.preventDefault(); toggleGhostMode(); return; }
    if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      if (k !== 'shift') e.preventDefault();
      if (document.activeElement && ['BUTTON', 'A'].includes(document.activeElement.tagName)) {
        try { document.activeElement.blur(); } catch (_) {}
      }
      const wasDown = pressedKeys.has(k);
      pressedKeys.add(k);
      if (!wasDown && !e.repeat) {
        let ivx = 0, ivy = 0;
        if (k === 'w' || k === 'arrowup') ivy = 1;
        else if (k === 's' || k === 'arrowdown') ivy = -1;
        else if (k === 'd' || k === 'arrowright') ivx = 1;
        else if (k === 'a' || k === 'arrowleft') ivx = -1;
        if (ivx !== 0 || ivy !== 0) {
          tapImpulse.vx = ivx; tapImpulse.vy = ivy; tapImpulse.untilMs = Date.now() + 165;
          setWalkingVisual(true);
          const bRad = map ? (map.getBearing() * Math.PI / 180) : 0;
          const worldLon = ivx * Math.cos(bRad) + ivy * Math.sin(bRad);
          const worldLat = -ivx * Math.sin(bRad) + ivy * Math.cos(bRad);
          const browseZoomBoost = (!isGameMode && map) ? Math.min(4.2, Math.max(1, Math.pow(2, Math.max(0, 18.0 - map.getZoom())))) : 1;
          const stepSpeed = playerState.ghost ? 0.00018 : (0.000028 * browseZoomBoost);
          tryMovePlayerStep(worldLat * stepSpeed, worldLon * stepSpeed * 1.1);
        } else if ((k === 'q' || k === 'e') && map) {
          const dir = k === 'q' ? -1 : 1;
          qTapTimers[k] = Date.now();
          map.jumpTo({ bearing: (map.getBearing() + dir * 6 + 360) % 360 });
          updateCameraHUD();
        }
      }
      startContinuousMoveLoop();
    }
  });
  window.addEventListener('keyup', e => {
    const k = normKey(e);
    pressedKeys.delete(k);
    if (e.key) pressedKeys.delete(e.key.toLowerCase());
    if ((k === 'q' || k === 'e') && qTapTimers[k] && Date.now() - qTapTimers[k] < 150 && map) {
      const dir = k === 'q' ? -1 : 1;
      map.easeTo({
        bearing: (map.getBearing() + dir * 6 + 360) % 360,
        duration: 150,
        easing: t => 1 - Math.pow(1 - t, 3)
      });
    }
    delete qTapTimers[k];
  });
  window.addEventListener('blur', () => { pressedKeys.clear(); camRotateDir = 0; joystickVec.active = false; joystickVec.x = 0; joystickVec.y = 0; tapImpulse.untilMs = 0; });

  // 點選按鈕或下拉選單後自動釋放焦點，確保 WASD 與 Q/E 隨時直接可用
  document.querySelectorAll('.top-btn, .layer-btn, .cam-rot-btn, .top-select, .mini-select').forEach(el => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'click';
    el.addEventListener(evt, () => { setTimeout(() => { try { el.blur(); } catch (_) {} }, 0); });
  });

  // 虛擬搖桿（動態計算半徑，手機與桌機皆靈敏順滑）
  const base = document.getElementById('joystickBase'), knob = document.getElementById('joystickKnob');
  const moveJoy = (cx, cy) => {
    const r = base.getBoundingClientRect();
    const maxR = Math.max(24, Math.min(34, r.width * 0.36));
    let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joystickVec.x = dx / maxR; joystickVec.y = dy / maxR; joystickVec.active = true;
    startContinuousMoveLoop();
  };
  const endJoy = () => { joystickVec.active = false; joystickVec.x = 0; joystickVec.y = 0; knob.style.transform = 'translate(0,0)'; };
  base.addEventListener('mousedown', e => { e.preventDefault(); moveJoy(e.clientX, e.clientY); });
  window.addEventListener('mousemove', e => { if (joystickVec.active) moveJoy(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (joystickVec.active) endJoy(); });
  base.addEventListener('touchstart', e => { e.preventDefault(); if (e.touches[0]) moveJoy(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
  base.addEventListener('touchmove', e => { e.preventDefault(); if (e.touches[0]) moveJoy(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
  base.addEventListener('touchend', endJoy);

  window.addEventListener('resize', () => {
    if (map) { try { map.resize(); } catch (_) {} }
    if (miniMap) { try { miniMap.resize(); } catch (_) {} }
  });
}

let zoomFeedbackTimer = null;
let lastZoomShown = null;
function showZoomFeedback(z) {
  const el = document.getElementById('zoomFeedbackPill');
  if (!el || !Number.isFinite(z)) return;
  const zFixed = z.toFixed(1);
  if (lastZoomShown === zFixed && el.classList.contains('show')) return;
  lastZoomShown = zFixed;
  let tier = '城市總覽';
  if (z >= 19.45) tier = '已達最高街景縮放';
  else if (z >= 18.0) tier = '街道步行微景';
  else if (z >= 16.0) tier = '3D 建築立面與屋頂';
  else if (z >= 13.5) tier = '行政區 3D 輪廓';
  else if (z <= 9.05) tier = '已達最遠全景縮放';
  el.textContent = `🔍 縮放 Z ${zFixed} · ${tier}`;
  el.classList.add('show');
  if (zoomFeedbackTimer) clearTimeout(zoomFeedbackTimer);
  zoomFeedbackTimer = setTimeout(() => { el.classList.remove('show'); }, 1150);
}

// ──────────────────────────────────────────────────────────────────────────
// 15. 主程式啟動
// ──────────────────────────────────────────────────────────────────────────
function initApp() {
  if (typeof maplibregl === 'undefined' || typeof pmtiles === 'undefined') {
    showToast('⚠️ MapLibre 或 PMTiles 尚未載入');
    return;
  }
  loadBackpackState();
  buildSearchIndex();
  bindUIControls();

  const protocol = new pmtiles.Protocol();
  const httpUrl = getTileUrl().replace(/^pmtiles:\/\//, '');
  try {
    const sharedCache = (typeof pmtiles.SharedPromiseCache === 'function') ? new pmtiles.SharedPromiseCache(256) : undefined;
    const sharedArchive = sharedCache ? new pmtiles.PMTiles(httpUrl, sharedCache) : new pmtiles.PMTiles(httpUrl);
    if (typeof protocol.add === 'function') protocol.add(sharedArchive);
  } catch (_) {}

  const tileMemCache = new Map();
  const cachedTileProtocol = async (params, abortController) => {
    const key = params && params.url;
    if (key && tileMemCache.has(key)) {
      const hit = tileMemCache.get(key);
      if (hit && hit.data instanceof Uint8Array) return { ...hit, data: hit.data.slice() };
      if (hit && hit.data instanceof ArrayBuffer) return { ...hit, data: hit.data.slice(0) };
      return hit;
    }
    const res = await protocol.tile(params, abortController);
    if (key && res && res.data) {
      if (tileMemCache.size >= 256) {
        const oldest = tileMemCache.keys().next().value;
        if (oldest !== undefined) tileMemCache.delete(oldest);
      }
      if (res.data instanceof Uint8Array) {
        tileMemCache.set(key, { ...res, data: res.data.slice() });
      } else if (res.data instanceof ArrayBuffer) {
        tileMemCache.set(key, { ...res, data: res.data.slice(0) });
      } else if (typeof res.data === 'object') {
        tileMemCache.set(key, res);
      }
    }
    return res;
  };
  maplibregl.addProtocol('pmtiles', cachedTileProtocol);

  // 預熱 PMTiles Range 連線加速首幀
  if (/^https?:/i.test(httpUrl)) fetch(httpUrl, { headers: { Range: 'bytes=0-16383' }, mode: 'cors' }).catch(() => {});

  map = new maplibregl.Map({
    container: 'map',
    style: buildPure3DStyle(),
    center: toLngLat(DEFAULT_CENTER.lat, DEFAULT_CENTER.lon),
    zoom: DEFAULT_ZOOM, pitch: DEFAULT_PITCH, bearing: DEFAULT_BEARING,
    minZoom: 9, maxZoom: 19.5, interactive: true, keyboard: false,
    antialias: false, fadeDuration: 0, maxTileCacheSize: 250,
    localIdeographFontFamily: 'PingFang TC, Microsoft JhengHei, sans-serif',
    attributionControl: false
  });
  window.map = map;

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');

  let initialReady = false;
  let firstTileAt = 0;
  const setLoadProgress = (pct, msg) => {
    const txt = document.getElementById('mapLoadingText');
    const bar = document.getElementById('mapLoadingBar');
    if (txt && msg) txt.textContent = `${msg} ${pct}%`;
    if (bar) bar.style.width = `${Math.max(5, Math.min(100, pct))}%`;
  };
  setLoadProgress(25, '🗺️ 正在初始化 3D 渲染引擎…');
  const syncTopBarHeightVar = () => {
    const tb = document.getElementById('topBar');
    if (tb) {
      const h = Math.ceil(tb.getBoundingClientRect().height);
      if (h > 0) document.documentElement.style.setProperty('--topbar-h', `${h}px`);
    }
  };
  syncTopBarHeightVar();
  if (typeof ResizeObserver !== 'undefined') {
    const tb = document.getElementById('topBar');
    if (tb) new ResizeObserver(syncTopBarHeightVar).observe(tb);
  }
  window.addEventListener('resize', syncTopBarHeightVar);

  const finishBoot = () => {
    if (initialReady) return;
    initialReady = true;
    setLoadProgress(100, '✅ 雙北 3D 地圖就緒');
    const ov = document.getElementById('mapLoadingOverlay');
    if (ov) { ov.hidden = true; ov.style.display = 'none'; }
    syncTopBarHeightVar();
    ensurePlayerOnOpenStreet();
    snapVisiblePointsOffRoofs();
    refreshCleanTreesInView();
    updateCameraHUD();
    updateBuildingCountHUD();
    updatePlayerScale();
    if (layerVisibility.simCrowd && !simCrowdState.rafId) {
      setTimeout(() => { if (layerVisibility.simCrowd && !simCrowdState.rafId) startSimCrowd(); }, 250);
    }
  };

  const poll = setInterval(() => {
    if (!map) return;
    try {
      const b = map.getLayer('building-3d') ? map.queryRenderedFeatures({ layers: ['building-3d'] }) : [];
      if (b.length > 0) {
        if (!firstTileAt) {
          firstTileAt = Date.now();
          setLoadProgress(78, '🏙️ 正在繪製 3D 建築與街景…');
        }
        updateBuildingCountHUD();
        if (map.areTilesLoaded() || (Date.now() - firstTileAt > 1800 && b.length >= 60)) {
          clearInterval(poll);
          finishBoot();
        }
      }
    } catch (_) {}
  }, 400);

  setTimeout(() => {
    if (!initialReady) {
      const txt = document.getElementById('mapLoadingText');
      const btn = document.getElementById('btnRetryMapLoad');
      if (txt) txt.textContent = '⚠️ 圖磚載入較慢，請稍候或點重試';
      if (btn) btn.hidden = false;
    }
  }, 12000);
  document.getElementById('btnRetryMapLoad').addEventListener('click', () => map.setStyle(buildPure3DStyle()));

  map.on('load', () => {
    setLoadProgress(55, '🧩 正在載入街景圖層與精靈圖集…');
    addAllGameLayers();
    initPlayerMarker();
    applyDayNightTheme('day');
    updateCameraHUD();
    updateBuildingCountHUD();
    renderMinimap();
  });

  map.on('click', e => {
    if (!measureState.active) return;
    measureState.points.push({ lat: e.lngLat.lat, lon: e.lngLat.lng });
    updateMeasureVisual();
  });

  map.on('idle', () => {
    if (isContinuousCameraActive) return;
    updateBuildingCountHUD();
    if (!initialReady) finishBoot();
    refreshBuildingPolygonsCache(false);
    snapVisiblePointsOffRoofs();
    refreshCleanTreesInView();
    refreshSimRoadPool(false);
    if (layerVisibility.streetLamps) refreshNightStreetLamps();
  });

  let moveEndDebounceTimer = null;
  const runSettledMoveTasks = () => {
    moveEndDebounceTimer = null;
    if (!map || isContinuousCameraActive) return;
    updateCameraHUD();
    updateBuildingCountHUD();
    updatePlayerScale();
    refreshBuildingPolygonsCache(false);
    snapVisiblePointsOffRoofs();
    refreshCleanTreesInView();
    refreshSimRoadPool(false);
    if (layerVisibility.streetLamps) refreshNightStreetLamps();
    checkNearbyStore();
    saveState();
  };

  map.on('move', () => { updateCameraHUD(); });
  map.on('zoom', () => { updatePlayerScale(); if (initialReady) showZoomFeedback(map.getZoom()); });
  map.on('moveend', () => {
    updateCameraHUD();
    if (moveEndDebounceTimer) clearTimeout(moveEndDebounceTimer);
    moveEndDebounceTimer = setTimeout(runSettledMoveTasks, isContinuousCameraActive ? 240 : 90);
  });
  map.on('zoomend', () => {
    updateCameraHUD(); updateBuildingCountHUD(); updatePlayerScale();
    if (initialReady) showZoomFeedback(map.getZoom());
    if (map.getZoom() >= 15.6) { refreshBuildingPolygonsCache(true); ensurePlayerOnOpenStreet(); snapVisiblePointsOffRoofs(); refreshCleanTreesInView(); refreshSimRoadPool(false); }
    if (layerVisibility.streetLamps) refreshNightStreetLamps();
  });

  setInterval(renderMinimap, 450);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
  else initApp();
}
