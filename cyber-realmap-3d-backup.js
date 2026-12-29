/* ==========================================================================
   雙北專業 3D 地圖（v23/v24 Cool Map 吸血鬼地圖風格＋完整既有功能整合）
   資料：OpenStreetMap (tiles/shuangbei-full.pmtiles)｜顯示：MapLibre GL JS
   ========================================================================== */
'use strict';

const QP = new URLSearchParams(location.search);
const HOME = {
  center: [parseFloat(QP.get('lon')) || 121.5170, parseFloat(QP.get('lat')) || 25.0468],
  zoom: parseFloat(QP.get('z')) || 15.5,
  pitch: QP.get('pitch') !== null ? parseFloat(QP.get('pitch')) : 45,
  bearing: 0
};

const BACKPACK_KEY = 'DETECTIVE_BACKPACK_V1';
const CASES = (typeof ALL_50_CASES !== 'undefined' && Array.isArray(ALL_50_CASES)) ? ALL_50_CASES : [];
const STORES = (typeof REAL_WORLD_STORES !== 'undefined' && Array.isArray(REAL_WORLD_STORES)) ? REAL_WORLD_STORES : [];
const SECTORS = (typeof SHUANGBEI_41_SECTORS !== 'undefined' && Array.isArray(SHUANGBEI_41_SECTORS)) ? SHUANGBEI_41_SECTORS : [];
const MRT = (typeof SHUANGBEI_MRT_NETWORK !== 'undefined' && Array.isArray(SHUANGBEI_MRT_NETWORK)) ? SHUANGBEI_MRT_NETWORK : [];
const TRA = (typeof SHUANGBEI_TRA_NETWORK !== 'undefined' && SHUANGBEI_TRA_NETWORK) ? SHUANGBEI_TRA_NETWORK : null;
const THSR = (typeof SHUANGBEI_THSR_NETWORK !== 'undefined' && SHUANGBEI_THSR_NETWORK) ? SHUANGBEI_THSR_NETWORK : null;

const BRAND_LABELS = {
  seven: '7-Eleven', familymart: '全家 FamilyMart', pxmart: '全聯', wanjiafu: '萬家福',
  lejiakang: '樂家康', mcdonalds: '麥當勞', starbucks: '星巴克', mosburger: '摩斯漢堡',
  watsons: '屈臣氏', cosmed: '康是美', coco: 'CoCo 都可', market: '市場／夜市',
  transport: '交通樞紐', landmark: '特色地標'
};

// 專業地圖慣例配色（OSM Carto / Google / Liberty 風格，無花俏花色與屋頂圓點）
const DAY = {
  bg: '#f2efe9', park: '#cde6c0', water: '#aad3df', boundary: '#9aa0a6',
  roadCasing: { major: '#e8b06a', secondary: '#d8d2c4', minor: '#ddd8cc' },
  road: { major: '#fcd9a0', secondary: '#ffffff', minor: '#ffffff' },
  lane: '#ffffff', rail: '#8a8d91', bike: '#7fb069', tree: '#7fae6d',
  label: '#3c4043', labelMinor: '#5f6368', halo: '#ffffff', waterLabel: '#2f6f9f',
  building: [
    'match', ['get', 'kind'],
    ['temple', 'church', 'chapel', 'cathedral', 'mosque', 'religious', 'shrine', 'monastery', 'place_of_worship', 'pagoda'], '#c98a6b',
    ['school', 'university', 'kindergarten', 'college'], '#e3d3a8',
    ['commercial', 'office', 'retail', 'hotel', 'supermarket', 'mall', 'department_store'], '#cfd6dd',
    ['industrial', 'warehouse', 'factory', 'hangar'], '#c9c9c4',
    ['hospital', 'clinic'], '#e0ddd2',
    ['civic', 'public', 'government', 'train_station', 'transportation', 'library', 'museum', 'theatre', 'stadium', 'railway'], '#d8d2c2',
    '#e2d9c8'
  ],
  buildingLine: '#b8b0a0', lamp: '#f9ab00'
};

const NIGHT = {
  bg: '#171a21', park: '#1e3325', water: '#16324a', boundary: '#5f6368',
  roadCasing: { major: '#4a3a22', secondary: '#33373f', minor: '#2c3038' },
  road: { major: '#6b5322', secondary: '#3a3f47', minor: '#33373d' },
  lane: '#9aa0a6', rail: '#7a7f87', bike: '#3f7a4a', tree: '#2e5c3a',
  label: '#e8eaed', labelMinor: '#bdc1c6', halo: '#171a21', waterLabel: '#8ab4f8',
  building: [
    'match', ['get', 'kind'],
    ['temple', 'church', 'chapel', 'cathedral', 'mosque', 'religious', 'shrine', 'monastery', 'place_of_worship', 'pagoda'], '#5c3a30',
    ['commercial', 'office', 'retail', 'hotel', 'supermarket', 'mall', 'department_store'], '#39424e',
    ['industrial', 'warehouse', 'factory', 'hangar'], '#33373b',
    '#3d3a34'
  ],
  buildingLine: '#23262d', lamp: '#fdd663'
};

function roadWidth(extra) {
  return [
    'interpolate', ['exponential', 1.6], ['zoom'],
    10, ['match', ['get', 'class'], 'major', 1.6 + extra, 'secondary', 1.1 + extra, 0.6 + extra],
    13, ['match', ['get', 'class'], 'major', 4 + extra, 'secondary', 2.8 + extra, 1.6 + extra],
    15, ['match', ['get', 'class'], 'major', 9 + extra, 'secondary', 6.5 + extra, 4 + extra],
    17, ['match', ['get', 'class'], 'major', 17 + extra, 'secondary', 12.5 + extra, 8 + extra],
    19, ['match', ['get', 'class'], 'major', 34 + extra, 'secondary', 25 + extra, 16 + extra]
  ];
}

const PMTILES_VER = '20261229-v24b';
let pmtilesBustSuffix = PMTILES_VER;
function getTileUrl() {
  return 'pmtiles://' + new URL('tiles/shuangbei-full.pmtiles?v=' + pmtilesBustSuffix, location.href).href;
}

function styleFor(c) {
  return {
    version: 8,
    sources: {
      merged: { type: 'vector', url: getTileUrl(), attribution: '© OpenStreetMap contributors' }
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': c.bg } },
      { id: 'park', type: 'fill', source: 'merged', 'source-layer': 'park', paint: { 'fill-color': c.park, 'fill-opacity': 0.9 } },
      { id: 'water', type: 'fill', source: 'merged', 'source-layer': 'water', paint: { 'fill-color': c.water } },
      { id: 'boundary', type: 'line', source: 'merged', 'source-layer': 'boundary', maxzoom: 15, paint: { 'line-color': c.boundary, 'line-width': 1, 'line-dasharray': [3, 2], 'line-opacity': 0.7 } },
      {
        id: 'road-casing', type: 'line', source: 'merged', 'source-layer': 'road',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['match', ['get', 'class'], 'major', c.roadCasing.major, 'secondary', c.roadCasing.secondary, c.roadCasing.minor], 'line-width': roadWidth(1.6) }
      },
      {
        id: 'road', type: 'line', source: 'merged', 'source-layer': 'road',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['match', ['get', 'class'], 'major', c.road.major, 'secondary', c.road.secondary, c.road.minor], 'line-width': roadWidth(0) }
      },
      {
        id: 'road-lane', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 17,
        filter: ['==', ['get', 'class'], 'major'],
        paint: { 'line-color': c.lane, 'line-width': 1, 'line-dasharray': [3, 3], 'line-opacity': 0.8 }
      },
      { id: 'rail-casing', type: 'line', source: 'merged', 'source-layer': 'rail_line', maxzoom: 17.5, paint: { 'line-color': c.halo, 'line-width': 3.4, 'line-opacity': 0.8 } },
      { id: 'rail', type: 'line', source: 'merged', 'source-layer': 'rail_line', maxzoom: 17.5, paint: { 'line-color': c.rail, 'line-width': 1.6 } },
      { id: 'bike', type: 'line', source: 'merged', 'source-layer': 'bike_lane', minzoom: 14, layout: { visibility: 'none' }, paint: { 'line-color': c.bike, 'line-width': 2.2, 'line-opacity': 0.85 } },
      // 雨天騎樓推估走廊（主要／次要道路兩側）
      {
        id: 'arcade-l', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 13.5,
        filter: ['in', ['get', 'class'], ['literal', ['major', 'secondary']]],
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#1f8a7a', 'line-opacity': 0.55,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13.5, 2.5, 15, 4, 17, 6, 19, 10],
          'line-offset': ['interpolate', ['linear'], ['zoom'], 13.5, 3, 15, 6, 17, 11, 19, 20]
        }
      },
      {
        id: 'arcade-r', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 13.5,
        filter: ['in', ['get', 'class'], ['literal', ['major', 'secondary']]],
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#1f8a7a', 'line-opacity': 0.55,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13.5, 2.5, 15, 4, 17, 6, 19, 10],
          'line-offset': ['interpolate', ['linear'], ['zoom'], 13.5, -3, 15, -6, 17, -11, 19, -20]
        }
      },
      // 夜間亮路提示（主要道路）
      {
        id: 'bright-road', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 12,
        filter: ['==', ['get', 'class'], 'major'],
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#fdd663', 'line-opacity': 0.12, 'line-width': roadWidth(4) }
      },
      // 晴天找蔭：建築影（依高度三級近似平移，在道路上、建築下）
      {
        id: 'building-shadow-low', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 13,
        filter: ['<', ['coalesce', ['get', 'height'], 6], 12],
        layout: { visibility: 'none' },
        paint: { 'fill-color': '#2b3a4a', 'fill-opacity': 0.26, 'fill-translate': [-6, -4], 'fill-translate-anchor': 'map' }
      },
      {
        id: 'building-shadow-mid', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 13,
        filter: ['all', ['>=', ['coalesce', ['get', 'height'], 6], 12], ['<', ['coalesce', ['get', 'height'], 6], 30]],
        layout: { visibility: 'none' },
        paint: { 'fill-color': '#2b3a4a', 'fill-opacity': 0.28, 'fill-translate': [-18, -12], 'fill-translate-anchor': 'map' }
      },
      {
        id: 'building-shadow-high', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 13,
        filter: ['>=', ['coalesce', ['get', 'height'], 6], 30],
        layout: { visibility: 'none' },
        paint: { 'fill-color': '#24313f', 'fill-opacity': 0.30, 'fill-translate': [-40, -26], 'fill-translate-anchor': 'map' }
      },
      // 樹影與行道樹（小綠點，放大才出現）
      {
        id: 'tree-shadow', type: 'circle', source: 'merged', 'source-layer': 'tree', minzoom: 15.5,
        layout: { visibility: 'none' },
        paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 15.5, 3, 19, 7], 'circle-color': '#33503c', 'circle-opacity': 0.35, 'circle-translate': [-5, -3], 'circle-translate-anchor': 'map' }
      },
      { id: 'tree', type: 'circle', source: 'merged', 'source-layer': 'tree', minzoom: 16.5, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 16.5, 2, 19, 5], 'circle-color': c.tree, 'circle-opacity': 0.85 } },
      // 建築底面碰撞層與 3D 低飽和素面建築
      { id: 'building-hit', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': '#000', 'fill-opacity': 0.001 } },
      {
        id: 'building-3d', type: 'fill-extrusion', source: 'merged', 'source-layer': 'building', minzoom: 13,
        paint: { 'fill-extrusion-color': c.building, 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true }
      },
      { id: 'building-line', type: 'line', source: 'merged', 'source-layer': 'building', minzoom: 16.5, paint: { 'line-color': c.buildingLine, 'line-width': 0.5, 'line-opacity': 0.6 } },
      // 夜間路燈點位與小光暈
      { id: 'lamp-glow', type: 'circle', source: 'merged', 'source-layer': 'street_lamp', minzoom: 14.5, layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14.5, 7, 17, 13, 19, 20], 'circle-color': '#fdd663', 'circle-opacity': 0.4, 'circle-blur': 1 } },
      { id: 'lamp', type: 'circle', source: 'merged', 'source-layer': 'street_lamp', minzoom: 14.5, layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14.5, 2.4, 18, 4], 'circle-color': c.lamp, 'circle-opacity': 0.95, 'circle-blur': 0.35 } },
      // 選用細節圖層（YouBike／公車站／停車場／公廁，預設 OFF）
      { id: 'youbike-dot', type: 'circle', source: 'merged', 'source-layer': 'youbike', minzoom: 15.5, layout: { visibility: 'none' }, paint: { 'circle-radius': 4, 'circle-color': '#f2c200', 'circle-stroke-color': '#7a6200', 'circle-stroke-width': 1.2 } },
      { id: 'bus-stop-dot', type: 'circle', source: 'merged', 'source-layer': 'bus_stop', minzoom: 15.5, layout: { visibility: 'none' }, paint: { 'circle-radius': 3.8, 'circle-color': '#1a73e8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } },
      { id: 'parking-dot', type: 'circle', source: 'merged', 'source-layer': 'parking', minzoom: 15.5, layout: { visibility: 'none' }, paint: { 'circle-radius': 4.5, 'circle-color': '#2456b8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } },
      { id: 'toilet-label', type: 'symbol', source: 'merged', 'source-layer': 'toilet', minzoom: 16, layout: { visibility: 'none', 'text-field': 'WC', 'text-size': 10, 'text-allow-overlap': false, 'text-padding': 6 }, paint: { 'text-color': '#1a73e8', 'text-halo-color': c.halo, 'text-halo-width': 1.5 } },
      // 標籤（自動避讓、沿路排字）
      { id: 'water-label', type: 'symbol', source: 'merged', 'source-layer': 'waterway', minzoom: 11, filter: ['==', ['get', 'class'], 'river'], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 13, 'text-padding': 12, 'text-allow-overlap': false }, paint: { 'text-color': c.waterLabel, 'text-halo-color': c.halo, 'text-halo-width': 1.4 } },
      { id: 'place-label', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 10, maxzoom: 16, filter: ['all', ['==', ['get', 'cat'], 'place'], ['<=', ['get', 'rank'], 2]], layout: { 'text-field': ['get', 'name'], 'text-size': ['match', ['get', 'rank'], 1, 15, 13], 'text-padding': 12, 'text-allow-overlap': false }, paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.8 } },
      { id: 'road-label-major', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 13, filter: ['all', ['==', ['get', 'class'], 'major'], ['!=', ['get', 'name'], '']], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 12.5, 'symbol-spacing': 520, 'text-padding': 16, 'text-allow-overlap': false, 'text-keep-upright': true, 'text-max-angle': 25, 'symbol-sort-key': 1 }, paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.8 } },
      { id: 'road-label-secondary', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 15, filter: ['all', ['==', ['get', 'class'], 'secondary'], ['!=', ['get', 'name'], '']], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 11.5, 'symbol-spacing': 460, 'text-padding': 16, 'text-allow-overlap': false, 'text-keep-upright': true, 'text-max-angle': 25 }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.7 } },
      { id: 'road-label-minor', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 17, filter: ['all', ['==', ['get', 'class'], 'minor'], ['!=', ['get', 'name'], '']], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 11, 'symbol-spacing': 420, 'text-padding': 16, 'text-allow-overlap': false, 'text-keep-upright': true, 'text-max-angle': 25 }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.6 } },
      { id: 'poi-label', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 15.5, filter: ['all', ['==', ['get', 'rank'], 1], ['!=', ['get', 'cat'], 'place']], layout: { 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-padding': 18, 'text-allow-overlap': false, 'symbol-sort-key': 10 }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.6 } },
      { id: 'poi-label-2', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 17, filter: ['all', ['==', ['get', 'rank'], 2], ['!=', ['get', 'cat'], 'place']], layout: { 'text-field': ['get', 'name'], 'text-size': 11, 'text-padding': 18, 'text-allow-overlap': false, 'symbol-sort-key': 11 }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.6 } },
      { id: 'shop-label', type: 'symbol', source: 'merged', 'source-layer': 'shop', minzoom: 18, filter: ['<=', ['get', 'rank'], 2], layout: { 'text-field': ['get', 'name'], 'text-size': 10.5, 'text-padding': 16, 'text-allow-overlap': false }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.5 } }
    ]
  };
}

// ── 工具與狀態 ──
const protocol = new pmtiles.Protocol();
maplibregl.addProtocol('pmtiles', protocol.tile);

let night = false, is3d = true, walking = false, ghostMode = false;
let coolMode = 'normal', routePicking = false, routePts = [];
let measureActive = false, measurePts = [];
let selectedBrand = 'all', currentModalCase = null, activeNav = null, nearbyStore = null;
let backpack = { money: 200, tokens: 0, items: [] };
let player = null, playerPos = [121.5170, 25.0468], keys = {}, joyVec = [0, 0];
let toastTimer = null;

const extraVis = { rail: true, bike: false, youbike: false, busStops: false, parking: false, toilet: false };

function fc(features) { return { type: 'FeatureCollection', features }; }
function pt(lon, lat, props) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: props }; }
function escapeHtml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function haversine(a, b) {
  const R = 6371000, dLa = (b[1] - a[1]) * Math.PI / 180, dLo = (b[0] - a[0]) * Math.PI / 180;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * Math.PI / 180) * Math.cos(b[1] * Math.PI / 180) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function fmtDist(m) { return m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`; }
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

// ── GeoJSON 資料 ──
const caseData = fc(CASES.filter(c => c.lat && c.lon).map(c => pt(c.lon, c.lat, { id: c.id, title: c.title, loc: c.location || c.district || '' })));
function buildStoreData() {
  const list = selectedBrand === 'all' ? STORES : STORES.filter(s => s.brand === selectedBrand);
  return fc(list.filter(s => s.lat && s.lon).map(s => pt(s.lon, s.lat, { id: s.id || s.name, name: s.name, brand: s.brand || 'other', addr: s.addr || '' })));
}
const allMrtStations = MRT.flatMap(line => {
  const groups = Array.isArray(line.branches) && line.branches.length ? line.branches.map(b => b.stations || []) : [line.stations || []];
  return groups.flatMap(sts => sts.map(s => ({ ...s, color: line.color || '#5f6368' })));
});
const stationData = fc(allMrtStations.filter(s => s.lat && s.lon).map(s => pt(s.lon, s.lat, { name: s.name, code: s.code || '', color: s.color })));
const lineData = fc(MRT.flatMap(line => {
  const groups = Array.isArray(line.branches) && line.branches.length ? line.branches.map(b => b.stations || []) : [line.stations || []];
  return groups.filter(sts => sts.length >= 2).map(sts => ({
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: sts.filter(s => s.lat && s.lon).map(s => [s.lon, s.lat]) },
    properties: { color: line.color || '#5f6368' }
  }));
}));

let routeData = fc([]), routeAltData = fc([]), routePtsData = fc([]), navData = fc([]), measureData = fc([]);

// ── 初始化 MapLibre ──
const map = new maplibregl.Map({
  container: 'map',
  style: styleFor(DAY),
  ...HOME,
  maxZoom: 19.5,
  minZoom: 9.5,
  attributionControl: false,
  localIdeographFontFamily: 'PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif'
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');
map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: false }), 'bottom-right');

function addGameLayers() {
  const add = (id, src) => { if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: src }); };
  add('cases', caseData);
  add('stores', buildStoreData());
  add('stations', stationData);
  add('mrt-lines', lineData);
  add('shade-route', routeData);
  add('shade-route-alt', routeAltData);
  add('route-pts', routePtsData);
  add('nav-route', navData);
  add('measure-src', measureData);

  const L = (o) => { if (!map.getLayer(o.id)) map.addLayer(o); };
  L({ id: 'mrt-line', type: 'line', source: 'mrt-lines', maxzoom: 17.5, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.4, 15, 2.6], 'line-opacity': 0.6 } });
  L({ id: 'station-dot', type: 'circle', source: 'stations', minzoom: 12.5, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.5, 3, 16, 5.5], 'circle-color': '#fff', 'circle-stroke-color': ['get', 'color'], 'circle-stroke-width': 2 } });
  L({ id: 'station-label', type: 'symbol', source: 'stations', minzoom: 14, layout: { 'text-field': ['concat', ['get', 'code'], ' ', ['get', 'name']], 'text-size': 11, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-padding': 12, 'text-allow-overlap': false }, paint: { 'text-color': night ? '#e8eaed' : '#202124', 'text-halo-color': night ? '#171a21' : '#fff', 'text-halo-width': 1.8 } });
  L({ id: 'store-dot', type: 'circle', source: 'stores', minzoom: 14.5, layout: { visibility: 'none' }, paint: { 'circle-radius': 4.5, 'circle-color': '#188038', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.4 } });
  L({ id: 'nav-line', type: 'line', source: 'nav-route', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1a73e8', 'line-width': 4, 'line-dasharray': [2, 1.8], 'line-opacity': 0.9 } });
  L({ id: 'nav-pt', type: 'circle', source: 'nav-route', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 7, 'circle-color': '#1a73e8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
  L({ id: 'measure-line', type: 'line', source: 'measure-src', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': '#e8710a', 'line-width': 3.5, 'line-dasharray': [2, 1.5] } });
  L({ id: 'measure-pt', type: 'circle', source: 'measure-src', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 5.5, 'circle-color': '#fff', 'circle-stroke-color': '#e8710a', 'circle-stroke-width': 2 } });
  L({ id: 'measure-lbl', type: 'symbol', source: 'measure-src', filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': ['get', 'label'], 'text-size': 11, 'text-offset': [0, -1.1], 'text-anchor': 'bottom', 'text-allow-overlap': true }, paint: { 'text-color': '#b05a00', 'text-halo-color': '#fff', 'text-halo-width': 1.8 } });
  L({ id: 'route-alt-line', type: 'line', source: 'shade-route-alt', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#188038', 'line-width': 4, 'line-opacity': 0.85, 'line-dasharray': [1.6, 1.2] } });
  L({ id: 'route-line-casing', type: 'line', source: 'shade-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.9 } });
  L({ id: 'route-line', type: 'line', source: 'shade-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#e8710a', 'line-width': 4.5, 'line-opacity': 0.95 } });
  L({ id: 'route-pt', type: 'circle', source: 'route-pts', paint: { 'circle-radius': 8, 'circle-color': ['match', ['get', 'k'], 'start', '#188038', '#d93025'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } });
  L({ id: 'route-pt-label', type: 'symbol', source: 'route-pts', layout: { 'text-field': ['get', 'label'], 'text-size': 10, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
  L({ id: 'case-pin', type: 'circle', source: 'cases', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 5, 16, 8], 'circle-color': '#d93025', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
  L({ id: 'case-label', type: 'symbol', source: 'cases', minzoom: 13.5, layout: { 'text-field': ['get', 'id'], 'text-size': 10.5, 'text-offset': [0, 1.15], 'text-anchor': 'top', 'text-padding': 12, 'text-allow-overlap': false }, paint: { 'text-color': '#a50e0e', 'text-halo-color': '#fff', 'text-halo-width': 1.7 } });

  applyToggles();
}

function setVis(ids, on) {
  for (const id of ids) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
}
function pressed(id) { return document.getElementById(id).getAttribute('aria-pressed') === 'true'; }

function applyToggles() {
  setVis(['case-pin', 'case-label'], pressed('chipCases'));
  setVis(['store-dot'], pressed('chipStores'));
  setVis(['mrt-line', 'station-dot', 'station-label'], pressed('chipTransit'));
  setVis(['poi-label', 'poi-label-2', 'shop-label'], pressed('chipPoi'));
  setVis(['building-3d'], is3d);
  setVis(['lamp', 'lamp-glow'], night);
  setVis(['building-shadow-low', 'building-shadow-mid', 'building-shadow-high', 'tree-shadow'], coolMode === 'shade');
  setVis(['arcade-l', 'arcade-r'], coolMode === 'rain');
  setVis(['bright-road'], coolMode === 'night');
  setVis(['rail', 'rail-casing'], extraVis.rail);
  setVis(['bike'], extraVis.bike);
  setVis(['youbike-dot'], extraVis.youbike);
  setVis(['bus-stop-dot'], extraVis.busStops);
  setVis(['parking-dot'], extraVis.parking);
  setVis(['toilet-label'], extraVis.toilet);
}

// ── 資訊卡、50 案件卷宗、商店與背包 ──
function showInfo(title, body, actionsHtml = '') {
  document.getElementById('infoTitle').textContent = title;
  document.getElementById('infoBody').textContent = body;
  document.getElementById('infoActions').innerHTML = actionsHtml;
  document.getElementById('info').style.display = 'block';
}
document.getElementById('infoClose').onclick = () => { document.getElementById('info').style.display = 'none'; };

function openCaseModal(caseId) {
  const c = CASES.find(x => x.id === caseId);
  if (!c) return;
  currentModalCase = c;
  document.getElementById('caseModalBadge').textContent = c.id;
  document.getElementById('caseModalTitle').textContent = c.title || c.id;
  document.getElementById('caseModalSub').textContent = `${c.district || ''} ｜ ${c.difficulty || ''}`;
  document.getElementById('caseModalBody').innerHTML = `
    <p><strong>案發地點：</strong>${escapeHtml(c.location || c.district || '雙北都會區')}</p>
    <p><strong>案件摘要：</strong>${escapeHtml(c.summary || c.description || c.cause || '請前往現場勘查蒐證。')}</p>
    ${c.sciencePrinciple ? `<p><strong>科學原理：</strong>${escapeHtml(c.sciencePrinciple)}</p>` : ''}
  `;
  document.getElementById('caseModal').hidden = false;
}
window.openCaseModal = openCaseModal;

function loadBackpack() {
  const cfg = (typeof WALLET_CONFIG !== 'undefined' && WALLET_CONFIG) ? WALLET_CONFIG : { startingMoney: 200, startingTokens: 0 };
  backpack = { money: cfg.startingMoney ?? 200, tokens: cfg.startingTokens ?? 0, items: [] };
  try {
    const raw = localStorage.getItem(BACKPACK_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p.money === 'number') backpack = { money: p.money, tokens: p.tokens || 0, items: Array.isArray(p.items) ? p.items : [] };
    }
  } catch (_) {}
  updateWalletUI();
}
function saveBackpack() {
  try { localStorage.setItem(BACKPACK_KEY, JSON.stringify(backpack)); } catch (_) {}
  updateWalletUI();
}
function updateWalletUI() {
  const el = document.getElementById('walletMini');
  if (el) el.textContent = `$${backpack.money}`;
}

function getStoreItems(store) {
  const b = (store && store.brand) || 'other';
  if (b === 'seven' || b === 'familymart') return [
    { id: 'cvs_water', name: '礦泉水', price: 25, desc: '補充步行體力（HP +15）', effect: '已飲用礦泉水，步行體力恢復 +15！' },
    { id: 'cvs_coffee', name: '現煮美式咖啡', price: 55, desc: '提神醒腦（專注度提升）', effect: '已飲用美式咖啡，調查專注度提升！' },
    { id: 'cvs_ph', name: '化學廣用試紙組', price: 45, desc: '檢測飲品酸鹼值（108課綱）', effect: '廣用試紙已就緒，可進行現場酸鹼鑑識！' },
    { id: 'cvs_loupe', name: '便攜鑑識放大鏡', price: 120, desc: '觀察細微指紋與纖維', effect: '放大鏡已啟用！' }
  ];
  if (b === 'starbucks' || b === 'coco') return [
    { id: 'cafe_latte', name: '手沖單品拿鐵', price: 95, desc: '精品咖啡補給（HP +25）', effect: '已享用拿鐵，體力恢復 +25！' },
    { id: 'cafe_filter', name: '層析濾紙展開包', price: 60, desc: '毛細現象色素分離試材', effect: '層析濾紙組已備妥！' },
    { id: 'cafe_thermo', name: '電子探針溫度計', price: 180, desc: '量測飲品與環境溫度', effect: '探針溫度計已校準就緒！' }
  ];
  if (b === 'watsons' || b === 'cosmed') return [
    { id: 'pharm_swab', name: '無菌採證棉棒組', price: 35, desc: '採集現場微量檢體', effect: '採證棉棒組已準備完畢！' },
    { id: 'pharm_gloves', name: '無粉鑑識手套', price: 50, desc: '保護現場不破壞指紋', effect: '已戴上鑑識手套！' },
    { id: 'pharm_uv', name: '365nm 紫外線手電筒', price: 280, desc: '檢驗防偽螢光與隱形油墨', effect: '365nm 紫光燈已開啟！' }
  ];
  return [
    { id: 'mkt_tea', name: '在地古早味青草茶', price: 40, desc: '降火消暑（HP +20）', effect: '已飲用青草茶，體力恢復 +20！' },
    { id: 'mkt_tape', name: '雷射測距儀', price: 450, desc: '精準量測現場幾何距離', effect: '雷射測距儀已開機就緒！' },
    { id: 'mkt_cam', name: '高畫質鑑識數位相機', price: 1200, desc: '記錄案發現場高解析證據', effect: '鑑識數位相機已就緒！' }
  ];
}

function openShop(storeId) {
  const s = STORES.find(x => (x.id || x.name) === storeId) || nearbyStore;
  if (!s) return;
  document.getElementById('shopTitle').textContent = s.name;
  document.getElementById('shopSub').textContent = `餘額：$${backpack.money}（與正檔共用錢包）`;
  document.getElementById('shopBody').innerHTML = getStoreItems(s).map(it => `
    <div class="shop-row">
      <div><strong>${escapeHtml(it.name)}</strong><small>${escapeHtml(it.desc)}</small></div>
      <button type="button" class="chip active-chip" onclick="window.__buyItem('${escapeHtml(it.id)}','${escapeHtml(it.name)}',${it.price},'${escapeHtml(it.effect)}')">$${it.price} 購買</button>
    </div>
  `).join('');
  document.getElementById('shopModal').hidden = false;
}
window.openShop = openShop;

window.__buyItem = (id, name, price, effect) => {
  if (backpack.money < price) { showToast('餘額不足'); return; }
  backpack.money -= price;
  backpack.items.push({ id, name, effect, boughtAt: Date.now() });
  saveBackpack();
  document.getElementById('shopSub').textContent = `餘額：$${backpack.money}（與正檔共用錢包）`;
  showToast(`已購買【${name}】（餘額 $${backpack.money}）`);
};

function openBag() {
  document.getElementById('bagSub').textContent = `餘額：$${backpack.money}（與正檔共用錢包）`;
  document.getElementById('bagBody').innerHTML = backpack.items.length
    ? backpack.items.map((it, idx) => `
      <div class="shop-row">
        <span>${escapeHtml(it.name)}</span>
        <button type="button" class="chip active-chip" onclick="window.__useItem(${idx})">使用</button>
      </div>
    `).join('')
    : '<p style="color:#5f6368">背包目前沒有道具，切換「步行遊戲」走近門市即可採購。</p>';
  document.getElementById('bagModal').hidden = false;
}
window.__useItem = (idx) => {
  const it = backpack.items[idx];
  if (!it) return;
  const msg = it.effect || `已使用【${it.name}】！`;
  backpack.items.splice(idx, 1);
  saveBackpack();
  openBag();
  showToast(msg);
};

// ── 導航線（遊戲模式絕不瞬移） ──
function setNav(name, lon, lat) {
  activeNav = { name, lon, lat };
  updateNav();
  showToast(`已設定導航目標：${name}（請步行前往，不瞬移）`);
}
window.setNav = setNav;
function clearNav() {
  activeNav = null;
  navData = fc([]);
  if (map.getSource('nav-route')) map.getSource('nav-route').setData(navData);
  document.getElementById('navBar').hidden = true;
}
function updateNav() {
  if (!activeNav) return;
  const from = walking ? playerPos : [map.getCenter().lng, map.getCenter().lat];
  const to = [activeNav.lon, activeNav.lat];
  const d = haversine(from, to);
  navData = fc([
    { type: 'Feature', geometry: { type: 'LineString', coordinates: [from, to] }, properties: {} },
    pt(to[0], to[1], {})
  ]);
  if (map.getSource('nav-route')) map.getSource('nav-route').setData(navData);
  document.getElementById('navBar').hidden = false;
  document.getElementById('navText').textContent = `導航：${activeNav.name}（${fmtDist(d)}）`;
  if (walking && d < 35) { showToast(`已抵達【${activeNav.name}】！`); clearNav(); }
}

// ── 晴天找蔭 / 雨天騎樓 / 夜間亮路（v24 Cool Map 核心） ──
const LEGENDS = {
  shade: '<span class="sw" style="background:rgba(43,58,74,.45)"></span>建築影（依日期時間推估）' +
         '<span class="dot" style="background:rgba(51,80,60,.55)"></span>樹影<br>' +
         '影子長度依建築高度分三級近似，實際會受雲、周邊建築影響，是估計不是實測。',
  rain: '<span class="ln" style="background:#1f8a7a"></span>騎樓推估走廊（沿主要／次要道路兩側）<br>' +
        '騎樓資料推估、避積水未接官方資料：不是每段都有騎樓，積水路段請現場確認。',
  night: '<span class="dot" style="background:#fdd663"></span>路燈與光暈（OpenStreetMap 路燈點位）' +
         '<span class="ln" style="background:rgba(253,214,99,.7)"></span>主要道路較亮路線提示（推估）<br>' +
         '路燈點位可能不完整（OSM 資料稀疏），實際亮度請現場確認。'
};

function compass(deg) { return ['北', '東北', '東', '東南', '南', '西南', '西', '西北'][Math.round(((deg % 360) + 360) % 360 / 45) % 8]; }
function sunPos(dateStr, hour) {
  const d = dateStr ? new Date(dateStr + 'T12:00:00') : new Date();
  const start = new Date(d.getFullYear(), 0, 0);
  const doy = Math.floor((d - start) / 86400000);
  const decl = -23.44 * Math.cos(2 * Math.PI * (doy + 10) / 365) * Math.PI / 180;
  const phi = 25.03 * Math.PI / 180, H = 15 * (hour - 12) * Math.PI / 180;
  const alt = Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H));
  let az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) * 180 / Math.PI + 180;
  az = ((az % 360) + 360) % 360;
  return { altDeg: alt * 180 / Math.PI, azDeg: az };
}
function fmtHour(h) { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }

function updateSun() {
  const hour = parseFloat(document.getElementById('hour').value);
  const dateStr = document.getElementById('datePick').value;
  document.getElementById('timeLabel').textContent = fmtHour(hour);
  const sun = sunPos(dateStr, hour);
  const shadowBearing = (sun.azDeg + 180) % 360;
  const info = document.getElementById('sunInfo');
  if (coolMode === 'shade') {
    info.textContent = sun.altDeg <= 1
      ? `${fmtHour(hour)} 太陽還很低（高度約 ${sun.altDeg.toFixed(0)}°），影子很長、估計誤差大。`
      : `${fmtHour(hour)} 太陽在${compass(sun.azDeg)}方（方位約 ${sun.azDeg.toFixed(0)}°、高度約 ${sun.altDeg.toFixed(0)}°），影子朝${compass(shadowBearing)}。估計值。`;
  } else if (coolMode === 'rain') {
    info.textContent = '雨天先走騎樓推估走廊，再看現場有沒有積水。';
  } else if (coolMode === 'night') {
    info.textContent = '夜間走有路燈的主要道路，通常比較亮。';
  } else {
    info.textContent = '';
  }
  if (!map.getLayer('building-shadow-low')) return;
  const mpp = 156543.03 * Math.cos(25.03 * Math.PI / 180) / Math.pow(2, map.getZoom());
  const factor = sun.altDeg > 1 ? Math.min(3.5, 1 / Math.tan(sun.altDeg * Math.PI / 180)) : 3.5;
  const brg = shadowBearing * Math.PI / 180;
  const setShadow = (id, h) => {
    if (!map.getLayer(id)) return;
    const len = h * factor;
    map.setPaintProperty(id, id === 'tree-shadow' ? 'circle-translate' : 'fill-translate', [Math.sin(brg) * len / mpp, -Math.cos(brg) * len / mpp]);
  };
  setShadow('building-shadow-low', 6);
  setShadow('building-shadow-mid', 18);
  setShadow('building-shadow-high', 40);
  setShadow('tree-shadow', 6);
  const op = sun.altDeg <= 1 ? 0.2 : Math.min(0.4, 0.26 + sun.altDeg / 220);
  for (const id of ['building-shadow-low', 'building-shadow-mid', 'building-shadow-high']) {
    if (map.getLayer(id)) map.setPaintProperty(id, 'fill-opacity', op);
  }
}

function setNight(on) {
  if (night === on) { applyToggles(); return; }
  night = on;
  document.getElementById('btnNight').setAttribute('aria-pressed', String(night));
  document.body.classList.toggle('night', night);
  const c = map.getCenter(), z = map.getZoom(), p = map.getPitch(), b = map.getBearing();
  map.setStyle(styleFor(night ? NIGHT : DAY), { diff: false });
  map.once('style.load', () => {
    map.jumpTo({ center: c, zoom: z, pitch: p, bearing: b });
    addGameLayers();
    updateSun();
  });
}

function setCoolMode(mode) {
  coolMode = mode;
  document.querySelectorAll('.modeChip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  document.getElementById('coolPanel').hidden = (mode === 'normal');
  document.getElementById('legend').innerHTML = LEGENDS[mode] || '';
  document.getElementById('sunRow').style.display = (mode === 'shade') ? 'flex' : 'none';
  setNight(mode === 'night');
  applyToggles();
  updateSun();
}

// ── 路線蔭涼／騎樓／路燈覆蓋估計 ──
function sampleCoverage(pts) {
  const layers = coolMode === 'rain' ? ['arcade-l', 'arcade-r']
    : coolMode === 'night' ? ['lamp-glow']
    : ['building-shadow-low', 'building-shadow-mid', 'building-shadow-high', 'tree-shadow'];
  const avail = layers.filter(id => map.getLayer(id));
  if (!avail.length) return null;
  const bounds = map.getBounds();
  if (!bounds.contains(pts[0]) || !bounds.contains(pts[pts.length - 1])) return 'out_of_view';
  const pad = coolMode === 'shade' ? 2 : 13;
  let total = 0, hit = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], seg = haversine(a, b), n = Math.max(4, Math.round(seg / 12));
    for (let k = 0; k < n; k++) {
      const t = k / n, lon = a[0] + (b[0] - a[0]) * t, lat = a[1] + (b[1] - a[1]) * t;
      const px = map.project([lon, lat]);
      const f = map.queryRenderedFeatures([[px.x - pad, px.y - pad], [px.x + pad, px.y + pad]], { layers: avail });
      total++;
      if (f.length) hit++;
    }
  }
  return total ? hit / total : null;
}

function drawRoute() {
  routePtsData = fc(routePts.map((p, i) => pt(p[0], p[1], { k: i === 0 ? 'start' : 'end', label: i === 0 ? '起' : '終' })));
  routeData = fc(routePts.length === 2 ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: routePts }, properties: {} }] : []);
  if (map.getSource('route-pts')) map.getSource('route-pts').setData(routePtsData);
  if (map.getSource('shade-route')) map.getSource('shade-route').setData(routeData);
}
function setAltRoute(pts) {
  routeAltData = fc(pts ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: pts }, properties: {} }] : []);
  if (map.getSource('shade-route-alt')) map.getSource('shade-route-alt').setData(routeAltData);
}
function computeRoute() {
  const out = document.getElementById('routeResult');
  if (routePts.length < 2) { out.textContent = ''; setAltRoute(null); return; }
  const [a, b] = routePts, dist = haversine(a, b);
  if (dist > 3000) { out.textContent = '起終點距離過遠（超過 3 公里），請放大並選較近兩點再試。'; setAltRoute(null); return; }
  const cov = sampleCoverage([a, b]);
  const name = coolMode === 'rain' ? '騎樓覆蓋估計' : coolMode === 'night' ? '路燈覆蓋估計' : '蔭涼比例估計';
  if (cov === 'out_of_view' || cov === null) { out.textContent = '起終點超出目前畫面或圖層尚未載入，請縮放到涵蓋起終點後再試。'; setAltRoute(null); return; }
  const pct = Math.round(cov * 100);
  let advice = coolMode === 'rain'
    ? (pct >= 50 ? '大半路有騎樓推估，還是要看現場積水。' : '騎樓推估不多，帶傘、避開低窪路段。')
    : coolMode === 'night'
      ? (pct >= 50 ? '大半路在路燈附近，算是亮路。' : '路燈覆蓋不多，建議改走主要道路。')
      : (pct >= 60 ? '蔭涼不錯，照這個方向走曬得少。' : pct >= 30 ? '有些路段會曬，靠建築影子那一側走。' : '很曬，建議換時間或改走騎樓／樹蔭多的路。');
  let altNote = '';
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const dx = (b[0] - a[0]) * 0.22, dy = (b[1] - a[1]) * 0.22;
  let best = null;
  for (const s of [1, -1]) {
    const cand = [a, [mid[0] - dy * s, mid[1] + dx * s], b];
    const c = sampleCoverage(cand);
    if (typeof c === 'number' && (!best || c > best.cov)) best = { pts: cand, cov: c };
  }
  if (best && best.cov > cov + 0.1) {
    setAltRoute(best.pts);
    const altDist = haversine(best.pts[0], best.pts[1]) + haversine(best.pts[1], best.pts[2]);
    altNote = ` 綠色虛線繞一點（約 ${Math.round(altDist)} 公尺）${name}約 ${Math.round(best.cov * 100)}%，多走一點、少曬一點。`;
  } else {
    setAltRoute(null);
  }
  out.textContent = `直線約 ${Math.round(dist)} 公尺，${name}約 ${pct}%。${advice}${altNote}（直線估計，非正式導航）`;
}

// ── 量距離工具 ──
function updateMeasure() {
  let total = 0;
  const feats = [];
  measurePts.forEach((p, i) => {
    if (i > 0) total += haversine(measurePts[i - 1], p);
    feats.push(pt(p[0], p[1], { label: i === 0 ? '起點' : fmtDist(total) }));
  });
  if (measurePts.length >= 2) feats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: measurePts }, properties: {} });
  measureData = fc(feats);
  if (map.getSource('measure-src')) map.getSource('measure-src').setData(measureData);
  document.getElementById('measureText').textContent = measurePts.length
    ? `量距離：${measurePts.length} 點・總距離 ${fmtDist(total)}`
    : '量距離：點擊地圖新增量測點（0 m）';
}

// ── 搜尋索引（案件／門市／捷運／台鐵高鐵／41 特區） ──
const INDEX = [
  ...CASES.map(c => ({ kind: 'case', id: c.id, name: `${c.id} ${c.title}`, sub: `案件・${c.district || ''}`, lon: c.lon, lat: c.lat, body: c.location || '' })),
  ...STORES.map(s => ({ kind: 'store', id: s.id || s.name, name: s.name, sub: `門市・${s.addr || ''}`, lon: s.lon, lat: s.lat, body: s.addr || '' })),
  ...allMrtStations.map(s => ({ kind: 'station', id: s.code || s.name, name: `${s.code || ''} ${s.name}`.trim(), sub: '台北捷運站', lon: s.lon, lat: s.lat, body: '台北捷運站' })),
  ...(TRA && Array.isArray(TRA.stations) ? TRA.stations.map(s => ({ kind: 'station', id: s.id || s.name, name: s.name, sub: '臺鐵車站', lon: s.lon, lat: s.lat, body: '臺鐵車站' })) : []),
  ...(THSR && Array.isArray(THSR.stations) ? THSR.stations.map(s => ({ kind: 'station', id: s.id || s.name, name: s.name, sub: '高鐵車站', lon: s.lon, lat: s.lat, body: '高鐵車站' })) : []),
  ...SECTORS.map(s => ({ kind: 'sector', id: s.id, name: s.name, sub: '特區', lon: s.lon, lat: s.lat, body: s.desc || '' }))
].filter(x => x.lat && x.lon);

// ── 步行模式（一步一步走、建築擋路、絕不瞬移、支援中文輸入法 e.code） ──
const playerEl = document.createElement('div');
playerEl.style.cssText = 'width:18px;height:18px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)';

function checkNearbyStore() {
  const banner = document.getElementById('nearbyBanner');
  if (!walking) { banner.hidden = true; return; }
  let best = null, minD = 45;
  for (const s of STORES) {
    if (!s.lat || !s.lon || s.brand === 'transport' || s.brand === 'landmark') continue;
    const d = haversine(playerPos, [s.lon, s.lat]);
    if (d < minD) { minD = d; best = s; }
  }
  nearbyStore = best;
  if (best) {
    document.getElementById('nearbyText').textContent = `${best.name}（約 ${Math.round(minD)} m）`;
    banner.hidden = false;
  } else {
    banner.hidden = true;
  }
}

function normKey(e) {
  return ({
    KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyQ: 'q', KeyE: 'e', KeyG: 'g',
    ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright'
  })[e.code] || (e.key ? e.key.toLowerCase() : '');
}

let lastT = performance.now();
function tick(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  if (walking && player) {
    let dx = joyVec[0], dy = joyVec[1];
    if (keys.a || keys.arrowleft) dx -= 1;
    if (keys.d || keys.arrowright) dx += 1;
    if (keys.w || keys.arrowup) dy -= 1;
    if (keys.s || keys.arrowdown) dy += 1;
    if (keys.q) map.setBearing(map.getBearing() - 65 * dt);
    if (keys.e) map.setBearing(map.getBearing() + 65 * dt);
    const m = Math.hypot(dx, dy);
    if (m > 0.05) {
      const speed = (ghostMode ? 85 : 28) * dt;
      const brg = map.getBearing() * Math.PI / 180;
      const vx = (dx * Math.cos(brg) - dy * Math.sin(brg)) / m;
      const vy = (dx * Math.sin(brg) + dy * Math.cos(brg)) / m;
      const candX = [playerPos[0] + vx * speed / 100000, playerPos[1]];
      const candY = [playerPos[0], playerPos[1] - vy * speed / 111000];
      const next = [candX[0], candY[1]];
      const hits = (p) => {
        if (ghostMode || !map.getLayer('building-hit')) return false;
        const px = map.project(p);
        return map.queryRenderedFeatures([[px.x - 4, px.y - 4], [px.x + 4, px.y + 4]], { layers: ['building-hit'] }).length > 0;
      };
      let moved = null;
      if (!hits(next)) moved = next;
      else if (!hits(candX)) moved = candX;
      else if (!hits(candY)) moved = candY;
      if (moved) {
        playerPos = moved;
        player.setLngLat(playerPos);
        map.setCenter(playerPos);
        updateNav();
        checkNearbyStore();
      }
    }
  }
  requestAnimationFrame(tick);
}

// ── 事件綁定 ──
function bindUI() {
  loadBackpack();
  const d = new Date();
  document.getElementById('datePick').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  for (const id of ['chipCases', 'chipStores', 'chipTransit', 'chipPoi']) {
    document.getElementById(id).onclick = e => {
      const b = e.currentTarget;
      const next = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(next));
      if (id === 'chipStores') document.getElementById('storeBrandRow').hidden = !next;
      applyToggles();
    };
  }
  document.getElementById('chipMore').onclick = e => {
    const b = e.currentTarget;
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    document.getElementById('morePanel').hidden = !on;
  };
  document.querySelectorAll('.extraChip').forEach(b => {
    b.onclick = () => {
      const k = b.dataset.extra;
      extraVis[k] = !extraVis[k];
      b.setAttribute('aria-pressed', String(extraVis[k]));
      applyToggles();
    };
  });
  document.querySelectorAll('.modeChip').forEach(b => { b.onclick = () => setCoolMode(b.dataset.mode); });
  document.getElementById('hour').addEventListener('input', updateSun);
  document.getElementById('datePick').addEventListener('change', updateSun);

  document.getElementById('btn3d').onclick = e => {
    is3d = !is3d;
    e.currentTarget.setAttribute('aria-pressed', String(is3d));
    map.easeTo({ pitch: is3d ? 45 : 0, duration: 500 });
    applyToggles();
  };
  document.getElementById('btnNight').onclick = () => {
    const on = !night;
    if (on && coolMode !== 'night') setCoolMode('night');
    else if (!on && coolMode === 'night') setCoolMode('normal');
    else setNight(on);
  };
  document.getElementById('btnHome').onclick = () => {
    if (walking) { setNav('台北車站', HOME.center[0], HOME.center[1]); return; }
    map.flyTo({ ...HOME, duration: 800 });
  };
  document.getElementById('btnBag').onclick = openBag;
  document.getElementById('btnEnterNearby').onclick = () => openShop();
  document.getElementById('btnClearNav').onclick = clearNav;

  // 步行遊戲模式
  document.getElementById('btnWalk').onclick = e => {
    walking = !walking;
    e.currentTarget.setAttribute('aria-pressed', String(walking));
    document.getElementById('walkHud').style.display = walking ? 'block' : 'none';
    document.getElementById('joy').style.display = walking ? 'block' : 'none';
    if (walking) {
      playerPos = [map.getCenter().lng, map.getCenter().lat];
      if (!player) player = new maplibregl.Marker({ element: playerEl }).setLngLat(playerPos).addTo(map);
      player.setLngLat(playerPos);
      map.easeTo({ zoom: Math.max(map.getZoom(), 17.2), pitch: 50, duration: 550 });
      checkNearbyStore();
    } else {
      document.getElementById('nearbyBanner').hidden = true;
    }
  };

  // 幽靈穿牆(G)
  const toggleGhost = () => {
    ghostMode = !ghostMode;
    document.getElementById('btnGhost').setAttribute('aria-pressed', String(ghostMode));
    playerEl.style.background = ghostMode ? '#9333ea' : '#1a73e8';
    showToast(ghostMode ? '幽靈穿牆模式 ON（按 G 關閉）' : '已切回實體步行（建築擋路）');
  };
  document.getElementById('btnGhost').onclick = toggleGhost;

  // 路線估計
  document.getElementById('btnRoute').onclick = e => {
    routePicking = !routePicking;
    routePts = [];
    e.currentTarget.setAttribute('aria-pressed', String(routePicking));
    e.currentTarget.textContent = routePicking ? '點地圖選起點…' : '路線估計：點起點、終點';
    drawRoute();
    computeRoute();
  };
  document.getElementById('btnClearRoute').onclick = () => {
    routePicking = false;
    routePts = [];
    const b = document.getElementById('btnRoute');
    b.setAttribute('aria-pressed', 'false');
    b.textContent = '路線估計：點起點、終點';
    drawRoute();
    computeRoute();
  };

  // 量距離工具
  const setMeasure = (on) => {
    measureActive = on;
    document.getElementById('btnMeasure').setAttribute('aria-pressed', String(on));
    document.getElementById('measureBar').hidden = !on;
    map.getCanvas().style.cursor = on ? 'crosshair' : '';
    if (!on) { measurePts = []; updateMeasure(); }
  };
  document.getElementById('btnMeasure').onclick = () => setMeasure(!measureActive);
  document.getElementById('btnMeasureUndo').onclick = () => { measurePts.pop(); updateMeasure(); };
  document.getElementById('btnMeasureClear').onclick = () => { measurePts = []; updateMeasure(); };
  document.getElementById('btnMeasureDone').onclick = () => setMeasure(false);

  // 搜尋框
  const q = document.getElementById('q'), results = document.getElementById('results');
  q.addEventListener('input', () => {
    const v = q.value.trim().toLowerCase();
    results.innerHTML = '';
    if (!v) return;
    INDEX.filter(x => x.name.toLowerCase().includes(v) || x.sub.toLowerCase().includes(v)).slice(0, 12).forEach(x => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'result';
      b.textContent = x.name;
      const sm = document.createElement('small');
      sm.textContent = x.sub;
      b.appendChild(sm);
      b.onclick = () => {
        results.innerHTML = '';
        q.value = x.name;
        if (walking) {
          setNav(x.name, x.lon, x.lat);
        } else {
          map.flyTo({ center: [x.lon, x.lat], zoom: x.kind === 'sector' ? 14.5 : 16.5, pitch: is3d ? 45 : 0, duration: 850 });
        }
        if (x.kind === 'case') openCaseModal(x.id);
        else showInfo(x.name, x.body, `<button type="button" class="chip active-chip" onclick="window.setNav('${escapeHtml(x.name)}',${x.lon},${x.lat})">設為導航</button>`);
      };
      results.appendChild(b);
    });
  });

  // 41 特區、50 案件、門市品牌下拉選單
  const secSel = document.getElementById('sectorJumpSelect');
  SECTORS.forEach(s => { const o = document.createElement('option'); o.value = s.id; o.textContent = `${s.id} ${s.name}`; secSel.appendChild(o); });
  secSel.onchange = () => {
    const s = SECTORS.find(x => x.id === secSel.value);
    secSel.value = '';
    if (!s) return;
    if (walking) setNav(s.name, s.lon, s.lat);
    else map.flyTo({ center: [s.lon, s.lat], zoom: 14.8, pitch: is3d ? 45 : 0, duration: 800 });
  };
  const caseSel = document.getElementById('caseJumpSelect');
  CASES.forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = `${c.id} ${c.title}`; caseSel.appendChild(o); });
  caseSel.onchange = () => { const id = caseSel.value; caseSel.value = ''; if (id) openCaseModal(id); };

  const brandSel = document.getElementById('storeBrandSelect');
  const counts = {};
  STORES.forEach(s => { counts[s.brand || 'other'] = (counts[s.brand || 'other'] || 0) + 1; });
  Object.keys(counts).sort((a, b) => counts[b] - counts[a]).forEach(b => {
    const o = document.createElement('option'); o.value = b; o.textContent = `${BRAND_LABELS[b] || b} (${counts[b]})`; brandSel.appendChild(o);
  });
  brandSel.onchange = () => {
    selectedBrand = brandSel.value;
    if (map.getSource('stores')) map.getSource('stores').setData(buildStoreData());
  };

  // 彈窗按鈕
  const closeModals = () => {
    document.getElementById('caseModal').hidden = true;
    document.getElementById('bagModal').hidden = true;
    document.getElementById('shopModal').hidden = true;
  };
  ['btnCloseCaseModal', 'btnCaseCloseFoot', 'btnCloseBagModal', 'btnCloseShopModal'].forEach(id => { document.getElementById(id).onclick = closeModals; });
  document.getElementById('btnCaseNav').onclick = () => {
    if (!currentModalCase) return;
    setNav(`${currentModalCase.id} ${currentModalCase.title}`, currentModalCase.lon, currentModalCase.lat);
    closeModals();
  };
  document.getElementById('btnCaseFocus').onclick = () => {
    if (!currentModalCase) return;
    if (walking) setNav(`${currentModalCase.id} ${currentModalCase.title}`, currentModalCase.lon, currentModalCase.lat);
    else map.flyTo({ center: [currentModalCase.lon, currentModalCase.lat], zoom: 16.5, pitch: is3d ? 45 : 0, duration: 800 });
    closeModals();
  };

  // 鍵盤與搖桿
  addEventListener('keydown', e => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'Escape') { closeModals(); document.getElementById('info').style.display = 'none'; return; }
    const k = normKey(e);
    if (k === 'g') { e.preventDefault(); toggleGhost(); return; }
    keys[k] = true;
  });
  addEventListener('keyup', e => { keys[normKey(e)] = false; if (e.key) keys[e.key.toLowerCase()] = false; });

  const joy = document.getElementById('joy'), knob = document.getElementById('joyKnob');
  let joyId = null;
  const moveJoy = (e) => {
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const maxR = r.width * 0.34, m = Math.hypot(dx, dy);
    if (m > maxR) { dx *= maxR / m; dy *= maxR / m; }
    knob.style.left = `${(r.width - knob.offsetWidth) / 2 + dx}px`;
    knob.style.top = `${(r.height - knob.offsetHeight) / 2 + dy}px`;
    joyVec = [dx / maxR, dy / maxR];
  };
  const endJoy = () => { joyId = null; joyVec = [0, 0]; knob.style.left = ''; knob.style.top = ''; };
  joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(joyId); moveJoy(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
  joy.addEventListener('pointerup', endJoy);
  joy.addEventListener('pointercancel', endJoy);
}

// ── 地圖互動事件（防 GitHub Pages ETag 舊快取白屏：確認圖磚真的畫出來才關載入提示，異常自動換網址重抓一次） ──
let tilesBootReady = false;
let retriedPmtiles = false;
function checkTilesReady() {
  if (tilesBootReady) return;
  try {
    const hasB = map.getLayer('building-3d') && map.queryRenderedFeatures({ layers: ['building-3d'] }).length > 0;
    const hasR = map.getLayer('road') && map.queryRenderedFeatures({ layers: ['road'] }).length > 0;
    if (hasB || hasR) {
      tilesBootReady = true;
      document.getElementById('loading').style.display = 'none';
    }
  } catch (_) {}
}

function retryPmtilesWithFreshCache() {
  if (retriedPmtiles) return;
  retriedPmtiles = true;
  pmtilesBustSuffix = PMTILES_VER + '-' + Date.now();
  const el = document.getElementById('loading');
  el.style.display = 'block';
  el.textContent = '圖磚快取更新中，正在自動重抓…';
  const c = map.getCenter(), z = map.getZoom(), p = map.getPitch(), b = map.getBearing();
  map.setStyle(styleFor(night ? NIGHT : DAY), { diff: false });
  map.once('style.load', () => {
    map.jumpTo({ center: c, zoom: z, pitch: p, bearing: b });
    addGameLayers();
    updateSun();
  });
}

map.on('load', () => {
  addGameLayers();
  checkTilesReady();
  const mode = QP.get('mode');
  if (QP.get('hour')) document.getElementById('hour').value = QP.get('hour');
  if (QP.get('date')) document.getElementById('datePick').value = QP.get('date');
  if (['shade', 'rain', 'night'].includes(mode)) setCoolMode(mode);
  if (QP.get('night') === '1' && coolMode !== 'night') document.getElementById('btnNight').click();
  if (QP.get('stores') === '1') document.getElementById('chipStores').click();
  if (QP.get('walk') === '1') document.getElementById('btnWalk').click();
  const r = QP.get('route');
  if (r) {
    const n = r.split(',').map(Number);
    if (n.length === 4 && n.every(Number.isFinite)) {
      routePts = [[n[0], n[1]], [n[2], n[3]]];
      drawRoute();
      map.once('idle', computeRoute);
    }
  }
  setTimeout(() => { if (!tilesBootReady) retryPmtilesWithFreshCache(); }, 6500);
});

map.on('idle', checkTilesReady);
map.on('sourcedata', e => { if (e && e.sourceId === 'merged' && e.isSourceLoaded) checkTilesReady(); });

map.on('error', e => {
  const msg = (e && e.error && e.error.message) ? e.error.message : '';
  if (/etag|mismatch|416|Failed to fetch|pmtiles/i.test(msg)) {
    retryPmtilesWithFreshCache();
  }
});

map.on('zoomend', updateSun);

map.on('click', 'case-pin', e => {
  if (routePicking || measureActive) return;
  const p = e.features[0].properties;
  const [lon, lat] = e.features[0].geometry.coordinates;
  showInfo(`${p.id} ${p.title}`, p.loc, `
    <button type="button" class="chip active-chip" onclick="window.openCaseModal('${escapeHtml(p.id)}')">查看完整卷宗</button>
    <button type="button" class="chip" onclick="window.setNav('${escapeHtml(p.id + ' ' + p.title)}',${lon},${lat})">設為導航</button>
  `);
});
map.on('click', 'store-dot', e => {
  if (routePicking || measureActive) return;
  const p = e.features[0].properties;
  const [lon, lat] = e.features[0].geometry.coordinates;
  showInfo(p.name, p.addr || '連鎖門市', `
    <button type="button" class="chip active-chip" onclick="window.openShop('${escapeHtml(p.id)}')">查看補給商品</button>
    <button type="button" class="chip" onclick="window.setNav('${escapeHtml(p.name)}',${lon},${lat})">設為導航</button>
  `);
});
map.on('click', 'station-dot', e => {
  if (routePicking || measureActive) return;
  const p = e.features[0].properties;
  const [lon, lat] = e.features[0].geometry.coordinates;
  showInfo(`${p.code} ${p.name}`, '台北捷運站', `<button type="button" class="chip" onclick="window.setNav('${escapeHtml(p.name)}',${lon},${lat})">設為導航</button>`);
});
for (const id of ['case-pin', 'store-dot', 'station-dot']) {
  map.on('mouseenter', id, () => { if (!routePicking && !measureActive) map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', id, () => { if (!routePicking && !measureActive) map.getCanvas().style.cursor = ''; });
}

map.on('click', e => {
  if (measureActive) {
    measurePts.push([e.lngLat.lng, e.lngLat.lat]);
    updateMeasure();
    return;
  }
  if (!routePicking) return;
  routePts.push([e.lngLat.lng, e.lngLat.lat]);
  drawRoute();
  const b = document.getElementById('btnRoute');
  if (routePts.length === 1) b.textContent = '再點終點…';
  if (routePts.length >= 2) {
    routePicking = false;
    b.setAttribute('aria-pressed', 'false');
    b.textContent = '路線估計：點起點、終點';
    map.once('idle', computeRoute);
    computeRoute();
  }
});

bindUI();
requestAnimationFrame(tick);
window.__map = map;
