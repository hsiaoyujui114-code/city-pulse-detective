/**
 * Build real OpenStreetMap elevated roads, viaducts, ramps, and cross-river bridges
 * for Taipei & New Taipei (strictly OSM via Overpass API, ZERO NLSC).
 *
 * Output: data/viaducts-shuangbei.json
 * Format: compact JSON with unified 3D centerline vertices [lon, lat, zMeters]
 * used identically by 3D rendering, guardrails, piers, elevated traffic,
 * walking collision, and sunny-mode ground shadows.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');

const BBOX = { south: 24.94, west: 121.40, north: 25.16, east: 121.66 };
const OUT_PATH = path.resolve(__dirname, '..', 'data', 'viaducts-shuangbei.json');

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

const QUERY = `[out:json][timeout:120];
(
  way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link)$"]["bridge"~"^(yes|viaduct|cantilever|cable_stayed|suspension|arch|truss|movable|low_water_crossing)$"]["tunnel"!~"^(yes|building_passage|avalanche_protector)$"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link)$"]["layer"~"^[1-5]$"]["tunnel"!~"^(yes|building_passage|avalanche_protector)$"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
  way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link)$"]["level"~"^[1-5]$"]["tunnel"!~"^(yes|building_passage|avalanche_protector)$"](${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east});
);
out body;
>;
out skel qt;`;

function postOverpass(url, q) {
  return new Promise((resolve, reject) => {
    const body = 'data=' + encodeURIComponent(q);
    const u = new URL(url);
    const req = https.request({
      hostname: u.hostname,
      path: u.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
        'User-Agent': 'city-pulse-detective-osm-viaduct-builder/1.0'
      },
      timeout: 130000
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode}: ${text.slice(0, 300)}`));
        }
        try { resolve(JSON.parse(text)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Overpass request timeout')); });
    req.write(body);
    req.end();
  });
}

function haversineM(lon1, lat1, lon2, lat2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

const RIVER_BRIDGE_KEYWORDS = [
  '忠孝橋', '台北橋', '臺北橋', '華江橋', '華中橋', '中興橋', '重陽橋',
  '中正橋', '福和橋', '永福橋', '光復橋', '萬板大橋', '華翠大橋', '新北大橋',
  '民權大橋', '麥帥一橋', '麥帥二橋', '成美橋', '南湖大橋', '大直橋', '百齡橋',
  '承德橋', '中山橋', '關渡大橋', '社子大橋', '重新橋', '大漢橋', '新海橋',
  '浮洲橋', '城林橋', '秀朗橋', '碧潭大橋', '景美橋', '寶橋', '成功橋',
  '長壽橋', '彩虹橋', '圓山橋', '新生橋', '松江大橋', '南港橋'
];

function isMajorRiverBridge(name, bridgeTag, lengthM) {
  if (name && RIVER_BRIDGE_KEYWORDS.some(k => name.includes(k))) return true;
  if (bridgeTag && /^(cable_stayed|suspension|arch|truss|cantilever)$/.test(bridgeTag)) return true;
  if (name && (name.endsWith('大橋') || name.endsWith('橋')) && lengthM >= 140) return true;
  return false;
}

function parseLayer(tags) {
  let l = parseFloat(tags.layer);
  if (!Number.isFinite(l)) l = parseFloat(tags.level);
  if (!Number.isFinite(l)) l = 1;
  if (l < 0) return -1;
  return Math.max(1, Math.min(4, Math.round(l)));
}

function estimateDeckHeight(tags, riverBridge) {
  const layer = parseLayer(tags);
  if (layer < 0) return 0;
  const hw = tags.highway || '';
  const isLink = hw.endsWith('_link');
  if (layer >= 3) return 19.5;
  if (layer === 2) return 14.0;
  if (riverBridge) return 9.8;
  if (hw === 'motorway' || hw === 'trunk') return 8.6;
  if (isLink) return 7.4;
  if (hw === 'primary') return 7.6;
  return 6.8;
}

function estimateDeckWidth(tags) {
  const hw = tags.highway || '';
  const isLink = hw.endsWith('_link');
  const oneway = tags.oneway === 'yes' || tags.oneway === '1' || hw === 'motorway' || isLink;
  let lanes = parseInt(tags.lanes, 10);
  if (!Number.isFinite(lanes) || lanes <= 0) {
    if (isLink) lanes = 1.5;
    else if (hw === 'motorway') lanes = oneway ? 3 : 6;
    else if (hw === 'trunk') lanes = oneway ? 2 : 4;
    else if (hw === 'primary') lanes = oneway ? 2 : 4;
    else lanes = oneway ? 1.5 : 2;
  }
  const laneW = isLink ? 3.6 : 3.45;
  const shoulder = isLink ? 1.6 : 2.2;
  return Math.max(5.2, Math.min(24.0, +(lanes * laneW + shoulder).toFixed(1)));
}

function isNearBboxEdge(lon, lat) {
  return (
    lat <= BBOX.south + 0.003 || lat >= BBOX.north - 0.003 ||
    lon <= BBOX.west + 0.003 || lon >= BBOX.east - 0.003
  );
}

/**
 * Resample polyline so long straight spans get intermediate points (~28m)
 * for smooth ramp sloping & accurate ground-shadow / bridge-arch profiles,
 * while simplifying dense unnecessary micro-vertices (<4m).
 */
function cleanAndResample(coords, targetMaxStepM = 32, minKeepM = 4) {
  if (coords.length < 2) return coords;
  // 1. Remove near-duplicate points
  const dedup = [coords[0]];
  for (let i = 1; i < coords.length - 1; i++) {
    const prev = dedup[dedup.length - 1];
    if (haversineM(prev[0], prev[1], coords[i][0], coords[i][1]) >= minKeepM) {
      dedup.push(coords[i]);
    }
  }
  dedup.push(coords[coords.length - 1]);

  // 2. Subdivide long segments for smooth slopes/arches
  const out = [dedup[0]];
  for (let i = 0; i < dedup.length - 1; i++) {
    const a = dedup[i], b = dedup[i + 1];
    const d = haversineM(a[0], a[1], b[0], b[1]);
    if (d > targetMaxStepM) {
      const n = Math.ceil(d / targetMaxStepM);
      for (let k = 1; k < n; k++) {
        const t = k / n;
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    out.push(b);
  }
  return out;
}

(async () => {
  let raw = null;
  for (const ep of OVERPASS_ENDPOINTS) {
    try {
      console.log('Querying Overpass:', ep);
      raw = await postOverpass(ep, QUERY);
      console.log('Received', raw.elements.length, 'elements from', ep);
      break;
    } catch (e) {
      console.warn('Overpass failed on', ep, ':', e.message);
    }
  }
  if (!raw) {
    console.error('All Overpass endpoints failed!');
    process.exit(1);
  }

  const nodeMap = new Map();
  const waysRaw = [];
  for (const el of raw.elements) {
    if (el.type === 'node') {
      nodeMap.set(el.id, [el.lon, el.lat]);
    } else if (el.type === 'way' && el.tags && Array.isArray(el.nodes) && el.nodes.length >= 2) {
      const t = el.tags;
      // Strict exclusion: no tunnels, no negative layers
      if (t.tunnel && t.tunnel !== 'no') continue;
      const layerNum = parseFloat(t.layer);
      if (Number.isFinite(layerNum) && layerNum < 0) continue;
      waysRaw.push(el);
    }
  }

  // First pass: compute basic properties and node connectivity in the elevated graph
  const nodeUsage = new Map(); // nodeId -> [{ wayIdx, height, isLink, isEndpoint }]
  const parsedWays = [];

  for (const w of waysRaw) {
    const pts = [];
    for (const nid of w.nodes) {
      const c = nodeMap.get(nid);
      if (c) pts.push(c);
    }
    if (pts.length < 2) continue;

    let lengthM = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      lengthM += haversineM(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    }
    // Skip tiny culvert bridges (< 18m) on minor roads unless part of a multi-segment viaduct
    const hw = w.tags.highway || '';
    const isLink = hw.endsWith('_link');
    const name = (w.tags.name || w.tags['name:zh'] || w.tags.ref || '').trim();
    const riverBridge = isMajorRiverBridge(name, w.tags.bridge || '', lengthM);
    const nominalZ = estimateDeckHeight(w.tags, riverBridge);
    if (nominalZ <= 0) continue;

    const idx = parsedWays.length;
    const rec = {
      id: w.id,
      name,
      hw,
      isLink,
      riverBridge,
      bridge: w.tags.bridge || 'yes',
      layer: parseLayer(w.tags),
      oneway: (w.tags.oneway === 'yes' || w.tags.oneway === '1' || hw === 'motorway' || isLink) ? 1 : 0,
      width: estimateDeckWidth(w.tags),
      nominalZ,
      lengthM,
      nodeIds: w.nodes,
      pts
    };
    parsedWays.push(rec);

    // Record all nodes (especially endpoints and mid-junctions)
    for (let i = 0; i < w.nodes.length; i++) {
      const nid = w.nodes[i];
      if (!nodeUsage.has(nid)) nodeUsage.set(nid, []);
      nodeUsage.get(nid).push({
        wayIdx: idx,
        nominalZ,
        isLink,
        isEndpoint: (i === 0 || i === w.nodes.length - 1)
      });
    }
  }

  // Filter out isolated tiny culverts (< 22m and both endpoints degree 1)
  const keptWays = parsedWays.filter(w => {
    if (w.lengthM >= 22 || w.riverBridge || w.hw === 'motorway' || w.hw === 'trunk') return true;
    const startDeg = (nodeUsage.get(w.nodeIds[0]) || []).length;
    const endDeg = (nodeUsage.get(w.nodeIds[w.nodeIds.length - 1]) || []).length;
    return startDeg > 1 || endDeg > 1;
  });

  // Re-index nodeUsage on keptWays
  const keptUsage = new Map();
  keptWays.forEach((w, idx) => {
    w.nodeIds.forEach((nid, i) => {
      if (!keptUsage.has(nid)) keptUsage.set(nid, []);
      keptUsage.get(nid).push({ wayIdx: idx, nominalZ: w.nominalZ, isLink: w.isLink, isEndpoint: (i === 0 || i === w.nodeIds.length - 1) });
    });
  });

  // Resolve target Z at every endpoint node:
  // - If endpoint connects ONLY to this way (degree 1) and is not clipped at bbox edge => ground touchdown (0.0m)!
  // - If endpoint connects to other elevated way(s):
  //   - For a ramp (*_link) connecting to a main road, match the main road's nominalZ!
  //   - Otherwise use the max/connected deck height so decks meet seamlessly without steps!
  function resolveEndpointZ(w, nid, coord) {
    if (isNearBboxEdge(coord[0], coord[1])) return w.nominalZ;
    const uses = keptUsage.get(nid) || [];
    const others = uses.filter(u => u.wayIdx !== w._idx);
    if (others.length === 0) {
      // Touchdown / abutment to ground road!
      return 0.0;
    }
    const nonLinkOthers = others.filter(u => !u.isLink);
    if (nonLinkOthers.length > 0) {
      // Match the connected main deck's height cleanly
      return nonLinkOthers.reduce((acc, u) => acc + u.nominalZ, 0) / nonLinkOthers.length;
    }
    // Connected to other ramp(s): average nominalZ
    const sum = uses.reduce((acc, u) => acc + u.nominalZ, 0);
    return sum / uses.length;
  }

  keptWays.forEach((w, idx) => { w._idx = idx; });

  // Build final 3D polylines with smooth ramp transitions & gentle river-bridge arches
  const segments = [];
  for (const w of keptWays) {
    const startId = w.nodeIds[0];
    const endId = w.nodeIds[w.nodeIds.length - 1];
    const startZ = resolveEndpointZ(w, startId, w.pts[0]);
    const endZ = resolveEndpointZ(w, endId, w.pts[w.pts.length - 1]);

    // Resample for smooth elevation curve
    const resampled = cleanAndResample(w.pts, (w.isLink || startZ === 0 || endZ === 0) ? 18 : 34, 3.5);
    const cumD = [0];
    for (let i = 1; i < resampled.length; i++) {
      cumD.push(cumD[i - 1] + haversineM(resampled[i - 1][0], resampled[i - 1][1], resampled[i][0], resampled[i][1]));
    }
    const totalLen = cumD[cumD.length - 1] || 1;

    const coords3d = resampled.map((c, i) => {
      const d = cumD[i];
      const t = d / totalLen;
      let z = w.nominalZ;

      if (w.isLink && Math.abs(startZ - endZ) >= 0.5) {
        // Full-length smooth ramp slope between startZ and endZ (no sudden jump!)
        z = startZ + (endZ - startZ) * smoothstep(t);
      } else {
        // Smooth transition near either ground-connected abutment or height-changing junction
        const rampDistStart = startZ < 0.5 ? Math.min(85, totalLen * 0.42) : Math.min(45, totalLen * 0.35);
        const rampDistEnd = endZ < 0.5 ? Math.min(85, totalLen * 0.42) : Math.min(45, totalLen * 0.35);

        let zFromStart = w.nominalZ;
        if (Math.abs(startZ - w.nominalZ) >= 0.3 && d < rampDistStart) {
          zFromStart = startZ + (w.nominalZ - startZ) * smoothstep(d / Math.max(1, rampDistStart));
        }
        let zFromEnd = w.nominalZ;
        const dFromEnd = totalLen - d;
        if (Math.abs(endZ - w.nominalZ) >= 0.3 && dFromEnd < rampDistEnd) {
          zFromEnd = endZ + (w.nominalZ - endZ) * smoothstep(dFromEnd / Math.max(1, rampDistEnd));
        }
        // Blend cleanly if both ends transition on a short span
        if (d < rampDistStart && dFromEnd < rampDistEnd) {
          z = Math.min(zFromStart, zFromEnd);
        } else if (d < rampDistStart) {
          z = zFromStart;
        } else if (dFromEnd < rampDistEnd) {
          z = zFromEnd;
        }

        // Subtle realistic parabolic arch over major cross-river spans
        if (w.riverBridge && totalLen >= 180) {
          const arch = 2.2 * Math.sin(Math.PI * t);
          z += arch;
        }
      }

      return [
        +c[0].toFixed(6),
        +c[1].toFixed(6),
        +Math.max(0, z).toFixed(2)
      ];
    });

    // Determine kind: 'river' | 'ramp' | 'viaduct'
    const kind = w.riverBridge ? 'river' : (w.isLink ? 'ramp' : 'viaduct');

    segments.push({
      id: w.id,
      n: w.name,
      k: kind,
      l: w.layer,
      w: w.width,
      ow: w.oneway,
      p: coords3d
    });
  }

  // Coverage verification for all v29 named corridors
  const REQUIRED_CORRIDORS = [
    '建國高架', '市民大道', '環河快速', '洲美快速',
    '忠孝橋', '台北橋', '臺北橋', '華江橋', '華中橋', '中興橋', '重陽橋', '國道'
  ];
  console.log('\n=== Coverage Check (v29 Required Corridors) ===');
  for (const kw of REQUIRED_CORRIDORS) {
    const matched = segments.filter(s => s.n && s.n.includes(kw));
    const totalPts = matched.reduce((a, s) => a + s.p.length, 0);
    console.log(`  ${kw}: ${matched.length} segments (${totalPts} vertices)`);
  }

  const countsByKind = { viaduct: 0, river: 0, ramp: 0 };
  let totalVertices = 0;
  let slopedRamps = 0;
  for (const s of segments) {
    countsByKind[s.k] = (countsByKind[s.k] || 0) + 1;
    totalVertices += s.p.length;
    const z0 = s.p[0][2], z1 = s.p[s.p.length - 1][2];
    if (s.k === 'ramp' && Math.abs(z0 - z1) >= 2.0) slopedRamps++;
  }

  const output = {
    source: 'OpenStreetMap (Overpass API) — ODbL',
    generatedAt: new Date().toISOString(),
    bbox: BBOX,
    stats: {
      segments: segments.length,
      vertices: totalVertices,
      countsByKind,
      slopedRamps
    },
    segments
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(output));
  const kb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  console.log(`\nWrote ${OUT_PATH} (${kb} KB)`);
  console.log('Stats:', JSON.stringify(output.stats));
})();
