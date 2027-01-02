/* ==========================================================================
   雙北專業 3D 地圖（v23/v24 Cool Map 吸血鬼地圖風格＋完整既有功能整合）
   資料：OpenStreetMap (tiles/shuangbei-full.pmtiles)｜顯示：MapLibre GL JS
   ========================================================================== */
'use strict';

const QP = new URLSearchParams(location.search);
const IS_DEV_MODE = QP.get('dev') === '1';
const DEFAULT_BROWSE_ONLY = QP.get('browse') === '1' || QP.get('walk') === '0';
const HOME = {
  center: [parseFloat(QP.get('lon')) || 121.5170, parseFloat(QP.get('lat')) || 25.0468],
  zoom: parseFloat(QP.get('z')) || (DEFAULT_BROWSE_ONLY ? 15.5 : 16.4),
  pitch: QP.get('pitch') !== null ? parseFloat(QP.get('pitch')) : (DEFAULT_BROWSE_ONLY ? 45 : 48),
  bearing: 0
};

const BACKPACK_KEY = 'DETECTIVE_BACKPACK_V1';
const CASES = (typeof ALL_50_CASES !== 'undefined' && Array.isArray(ALL_50_CASES)) ? ALL_50_CASES : [];
const STORES = (typeof REAL_WORLD_STORES !== 'undefined' && Array.isArray(REAL_WORLD_STORES)) ? REAL_WORLD_STORES : [];
const SECTORS = (typeof SHUANGBEI_41_SECTORS !== 'undefined' && Array.isArray(SHUANGBEI_41_SECTORS)) ? SHUANGBEI_41_SECTORS : [];
const MRT = (typeof SHUANGBEI_MRT_NETWORK !== 'undefined' && Array.isArray(SHUANGBEI_MRT_NETWORK)) ? SHUANGBEI_MRT_NETWORK : [];
const BUS_ROUTES = (typeof SHUANGBEI_EBUS_KEY_ROUTES !== 'undefined' && Array.isArray(SHUANGBEI_EBUS_KEY_ROUTES)) ? SHUANGBEI_EBUS_KEY_ROUTES : [];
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
  bg: '#242a36', park: '#264433', water: '#1e4266', boundary: '#6c7688',
  roadCasing: { major: '#7a5c28', secondary: '#485060', minor: '#3d4554' },
  road: { major: '#b38632', secondary: '#596578', minor: '#4b5568' },
  lane: '#cbd5e1', rail: '#8f98a6', bike: '#4e8f5b', tree: '#3b7349',
  label: '#dde3ec', labelMinor: '#b8c2d0', halo: '#1e2430', waterLabel: '#93c5fd',
  building: [
    'match', ['get', 'kind'],
    ['temple', 'church', 'chapel', 'cathedral', 'mosque', 'religious', 'shrine', 'monastery', 'place_of_worship', 'pagoda'], '#7d5244',
    ['commercial', 'office', 'retail', 'hotel', 'supermarket', 'mall', 'department_store'], '#546273',
    ['industrial', 'warehouse', 'factory', 'hangar'], '#505760',
    '#5e5a52'
  ],
  buildingLine: '#7a8394', lamp: '#fef08a'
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

const PMTILES_VER = '20261230-v27';
let pmtilesBustSuffix = PMTILES_VER;
function getTileUrl() {
  return 'pmtiles://' + new URL('tiles/shuangbei-full.pmtiles?v=' + pmtilesBustSuffix, location.href).href;
}

function styleFor(c) {
  return {
    version: 8,
    sources: {
      merged: { type: 'vector', url: getTileUrl(), attribution: '© OpenStreetMap contributors' },
      'terrain-dem': { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 15 }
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
      // 雨天騎樓推估走廊（v29：改為高辨識度青藍虛線與捷運綠線區隔，並嚴格排除高架橋／快速道路／跨河橋梁／隧道）
      {
        id: 'arcade-l', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 13.5,
        filter: [
          'all',
          ['in', ['get', 'class'], ['literal', ['major', 'secondary']]],
          ['!=', ['coalesce', ['get', 'bridge'], 0], 1],
          ['!=', ['coalesce', ['get', 'bridge'], ''], 'yes'],
          ['==', ['index-of', '高架', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '快速', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '高速', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '大橋', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '橋', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '匝道', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '國道', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '交流道', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '隧道', ['coalesce', ['get', 'name'], '']], -1]
        ],
        layout: { visibility: 'none', 'line-cap': 'butt', 'line-join': 'round' },
        paint: {
          'line-color': '#0284c7', 'line-opacity': 0.78,
          'line-dasharray': [2.4, 1.1],
          'line-width': ['interpolate', ['linear'], ['zoom'], 13.5, 3, 15, 4.8, 17, 7, 19, 11],
          'line-offset': ['interpolate', ['linear'], ['zoom'], 13.5, 3.5, 15, 6.5, 17, 11.5, 19, 21]
        }
      },
      {
        id: 'arcade-r', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 13.5,
        filter: [
          'all',
          ['in', ['get', 'class'], ['literal', ['major', 'secondary']]],
          ['!=', ['coalesce', ['get', 'bridge'], 0], 1],
          ['!=', ['coalesce', ['get', 'bridge'], ''], 'yes'],
          ['==', ['index-of', '高架', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '快速', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '高速', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '大橋', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '橋', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '匝道', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '國道', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '交流道', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '隧道', ['coalesce', ['get', 'name'], '']], -1]
        ],
        layout: { visibility: 'none', 'line-cap': 'butt', 'line-join': 'round' },
        paint: {
          'line-color': '#0284c7', 'line-opacity': 0.78,
          'line-dasharray': [2.4, 1.1],
          'line-width': ['interpolate', ['linear'], ['zoom'], 13.5, 3, 15, 4.8, 17, 7, 19, 11],
          'line-offset': ['interpolate', ['linear'], ['zoom'], 13.5, -3.5, 15, -6.5, 17, -11.5, 19, -21]
        }
      },
      // 夜間亮路提示（v30：僅套用於平面主要道路，嚴格排除高架橋／跨河橋梁／匝道避免整座橋發出過大黃光帶）
      {
        id: 'bright-road', type: 'line', source: 'merged', 'source-layer': 'road', minzoom: 12,
        filter: [
          'all',
          ['==', ['get', 'class'], 'major'],
          ['!=', ['coalesce', ['get', 'bridge'], 0], 1],
          ['!=', ['coalesce', ['get', 'bridge'], ''], 'yes'],
          ['==', ['index-of', '高架', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '快速', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '高速', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '大橋', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '橋', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '匝道', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '國道', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '交流道', ['coalesce', ['get', 'name'], '']], -1]
        ],
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#fde047',
          'line-opacity': 0.72,
          'line-blur': 0.35,
          'line-width': ['interpolate', ['exponential', 1.45], ['zoom'], 12, 0.9, 14, 1.3, 16, 1.8, 17, 2.2, 19, 3.0]
        }
      },
      // 晴天找蔭：建築影（v29 再加深冷靛藍高對比度，讓找蔭路線一眼與建物側面及日照路面區分）
      {
        id: 'building-shadow-low', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 13,
        filter: ['<', ['coalesce', ['get', 'height'], 6], 12],
        layout: { visibility: 'none' },
        paint: { 'fill-color': '#0f2238', 'fill-opacity': 0.58, 'fill-translate': [-6, -4], 'fill-translate-anchor': 'map' }
      },
      {
        id: 'building-shadow-mid', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 13,
        filter: ['all', ['>=', ['coalesce', ['get', 'height'], 6], 12], ['<', ['coalesce', ['get', 'height'], 6], 30]],
        layout: { visibility: 'none' },
        paint: { 'fill-color': '#0d1e33', 'fill-opacity': 0.62, 'fill-translate': [-18, -12], 'fill-translate-anchor': 'map' }
      },
      {
        id: 'building-shadow-high', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 13,
        filter: ['>=', ['coalesce', ['get', 'height'], 6], 30],
        layout: { visibility: 'none' },
        paint: { 'fill-color': '#091829', 'fill-opacity': 0.66, 'fill-translate': [-40, -26], 'fill-translate-anchor': 'map' }
      },
      // 樹影與行道樹（小綠點，放大才出現）
      {
        id: 'tree-shadow', type: 'circle', source: 'merged', 'source-layer': 'tree', minzoom: 15.5,
        layout: { visibility: 'none' },
        paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 15.5, 4, 19, 9], 'circle-color': '#143320', 'circle-opacity': 0.62, 'circle-translate': [-5, -3], 'circle-translate-anchor': 'map' }
      },
      { id: 'tree', type: 'circle', source: 'merged', 'source-layer': 'tree', minzoom: 16.5, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 16.5, 2, 19, 5], 'circle-color': c.tree, 'circle-opacity': 0.85 } },
      // 建築底面碰撞層與 3D 低飽和素面建築
      { id: 'building-hit', type: 'fill', source: 'merged', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': '#000', 'fill-opacity': 0.001 } },
      {
        id: 'building-3d', type: 'fill-extrusion', source: 'merged', 'source-layer': 'building', minzoom: 13,
        paint: { 'fill-extrusion-color': c.building, 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true }
      },
      { id: 'building-line', type: 'line', source: 'merged', 'source-layer': 'building', minzoom: 16.5, paint: { 'line-color': c.buildingLine, 'line-width': 0.5, 'line-opacity': 0.6 } },
      // 夜間路燈點位與細緻暖亮光暈（v37 #4 收斂避免覆蓋整條車道）
      { id: 'lamp-glow', type: 'circle', source: 'merged', 'source-layer': 'street_lamp', minzoom: 14.2, layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14.2, 4, 17, 6.5, 19, 9.5], 'circle-color': '#fde68a', 'circle-opacity': 0.30, 'circle-blur': 0.85 } },
      { id: 'lamp', type: 'circle', source: 'merged', 'source-layer': 'street_lamp', minzoom: 14.2, layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14.2, 2.0, 18, 3.2], 'circle-color': c.lamp, 'circle-opacity': 0.94, 'circle-blur': 0.2 } },
      // 選用細節圖層（YouBike／公車站／停車場／公廁，預設 OFF）
      { id: 'youbike-dot', type: 'circle', source: 'merged', 'source-layer': 'youbike', minzoom: 15.5, layout: { visibility: 'none' }, paint: { 'circle-radius': 4, 'circle-color': '#f2c200', 'circle-stroke-color': '#7a6200', 'circle-stroke-width': 1.2 } },
      { id: 'bus-stop-dot', type: 'circle', source: 'merged', 'source-layer': 'bus_stop', minzoom: 15.5, layout: { visibility: 'none' }, paint: { 'circle-radius': 3.8, 'circle-color': '#1a73e8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } },
      { id: 'parking-dot', type: 'circle', source: 'merged', 'source-layer': 'parking', minzoom: 15.5, layout: { visibility: 'none' }, paint: { 'circle-radius': 4.5, 'circle-color': '#2456b8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } },
      { id: 'toilet-label', type: 'symbol', source: 'merged', 'source-layer': 'toilet', minzoom: 16, layout: { visibility: 'none', 'text-field': 'WC', 'text-size': 10, 'text-allow-overlap': false, 'text-padding': 6 }, paint: { 'text-color': '#1a73e8', 'text-halo-color': c.halo, 'text-halo-width': 1.5 } },
      // 標籤（自動避讓、沿路排字、加強間距防擁擠）
      { id: 'water-label', type: 'symbol', source: 'merged', 'source-layer': 'waterway', minzoom: 11, filter: ['==', ['get', 'class'], 'river'], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 13, 'text-padding': 18, 'text-allow-overlap': false }, paint: { 'text-color': c.waterLabel, 'text-halo-color': c.halo, 'text-halo-width': 1.4 } },
      { id: 'place-label', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 10, maxzoom: 16, filter: ['all', ['==', ['get', 'cat'], 'place'], ['<=', ['get', 'rank'], 2]], layout: { 'text-field': ['get', 'name'], 'text-size': ['match', ['get', 'rank'], 1, 15, 13], 'text-padding': 22, 'text-allow-overlap': false }, paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.8 } },
      {
        id: 'road-label-major', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 13,
        filter: [
          'all',
          ['==', ['get', 'class'], 'major'],
          ['!=', ['get', 'name'], ''],
          ['==', ['index-of', '高架', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '快速道路', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '高速公路', ['coalesce', ['get', 'name'], '']], -1],
          ['==', ['index-of', '匝道', ['coalesce', ['get', 'name'], '']], -1]
        ],
        layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 14, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'symbol-spacing': 520, 'text-padding': 22, 'text-allow-overlap': false, 'text-keep-upright': true, 'text-max-angle': 25, 'symbol-sort-key': 5 },
        paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 2.0 }
      },
      { id: 'road-label-secondary', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 15, filter: ['all', ['==', ['get', 'class'], 'secondary'], ['!=', ['get', 'name'], '']], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 12.5, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'symbol-spacing': 480, 'text-padding': 20, 'text-allow-overlap': false, 'text-keep-upright': true, 'text-max-angle': 25 }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.9 } },
      { id: 'road-label-minor', type: 'symbol', source: 'merged', 'source-layer': 'road', minzoom: 17, filter: ['all', ['==', ['get', 'class'], 'minor'], ['!=', ['get', 'name'], '']], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map', 'symbol-spacing': 440, 'text-padding': 20, 'text-allow-overlap': false, 'text-keep-upright': true, 'text-max-angle': 25 }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.8 } },
      { id: 'poi-label', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 15.8, filter: ['all', ['==', ['get', 'rank'], 1], ['!=', ['get', 'cat'], 'place']], layout: { 'text-field': ['get', 'name'], 'text-size': 12, 'text-pitch-alignment': 'viewport', 'text-padding': 24, 'text-allow-overlap': false, 'symbol-sort-key': 10 }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.8 } },
      { id: 'poi-label-2', type: 'symbol', source: 'merged', 'source-layer': 'poi', minzoom: 17.2, filter: ['all', ['==', ['get', 'rank'], 2], ['!=', ['get', 'cat'], 'place']], layout: { 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-pitch-alignment': 'viewport', 'text-padding': 24, 'text-allow-overlap': false, 'symbol-sort-key': 11 }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.7 } },
      { id: 'shop-label', type: 'symbol', source: 'merged', 'source-layer': 'shop', minzoom: 18, filter: ['<=', ['get', 'rank'], 2], layout: { 'text-field': ['get', 'name'], 'text-size': 10.5, 'text-pitch-alignment': 'viewport', 'text-padding': 20, 'text-allow-overlap': false }, paint: { 'text-color': c.labelMinor, 'text-halo-color': c.halo, 'text-halo-width': 1.5 } }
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
let backpack = { version: 1, money: 200, tokens: 0, items: [], transitLedger: {} };
let player = null, playerPos = [...HOME.center], savedWalkPos = null, keys = {}, joyVec = [0, 0];
let toastTimer = null;
let lastValidBldgCount = null, styleSwitching = false, activeRide3d = null;

const extraVis = { crowds: true, streetMicro: true, rail: true, bike: false, youbike: false, busStops: false, parking: false, toilet: false, stops36: false, special: true };
let terrainOn = false, rainOn = false, rainRaf = null, rainDrops = [], camRotDir = 0;
let miniMap = null, miniReady = false, miniLastKey = '';
const simCrowd = { timer: null, npcs: [], vehs: [], phase: 1 };

const PHOTO_SPOTS_LIST = (typeof PHOTO_SPOTS !== 'undefined' && Array.isArray(PHOTO_SPOTS)) ? PHOTO_SPOTS : [];
const MICRO_EXITS = [
  { label: 'Z1 出口', lat: 25.04642, lon: 121.51660 }, { label: 'Z2 出口', lat: 25.04642, lon: 121.51615 },
  { label: 'Z4 出口', lat: 25.04640, lon: 121.51695 }, { label: 'M3 出口', lat: 25.04668, lon: 121.51845 },
  { label: 'M4 出口', lat: 25.04670, lon: 121.51775 }, { label: 'M5 出口', lat: 25.04642, lon: 121.51740 },
  { label: 'M6 出口', lat: 25.04640, lon: 121.51815 }, { label: '西門 1 出口', lat: 25.04232, lon: 121.50780 },
  { label: '西門 6 出口', lat: 25.04238, lon: 121.50830 }
];
const MICRO_CROSSINGS = [
  [[121.51662, 25.04654], [121.51660, 25.04628]], [[121.51738, 25.04650], [121.51736, 25.04624]],
  [[121.51676, 25.04622], [121.51724, 25.04620]], [[121.50800, 25.04230], [121.50890, 25.04230]]
];
const STOPS_36 = [
  { label: '1-1', name: '廣州街胡椒餅攤', c: [121.5002, 25.0368] }, { label: '1-2', name: '剝皮寮', c: [121.4997, 25.0373] },
  { label: '1-3', name: '青山宮', c: [121.4997, 25.0383] }, { label: '1-5', name: '西門町', c: [121.5081, 25.0422] },
  { label: '1-6', name: '龍山寺', c: [121.4995, 25.0355] }, { label: '2-1', name: '迪化街中藥行', c: [121.5108, 25.0555] },
  { label: '2-3', name: '北門廣場', c: [121.5108, 25.0486] }, { label: '2-4', name: '台北郵局', c: [121.5114, 25.0477] },
  { label: '2-5', name: '當代藝術館', c: [121.5195, 25.0500] }, { label: '2-7', name: '華山', c: [121.5294, 25.0448] },
  { label: '站', name: '台北車站', c: [121.5170, 25.0478] }, { label: '3-1', name: '海關碼頭', c: [121.43195, 25.1745] },
  { label: '3-2', name: '紅毛城', c: [121.43292, 25.17538] }, { label: '4-2', name: '北投溫泉博物館', c: [121.50715, 25.13659] },
  { label: '4-3', name: '科教館', c: [121.51671, 25.09612] }, { label: '5-1', name: '林家花園', c: [121.4563, 25.0114] },
  { label: '7-3', name: '醉月湖', c: [121.53767, 25.01997] }
];

// 像素角色／車輛精靈圖（16x16 像素 RPG 風）
function drawPixelChar(cfg, frame = 0) {
  const s = 4, c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const O = '#24212e', S = '#f6c7a8', H = cfg.hair, J = cfg.jacket, P = cfg.pants || '#334155';
  const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x * s, y * s, w * s, h * s); };
  px(4, 15, 8, 1, 'rgba(15,23,42,0.28)');
  if (cfg.hat) { px(4, 0, 8, 1, O); px(3, 1, 10, 2, cfg.hat); }
  px(4, 1, 8, 1, O); px(3, 2, 10, 5, O); px(4, 2, 8, 3, H); px(4, 4, 8, 3, S);
  px(5, 5, 1, 1, O); px(10, 5, 1, 1, O);
  px(4, 7, 8, 5, O); px(5, 8, 6, 4, J); px(7, 8, 2, 3, '#f8fafc');
  if (frame === 1) {
    px(2, 7, 2, 3, O); px(3, 8, 1, 2, J); px(12, 9, 2, 3, O); px(12, 10, 1, 2, S);
    px(5, 12, 2, 3, P); px(9, 12, 2, 2, P);
  } else if (frame === 2) {
    px(2, 9, 2, 3, O); px(3, 10, 1, 2, S); px(12, 7, 2, 3, O); px(12, 8, 1, 2, J);
    px(5, 12, 2, 2, P); px(9, 12, 2, 3, P);
  } else {
    px(3, 8, 1, 3, J); px(12, 8, 1, 3, J); px(5, 12, 2, 3, P); px(9, 12, 2, 3, P);
  }
  return c;
}
function drawPixelVeh(kind) {
  const isBus = kind === 'bus', w = isBus ? 28 : 20, h = isBus ? 14 : 12, s = 4;
  const c = document.createElement('canvas'); c.width = w * s; c.height = h * s;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const px = (x, y, rw, rh, col) => { ctx.fillStyle = col; ctx.fillRect(x * s, y * s, rw * s, rh * s); };
  if (isBus) {
    px(1, 2, 26, 10, '#1e293b'); px(2, 3, 24, 8, '#f8fafc'); px(2, 8, 24, 3, '#16a34a');
    for (let x = 3; x <= 21; x += 4) px(x, 4, 3, 3, '#38bdf8');
  } else {
    const body = kind === 'taxi' ? '#facc15' : (kind === 'white' ? '#f1f5f9' : '#3b82f6');
    px(4, 2, 12, 4, '#1e293b'); px(5, 3, 10, 3, body); px(1, 5, 18, 5, '#1e293b'); px(2, 6, 16, 3, body);
    if (kind === 'taxi') px(8, 1, 4, 1, '#dc2626');
  }
  return c;
}
const HERO_FRAMES = [
  drawPixelChar({ hair: '#2c1e16', jacket: '#2563eb', hat: '#475569' }, 0).toDataURL('image/png'),
  drawPixelChar({ hair: '#2c1e16', jacket: '#2563eb', hat: '#475569' }, 1).toDataURL('image/png'),
  drawPixelChar({ hair: '#2c1e16', jacket: '#2563eb', hat: '#475569' }, 2).toDataURL('image/png')
];
function registerCrowdSprites() {
  const cfgs = [
    { hair: '#1e1b26', jacket: '#dc2626' }, { hair: '#451a03', jacket: '#16a34a' },
    { hair: '#292524', jacket: '#f59e0b' }, { hair: '#3b0764', jacket: '#ec4899' },
    { hair: '#1c1917', jacket: '#0ea5e9' }, { hair: '#78350f', jacket: '#8b5cf6' }
  ];
  cfgs.forEach((cfg, i) => [1, 2].forEach(f => {
    const id = `px-npc-${i}-f${f}`;
    if (!map.hasImage(id)) { const cv = drawPixelChar(cfg, f); map.addImage(id, cv.getContext('2d').getImageData(0, 0, 64, 64), { pixelRatio: 2 }); }
  }));
  ['taxi', 'white', 'blue', 'bus'].forEach(k => {
    const id = `px-veh-${k}`;
    if (!map.hasImage(id)) { const cv = drawPixelVeh(k); map.addImage(id, cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), { pixelRatio: 2 }); }
  });
}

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
  registerCrowdSprites();
  // v29：掛載真實 OSM 3D 高架橋／跨河橋梁／斜坡匝道（含動態陰影層與 3D 車流）
  if (window.Viaduct3D) window.Viaduct3D.attachToMap(map);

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
  add('micro-crossings', fc(MICRO_CROSSINGS.map(seg => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: seg }, properties: {} }))));
  add('micro-exits', fc(MICRO_EXITS.map(e => pt(e.lon, e.lat, { label: e.label }))));
  add('stops36-src', fc(STOPS_36.map(s => pt(s.c[0], s.c[1], { label: s.label, name: s.name }))));
  add('special-src', fc(PHOTO_SPOTS_LIST.filter(p => p.lat && p.lon).map(p => pt(p.lon, p.lat, { id: p.id || p.name, name: p.name, sector: p.sector || '', desc: p.desc || '', photo: p.photo || '' }))));
  add('crowd-npcs', fc([]));
  add('crowd-vehs', fc([]));

  const L = (o) => { if (!map.getLayer(o.id)) map.addLayer(o); };
  L({ id: 'mrt-line', type: 'line', source: 'mrt-lines', maxzoom: 17.5, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.4, 15, 2.4], 'line-opacity': 0.58 } });
  L({ id: 'station-dot', type: 'circle', source: 'stations', minzoom: 12.5, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.5, 3, 16, 5.5], 'circle-color': '#fff', 'circle-stroke-color': ['get', 'color'], 'circle-stroke-width': 2 } });
  L({
    id: 'station-label', type: 'symbol', source: 'stations', minzoom: 14,
    filter: ['!=', ['coalesce', ['get', 'hideLbl'], false], true],
    layout: {
      'text-field': ['concat', ['get', 'code'], ' ', ['get', 'name']],
      'text-size': 11,
      'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
      'text-radial-offset': 1.05,
      'text-justify': 'auto',
      'text-padding': 22,
      'text-allow-overlap': false,
      'text-optional': true,
      'symbol-sort-key': 2
    },
    paint: { 'text-color': night ? '#dde3ec' : '#202124', 'text-halo-color': night ? '#1e2430' : '#fff', 'text-halo-width': 2 }
  });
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
  L({
    id: 'case-label', type: 'symbol', source: 'cases', minzoom: 13.5,
    filter: ['!=', ['coalesce', ['get', 'hideLbl'], false], true],
    layout: {
      'text-field': ['get', 'id'],
      'text-size': 10.5,
      'text-variable-anchor': ['top', 'bottom', 'right', 'left'],
      'text-radial-offset': 1.15,
      'text-justify': 'auto',
      'text-padding': 20,
      'text-allow-overlap': false,
      'text-optional': true,
      'symbol-sort-key': 1
    },
    paint: { 'text-color': '#a50e0e', 'text-halo-color': '#fff', 'text-halo-width': 2 }
  });
  L({ id: 'micro-cross-line', type: 'line', source: 'micro-crossings', minzoom: 16, paint: { 'line-color': '#ffffff', 'line-opacity': 0.9, 'line-dasharray': [0.55, 0.45], 'line-width': ['interpolate', ['linear'], ['zoom'], 16, 4, 19, 12] } });
  L({ id: 'micro-exit-dot', type: 'circle', source: 'micro-exits', minzoom: 15.8, paint: { 'circle-radius': 4, 'circle-color': '#1a73e8', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
  L({ id: 'micro-exit-lbl', type: 'symbol', source: 'micro-exits', minzoom: 15.5, layout: { 'text-field': ['concat', ['get', 'label'], ' ▼'], 'text-size': 11.5, 'text-pitch-alignment': 'viewport', 'text-offset': [0, 0.9], 'text-anchor': 'top', 'text-padding': 12, 'text-allow-overlap': false, 'symbol-sort-key': 4 }, paint: { 'text-color': '#174ea6', 'text-halo-color': '#fff', 'text-halo-width': 1.8 } });
  L({ id: 'stops36-dot', type: 'circle', source: 'stops36-src', layout: { visibility: 'none' }, paint: { 'circle-radius': 7, 'circle-color': '#dc2626', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.8 } });
  L({ id: 'stops36-lbl', type: 'symbol', source: 'stops36-src', layout: { visibility: 'none', 'text-field': ['get', 'label'], 'text-size': 9.5, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
  L({ id: 'special-dot', type: 'circle', source: 'special-src', paint: { 'circle-radius': 7.5, 'circle-color': '#d97706', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.2 } });
  L({
    id: 'special-lbl', type: 'symbol', source: 'special-src', minzoom: 12.5,
    layout: {
      'text-field': ['concat', '📷 ', ['get', 'name'], '（照片待補）'],
      'text-size': 11,
      'text-offset': [0, 1.15],
      'text-anchor': 'top',
      'text-padding': 12,
      'text-allow-overlap': false,
      'symbol-sort-key': 3
    },
    paint: { 'text-color': '#92400e', 'text-halo-color': '#fff', 'text-halo-width': 2 }
  });

  // #15（v35）：人車圖層插入於 building-3d 之前，讓 3D 建物正確遮擋路人與車輛，不再浮在屋頂
  const beforeBuildingId = map.getLayer('building-3d') ? 'building-3d' : undefined;
  const addBeforeBuilding = o => {
    if (!map.getLayer(o.id)) map.addLayer(o, beforeBuildingId);
  };
  addBeforeBuilding({
    id: 'crowd-npcs-icon',
    type: 'symbol',
    source: 'crowd-npcs',
    minzoom: 15.2,
    layout: {
      'icon-image': ['get', 'icon'],
      'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'viewport',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 15.2, 0.48, 18.5, 0.85],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-padding': 2
    }
  });
  addBeforeBuilding({
    id: 'crowd-vehs-icon',
    type: 'symbol',
    source: 'crowd-vehs',
    minzoom: 15.2,
    layout: {
      'icon-image': ['get', 'icon'],
      'icon-anchor': 'bottom',
      'icon-pitch-alignment': 'viewport',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 15.2, 0.56, 18.5, 0.96],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-padding': 3
    }
  });

  applyToggles();
  updateSafeAreaLabels();
  if (typeof updateObliqueRoadLabels === 'function') updateObliqueRoadLabels();
  if (extraVis.crowds && !simCrowd.timer) startCrowd();
}

// v34 #1：強化安全區與螢幕空間碰撞避讓（徹底避開右側按鈕欄、小地圖、旋轉盤與左搜尋卡，同區只留最重要標籤）
function updateSafeAreaLabels() {
  if (!map || !map.getSource('cases') || !map.getSource('stations')) return;
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 720;
  const searchEl = document.getElementById('searchCard');
  const toolsEl = document.getElementById('tools');
  const miniEl = document.getElementById('minimapWidget');
  const rotEl = document.getElementById('camRotatePad');
  const infoEl = document.getElementById('info');
  const attribEl = document.getElementById('attrib');

  const blocked = [];
  const pushRect = (el, padX, padY = padX) => {
    if (!el || el.hidden) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      blocked.push({ x1: r.left - padX, y1: r.top - padY, x2: r.right + padX, y2: r.bottom + padY });
    }
  };
  pushRect(searchEl, 52, 24);
  pushRect(toolsEl, 92, 28);
  pushRect(miniEl, 58, 24);
  pushRect(rotEl, 52, 24);
  pushRect(infoEl, 30, 20);
  pushRect(attribEl, 24, 16);

  const rightSafeLimit = toolsEl ? Math.max(vw - 140, toolsEl.getBoundingClientRect().left - 76) : (vw - 80);
  const placed = [];

  const canPlace = (lon, lat, halfW, halfH) => {
    const px = map.project([lon, lat]);
    if (px.x < halfW + 14 || px.x > rightSafeLimit || px.y < halfH + 14 || px.y > vh - 46) return false;
    const box = { x1: px.x - halfW, y1: px.y - halfH, x2: px.x + halfW, y2: px.y + halfH };
    for (const r of blocked) {
      if (box.x2 > r.x1 && box.x1 < r.x2 && box.y2 > r.y1 && box.y1 < r.y2) return false;
    }
    for (const p of placed) {
      if (box.x2 > p.x1 && box.x1 < p.x2 && box.y2 > p.y1 && box.y1 < p.y2) return false;
    }
    placed.push(box);
    return true;
  };

  let casesChanged = false;
  for (const f of caseData.features) {
    const [lon, lat] = f.geometry.coordinates;
    const hide = !canPlace(lon, lat, 54, 22);
    if (!!f.properties.hideLbl !== hide) { f.properties.hideLbl = hide; casesChanged = true; }
  }
  if (casesChanged) map.getSource('cases').setData(caseData);

  let stChanged = false;
  for (const f of stationData.features) {
    const [lon, lat] = f.geometry.coordinates;
    const hide = !canPlace(lon, lat, 72, 22);
    if (!!f.properties.hideLbl !== hide) { f.properties.hideLbl = hide; stChanged = true; }
  }
  if (stChanged) map.getSource('stations').setData(stationData);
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
  setVis(['micro-cross-line', 'micro-exit-dot', 'micro-exit-lbl'], extraVis.streetMicro);
  setVis(['stops36-dot', 'stops36-lbl'], extraVis.stops36);
  setVis(['special-dot', 'special-lbl'], extraVis.special);
  setVis(['crowd-npcs-icon', 'crowd-vehs-icon'], extraVis.crowds);
  if (!extraVis.crowds && simCrowd.timer) { clearInterval(simCrowd.timer); simCrowd.timer = null; }
  else if (extraVis.crowds && !simCrowd.timer && map.getSource('crowd-npcs')) startCrowd();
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

function normalizeBackpackItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  const merged = [];
  for (const raw of rawItems) {
    if (!raw || !raw.name) continue;
    const id = raw.id || ('item_' + raw.name);
    const qty = (typeof raw.qty === 'number' && raw.qty > 0) ? Math.floor(raw.qty) : 1;
    const existing = merged.find(x => x.id === id);
    if (existing) {
      existing.qty += qty;
    } else {
      merged.push({
        id,
        name: raw.name,
        use: raw.use || raw.desc || raw.effect || '',
        effect: raw.effect || raw.use || `已使用【${raw.name}】！`,
        kind: raw.kind || 'tool',
        source: raw.source || '雙北門市補給',
        qty,
        boughtAt: raw.boughtAt || Date.now()
      });
    }
  }
  return merged;
}

function loadBackpack() {
  const cfg = (typeof WALLET_CONFIG !== 'undefined' && WALLET_CONFIG) ? WALLET_CONFIG : { startingMoney: 200, startingTokens: 0 };
  const defMoney = cfg.startingMoney ?? 200;
  backpack = { version: 1, money: defMoney, tokens: cfg.startingTokens ?? 0, items: [], questionnaireDone: false, transitLedger: {}, activeTrip: null };
  try {
    const raw = localStorage.getItem(BACKPACK_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        const items = normalizeBackpackItems(p.items);
        // 完整保留使用者已購道具、實際餘額與乘車扣款帳本（v35 B7 冪等防重扣）
        const money = (typeof p.money === 'number' && p.money >= 0) ? p.money : defMoney;
        const tokens = (typeof p.tokens === 'number' && p.tokens >= 0) ? p.tokens : 0;
        backpack = {
          ...p,
          version: 1,
          money,
          tokens,
          items,
          questionnaireDone: !!p.questionnaireDone,
          transitLedger: (p.transitLedger && typeof p.transitLedger === 'object') ? p.transitLedger : {},
          activeTrip: p.activeTrip || null
        };
        if (p.version !== 1) {
          try { localStorage.setItem(BACKPACK_KEY, JSON.stringify(backpack)); } catch (_) {}
        }
      }
    }
  } catch (_) {}
  updateWalletUI();
}
function saveBackpack() {
  try {
    backpack.version = 1;
    localStorage.setItem(BACKPACK_KEY, JSON.stringify(backpack));
  } catch (_) {}
  updateWalletUI();
}
function updateWalletUI() {
  const el = document.getElementById('walletMini');
  if (el) el.textContent = `$${backpack.money}`;
  const bagModal = document.getElementById('bagModal');
  if (bagModal && !bagModal.hidden) openBag();
  const shopSub = document.getElementById('shopSub');
  if (shopSub) shopSub.textContent = `餘額：$${backpack.money}・代幣 ${backpack.tokens || 0}（正檔／副檔共用錢包・即時同步）`;
}
window.addEventListener('storage', (e) => {
  if (e && e.key === BACKPACK_KEY) loadBackpack();
});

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
  document.getElementById('shopSub').textContent = `餘額：$${backpack.money}・代幣 ${backpack.tokens || 0}（正檔／副檔共用錢包・即時同步）`;
  document.getElementById('shopBody').innerHTML = getStoreItems(s).map(it => `
    <div class="shop-row">
      <div><strong>${escapeHtml(it.name)}</strong><small>${escapeHtml(it.desc)}</small></div>
      <button type="button" class="chip active-chip" onclick="window.__buyItem('${escapeHtml(it.id)}','${escapeHtml(it.name)}',${it.price},'${escapeHtml(it.effect)}','${escapeHtml(it.desc)}','${escapeHtml(s.name)}')">$${it.price} 購買</button>
    </div>
  `).join('');
  document.getElementById('shopModal').hidden = false;
}
window.openShop = openShop;

window.__buyItem = (id, name, price, effect, desc, source) => {
  if (backpack.money < price) { showToast('餘額不足'); return; }
  backpack.money -= price;
  const existing = backpack.items.find(x => x.id === id);
  if (existing) {
    existing.qty = (existing.qty || 1) + 1;
  } else {
    backpack.items.push({
      id,
      name,
      use: desc || effect || '',
      effect: effect || `已使用【${name}】！`,
      kind: 'tool',
      source: source || '副檔門市補給',
      qty: 1,
      boughtAt: Date.now()
    });
  }
  saveBackpack();
  document.getElementById('shopSub').textContent = `餘額：$${backpack.money}・代幣 ${backpack.tokens || 0}（正檔／副檔共用錢包・即時同步）`;
  showToast(`已購買【${name}】（餘額 $${backpack.money}，已同步正檔背包）`);
};

function openBag() {
  document.getElementById('bagSub').textContent = `餘額：$${backpack.money}・代幣 ${backpack.tokens || 0}（正檔／副檔共用錢包與道具・即時同步）`;
  document.getElementById('bagBody').innerHTML = backpack.items.length
    ? backpack.items.map((it, idx) => `
      <div class="shop-row">
        <div><strong>${escapeHtml(it.name)}</strong>${(it.qty || 1) > 1 ? ` ×${it.qty}` : ''}${it.use ? `<small>${escapeHtml(it.use)}</small>` : ''}</div>
        <button type="button" class="chip active-chip" onclick="window.__useItem(${idx})">使用</button>
      </div>
    `).join('')
    : '<p style="color:#5f6368">背包目前沒有道具，切換「步行遊戲」走近門市即可採購，購買後正檔與副檔即時同步。</p>';
  document.getElementById('bagModal').hidden = false;
}
window.__useItem = (idx) => {
  const it = backpack.items[idx];
  if (!it) return;
  const msg = it.effect || `已使用【${it.name}】！`;
  if ((it.qty || 1) > 1) it.qty -= 1;
  else backpack.items.splice(idx, 1);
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

// ── 晴天找蔭 / 雨天騎樓 / 夜間亮路（v29 高對比＋高架橋同步陰影＋騎樓區隔色） ──
const LEGENDS = {
  shade: '<span class="sw" style="background:rgba(13,30,51,.66)"></span>建築與高架橋影（同太陽方位即時推估）' +
         '<span class="dot" style="background:rgba(20,51,32,.65)"></span>樹影<br>' +
         '影子方向依日期時間即時計算（建築與立體高架橋使用同一方位與高度公式），實際會受雲層影響。',
  rain: '<span class="ln" style="background:#0284c7;border-bottom:2px dashed #e0f2fe"></span>騎樓推估走廊（青藍虛線，已排除高架橋與跨河橋梁、與捷運綠線區隔）<br>' +
        '騎樓資料推估、避積水未接官方資料：不是每段都有騎樓，積水路段請現場確認。',
  night: '<span class="dot" style="background:#fdd663"></span>路燈與高架橋燈（OpenStreetMap 路燈點位）' +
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
      : `${fmtHour(hour)} 太陽在${compass(sun.azDeg)}方（方位約 ${sun.azDeg.toFixed(0)}°、高度約 ${sun.altDeg.toFixed(0)}°），建築與高架橋影子朝${compass(shadowBearing)}。`;
  } else if (coolMode === 'rain') {
    info.textContent = '雨天先走青藍虛線騎樓推估走廊（已排除高架橋），再看現場有沒有積水。';
  } else if (coolMode === 'night') {
    info.textContent = '夜間走有路燈的主要道路，通常比較亮。';
  } else {
    info.textContent = '';
  }
  if (window.Viaduct3D) {
    window.Viaduct3D.setTheme({ night, coolMode, sunAzDeg: sun.azDeg, sunAltDeg: sun.altDeg, is3d });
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
  // v28 #4：加深陰影對比度，讓找蔭走廊與建物側面一眼區分
  const opLow = sun.altDeg <= 1 ? 0.48 : Math.min(0.64, 0.54 + sun.altDeg / 260);
  const opMid = sun.altDeg <= 1 ? 0.52 : Math.min(0.68, 0.58 + sun.altDeg / 260);
  const opHigh = sun.altDeg <= 1 ? 0.56 : Math.min(0.72, 0.62 + sun.altDeg / 260);
  if (map.getLayer('building-shadow-low')) map.setPaintProperty('building-shadow-low', 'fill-opacity', opLow);
  if (map.getLayer('building-shadow-mid')) map.setPaintProperty('building-shadow-mid', 'fill-opacity', opMid);
  if (map.getLayer('building-shadow-high')) map.setPaintProperty('building-shadow-high', 'fill-opacity', opHigh);
}

function setNight(on) {
  if (night === on) { applyToggles(); updateSun(); return; }
  night = on;
  styleSwitching = true;
  document.getElementById('btnNight').setAttribute('aria-pressed', String(night));
  document.body.classList.toggle('night', night);
  const bldgEl = document.getElementById('hud3dBldgCount');
  if (bldgEl && lastValidBldgCount != null) {
    bldgEl.textContent = `🏢 可視 ${lastValidBldgCount} 棟`;
  }
  const c = map.getCenter(), z = map.getZoom(), p = map.getPitch(), b = map.getBearing();
  map.setStyle(styleFor(night ? NIGHT : DAY), { diff: false });
  map.once('style.load', () => {
    map.jumpTo({ center: c, zoom: z, pitch: p, bearing: b });
    addGameLayers();
    updateSun();
    if (terrainOn) try { map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 }); } catch (_) {}
    const finishRecount = () => {
      styleSwitching = false;
      updateLiveHud3d(true);
    };
    map.once('idle', finishRecount);
    setTimeout(() => updateLiveHud3d(true), 350);
    setTimeout(finishRecount, 950);
  });
  syncMinimapTheme();
}

function exitWalkMode() {
  if (Array.isArray(playerPos) && playerPos.length === 2) {
    savedWalkPos = [...playerPos];
  }
  walking = false;
  walkOriginPos = null;
  joyVec = [0, 0];
  Object.keys(keys).forEach(k => { keys[k] = false; });
  // v37 #5：退出步行時同步清除幽靈狀態、殘留提示與底部資訊卡
  if (ghostMode) {
    ghostMode = false;
    const btnGhost = document.getElementById('btnGhost');
    if (btnGhost) btnGhost.setAttribute('aria-pressed', 'false');
    const devBanner = document.getElementById('devGhostBanner3d');
    if (devBanner) devBanner.hidden = true;
    if (typeof playerEl !== 'undefined' && playerEl) playerEl.classList.remove('ghost');
  }
  const toastEl = document.getElementById('toast');
  if (toastEl) toastEl.classList.remove('show');
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  const infoEl = document.getElementById('info');
  if (infoEl) infoEl.style.display = 'none';

  const btnWalk = document.getElementById('btnWalk');
  if (btnWalk) {
    btnWalk.setAttribute('aria-pressed', 'false');
    btnWalk.innerHTML = '<b>步行</b>遊戲';
    btnWalk.title = '切換回步行遊戲模式（一步一步走、建築擋路、不瞬移）';
  }
  const walkHud = document.getElementById('walkHud');
  if (walkHud) walkHud.style.display = 'none';
  const joyEl = document.getElementById('joy');
  if (joyEl) joyEl.style.display = 'none';
  const nearbyEl = document.getElementById('nearbyBanner');
  if (nearbyEl) nearbyEl.hidden = true;
  if (typeof playerEl !== 'undefined' && playerEl) playerEl.classList.remove('under-viaduct');
  if (player) {
    try { player.remove(); } catch (_) {}
    player = null;
  }
}

function setCoolMode(mode) {
  coolMode = mode;
  document.querySelectorAll('.modeChip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  document.getElementById('coolPanel').hidden = (mode === 'normal');
  document.getElementById('legend').innerHTML = LEGENDS[mode] || '';
  document.getElementById('sunRow').style.display = (mode === 'shade') ? 'flex' : 'none';
  if (mode === 'normal' && walking) {
    exitWalkMode();
  }
  setNight(mode === 'night');
  applyToggles();
  updateSun();
  setTimeout(updateSafeAreaLabels, 60);
}

// ── 路線蔭涼／騎樓／路燈覆蓋估計（v29：晴天找蔭同步納入高架橋陰影） ──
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
      const inViaductShade = (coolMode === 'shade' && window.Viaduct3D && window.Viaduct3D.isInViaductShadow(lon, lat));
      total++;
      if (f.length || inViaductShade) hit++;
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

// ── 搜尋索引（案件／門市／公車路線／捷運／台鐵高鐵／照片點／41 特區／v30 高架橋・跨河橋梁・主要道路） ──
const MAJOR_ROADS_AND_BRIDGES = [
  // 高架快速道路與國道高架
  { name: '建國高架道路', aliases: '建國快速道路 建國南北路高架 建國高架', sub: '高架快速道路・大安／中山區', lon: 121.5372, lat: 25.0445, zoom: 16.4, pitch: 56, body: '貫穿台北市中心的南北向立體高架快速道路，於市民大道交會雙層立體交流道。' },
  { name: '市民大道高架道路', aliases: '市民大道 市民大道一段 市民大道二段 市民大道三段 市民大道四段 市民大道高架 市民高架', sub: '高架快速道路・中正／中山／大安／松山／信義區', lon: 121.5335, lat: 25.0462, zoom: 16.3, pitch: 56, body: '東西向立體高架快速道路，跨越建國高架道路與台北車站北側。' },
  { name: '環河快速道路', aliases: '環河南路快速道路 環河北路高架 環快', sub: '高架快速道路・萬華／大同／士林區', lon: 121.5058, lat: 25.0488, zoom: 16.0, pitch: 55, body: '沿淡水河東岸南北向立體快速道路，與忠孝橋、中興橋、台北橋立體銜接。' },
  { name: '新北環河快速道路', aliases: '新北環快 三重環快', sub: '高架快速道路・三重／板橋／永和區', lon: 121.4955, lat: 25.0535, zoom: 15.8, pitch: 55, body: '沿淡水河西岸與新店溪高架快速道路。' },
  { name: '洲美快速道路', aliases: '洲美快 洲美高架', sub: '高架快速道路・士林／北投區', lon: 121.5042, lat: 25.1065, zoom: 15.8, pitch: 55, body: '連接社子、士林與北投大度路之立體高架快速道路。' },
  { name: '新生高架道路', aliases: '新生北路高架 新生高架', sub: '高架快速道路・中山／中正區', lon: 121.5276, lat: 25.0565, zoom: 16.2, pitch: 55, body: '貫穿中山區之南北向立體高架道路。' },
  { name: '水源快速道路', aliases: '水源快', sub: '高架快速道路・中正／文山／萬華區', lon: 121.5288, lat: 25.0135, zoom: 16.0, pitch: 55, body: '沿新店溪北岸之立體快速道路。' },
  { name: '基隆路高架道路', aliases: '基隆路高架', sub: '高架快速道路・大安／信義區', lon: 121.5465, lat: 25.0195, zoom: 16.2, pitch: 55, body: '連接福和橋、公館與敦化南路之立體高架。' },
  { name: '中山高速公路（國道一號高架）', aliases: '國道1號 國道一號 汐止五股高架 五楊高架 圓山高架', sub: '國道高架路段・士林／中山／三重／五股', lon: 121.5235, lat: 25.0762, zoom: 15.8, pitch: 55, body: '國道一號中山高與汐止五股高架雙層高架路段。' },
  { name: '福爾摩沙高速公路（國道三號高架）', aliases: '國道3號 國道三號 北二高', sub: '國道高架路段・新店／中和／土城／南港', lon: 121.5190, lat: 24.9785, zoom: 15.6, pitch: 55, body: '國道三號高架與交流道立體路段。' },
  { name: '台64線 八里新店快速公路', aliases: '台64 東西向快速公路', sub: '高架快速道路・三重／板橋／中和', lon: 121.4725, lat: 25.0275, zoom: 15.6, pitch: 55, body: '新北東西向立體高架快速公路。' },
  // 主要跨河橋梁
  { name: '忠孝橋', aliases: '忠孝大橋 忠孝橋匝道', sub: '跨河橋梁・台北車站／北門 ↔ 三重', lon: 121.5015, lat: 25.0518, zoom: 15.8, pitch: 56, body: '跨越淡水河連接台北市中正／大同區與新北市三重區之主要跨河高架橋。' },
  { name: '台北橋', aliases: '臺北橋 台北大橋 臺北大橋', sub: '跨河橋梁・大同區 ↔ 三重區', lon: 121.5078, lat: 25.0633, zoom: 15.8, pitch: 56, body: '跨越淡水河連接民權西路與三重重新路之著名跨河大橋。' },
  { name: '華江橋', aliases: '華江大橋', sub: '跨河橋梁・萬華區 ↔ 板橋區', lon: 121.4835, lat: 25.0338, zoom: 15.8, pitch: 56, body: '跨越新店溪連接萬華和平西路與板橋文化路。' },
  { name: '華中橋', aliases: '華中大橋', sub: '跨河橋梁・萬華區 ↔ 中和區', lon: 121.4958, lat: 25.0128, zoom: 15.8, pitch: 56, body: '跨越新店溪連接萬華萬大路與中和景平路。' },
  { name: '中興橋', aliases: '中興大橋', sub: '跨河橋梁・萬華西門 ↔ 三重區', lon: 121.4945, lat: 25.0462, zoom: 15.8, pitch: 56, body: '跨越淡水河連接萬華成都路與三重成功路。' },
  { name: '重陽橋', aliases: '重陽大橋', sub: '跨河橋梁・士林區 ↔ 三重區', lon: 121.5035, lat: 25.0848, zoom: 15.8, pitch: 56, body: '跨越淡水河連接士林中正路與三重集賢路。' },
  { name: '中正橋', aliases: '中正大橋', sub: '跨河橋梁・中正區 ↔ 永和區', lon: 121.5152, lat: 25.0192, zoom: 15.8, pitch: 56, body: '跨越新店溪連接重慶南路與永和路。' },
  { name: '福和橋', aliases: '福和大橋', sub: '跨河橋梁・公館 ↔ 永和區', lon: 121.5318, lat: 25.0045, zoom: 15.8, pitch: 56, body: '跨越新店溪連接基隆路與永和林森路。' },
  { name: '永福橋', aliases: '永福大橋', sub: '跨河橋梁・公館 ↔ 永和區', lon: 121.5258, lat: 25.0108, zoom: 15.8, pitch: 56, body: '跨越新店溪連接思源街與永和福和路。' },
  { name: '光復橋', aliases: '光復大橋', sub: '跨河橋梁・萬華區 ↔ 板橋區', lon: 121.4865, lat: 25.0218, zoom: 15.8, pitch: 56, body: '跨越新店溪連接西園路與板橋中山路。' },
  { name: '新北大橋', aliases: '新北環快大橋', sub: '跨河橋梁・三重區（斜張橋）', lon: 121.4820, lat: 25.0485, zoom: 15.8, pitch: 56, body: '跨越二重疏洪道之指標性斜張橋。' },
  { name: '民權大橋', aliases: '民權東路橋', sub: '跨河橋梁・松山區 ↔ 內湖區', lon: 121.5735, lat: 25.0688, zoom: 15.8, pitch: 56, body: '跨越基隆河連接民權東路五段與六段。' },
  { name: '麥帥一橋', aliases: '麥帥二橋', sub: '跨河橋梁・松山區 ↔ 內湖區', lon: 121.5718, lat: 25.0558, zoom: 15.8, pitch: 56, body: '跨越基隆河連接南京東路與內湖南京東路六段。' },
  { name: '大直橋', aliases: '大直大橋', sub: '跨河橋梁・中山區 ↔ 大直', lon: 121.5458, lat: 25.0752, zoom: 15.8, pitch: 56, body: '跨越基隆河連接復興北路車行地下道與大直北安路。' },
  { name: '百齡橋', aliases: '百齡大橋', sub: '跨河橋梁・士林區 ↔ 社子', lon: 121.5175, lat: 25.0912, zoom: 15.8, pitch: 56, body: '跨越基隆河連接中正路與社子。' },
  // 雙北主要平面幹道
  { name: '忠孝東路', aliases: '忠孝東路一段 忠孝東路二段 忠孝東路三段 忠孝東路四段', sub: '主要道路・中正／大安／信義區', lon: 121.5335, lat: 25.0422, zoom: 16.0, pitch: 48, body: '台北市核心東西向幹道。' },
  { name: '忠孝西路', aliases: '忠孝西路一段 台北車站前', sub: '主要道路・中正區', lon: 121.5155, lat: 25.0468, zoom: 16.2, pitch: 48, body: '台北車站前核心東西向大道。' },
  { name: '中山北路', aliases: '中山北路一段 中山北路二段 中山北路三段', sub: '主要道路・中山／士林區', lon: 121.5226, lat: 25.0565, zoom: 16.0, pitch: 48, body: '台北市南北向林蔭大道。' },
  { name: '南京東路', aliases: '南京東路一段 南京東路二段 南京東路三段', sub: '主要道路・中山／松山區', lon: 121.5372, lat: 25.0520, zoom: 16.0, pitch: 48, body: '台北金融商圈東西向主幹道。' },
  { name: '仁愛路', aliases: '仁愛路二段 仁愛路三段 仁愛路四段', sub: '主要道路・中正／大安區', lon: 121.5385, lat: 25.0378, zoom: 16.0, pitch: 48, body: '林蔭東西向大道。' },
  { name: '信義路', aliases: '信義路二段 信義路三段 信義路四段', sub: '主要道路・大安／信義區', lon: 121.5435, lat: 25.0332, zoom: 16.0, pitch: 48, body: '連接中正紀念堂、大安森林公園與台北 101。' },
  { name: '建國北路／建國南路', aliases: '建國北路一段 建國南路一段 建國花市', sub: '主要道路・中山／大安區（建國高架橋下道路）', lon: 121.5372, lat: 25.0415, zoom: 16.5, pitch: 52, body: '位於建國高架道路下方之地面幹道，步行模式可於橋下通行。' },
  { name: '中華路', aliases: '中華路一段 西門町', sub: '主要道路・萬華／中正區', lon: 121.5086, lat: 25.0422, zoom: 16.2, pitch: 48, body: '西門町與北門間之主要林蔭幹道。' },
  { name: '館前路', aliases: '站前商圈', sub: '主要道路・中正區', lon: 121.5146, lat: 25.0445, zoom: 16.5, pitch: 48, body: '台北車站前商圈主要道路。' },
  { name: '板橋文化路', aliases: '文化路一段 文化路二段 新板特區', sub: '主要道路・板橋區', lon: 121.4638, lat: 25.0165, zoom: 16.0, pitch: 48, body: '板橋核心主幹道。' },
  { name: '縣民大道', aliases: '縣民大道二段 板橋車站', sub: '主要道路・板橋區', lon: 121.4635, lat: 25.0135, zoom: 16.0, pitch: 48, body: '新板特區核心幹道。' }
];

function normSearchStr(s) {
  return String(s || '').toLowerCase().replace(/臺/g, '台').trim();
}

const INDEX = [
  // v36 #3：將雙北核心公車路線（307、299、265、656、99 等）納入搜尋索引，搜 307 直接找到公車與停靠站
  ...BUS_ROUTES.map(r => {
    const stops = Array.isArray(r.stops) ? r.stops : [];
    const midStop = stops.find(s => /台北車站|西門/.test(s.name)) || stops[Math.floor(stops.length / 2)] || stops[0];
    const numMatch = String(r.name || '').match(/^([0-9A-Za-z]+)/);
    const shortNum = numMatch ? numMatch[1] : String(r.id || '').replace(/^bus_/, '');
    return {
      kind: 'bus',
      id: r.id,
      routeNum: shortNum,
      name: `🚌 公車 ${r.name}`,
      aliases: `${shortNum} ${shortNum}路 ${shortNum}公車 ${r.headsign || ''} ${stops.map(s => s.name).join(' ')}`,
      sub: `公車路線・${r.headsign || r.category || '雙北公車'}（${stops.length} 站・點擊上車搭乘）`,
      lon: midStop ? midStop.lon : 121.5175,
      lat: midStop ? midStop.lat : 25.0463,
      zoom: 16.2,
      pitch: 48,
      body: `${r.operator || '雙北公車'}｜票價：${r.fare || '一段票 ($15)'}｜班距：${r.interval || '依時刻表'}｜靜態體驗版無即時車機連線，可逐站搭乘體驗。`
    };
  }),
  ...PHOTO_SPOTS_LIST.map(p => ({
    kind: 'photo',
    id: p.id || p.name,
    name: `📷 ${p.name}（照片點）`,
    aliases: `${p.name} 照片點 照片 ${p.sector || ''}`,
    sub: `照片點・${p.sector || '雙北'}（照片待補）`,
    lon: p.lon,
    lat: p.lat,
    zoom: 16.6,
    pitch: 48,
    body: p.desc || '照片待補（非載入失敗），尚待 Alan 實拍後上架。',
    photo: p.photo || ''
  })),
  ...MAJOR_ROADS_AND_BRIDGES.map(r => ({ kind: 'road', id: r.name, name: r.name, aliases: r.aliases || '', sub: r.sub, lon: r.lon, lat: r.lat, zoom: r.zoom || 16.2, pitch: r.pitch || 54, body: r.body || r.sub })),
  ...CASES.map(c => ({ kind: 'case', id: c.id, name: `${c.id} ${c.title}`, sub: `案件・${c.district || ''}`, lon: c.lon, lat: c.lat, body: c.location || '' })),
  ...STORES.map(s => ({ kind: 'store', id: s.id || s.name, name: s.name, sub: `地點・${s.addr || ''}`, lon: s.lon, lat: s.lat, body: s.addr || '' })),
  ...allMrtStations.map(s => ({ kind: 'station', id: s.code || s.name, stationName: s.name, name: `${s.code || ''} ${s.name}`.trim(), aliases: `${s.name} 捷運${s.name}站 ${s.name}站 ${s.code || ''}`, sub: '台北捷運站（可進站逐站搭乘）', lon: s.lon, lat: s.lat, body: '台北捷運站・距離 200m 內可進站逐站搭乘。' })),
  ...(TRA && Array.isArray(TRA.stations) ? TRA.stations.map(s => ({ kind: 'station', id: s.id || s.name, stationName: s.name, name: s.name, sub: '臺鐵車站', lon: s.lon, lat: s.lat, body: '臺鐵車站' })) : []),
  ...(THSR && Array.isArray(THSR.stations) ? THSR.stations.map(s => ({ kind: 'station', id: s.id || s.name, stationName: s.name, name: s.name, sub: '高鐵車站', lon: s.lon, lat: s.lat, body: '高鐵車站' })) : []),
  ...SECTORS.map(s => ({ kind: 'sector', id: s.id, name: s.name, sub: '特區', lon: s.lon, lat: s.lat, body: s.desc || '' }))
].filter(x => x.lat && x.lon);

// 當 OSM 高架橋資料載入完成後，自動把其餘所有具名高架橋／跨河橋／匝道補進搜尋索引
if (window.Viaduct3D && typeof window.Viaduct3D.onReady === 'function') {
  window.Viaduct3D.onReady(() => {
    const existingNames = new Set(INDEX.map(x => normSearchStr(x.name)));
    for (const seg of (window.Viaduct3D.segments || [])) {
      if (!seg.name) continue;
      const nk = normSearchStr(seg.name);
      if (existingNames.has(nk)) continue;
      existingNames.add(nk);
      const kindLabel = seg.kind === 'river' ? '跨河橋梁（OSM）' : (seg.kind === 'ramp' ? '高架匝道（OSM）' : '高架道路（OSM）');
      INDEX.push({
        kind: 'road',
        id: seg.name,
        name: seg.name,
        aliases: '',
        sub: kindLabel,
        lon: seg.midLon,
        lat: seg.midLat,
        zoom: seg.kind === 'ramp' ? 16.8 : 16.0,
        pitch: 56,
        body: `${kindLabel}・雙北立體高架構造`
      });
    }
  });
}

// ── 像素風 RPG 主角（會擺手走路＋朝向光環，一步一步走、建築擋路、絕不瞬移） ──
const playerEl = document.createElement('div');
playerEl.className = 'pixel-hero-wrap';
playerEl.innerHTML = `<div class="pixel-hero-ring"></div><img class="pixel-hero-img" src="${HERO_FRAMES[0]}" alt="都會調查員">`;
let heroStepTick = 0;

// #14（v35）：北車 M5／忠孝西路／館前路／公園路等 OSM 道路中心線備援與即時向量路網抽樣
const FALLBACK_CROWD_ROAD_CORRIDORS = [
  // 忠孝西路一段（北車南側 M5 / Z2 / Z4 門口）
  [[121.5112, 25.0462], [121.5145, 25.0464], [121.5172, 25.0466], [121.5205, 25.0468]],
  // 市民大道一段（北車北側）
  [[121.5115, 25.0491], [121.5152, 25.0492], [121.5186, 25.0491], [121.5220, 25.0488]],
  // 館前路（站前商圈往二二八公園）
  [[121.5146, 25.0464], [121.5145, 25.0445], [121.5144, 25.0422]],
  // 公園路（M8 / M5 東側南北幹道）
  [[121.5181, 25.0486], [121.5180, 25.0466], [121.5178, 25.0440], [121.5176, 25.0415]],
  // 重慶南路一段
  [[121.5130, 25.0485], [121.5131, 25.0463], [121.5132, 25.0435]],
  // 許昌街（南陽補習街人行熱區）
  [[121.5146, 25.0456], [121.5162, 25.0456], [121.5179, 25.0456]],
  // 開封街一段
  [[121.5112, 25.0451], [121.5131, 25.0451], [121.5146, 25.0451]],
  // 承德路一段（北車西北側）
  [[121.5170, 25.0492], [121.5172, 25.0518], [121.5174, 25.0545]]
];

function collectCrowdRoadSegments() {
  const segs = [];
  try {
    if (map && map.getLayer('road')) {
      const feats = map.queryRenderedFeatures({ layers: ['road'] }) || [];
      for (const f of feats) {
        const g = f && f.geometry;
        if (!g) continue;
        const lines = g.type === 'LineString' ? [g.coordinates] : (g.type === 'MultiLineString' ? g.coordinates : []);
        for (const line of lines) {
          if (!Array.isArray(line) || line.length < 2) continue;
          for (let i = 0; i < line.length - 1; i++) {
            const a = line[i], b = line[i + 1];
            const distM = haversine(a, b);
            if (distM >= 18 && distM <= 420) {
              segs.push({ a, b, lenM: distM });
              if (segs.length >= 160) break;
            }
          }
          if (segs.length >= 160) break;
        }
        if (segs.length >= 160) break;
      }
    }
  } catch (_) {}

  // 若當前視口尚未抽到足夠 OSM 道路線段，補入北車周邊真實 OSM 道路中心線
  if (segs.length < 16) {
    for (const line of FALLBACK_CROWD_ROAD_CORRIDORS) {
      for (let i = 0; i < line.length - 1; i++) {
        const a = line[i], b = line[i + 1];
        const distM = haversine(a, b);
        if (distM >= 15) segs.push({ a, b, lenM: distM });
      }
    }
  }
  return segs;
}

function startCrowd() {
  if (simCrowd.timer) clearInterval(simCrowd.timer);
  const vehIcons = ['px-veh-taxi', 'px-veh-white', 'px-veh-blue', 'px-veh-bus'];
  let cachedRoadSegs = collectCrowdRoadSegments();

  const pointOnSeg = (seg, t, sideOffsetM = 0) => {
    const lon = seg.a[0] + (seg.b[0] - seg.a[0]) * t;
    const lat = seg.a[1] + (seg.b[1] - seg.a[1]) * t;
    if (!sideOffsetM) return [lon, lat];
    const dx = seg.b[0] - seg.a[0];
    const dy = seg.b[1] - seg.a[1];
    const norm = Math.hypot(dx, dy) || 1;
    const perpLon = (-dy / norm) * (sideOffsetM / (111320 * Math.cos(lat * Math.PI / 180)));
    const perpLat = (dx / norm) * (sideOffsetM / 111320);
    return [lon + perpLon, lat + perpLat];
  };

  const spawnOnRoad = (type, i, onlyNearRim = false) => {
    if (!cachedRoadSegs.length) cachedRoadSegs = collectCrowdRoadSegments();
    const bounds = map ? map.getBounds() : null;
    const ctr = map ? map.getCenter() : { lng: 121.5170, lat: 25.0466 };
    let chosenIdx = i % cachedRoadSegs.length;

    if (onlyNearRim && bounds) {
      // 只在視野邊緣／視野外重生，避免在畫面正中央憑空彈出 (#14)
      const rimCandidates = [];
      for (let k = 0; k < cachedRoadSegs.length; k++) {
        const s = cachedRoadSegs[k];
        const midLon = (s.a[0] + s.b[0]) * 0.5;
        const midLat = (s.a[1] + s.b[1]) * 0.5;
        const dCtr = haversine([ctr.lng, ctr.lat], [midLon, midLat]);
        const aOut = !bounds.contains(s.a);
        const bOut = !bounds.contains(s.b);
        if (aOut || bOut || dCtr > 120) rimCandidates.push({ idx: k, startAtEnd: bOut && !aOut });
      }
      if (rimCandidates.length > 0) {
        const pick = rimCandidates[Math.floor(Math.random() * rimCandidates.length)];
        chosenIdx = pick.idx;
        const seg = cachedRoadSegs[chosenIdx];
        const dir = pick.startAtEnd ? -1 : 1;
        const t = dir === 1 ? 0.02 : 0.98;
        const sideM = type === 'npc' ? (i % 2 === 0 ? 4.2 : -4.2) : (dir === 1 ? 1.8 : -1.8);
        const [lon, lat] = pointOnSeg(seg, t, sideM);
        return {
          type,
          segIdx: chosenIdx,
          t,
          dir,
          sideM,
          speedMps: type === 'veh' ? (5.5 + (i % 4) * 1.4) : (1.2 + (i % 3) * 0.35),
          lon,
          lat,
          icon: type === 'veh' ? vehIcons[i % vehIcons.length] : `px-npc-${i % 6}-f1`
        };
      }
    }

    const seg = cachedRoadSegs[chosenIdx];
    const t = ((i * 0.37) % 0.86) + 0.07;
    const dir = (i % 2 === 0) ? 1 : -1;
    const sideM = type === 'npc' ? (dir === 1 ? 4.2 : -4.2) : (dir === 1 ? 1.8 : -1.8);
    const [lon, lat] = pointOnSeg(seg, t, sideM);
    return {
      type,
      segIdx: chosenIdx,
      t,
      dir,
      sideM,
      speedMps: type === 'veh' ? (5.5 + (i % 4) * 1.4) : (1.2 + (i % 3) * 0.35),
      lon,
      lat,
      icon: type === 'veh' ? vehIcons[i % vehIcons.length] : `px-npc-${i % 6}-f1`
    };
  };

  simCrowd.npcs = Array.from({ length: 22 }, (_, i) => spawnOnRoad('npc', i, false));
  simCrowd.vehs = Array.from({ length: 14 }, (_, i) => spawnOnRoad('veh', i, false));

  let tickCounter = 0;
  const stepCrowd = () => {
    if (!extraVis.crowds || document.hidden || map.getZoom() < 15.2) return;
    simCrowd.phase = simCrowd.phase === 1 ? 2 : 1;
    tickCounter++;
    if (tickCounter % 8 === 1 || cachedRoadSegs.length < 16) {
      const fresh = collectCrowdRoadSegments();
      if (fresh.length > 0) cachedRoadSegs = fresh;
    }

    const dtSec = 0.42;
    const bounds = map.getBounds();
    const ctr = map.getCenter();

    const findConnectedSeg = (endPt, excludeIdx) => {
      let bestIdx = -1;
      let bestStartEnd = 1;
      let bestDist = 42;
      for (let k = 0; k < cachedRoadSegs.length; k++) {
        if (k === excludeIdx) continue;
        const s = cachedRoadSegs[k];
        const da = haversine(endPt, s.a);
        if (da < bestDist) { bestDist = da; bestIdx = k; bestStartEnd = 1; }
        const db = haversine(endPt, s.b);
        if (db < bestDist) { bestDist = db; bestIdx = k; bestStartEnd = -1; }
      }
      return bestIdx >= 0 ? { segIdx: bestIdx, dir: bestStartEnd } : null;
    };

    const advanceList = (arr, type) => {
      for (let idx = 0; idx < arr.length; idx++) {
        const e = arr[idx];
        const seg = cachedRoadSegs[e.segIdx % cachedRoadSegs.length];
        if (!seg) continue;
        const stepT = (e.speedMps * dtSec) / Math.max(12, seg.lenM);
        e.t += e.dir * stepT;
        if (e.t > 1 || e.t < 0) {
          const endPt = e.t > 1 ? seg.b : seg.a;
          const next = findConnectedSeg(endPt, e.segIdx % cachedRoadSegs.length);
          if (next) {
            e.segIdx = next.segIdx;
            e.dir = next.dir;
            e.t = next.dir === 1 ? 0.02 : 0.98;
          } else {
            e.dir = -e.dir;
            e.t = Math.max(0.02, Math.min(0.98, e.t));
          }
        }
        const curSeg = cachedRoadSegs[e.segIdx % cachedRoadSegs.length];
        const [nl, na] = pointOnSeg(curSeg, Math.max(0, Math.min(1, e.t)), e.sideM);
        e.lon = nl;
        e.lat = na;

        // 僅當完全離開視口且超過安全距離時才從視野邊緣重生 (#14)
        const outsideView = bounds && !bounds.contains([e.lon, e.lat]);
        if (outsideView && haversine([ctr.lng, ctr.lat], [e.lon, e.lat]) > 380) {
          arr[idx] = spawnOnRoad(type, idx, true);
        }
      }
    };

    advanceList(simCrowd.npcs, 'npc');
    advanceList(simCrowd.vehs, 'veh');

    const filterSafe = arr => arr.filter(e => {
      if (window.Viaduct3D && window.Viaduct3D.isUnderViaduct(e.lon, e.lat)) return false;
      return true;
    });
    if (map.getSource('crowd-npcs')) {
      map.getSource('crowd-npcs').setData(fc(filterSafe(simCrowd.npcs).map((n, i) => pt(n.lon, n.lat, { icon: `px-npc-${i % 6}-f${((i + simCrowd.phase) % 2) + 1}` }))));
    }
    if (map.getSource('crowd-vehs')) {
      map.getSource('crowd-vehs').setData(fc(filterSafe(simCrowd.vehs).map(v => pt(v.lon, v.lat, { icon: v.icon }))));
    }
  };
  stepCrowd();
  simCrowd.timer = setInterval(stepCrowd, 420);
}

// ── 右上小地圖（同步夜間與視角） ──
function initMinimap() {
  if (miniMap || !document.getElementById('minimapMap')) return;
  miniMap = new maplibregl.Map({
    container: 'minimapMap',
    style: {
      version: 8,
      sources: { merged: { type: 'vector', url: getTileUrl() } },
      layers: [
        { id: 'm-bg', type: 'background', paint: { 'background-color': '#f2efe9' } },
        { id: 'm-park', type: 'fill', source: 'merged', 'source-layer': 'park', paint: { 'fill-color': '#cde6c0' } },
        { id: 'm-water', type: 'fill', source: 'merged', 'source-layer': 'water', paint: { 'fill-color': '#aad3df' } },
        { id: 'm-road', type: 'line', source: 'merged', 'source-layer': 'road', paint: { 'line-color': ['match', ['get', 'class'], 'major', '#e8b06a', '#ffffff'], 'line-width': ['match', ['get', 'class'], 'major', 2.2, 1.0] } },
        { id: 'm-bldg', type: 'fill', source: 'merged', 'source-layer': 'building', paint: { 'fill-color': '#d8d2c2', 'fill-opacity': 0.85 } }
      ]
    },
    center: HOME.center, zoom: 14.4, pitch: 0, interactive: false, attributionControl: false, pixelRatio: 1
  });
  miniMap.on('load', () => { miniReady = true; syncMinimapTheme(); syncMinimapPos(); });
}
function syncMinimapTheme() {
  if (!miniMap || !miniReady) return;
  try {
    miniMap.setPaintProperty('m-bg', 'background-color', night ? '#171a21' : '#f2efe9');
    miniMap.setPaintProperty('m-park', 'fill-color', night ? '#1e3325' : '#cde6c0');
    miniMap.setPaintProperty('m-water', 'fill-color', night ? '#16324a' : '#aad3df');
    miniMap.setPaintProperty('m-bldg', 'fill-color', night ? '#3d3a34' : '#d8d2c2');
    miniMap.setPaintProperty('m-road', 'line-color', ['match', ['get', 'class'], 'major', night ? '#6b5322' : '#e8b06a', night ? '#3a3f47' : '#ffffff']);
  } catch (_) {}
}
function syncMinimapPos() {
  if (!miniMap || !miniReady || document.getElementById('minimapWidget').classList.contains('collapsed')) return;
  const c = map.getCenter(), b = Math.round(map.getBearing());
  const k = `${c.lng.toFixed(4)},${c.lat.toFixed(4)},${b}`;
  if (k !== miniLastKey) { miniLastKey = k; miniMap.jumpTo({ center: [c.lng, c.lat], bearing: b }); }
}

// ── 下雨特效 ──
function toggleRainFx() {
  rainOn = !rainOn;
  document.getElementById('btnRainFx').setAttribute('aria-pressed', String(rainOn));
  const cv = document.getElementById('rainCanvas');
  if (!rainOn) { cv.hidden = true; if (rainRaf) cancelAnimationFrame(rainRaf); rainRaf = null; return; }
  cv.hidden = false; cv.width = innerWidth; cv.height = innerHeight;
  rainDrops = Array.from({ length: 90 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, l: 10 + Math.random() * 12, v: 9 + Math.random() * 7 }));
  const ctx = cv.getContext('2d');
  const loop = () => {
    if (!rainOn) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = 'rgba(148, 197, 235, 0.45)'; ctx.lineWidth = 1.1; ctx.beginPath();
    rainDrops.forEach(d => { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y + d.l); d.y += d.v; d.x -= 1.2; if (d.y > cv.height) { d.y = -d.l; d.x = Math.random() * cv.width; } });
    ctx.stroke();
    rainRaf = requestAnimationFrame(loop);
  };
  rainRaf = requestAnimationFrame(loop);
}

let walkOriginPos = null;
function checkNearbyStore() {
  const banner = document.getElementById('nearbyBanner');
  // 剛進步行模式時不自動彈出購買條，等玩家真的走動 ≥ 10 公尺才提示附近門市；開發者幽靈巡航絕不觸發
  if (!walking || ghostMode || (walkOriginPos && haversine(walkOriginPos, playerPos) < 10)) { banner.hidden = true; return; }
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

// ── 🧩 實境解謎寶盒六站（v36 #4） ──
const PUZZLE_BOX_STATIONS_3D = [
  { num: 1, name: '西門紅樓', district: '萬華區', lon: 121.5069, lat: 25.0421, desc: '八角樓與十字樓百年古蹟，實境解謎第一站。' },
  { num: 2, name: '龍山寺', district: '萬華區', lon: 121.4999, lat: 25.0372, desc: '艋舺信仰中心與青草巷老街，實境解謎第二站。' },
  { num: 3, name: '剝皮寮', district: '萬華區', lon: 121.5021, lat: 25.0369, desc: '清代街屋與拱廊建築群，實境解謎第三站。' },
  { num: 4, name: '青山宮', district: '萬華區', lon: 121.4996, lat: 25.0389, desc: '艋舺靈安尊王百年廟宇，實境解謎第四站。' },
  { num: 5, name: '迪化街／永樂市場', district: '大同區', lon: 121.5096, lat: 25.0545, desc: '大稻埕南北貨、中藥與布業中心，實境解謎第五站。' },
  { num: 6, name: '北門（承恩門）', district: '中正區', lon: 121.5112, lat: 25.0477, desc: '台北府城保存最完整的城門古蹟，實境解謎第六站。' }
];

function openPuzzleBox3d() {
  const body = document.getElementById('puzzleBoxBody3d');
  if (body) {
    body.innerHTML = PUZZLE_BOX_STATIONS_3D.map(s => `
      <div class="puzzle-station-card">
        <div>
          <strong>第 ${s.num} 站｜${escapeHtml(s.name)}（${escapeHtml(s.district)}）</strong>
          <small>${escapeHtml(s.desc)}</small>
        </div>
        <button type="button" class="chip active-chip" onclick="window.__navFromPuzzleBox3d('${escapeHtml(s.name)}',${s.lon},${s.lat})">設為導航</button>
      </div>
    `).join('') + '<p style="font-size:12px;color:#5f6368;margin:8px 0 0;">玩法說明：本實境解謎寶盒結合線上雙北實景地圖與實體謎題卡片，玩家須依序走訪六大老城站點（一步一步走、不瞬移）蒐集線索。</p>';
  }
  const modal = document.getElementById('puzzleBoxModal3d');
  if (modal) modal.hidden = false;
}
window.openPuzzleBox3d = openPuzzleBox3d;
window.__navFromPuzzleBox3d = (name, lon, lat) => {
  const modal = document.getElementById('puzzleBoxModal3d');
  if (modal) modal.hidden = true;
  setNav(`寶盒站點：${name}`, lon, lat);
  if (!walking) map.flyTo({ center: [lon, lat], zoom: 16.4, pitch: is3d ? 50 : 0, duration: 850 });
};

// ── 🚇 捷運／🚌 公車逐站搭乘系統（v36 #3 + v35 B7 共用防重複扣款帳本） ──
function chargeTransitFareOnce3d(tripId, fare, label) {
  if (!backpack.transitLedger || typeof backpack.transitLedger !== 'object') backpack.transitLedger = {};
  if (backpack.transitLedger[tripId]) return { ok: true, alreadyCharged: true };
  if (backpack.money < fare) return { ok: false, reason: `餘額不足（需 $${fare}，目前 $${backpack.money}）` };
  backpack.money -= fare;
  backpack.transitLedger[tripId] = { fare, label, at: Date.now() };
  saveBackpack();
  return { ok: true, alreadyCharged: false };
}

function getAllMrtLineStopsForStation(stationName) {
  const clean = String(stationName || '').replace(/^捷運/, '').replace(/站$/, '').trim();
  for (const line of MRT) {
    const groups = Array.isArray(line.branches) && line.branches.length ? line.branches.map(b => b.stations || []) : [line.stations || []];
    for (const sts of groups) {
      const idx = sts.findIndex(s => s && (s.name === stationName || s.name === clean || String(s.name).includes(clean)));
      if (idx >= 0) {
        return {
          lineName: line.name || '台北捷運',
          color: line.color || '#1a73e8',
          stops: sts.filter(s => s && s.lat && s.lon).map(s => ({ name: s.name, code: s.code || '', lat: s.lat, lon: s.lon })),
          startIdx: idx
        };
      }
    }
  }
  return null;
}

function renderTransitRideModal3d() {
  const r = activeRide3d;
  if (!r) return;
  const badge = document.getElementById('transitRideBadge3d');
  const title = document.getElementById('transitRideTitle3d');
  const sub = document.getElementById('transitRideSub3d');
  const body = document.getElementById('transitRideBody3d');
  const foot = document.getElementById('transitRideFoot3d');
  const curStop = r.stops[r.currentIdx];
  const nextStop = r.stops[r.currentIdx + r.dir] || r.stops[r.currentIdx - r.dir] || null;
  const refPos = walking ? playerPos : [map.getCenter().lng, map.getCenter().lat];
  const distM = Math.round(haversine(refPos, [curStop.lon, curStop.lat]));
  const canBoard = distM <= r.thresholdM;

  if (badge) badge.textContent = r.mode === 'mrt' ? `🚇 ${r.lineName}` : `🚌 ${r.lineName}`;
  if (title) title.textContent = r.boarded ? `搭乘中｜目前站：${curStop.name}` : `進站／候車：${curStop.name}`;
  if (sub) {
    sub.textContent = r.boarded
      ? `票價已於進站／上車時扣款 $${r.fare}（防重複扣款）｜目前餘額 $${backpack.money}`
      : `搭乘門檻：距站點 ${r.thresholdM} m 內可上車（目前距此站約 ${distM} m）｜票價 $${r.fare}｜餘額 $${backpack.money}`;
  }

  let statusHtml = '';
  if (r.mode === 'bus') {
    statusHtml = `<div style="font-size:12px;color:#92400e;background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:7px 10px;margin-bottom:8px;">⚠️ 靜態體驗版無即時車機連線，到站時間依班距參考（${escapeHtml(r.interval || '尖峰 3-8 分')}），非即時動態。</div>`;
  }
  if (r.boarded) {
    statusHtml += `<div style="font-size:13px;background:#e8f0fe;border:1px solid #c6dafc;border-radius:8px;padding:8px 10px;margin-bottom:8px;color:#174ea6;">
      <div><strong>目前停靠站：</strong>${escapeHtml(curStop.code ? curStop.code + ' ' : '')}${escapeHtml(curStop.name)}</div>
      <div><strong>下一站：</strong>${nextStop ? escapeHtml((nextStop.code ? nextStop.code + ' ' : '') + nextStop.name) : '已達終點站，可切換方向或下車'}</div>
    </div>`;
  } else if (!canBoard) {
    statusHtml += `<div style="font-size:12.5px;background:#fee2e2;border:1px solid #fca5a5;border-radius:8px;padding:8px 10px;margin-bottom:8px;color:#991b1b;">
      距離本站約 <strong>${distM} m</strong>（須步行至 <strong>${r.thresholdM} m 內</strong>才能進站上車，不瞬移）。可先點下方「設為導航」步行前往。
    </div>`;
  }

  const listHtml = `<div class="transit-stop-list">${r.stops.map((s, idx) => {
    const isCur = idx === r.currentIdx;
    const label = s.code ? `${s.code} ${s.name}` : s.name;
    return `<div class="transit-stop-item${isCur ? ' current' : ''}">
      <span>${isCur ? '📍 ' : ''}${escapeHtml(label)}</span>
      <small>${isCur ? (r.boarded ? '目前所在' : '上車站') : (idx === r.currentIdx + r.dir ? '下一站' : '')}</small>
    </div>`;
  }).join('')}</div>`;

  if (body) body.innerHTML = statusHtml + listHtml;

  if (foot) {
    if (!r.boarded) {
      foot.innerHTML = `
        ${canBoard ? `<button type="button" class="chip active-chip" onclick="window.__boardTransit3d()">${r.mode === 'mrt' ? '🚇 刷卡進站搭乘' : '🚌 上車搭乘'}（-$${r.fare}）</button>` : `<button type="button" class="chip active-chip" onclick="window.__navToTransitStop3d()">步行導航至此站</button>`}
        <button type="button" class="chip" onclick="window.__closeTransitRide3d()">關閉</button>
      `;
    } else {
      const canPrev = r.currentIdx > 0;
      const canNext = r.currentIdx < r.stops.length - 1;
      foot.innerHTML = `
        ${canPrev ? `<button type="button" class="chip" onclick="window.__stepTransit3d(-1)">← 上一站（${escapeHtml(r.stops[r.currentIdx - 1].name)}）</button>` : ''}
        ${canNext ? `<button type="button" class="chip active-chip" onclick="window.__stepTransit3d(1)">下一站（${escapeHtml(r.stops[r.currentIdx + 1].name)}）→</button>` : ''}
        <button type="button" class="chip" style="background:#dc2626;color:#fff;border-color:#dc2626;" onclick="window.__alightTransit3d()">在【${escapeHtml(curStop.name)}】下車</button>
      `;
    }
  }
  const modal = document.getElementById('transitRideModal3d');
  if (modal) modal.hidden = false;
}

window.openMrtRide3d = (stationName) => {
  const info = getAllMrtLineStopsForStation(stationName);
  if (!info || !info.stops.length) { showToast('找不到該捷運站路線資料'); return; }
  const tripId = `mrt3d_${Date.now()}_${info.stops[info.startIdx].name}`;
  activeRide3d = {
    mode: 'mrt',
    tripId,
    lineName: info.lineName,
    fare: 20,
    thresholdM: 200,
    stops: info.stops,
    currentIdx: info.startIdx,
    dir: info.startIdx < info.stops.length - 1 ? 1 : -1,
    boarded: false
  };
  renderTransitRideModal3d();
};

window.openBusRide3d = (routeId) => {
  const route = BUS_ROUTES.find(r => r.id === routeId) || BUS_ROUTES.find(r => String(r.name).includes(String(routeId)));
  if (!route || !Array.isArray(route.stops) || !route.stops.length) { showToast('找不到該公車路線站點'); return; }
  const refPos = walking ? playerPos : [map.getCenter().lng, map.getCenter().lat];
  let bestIdx = 0, bestD = Infinity;
  route.stops.forEach((s, idx) => {
    const d = haversine(refPos, [s.lon, s.lat]);
    if (d < bestD) { bestD = d; bestIdx = idx; }
  });
  activeRide3d = {
    mode: 'bus',
    tripId: `bus3d_${Date.now()}_${route.id}`,
    lineName: route.name,
    interval: route.interval,
    fare: 15,
    thresholdM: 100,
    stops: route.stops.map(s => ({ name: s.name, code: '', lat: s.lat, lon: s.lon })),
    currentIdx: bestIdx,
    dir: bestIdx < route.stops.length - 1 ? 1 : -1,
    boarded: false
  };
  renderTransitRideModal3d();
};

window.__navToTransitStop3d = () => {
  if (!activeRide3d) return;
  const s = activeRide3d.stops[activeRide3d.currentIdx];
  document.getElementById('transitRideModal3d').hidden = true;
  setNav(s.name, s.lon, s.lat);
};
window.__boardTransit3d = () => {
  if (!activeRide3d) return;
  const res = chargeTransitFareOnce3d(activeRide3d.tripId, activeRide3d.fare, `${activeRide3d.lineName} ${activeRide3d.stops[activeRide3d.currentIdx].name}`);
  if (!res.ok) { showToast(res.reason || '餘額不足'); return; }
  activeRide3d.boarded = true;
  showToast(`已上車！扣款 $${activeRide3d.fare}（餘額 $${backpack.money}）`);
  renderTransitRideModal3d();
};
window.__stepTransit3d = (delta) => {
  if (!activeRide3d || !activeRide3d.boarded) return;
  const nextIdx = activeRide3d.currentIdx + delta;
  if (nextIdx < 0 || nextIdx >= activeRide3d.stops.length) return;
  activeRide3d.dir = delta > 0 ? 1 : -1;
  activeRide3d.currentIdx = nextIdx;
  const s = activeRide3d.stops[nextIdx];
  playerPos = [s.lon, s.lat];
  savedWalkPos = [...playerPos];
  if (player) player.setLngLat(playerPos);
  map.easeTo({ center: playerPos, zoom: Math.max(map.getZoom(), 16.6), duration: 480 });
  renderTransitRideModal3d();
};
window.__alightTransit3d = () => {
  if (!activeRide3d) return;
  const s = activeRide3d.stops[activeRide3d.currentIdx];
  playerPos = [s.lon, s.lat];
  savedWalkPos = [...playerPos];
  walkOriginPos = [...playerPos];
  if (player) player.setLngLat(playerPos);
  map.easeTo({ center: playerPos, zoom: Math.max(map.getZoom(), 17.0), duration: 480 });
  document.getElementById('transitRideModal3d').hidden = true;
  showToast(`已在【${s.name}】下車出站（不重複扣款・餘額 $${backpack.money}）`);
  activeRide3d = null;
};
window.__closeTransitRide3d = () => {
  document.getElementById('transitRideModal3d').hidden = true;
};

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
    if (keys.q || camRotDir < 0) map.setBearing(map.getBearing() - 65 * dt);
    if (keys.e || camRotDir > 0) map.setBearing(map.getBearing() + 65 * dt);
    const m = Math.hypot(dx, dy);
    const imgEl = playerEl.querySelector('.pixel-hero-img');
    if (m > 0.05) {
      if (imgEl) {
        heroStepTick += dt * 7;
        imgEl.src = HERO_FRAMES[(Math.floor(heroStepTick) % 2) + 1];
        if (Math.abs(dx) > 0.1) imgEl.style.transform = dx < 0 ? 'scaleX(-1)' : 'scaleX(1)';
      }
      const speed = (ghostMode ? 85 : 28) * dt;
      const brg = map.getBearing() * Math.PI / 180;
      const vx = (dx * Math.cos(brg) - dy * Math.sin(brg)) / m;
      const vy = (dx * Math.sin(brg) + dy * Math.cos(brg)) / m;
      const candX = [playerPos[0] + vx * speed / 100000, playerPos[1]];
      const candY = [playerPos[0], playerPos[1] - vy * speed / 111000];
      const next = [candX[0], candY[1]];
      const hits = (p) => {
        if (ghostMode) return false;
        if (window.Viaduct3D) {
          if (window.Viaduct3D.hitsPier(p[0], p[1])) return 'pier';
          if (window.Viaduct3D.hitsRampBarrier(p[0], p[1])) return 'ramp';
        }
        if (!map.getLayer('building-hit')) return false;
        const px = map.project(p);
        return map.queryRenderedFeatures([[px.x - 4, px.y - 4], [px.x + 4, px.y + 4]], { layers: ['building-hit'] }).length > 0 ? 'building' : false;
      };
      const blockReason = hits(next);
      let moved = null;
      if (!blockReason) moved = next;
      else if (!hits(candX)) moved = candX;
      else if (!hits(candY)) moved = candY;
      const hudEl = document.getElementById('walkHud');
      if (moved) {
        playerPos = moved;
        savedWalkPos = [...playerPos];
        player.setLngLat(playerPos);
        map.setCenter(playerPos);
        updateNav();
        checkNearbyStore();
        if (hudEl) {
          const under = window.Viaduct3D ? window.Viaduct3D.isUnderViaduct(playerPos[0], playerPos[1]) : null;
          playerEl.classList.toggle('under-viaduct', !!under);
          hudEl.textContent = under
            ? `橋下通行中：${under.name}（橋面約 ${under.deckZ.toFixed(1)}m）・橋墩會擋路・Q/E 轉方向`
            : 'WASD / 方向鍵步行・建築與橋墩會擋路・橋下可通行・Q/E 轉方向';
        }
      } else if (hudEl && blockReason === 'pier') {
        hudEl.textContent = '前方為高架橋墩（實體阻擋，請繞行通過橋下）';
      } else if (hudEl && blockReason === 'ramp') {
        hudEl.textContent = '前方為高架匝道護欄（行人禁止進入高架車道）';
      }
    } else if (imgEl) {
      imgEl.src = HERO_FRAMES[0];
    }
  } else if (camRotDir !== 0) {
    map.setBearing(map.getBearing() + camRotDir * 65 * dt);
  }
  requestAnimationFrame(tick);
}

// ── 步行遊戲模式啟動（v36 #2：預設即啟動步行遊戲；切換瀏覽再切回步行保留原位置、不瞬移、不自動跳商店） ──
function findSafeWalkSpawn(pos) {
  const isBlocked = (p) => {
    if (window.Viaduct3D && (window.Viaduct3D.hitsPier(p[0], p[1]) || window.Viaduct3D.hitsRampBarrier(p[0], p[1]))) return true;
    if (map.getLayer('building-hit')) {
      const px = map.project(p);
      if (map.queryRenderedFeatures([[px.x - 4, px.y - 4], [px.x + 4, px.y + 4]], { layers: ['building-hit'] }).length > 0) return true;
    }
    return false;
  };
  if (!isBlocked(pos)) return pos;
  for (let rM = 4; rM <= 24; rM += 4) {
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const cand = [pos[0] + Math.cos(ang) * rM / 100000, pos[1] + Math.sin(ang) * rM / 111000];
      if (!isBlocked(cand)) return cand;
    }
  }
  return pos;
}

function enterWalkMode(isBoot = false) {
  walking = true;
  const btnWalk = document.getElementById('btnWalk');
  if (btnWalk) {
    btnWalk.setAttribute('aria-pressed', 'true');
    btnWalk.innerHTML = '<b>步行中</b>切瀏覽';
    btnWalk.title = '目前為步行遊戲模式；點此切換為瀏覽全圖（僅看地圖、不瞬移進度）';
  }
  document.getElementById('walkHud').style.display = 'block';
  document.getElementById('joy').style.display = 'block';
  map.stop();
  const basePos = savedWalkPos ? [...savedWalkPos] : [...HOME.center];
  playerPos = isBoot ? basePos : findSafeWalkSpawn(basePos);
  savedWalkPos = [...playerPos];
  walkOriginPos = [...playerPos];
  document.getElementById('nearbyBanner').hidden = true;
  if (!player) player = new maplibregl.Marker({ element: playerEl }).setLngLat(playerPos).addTo(map);
  player.setLngLat(playerPos);
  const under = window.Viaduct3D ? window.Viaduct3D.isUnderViaduct(playerPos[0], playerPos[1]) : null;
  playerEl.classList.toggle('under-viaduct', !!under);
  const hudEl = document.getElementById('walkHud');
  if (hudEl) {
    hudEl.textContent = under
      ? `橋下通行中：${under.name}（橋面約 ${under.deckZ.toFixed(1)}m）・橋墩會擋路・Q/E 轉方向`
      : 'WASD / 方向鍵步行・建築與橋墩會擋路・橋下可通行・Q/E 轉方向';
  }
  if (isBoot) {
    if (map.getZoom() < 16.2) map.jumpTo({ center: playerPos, zoom: 16.4, pitch: 48 });
  } else {
    map.easeTo({ center: playerPos, zoom: Math.max(map.getZoom(), 16.4), pitch: 48, duration: 480 });
  }
}

// ── 事件綁定 ──
function bindUI() {
  loadBackpack();
  const d = new Date();
  document.getElementById('datePick').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // v36 #1：僅在 ?dev=1 時顯示開發者幽靈巡航按鈕，一般遊玩完全隱藏
  const btnGhostEl = document.getElementById('btnGhost');
  if (btnGhostEl) btnGhostEl.hidden = !IS_DEV_MODE;

  const btnPuzzle = document.getElementById('btnOpenPuzzleBox3d');
  if (btnPuzzle) btnPuzzle.onclick = openPuzzleBox3d;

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

  document.getElementById('btnWalk').onclick = () => {
    if (walking) {
      exitWalkMode();
      showToast('已切為瀏覽全圖（僅看地圖，不瞬移進度）');
      return;
    }
    enterWalkMode(false);
  };

  // v36 #1：開發者幽靈巡航（僅 ?dev=1 可啟動，正常遊玩完全禁用）
  const toggleGhost = () => {
    if (!IS_DEV_MODE) return;
    ghostMode = !ghostMode;
    if (btnGhostEl) btnGhostEl.setAttribute('aria-pressed', String(ghostMode));
    const devBanner = document.getElementById('devGhostBanner3d');
    if (devBanner) devBanner.hidden = !ghostMode;
    playerEl.classList.toggle('ghost', ghostMode);
    if (ghostMode) {
      document.getElementById('nearbyBanner').hidden = true;
      showToast('🛠️ 開發者幽靈巡航 ON（非正常玩法・不觸發任何解鎖）');
    } else {
      showToast('已關閉開發者幽靈巡航（恢復實體步行）');
    }
  };
  if (btnGhostEl) btnGhostEl.onclick = toggleGhost;
  document.getElementById('btnTerrain').onclick = e => {
    terrainOn = !terrainOn;
    e.currentTarget.setAttribute('aria-pressed', String(terrainOn));
    try { map.setTerrain(terrainOn ? { source: 'terrain-dem', exaggeration: 1.4 } : null); } catch (_) {}
    showToast(terrainOn ? '已開啟 3D 地形起伏' : '已關閉 3D 地形起伏');
  };
  document.getElementById('btnRainFx').onclick = toggleRainFx;
  document.getElementById('btnToggleMinimap').onclick = e => {
    const w = document.getElementById('minimapWidget');
    w.classList.toggle('collapsed');
    e.currentTarget.textContent = w.classList.contains('collapsed') ? '+' : '−';
    if (!w.classList.contains('collapsed')) syncMinimapPos();
  };
  document.getElementById('minimapStage').onclick = () => document.getElementById('btnWalk').click();
  const bindRot = (id, dir) => {
    const el = document.getElementById(id); let t0 = 0;
    const s = e => { e.preventDefault(); t0 = Date.now(); camRotDir = dir; };
    const end = () => { if (camRotDir === dir) camRotDir = 0; if (Date.now() - t0 < 200) map.easeTo({ bearing: map.getBearing() + dir * 25, duration: 220 }); };
    el.addEventListener('mousedown', s); el.addEventListener('touchstart', s, { passive: false });
    window.addEventListener('mouseup', end); window.addEventListener('touchend', end);
  };
  bindRot('btnRotL', -1); bindRot('btnRotR', 1);
  document.getElementById('btnRotN').onclick = () => map.easeTo({ bearing: 0, duration: 300 });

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

  // 搜尋框（支援公車路線 307、道路／高架橋／跨河橋名、車站、照片點、案件、臺↔台容錯，並支援按 Enter 直接定位）
  const q = document.getElementById('q'), results = document.getElementById('results');
  const queryIndex = (rawVal) => {
    const v = normSearchStr(rawVal);
    if (!v) return [];
    const scored = [];
    for (const x of INDEX) {
      const nName = normSearchStr(x.name);
      const nAlias = normSearchStr(x.aliases || '');
      const nSub = normSearchStr(x.sub || '');
      const nNum = normSearchStr(x.routeNum || '');
      let score = 0;
      if (nNum && nNum === v) score = 120;
      else if (nName === v) score = 100;
      else if (nName.startsWith(v)) score = 80;
      else if (nName.includes(v)) score = 60;
      else if (nAlias.includes(v)) score = 55;
      else if (nSub.includes(v)) score = 30;
      if (score > 0) scored.push({ x, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 12).map(s => s.x);
  };
  const selectSearchItem = (x) => {
    results.innerHTML = '';
    q.value = x.name;
    // v34 #12：搜尋點開案件僅開啟卷宗視窗，不自動設定導航目標（由玩家於彈窗內自行點選「設為導航目標」）
    if (x.kind === 'case') {
      openCaseModal(x.id);
      return;
    }
    if (x.kind === 'bus') {
      showInfo(x.name, x.body, `
        <button type="button" class="chip active-chip" onclick="window.openBusRide3d('${escapeHtml(x.id)}')">🚌 上車搭乘（逐站）</button>
        <button type="button" class="chip" onclick="window.setNav('${escapeHtml(x.name)}',${x.lon},${x.lat})">設為導航</button>
      `);
      if (!walking) map.flyTo({ center: [x.lon, x.lat], zoom: 16.0, pitch: is3d ? 48 : 0, duration: 800 });
      return;
    }
    if (x.kind === 'photo') {
      showInfo(x.name, `📷 照片待補（非載入失敗）｜${x.body}（尚待 Alan 實拍並確認景點後上架）`, `
        <button type="button" class="chip active-chip" onclick="window.setNav('${escapeHtml(x.name)}',${x.lon},${x.lat})">設為導航</button>
      `);
      if (!walking) map.flyTo({ center: [x.lon, x.lat], zoom: 16.6, pitch: is3d ? 48 : 0, duration: 800 });
      return;
    }
    if (x.kind === 'station' && x.stationName && getAllMrtLineStopsForStation(x.stationName)) {
      showInfo(x.name, x.body, `
        <button type="button" class="chip active-chip" onclick="window.openMrtRide3d('${escapeHtml(x.stationName)}')">🚇 進站搭捷運（逐站）</button>
        <button type="button" class="chip" onclick="window.setNav('${escapeHtml(x.name)}',${x.lon},${x.lat})">設為導航</button>
      `);
      if (!walking) map.flyTo({ center: [x.lon, x.lat], zoom: 16.4, pitch: is3d ? 48 : 0, duration: 800 });
      return;
    }
    if (walking) {
      setNav(x.name, x.lon, x.lat);
    } else {
      const targetZoom = x.zoom || (x.kind === 'sector' ? 14.5 : (x.kind === 'road' ? 16.2 : 16.5));
      const targetPitch = is3d ? (x.pitch || (x.kind === 'road' ? 56 : 45)) : 0;
      map.flyTo({ center: [x.lon, x.lat], zoom: targetZoom, pitch: targetPitch, duration: 850 });
    }
    showInfo(x.name, x.body, `<button type="button" class="chip active-chip" onclick="window.setNav('${escapeHtml(x.name)}',${x.lon},${x.lat})">設為導航</button>`);
  };
  q.addEventListener('input', () => {
    const matches = queryIndex(q.value);
    results.innerHTML = '';
    matches.forEach(x => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'result';
      b.textContent = x.name;
      const sm = document.createElement('small');
      sm.textContent = x.sub;
      b.appendChild(sm);
      b.onclick = () => selectSearchItem(x);
      results.appendChild(b);
    });
  });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const matches = queryIndex(q.value);
      if (matches.length > 0) selectSearchItem(matches[0]);
      else if (q.value.trim()) showToast(`找不到「${q.value.trim()}」`);
    }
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
    ['caseModal', 'bagModal', 'shopModal', 'puzzleBoxModal3d', 'transitRideModal3d'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
  };
  ['btnCloseCaseModal', 'btnCaseCloseFoot', 'btnCloseBagModal', 'btnCloseShopModal', 'btnClosePuzzleBox3d', 'btnPuzzleBoxCloseFoot3d', 'btnCloseTransitRide3d'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.onclick = closeModals;
  });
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

  // 鍵盤與搖桿（v36 #1：一般遊玩按 G 不啟動幽靈模式，僅 ?dev=1 可用）
  addEventListener('keydown', e => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'Escape') { closeModals(); document.getElementById('info').style.display = 'none'; return; }
    const k = normKey(e);
    if (k === 'g') {
      if (!IS_DEV_MODE) return;
      e.preventDefault();
      toggleGhost();
      return;
    }
    keys[k] = true;
  });
  addEventListener('keyup', e => { keys[normKey(e)] = false; if (e.key) keys[e.key.toLowerCase()] = false; });

  const joy = document.getElementById('joy'), knob = document.getElementById('joyKnob');
  let joyId = null;
  let joyMouseDown = false;
  const moveJoyXY = (clientX, clientY) => {
    const r = joy.getBoundingClientRect();
    let dx = clientX - (r.left + r.width / 2), dy = clientY - (r.top + r.height / 2);
    const maxR = r.width * 0.34, m = Math.hypot(dx, dy);
    if (m > maxR) { dx *= maxR / m; dy *= maxR / m; }
    knob.style.left = `${(r.width - knob.offsetWidth) / 2 + dx}px`;
    knob.style.top = `${(r.height - knob.offsetHeight) / 2 + dy}px`;
    joyVec = [dx / maxR, dy / maxR];
  };
  const endJoy = () => { joyId = null; joyMouseDown = false; joyVec = [0, 0]; knob.style.left = ''; knob.style.top = ''; };
  joy.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    joyId = e.pointerId;
    try { joy.setPointerCapture(joyId); } catch (_) {}
    moveJoyXY(e.clientX, e.clientY);
  });
  joy.addEventListener('pointermove', e => {
    if (e.pointerId === joyId) {
      e.preventDefault();
      e.stopPropagation();
      moveJoyXY(e.clientX, e.clientY);
    }
  });
  joy.addEventListener('pointerup', e => { if (e.pointerId === joyId) { e.stopPropagation(); endJoy(); } });
  joy.addEventListener('pointercancel', endJoy);
  // Touch & mouse fallbacks so both real phones and desktop pointer emulation actuate the joystick cleanly
  joy.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); joyMouseDown = true; moveJoyXY(e.clientX, e.clientY); });
  window.addEventListener('mousemove', e => { if (joyMouseDown) moveJoyXY(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { if (joyMouseDown) endJoy(); });
  joy.addEventListener('touchstart', e => {
    if (!e.touches || !e.touches.length) return;
    e.preventDefault();
    e.stopPropagation();
    moveJoyXY(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: false });
  joy.addEventListener('touchmove', e => {
    if (!e.touches || !e.touches.length) return;
    e.preventDefault();
    e.stopPropagation();
    moveJoyXY(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: false });
  joy.addEventListener('touchend', e => { e.stopPropagation(); endJoy(); });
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
      const el = document.getElementById('loading');
      if (el) el.style.display = 'none';
      updateLiveHud3d(true);
    }
  } catch (_) {}
}

function retryPmtilesWithFreshCache() {
  if (retriedPmtiles) return;
  retriedPmtiles = true;
  pmtilesBustSuffix = PMTILES_VER + '-' + Date.now();
  const el = document.getElementById('loading');
  const txt = document.getElementById('loadingText');
  if (el) el.style.display = 'flex';
  if (txt) txt.textContent = '圖磚快取更新中，正在自動重抓…';
  const c = map.getCenter(), z = map.getZoom(), p = map.getPitch(), b = map.getBearing();
  map.setStyle(styleFor(night ? NIGHT : DAY), { diff: false });
  map.once('style.load', () => {
    map.jumpTo({ center: c, zoom: z, pitch: p, bearing: b });
    addGameLayers();
    updateSun();
    if (terrainOn) try { map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 }); } catch (_) {}
  });
  syncMinimapTheme();
}

function syncMapPadding() {
  try {
    const desk = window.innerWidth > 640;
    map.setPadding({ top: 12, bottom: 28, left: desk ? 404 : 10, right: desk ? 92 : 68 });
  } catch (_) {}
  updateSafeAreaLabels();
}
window.addEventListener('resize', syncMapPadding);

// v34 #7 + v37 #7 & #8：副檔即時 HUD 狀態列（初載入未就緒標示「載入中」不顯示 0；切換夜間／模式不歸 0；節流避免頻繁 queryRenderedFeatures 卡頓）
let _lastBldgQueryAt = 0;
function updateLiveHud3d(includeMapQuery = false) {
  const clockEl = document.getElementById('hud3dClock');
  if (clockEl) {
    try {
      const nowStr = new Intl.DateTimeFormat('zh-TW', {
        timeZone: 'Asia/Taipei', hour12: false,
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).format(new Date());
      clockEl.textContent = `🕒 ${nowStr}`;
    } catch (_) {
      const d = new Date();
      clockEl.textContent = `🕒 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    }
  }
  const busEl = document.getElementById('hud3dBusCount');
  if (busEl) {
    const streetVehs = Array.isArray(simCrowd.vehs) ? simCrowd.vehs.length : 0;
    const viaductVehs = (window.Viaduct3D && Array.isArray(window.Viaduct3D.vehicles)) ? window.Viaduct3D.vehicles.length : 0;
    const totalVehs = streetVehs + viaductVehs;
    if (!tilesBootReady && totalVehs === 0) {
      busEl.textContent = '🚌 車隊載入中';
    } else {
      busEl.textContent = `🚌 模擬車隊 ${totalVehs} 輛`;
      busEl.title = `街道模擬車輛 ${streetVehs} 輛 ＋ 高架橋 3D 車流 ${viaductVehs} 輛（靜態頁無 eBus 即時後端）`;
    }
  }
  if (includeMapQuery) {
    const bldgEl = document.getElementById('hud3dBldgCount');
    if (bldgEl) {
      if (!tilesBootReady) {
        bldgEl.textContent = '🏢 建物載入中';
        return;
      }
      const nowTs = Date.now();
      if (nowTs - _lastBldgQueryAt < 650 && lastValidBldgCount != null) return;
      _lastBldgQueryAt = nowTs;
      if (map && map.getLayer && map.getLayer('building-3d')) {
        try {
          const feats = map.queryRenderedFeatures({ layers: ['building-3d'] });
          const seen = new Set();
          for (let i = 0; i < feats.length; i++) {
            const id = feats[i].id != null ? feats[i].id : (feats[i].properties && feats[i].properties.id) || i;
            seen.add(id);
          }
          if (seen.size > 0) {
            lastValidBldgCount = seen.size;
            bldgEl.textContent = `🏢 可視 ${seen.size} 棟`;
          } else if (styleSwitching || (map.getZoom() >= 13 && lastValidBldgCount != null)) {
            // v37 #7：切換日夜樣式或圖磚重建瞬間保留上次有效棟數，絕不誤歸 0
            bldgEl.textContent = `🏢 可視 ${lastValidBldgCount} 棟`;
          } else if (map.getZoom() < 13) {
            bldgEl.textContent = '🏢 放大可見建物';
          }
        } catch (_) {}
      }
    }
  }
}
updateLiveHud3d(false);
setInterval(() => updateLiveHud3d(false), 1000);

map.on('load', () => {
  addGameLayers();
  checkTilesReady();
  syncMapPadding();
  const mode = QP.get('mode');
  if (QP.get('hour')) document.getElementById('hour').value = QP.get('hour');
  if (QP.get('date')) document.getElementById('datePick').value = QP.get('date');
  if (['shade', 'rain', 'night'].includes(mode)) setCoolMode(mode);
  else updateSun();
  if (QP.get('night') === '1' && coolMode !== 'night') document.getElementById('btnNight').click();
  if (QP.get('stores') === '1') document.getElementById('chipStores').click();
  // v36 #2：預設即進入步行遊戲模式（都會調查員出現、街道層級、搖桿＋WASD、建築擋路），除非明確傳入 ?browse=1 或 ?walk=0
  if (!DEFAULT_BROWSE_ONLY) {
    enterWalkMode(true);
  } else {
    exitWalkMode();
  }
  const r = QP.get('route');
  if (r) {
    const n = r.split(',').map(Number);
    if (n.length === 4 && n.every(Number.isFinite)) {
      routePts = [[n[0], n[1]], [n[2], n[3]]];
      drawRoute();
      map.once('idle', computeRoute);
    }
  }
  setTimeout(initMinimap, 900);
  setTimeout(() => { if (!tilesBootReady) retryPmtilesWithFreshCache(); }, 6500);
});

map.on('idle', () => { checkTilesReady(); updateLiveHud3d(true); });
map.on('sourcedata', e => { if (!tilesBootReady && e && e.sourceId === 'merged' && e.isSourceLoaded) checkTilesReady(); });

map.on('error', e => {
  const msg = (e && e.error && e.error.message) ? e.error.message : '';
  if (/etag|mismatch|416|Failed to fetch|pmtiles/i.test(msg)) {
    retryPmtilesWithFreshCache();
  }
});

// #16（v35）：50° 以上大斜視角隱藏貼路面的路名（避免壓成細線），改以直立出口與地標導引
function updateObliqueRoadLabels() {
  if (!map) return;
  const highPitch = map.getPitch() >= 50;
  const vis = highPitch ? 'none' : 'visible';
  for (const id of ['road-label-major', 'road-label-secondary', 'road-label-minor']) {
    if (map.getLayer(id)) {
      try { map.setLayoutProperty(id, 'visibility', vis); } catch (_) {}
    }
  }
}

map.on('zoomend', () => { updateSun(); updateSafeAreaLabels(); updateObliqueRoadLabels(); updateLiveHud3d(true); });
map.on('moveend', () => { updateSafeAreaLabels(); updateObliqueRoadLabels(); updateLiveHud3d(true); });
map.on('pitch', updateObliqueRoadLabels);
map.on('move', syncMinimapPos);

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
  showInfo(`${p.code} ${p.name}`, '台北捷運站・距離 200m 內可進站逐站搭乘（不瞬移）。', `
    <button type="button" class="chip active-chip" onclick="window.openMrtRide3d('${escapeHtml(p.name)}')">🚇 進站搭捷運（逐站）</button>
    <button type="button" class="chip" onclick="window.setNav('${escapeHtml(p.name)}',${lon},${lat})">設為導航</button>
  `);
});
const onPhotoSpotClick = e => {
  if (routePicking || measureActive) return;
  const p = e.features[0].properties;
  const [lon, lat] = e.features[0].geometry.coordinates;
  showInfo(`📷 ${p.name}（照片點）`, `📷 照片待補（非載入失敗）｜${p.desc || ''}（尚待 Alan 實拍並確認景點後上架）`, `
    <button type="button" class="chip active-chip" onclick="window.setNav('${escapeHtml(p.name)}',${lon},${lat})">設為導航</button>
  `);
};
map.on('click', 'special-dot', onPhotoSpotClick);
map.on('click', 'special-lbl', onPhotoSpotClick);

for (const id of ['case-pin', 'store-dot', 'station-dot', 'special-dot', 'special-lbl']) {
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
window.__getWalkState = () => ({ walking, playerPos: [...playerPos], backpack: { ...backpack } });
// #18（v35）：提供真實 requestAnimationFrame 鏡頭幀率量測介面（實機與桌面瀏覽器皆可直接量測）
window.__measureCameraFps = (durationMs = 1500) => new Promise(resolve => {
  const deltas = [];
  let startTs = null;
  let prevTs = null;
  const startBearing = map ? map.getBearing() : 0;
  const step = (ts) => {
    if (startTs === null) { startTs = ts; prevTs = ts; }
    else {
      deltas.push(ts - prevTs);
      prevTs = ts;
    }
    const elapsed = ts - startTs;
    if (map) {
      map.jumpTo({ bearing: startBearing + (elapsed / durationMs) * 45 });
    }
    if (elapsed < durationMs) {
      requestAnimationFrame(step);
    } else {
      const sorted = [...deltas].sort((a, b) => a - b);
      const avgMs = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 0;
      const p95Ms = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
      const maxMs = sorted.length ? sorted[sorted.length - 1] : 0;
      const dropped = deltas.filter(d => d > 33.4).length;
      resolve({
        frames: deltas.length,
        elapsedMs: Math.round(elapsed),
        avgFps: avgMs > 0 ? Number((1000 / avgMs).toFixed(1)) : 0,
        p95FrameMs: Number(p95Ms.toFixed(1)),
        maxFrameMs: Number(maxMs.toFixed(1)),
        droppedOver30fps: dropped
      });
    }
  };
  requestAnimationFrame(step);
});
