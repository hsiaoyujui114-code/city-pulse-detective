/* ==========================================================================
   雙北真實 OSM 立體高架橋、高架快速道路、跨河橋梁與匝道系統（v29）
   資料來源：OpenStreetMap (data/viaducts-shuangbei.json，嚴格零 NLSC)
   渲染引擎：MapLibre GL JS CustomLayer + Three.js（分區空間網格裁切 LOD）
   統一高度資料（z）：同時驅動橋面厚度、護欄、橋墩、橋上 3D 車輛、
   步行橋下通行／橋墩碰撞、以及晴天找蔭即時同步陰影。
   ========================================================================== */
(function (global) {
  'use strict';

  const ORIGIN_LNG = 121.5170;
  const ORIGIN_LAT = 25.0468;
  const CELL_SIZE_M = 1400; // 1.4 km spatial chunk grid for mobile-friendly culling
  const PIER_HASH_DEG = 0.0005; // ~55m collision hash cell

  // High-clarity architectural concrete palettes (crisp separation between deck top, box-girder fascia, piers & river footings)
  const PALETTE_DAY = {
    deckTop: 0x8a93a0,
    deckSide: 0x3b4452,
    guardrail: 0xbac3cf,
    pier: 0x949fae,
    pierCap: 0x768190,
    pierFoot: 0xaab4c2,
    laneMark: 0xf8fafc,
    shadowColor: 0x0d1e33,
    shadowOpacity: 0.66
  };
  const PALETTE_NIGHT = {
    deckTop: 0x525d6d,
    deckSide: 0x2f3846,
    guardrail: 0x8695aa,
    pier: 0x5d6a7e,
    pierCap: 0x4c586b,
    pierFoot: 0x67758a,
    laneMark: 0xa3b1c2,
    shadowColor: 0x0a1420,
    shadowOpacity: 0.0
  };

  function createGeomBuilder() {
    return { pos: [], norm: [] };
  }

  // Note: Local world uses (+X East, +Y South, +Z Up), which is left-handed,
  // so we negate the standard cross product to keep outward/upward normals pointing +Z!
  function pushTri(b, ax, ay, az, bx, by, bz, cx, cy, cz) {
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = -(uy * vz - uz * vy);
    let ny = -(uz * vx - ux * vz);
    let nz = -(ux * vy - uy * vx);
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    b.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    b.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  }

  function pushQuad(b, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
    pushTri(b, ax, ay, az, bx, by, bz, cx, cy, cz);
    pushTri(b, ax, ay, az, cx, cy, cz, dx, dy, dz);
  }

  function finalizeGeometry(b) {
    const THREE = global.THREE;
    if (!b.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
    return g;
  }

  // Add an octagonal vertical prism (pier column) from z0 to z1
  function addOctagonColumn(b, cx, cy, r, z0, z1) {
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r;
      const x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
      pushQuad(b, x0, y0, z0, x1, y1, z0, x1, y1, z1, x0, y0, z1);
    }
  }

  // Add an oriented box centered at (cx, cy), rotated by dir (tx, ty) & right (rx, ry),
  // length along tangent L, width along right W, from z0 to z1
  function addOrientedBox(b, cx, cy, tx, ty, rx, ry, halfL, halfW, z0, z1) {
    const p0x = cx - tx * halfL - rx * halfW, p0y = cy - ty * halfL - ry * halfW;
    const p1x = cx + tx * halfL - rx * halfW, p1y = cy + ty * halfL - ry * halfW;
    const p2x = cx + tx * halfL + rx * halfW, p2y = cy + ty * halfL + ry * halfW;
    const p3x = cx - tx * halfL + rx * halfW, p3y = cy - ty * halfL + ry * halfW;
    // 4 sides + top + bottom
    pushQuad(b, p0x, p0y, z0, p1x, p1y, z0, p1x, p1y, z1, p0x, p0y, z1);
    pushQuad(b, p1x, p1y, z0, p2x, p2y, z0, p2x, p2y, z1, p1x, p1y, z1);
    pushQuad(b, p2x, p2y, z0, p3x, p3y, z0, p3x, p3y, z1, p2x, p2y, z1);
    pushQuad(b, p3x, p3y, z0, p0x, p0y, z0, p0x, p0y, z1, p3x, p3y, z1);
    pushQuad(b, p0x, p0y, z1, p1x, p1y, z1, p2x, p2y, z1, p3x, p3y, z1);
    pushQuad(b, p3x, p3y, z0, p2x, p2y, z0, p1x, p1y, z0, p0x, p0y, z0);
  }

  class ViaductSystem {
    constructor() {
      this.loaded = false;
      this.loading = false;
      this.segments = [];
      this.chunks = new Map(); // cellKey -> { cx, cy, minX, maxX, minY, maxY, group, shadowMesh }
      this.piers = []; // { lon, lat, x, y, r, zTop, name }
      this.pierHash = new Map(); // hashKey -> [pier]
      this.deckSegHash = new Map(); // hashKey -> [segMeta] for underpass / shadow / ramp barrier queries
      this.rampBarriers = [];
      this.rampBarrierHash = new Map();

      this.map = null;
      this.originMerc = null;
      this.mScale = 1;
      this.modelMatrix = null;

      // Three.js scenes & shared materials
      this.renderer = null;
      this.camera = null;
      this.scene = null;
      this.shadowScene = null;
      this.shadowRoot = null;
      this.materials = null;
      this.shadowMat = null;

      // Mode & sun state
      this.night = false;
      this.coolMode = 'normal';
      this.is3d = true;
      this.shadowDirX = -1.1;
      this.shadowDirY = -1.3;
      this.shadowOpacity = 0.66;

      // Elevated 3D Traffic
      this.trafficGroup = null;
      this.vehicles = [];
      this.trafficLastSeedCenter = null;
      this.lastFrameT = performance.now();
      this.visibleChunkCount = 0;

      this._onLoadCallbacks = [];
    }

    initProjection() {
      if (this.originMerc || !global.maplibregl) return;
      this.originMerc = global.maplibregl.MercatorCoordinate.fromLngLat([ORIGIN_LNG, ORIGIN_LAT], 0);
      this.mScale = this.originMerc.meterInMercatorCoordinateUnits();
      if (global.THREE) {
        const THREE = global.THREE;
        this.modelMatrix = new THREE.Matrix4()
          .makeTranslation(this.originMerc.x, this.originMerc.y, this.originMerc.z)
          .scale(new THREE.Vector3(this.mScale, this.mScale, this.mScale));
      }
    }

    // Local coordinates: +X = East (meters), +Y = South (meters), +Z = Up (meters)
    lngLatToLocal(lon, lat) {
      const mc = global.maplibregl.MercatorCoordinate.fromLngLat([lon, lat], 0);
      return [
        (mc.x - this.originMerc.x) / this.mScale,
        (mc.y - this.originMerc.y) / this.mScale
      ];
    }

    localToLngLat(x, y) {
      const mc = new global.maplibregl.MercatorCoordinate(
        this.originMerc.x + x * this.mScale,
        this.originMerc.y + y * this.mScale,
        0
      );
      const ll = mc.toLngLat();
      return [ll.lng, ll.lat];
    }

    hashCellKey(lon, lat) {
      return `${Math.floor(lon / PIER_HASH_DEG)},${Math.floor(lat / PIER_HASH_DEG)}`;
    }

    async loadData(url, attempt = 0) {
      if (this.loaded || this.loading) return;
      this.loading = true;
      try {
        const resp = await fetch(url || 'data/viaducts-shuangbei.json?v=20270102-v34');
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const json = await resp.json();
        this.initProjection();
        this._buildFromData(json.segments || []);
        this.loaded = true;
        this.loading = false;
        this._onLoadCallbacks.forEach(fn => { try { fn(); } catch (_) {} });
        this._onLoadCallbacks = [];
        if (this.map) this.map.triggerRepaint();
      } catch (err) {
        this.loading = false;
        console.warn('[Viaduct3D] Failed to load OSM viaduct data:', err);
        if (attempt < 1) {
          setTimeout(() => this.loadData(url, attempt + 1), 800);
        }
      }
    }

    _updateShadowMatrix() {
      if (!this.shadowRoot || !global.THREE) return;
      // Shear-project (x, y, z) -> (x + shadowDirX * z, y + shadowDirY * z, 0.14)
      const m = this.shadowRoot.matrix;
      m.set(
        1, 0, this.shadowDirX, 0,
        0, 1, this.shadowDirY, 0,
        0, 0, 0.001, 0.14,
        0, 0, 0, 1
      );
      this.shadowRoot.matrixWorld.copy(m);
      this.shadowRoot.matrixWorldNeedsUpdate = true;
    }

    _ensureThreeObjects() {
      const THREE = global.THREE;
      if (!THREE || this.scene) return;
      this.initProjection();

      this.camera = new THREE.Camera();
      this.scene = new THREE.Scene();
      this.shadowScene = new THREE.Scene();
      this.shadowRoot = new THREE.Group();
      this.shadowRoot.matrixAutoUpdate = false;
      this._updateShadowMatrix();
      this.shadowScene.add(this.shadowRoot);

      // Clean architectural daylight + night lighting (crisp side-to-top contrast for box girders & piers)
      this.hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x475569, 0.72);
      this.scene.add(this.hemiLight);
      this.dirLight = new THREE.DirectionalLight(0xfffcf0, 0.62);
      this.dirLight.position.set(160, -140, 260);
      this.scene.add(this.dirLight);
      this.fillLight = new THREE.DirectionalLight(0xdbeafe, 0.24);
      this.fillLight.position.set(-140, 120, 120);
      this.scene.add(this.fillLight);

      this.materials = {
        deckTop: new THREE.MeshLambertMaterial({ color: PALETTE_DAY.deckTop, side: THREE.DoubleSide }),
        deckSide: new THREE.MeshLambertMaterial({ color: PALETTE_DAY.deckSide, side: THREE.DoubleSide }),
        guardrail: new THREE.MeshLambertMaterial({ color: PALETTE_DAY.guardrail, side: THREE.DoubleSide }),
        pier: new THREE.MeshLambertMaterial({ color: PALETTE_DAY.pier, side: THREE.DoubleSide }),
        pierCap: new THREE.MeshLambertMaterial({ color: PALETTE_DAY.pierCap, side: THREE.DoubleSide }),
        pierFoot: new THREE.MeshLambertMaterial({ color: PALETTE_DAY.pierFoot, side: THREE.DoubleSide }),
        laneMark: new THREE.MeshBasicMaterial({ color: PALETTE_DAY.laneMark, side: THREE.DoubleSide }),
        lampPole: new THREE.MeshBasicMaterial({ color: 0xfde68a, side: THREE.DoubleSide })
      };

      // Standard MeshBasicMaterial driven by shadowRoot shear matrix (zero GLSL compatibility risk!)
      this.shadowMat = new THREE.MeshBasicMaterial({
        color: PALETTE_DAY.shadowColor,
        transparent: true,
        opacity: this.shadowOpacity,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide
      });

      this.trafficGroup = new THREE.Group();
      this.scene.add(this.trafficGroup);
      this._initVehicleGeometries();
    }

    _initVehicleGeometries() {
      const THREE = global.THREE;
      // Reusable low-poly vehicle geometries (local +X = forward, +Y = right, +Z = up)
      this.vehGeoms = {
        sedanBody: new THREE.BoxGeometry(4.4, 1.85, 0.85),
        sedanCabin: new THREE.BoxGeometry(2.3, 1.58, 0.68),
        busBody: new THREE.BoxGeometry(9.6, 2.45, 2.65),
        lightStrip: new THREE.BoxGeometry(0.18, 1.45, 0.28)
      };
      this.vehMats = {
        white: new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }),
        silver: new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }),
        taxi: new THREE.MeshLambertMaterial({ color: 0xfacc15 }),
        blue: new THREE.MeshLambertMaterial({ color: 0x3b82f6 }),
        dark: new THREE.MeshLambertMaterial({ color: 0x475569 }),
        bus: new THREE.MeshLambertMaterial({ color: 0x16a34a }),
        glass: new THREE.MeshLambertMaterial({ color: 0x1e293b }),
        headlight: new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
        taillight: new THREE.MeshBasicMaterial({ color: 0xef4444 })
      };
    }

    _buildFromData(rawSegments) {
      this._ensureThreeObjects();
      const THREE = global.THREE;

      const chunkBuilders = new Map(); // cellKey -> { cx, cy, deckTop, deckSide, guardrail, pier, pierCap, pierFoot, laneMark, lamp, shadow }
      const getChunkB = (x, y) => {
        const cx = Math.floor(x / CELL_SIZE_M);
        const cy = Math.floor(y / CELL_SIZE_M);
        const key = `${cx},${cy}`;
        let cb = chunkBuilders.get(key);
        if (!cb) {
          cb = {
            cx, cy, key,
            deckTop: createGeomBuilder(),
            deckSide: createGeomBuilder(),
            guardrail: createGeomBuilder(),
            pier: createGeomBuilder(),
            pierCap: createGeomBuilder(),
            pierFoot: createGeomBuilder(),
            laneMark: createGeomBuilder(),
            lamp: createGeomBuilder(),
            shadow: createGeomBuilder()
          };
          chunkBuilders.set(key, cb);
        }
        return cb;
      };

      // Deduplicate piers so crossing viaducts don't stack columns on the exact same spot
      const pierDedup = new Map();
      const canPlacePier = (x, y, minDistM) => {
        const gx = Math.floor(x / 16), gy = Math.floor(y / 16);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const list = pierDedup.get(`${gx + dx},${gy + dy}`);
            if (!list) continue;
            for (const p of list) {
              if (Math.hypot(p[0] - x, p[1] - y) < minDistM) return false;
            }
          }
        }
        const k = `${gx},${gy}`;
        if (!pierDedup.has(k)) pierDedup.set(k, []);
        pierDedup.get(k).push([x, y]);
        return true;
      };

      this.segments = [];
      this.piers = [];
      this.pierHash.clear();
      this.deckSegHash.clear();
      this.rampBarriers = [];
      this.rampBarrierHash.clear();

      for (const seg of rawSegments) {
        if (!seg.p || seg.p.length < 2) continue;
        const ptsLocal = seg.p.map(([lon, lat, z]) => {
          const [x, y] = this.lngLatToLocal(lon, lat);
          return { lon, lat, x, y, z };
        });

        // Compute total length & cumulative arc distances
        const cumD = [0];
        for (let i = 1; i < ptsLocal.length; i++) {
          const d = Math.hypot(ptsLocal[i].x - ptsLocal[i - 1].x, ptsLocal[i].y - ptsLocal[i - 1].y);
          cumD.push(cumD[i - 1] + d);
        }
        const totalLen = cumD[cumD.length - 1];
        if (totalLen < 6) continue;

        const w = seg.w || 9.0;
        const halfW = w * 0.5;
        const isRiver = seg.k === 'river';
        const isRamp = seg.k === 'ramp';
        // v34 #4：加厚橋面箱梁側壁厚度（建國／市民／忠孝橋一眼辨識立體橋體與層次）
        const baseThick = isRamp ? 1.65 : (isRiver ? 2.85 : 2.35);
        const railW = 0.45;

        // Compute smoothed vertex tangents & right-hand perpendiculars
        const n = ptsLocal.length;
        const rights = new Array(n);
        const tangents = new Array(n);
        for (let i = 0; i < n; i++) {
          const a = ptsLocal[Math.max(0, i - 1)];
          const b = ptsLocal[Math.min(n - 1, i + 1)];
          let tx = b.x - a.x, ty = b.y - a.y;
          const tLen = Math.hypot(tx, ty) || 1;
          tx /= tLen; ty /= tLen;
          tangents[i] = [tx, ty];
          // Right-hand side in (+X East, +Y South) is (-ty, tx)
          rights[i] = [-ty, tx];
        }

        // Assign segment to the spatial chunk of its midpoint
        const midPt = ptsLocal[Math.floor(n / 2)];
        const cb = getChunkB(midPt.x, midPt.y);

        // Save processed segment for traffic, underpass & shadow queries
        const segRec = {
          id: seg.id,
          name: seg.n || '',
          kind: seg.k,
          layer: seg.l || 1,
          width: w,
          oneway: seg.ow === 1,
          pts: ptsLocal,
          cumD,
          totalLen,
          midLon: midPt.lon,
          midLat: midPt.lat,
          midX: midPt.x,
          midY: midPt.y
        };
        this.segments.push(segRec);

        // Index sub-segments into deckSegHash for fast O(1) shadow / underpass / elevated-deck queries
        for (let i = 0; i < n - 1; i++) {
          const a = ptsLocal[i], b = ptsLocal[i + 1];
          const minLon = Math.min(a.lon, b.lon) - 0.0003, maxLon = Math.max(a.lon, b.lon) + 0.0003;
          const minLat = Math.min(a.lat, b.lat) - 0.0003, maxLat = Math.max(a.lat, b.lat) + 0.0003;
          const sub = { ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, halfW, name: segRec.name, kind: seg.k };
          const gx0 = Math.floor(minLon / PIER_HASH_DEG), gx1 = Math.floor(maxLon / PIER_HASH_DEG);
          const gy0 = Math.floor(minLat / PIER_HASH_DEG), gy1 = Math.floor(maxLat / PIER_HASH_DEG);
          for (let gx = gx0; gx <= gx1; gx++) {
            for (let gy = gy0; gy <= gy1; gy++) {
              const hk = `${gx},${gy}`;
              if (!this.deckSegHash.has(hk)) this.deckSegHash.set(hk, []);
              this.deckSegHash.get(hk).push(sub);
            }
          }

          // Register low ramp/approach side barriers so walking players cannot walk onto expressways
          const avgZ = (a.z + b.z) * 0.5;
          if (avgZ > 0.15 && avgZ < 3.6) {
            const rA = rights[i], rB = rights[i + 1];
            for (const side of [-1, 1]) {
              const bx1 = a.x + rA[0] * halfW * side, by1 = a.y + rA[1] * halfW * side;
              const bx2 = b.x + rB[0] * halfW * side, by2 = b.y + rB[1] * halfW * side;
              const bar = { x1: bx1, y1: by1, x2: bx2, y2: by2 };
              for (let gx = gx0; gx <= gx1; gx++) {
                for (let gy = gy0; gy <= gy1; gy++) {
                  const hk = `${gx},${gy}`;
                  if (!this.rampBarrierHash.has(hk)) this.rampBarrierHash.set(hk, []);
                  this.rampBarrierHash.get(hk).push(bar);
                }
              }
            }
          }
        }

        // Build ribbon geometry for deck top, box-girder sides/underside, guardrails & shadow ribbon
        for (let i = 0; i < n - 1; i++) {
          const a = ptsLocal[i], b = ptsLocal[i + 1];
          const rA = rights[i], rB = rights[i + 1];

          const zA = Math.max(0.18, a.z);
          const zB = Math.max(0.18, b.z);
          // Girder thickness tapers smoothly to ground near touchdown so nothing clips below z=0
          const thA = Math.min(baseThick, Math.max(0.18, zA * 0.72));
          const thB = Math.min(baseThick, Math.max(0.18, zB * 0.72));
          const zbA = Math.max(0.02, zA - thA);
          const zbB = Math.max(0.02, zB - thB);

          // Outer deck top corners
          const aLx = a.x - rA[0] * halfW, aLy = a.y - rA[1] * halfW;
          const aRx = a.x + rA[0] * halfW, aRy = a.y + rA[1] * halfW;
          const bLx = b.x - rB[0] * halfW, bLy = b.y - rB[1] * halfW;
          const bRx = b.x + rB[0] * halfW, bRy = b.y + rB[1] * halfW;

          // Slightly inset box-girder soffit underside (realistic cantilevered concrete deck)
          const botW = Math.max(halfW * 0.76, halfW - 0.55);
          const aBLx = a.x - rA[0] * botW, aBLy = a.y - rA[1] * botW;
          const aBRx = a.x + rA[0] * botW, aBRy = a.y + rA[1] * botW;
          const bBLx = b.x - rB[0] * botW, bBLy = b.y - rB[1] * botW;
          const bBRx = b.x + rB[0] * botW, bBRy = b.y + rB[1] * botW;

          // 1. Deck road surface
          pushQuad(cb.deckTop, aLx, aLy, zA, aRx, aRy, zA, bRx, bRy, zB, bLx, bLy, zB);

          // 2. Shadow ribbon (crisp lightweight deck silhouette projected along exact building sun vector)
          if (zA >= 1.0 || zB >= 1.0) {
            pushQuad(cb.shadow, aLx, aLy, zA, aRx, aRy, zA, bRx, bRy, zB, bLx, bLy, zB);
          }

          // 3. Box-girder side faces (visible deck thickness!) & underside
          pushQuad(cb.deckSide, aLx, aLy, zA, bLx, bLy, zB, bBLx, bBLy, zbB, aBLx, aBLy, zbA);
          pushQuad(cb.deckSide, bRx, bRy, zB, aRx, aRy, zA, aBRx, aBRy, zbA, bBRx, bBRy, zbB);
          pushQuad(cb.deckSide, aBRx, aBRy, zbA, aBLx, aBLy, zbA, bBLx, bBLy, zbB, bBRx, bBRy, zbB);

          // 4. Low concrete guardrails / parapet walls on BOTH sides (height ~1.15m, tapers near ground)
          const railHA = Math.min(1.15, Math.max(0.35, zA * 0.25 + 0.32));
          const railHB = Math.min(1.15, Math.max(0.35, zB * 0.25 + 0.32));
          const inW = Math.max(0.5, halfW - railW);

          // Left parapet
          const aLix = a.x - rA[0] * inW, aLiy = a.y - rA[1] * inW;
          const bLix = b.x - rB[0] * inW, bLiy = b.y - rB[1] * inW;
          pushQuad(cb.guardrail, aLx, aLy, zA, bLx, bLy, zB, bLx, bLy, zB + railHB, aLx, aLy, zA + railHA); // outer
          pushQuad(cb.guardrail, bLix, bLiy, zB, aLix, aLiy, zA, aLix, aLiy, zA + railHA, bLix, bLiy, zB + railHB); // inner
          pushQuad(cb.guardrail, aLx, aLy, zA + railHA, aLix, aLiy, zA + railHA, bLix, bLiy, zB + railHB, bLx, bLy, zB + railHB); // top

          // Right parapet
          const aRix = a.x + rA[0] * inW, aRiy = a.y + rA[1] * inW;
          const bRix = b.x + rB[0] * inW, bRiy = b.y + rB[1] * inW;
          pushQuad(cb.guardrail, bRx, bRy, zB, aRx, aRy, zA, aRx, aRy, zA + railHA, bRx, bRy, zB + railHB); // outer
          pushQuad(cb.guardrail, aRix, aRiy, zA, bRix, bRiy, zB, bRix, bRiy, zB + railHB, aRix, aRiy, zA + railHA); // inner
          pushQuad(cb.guardrail, aRix, aRiy, zA + railHA, aRx, aRy, zA + railHA, bRx, bRy, zB + railHB, bRix, bRiy, zB + railHB); // top
        }

        // 5. Subtle dashed white lane centerline markings
        if (w >= 7.5) {
          const dashStep = 11.0, dashLen = 4.6;
          for (let d = 4; d + dashLen < totalLen - 4; d += dashStep) {
            const p0 = this._sampleSegAtDist(segRec, d);
            const p1 = this._sampleSegAtDist(segRec, d + dashLen);
            if (!p0 || !p1) continue;
            const lw = 0.14;
            const rx = -p0.ty, ry = p0.tx;
            pushQuad(
              cb.laneMark,
              p0.x - rx * lw, p0.y - ry * lw, p0.z + 0.08,
              p0.x + rx * lw, p0.y + ry * lw, p0.z + 0.08,
              p1.x + rx * lw, p1.y + ry * lw, p1.z + 0.08,
              p1.x - rx * lw, p1.y - ry * lw, p1.z + 0.08
            );
          }
        }

        // 6. Concrete Piers (v34 #4：加密橋墩節奏、強化帽梁與河中承台墩座，確保建國高架與忠孝橋跨河橋墩清晰可見)
        const pierSpacing = isRiver ? 44 : 28;
        const startD = Math.min(pierSpacing * 0.4, totalLen * 0.3);
        for (let d = startD; d < totalLen - 8; d += pierSpacing) {
          const sp = this._sampleSegAtDist(segRec, d);
          if (!sp) continue;
          const th = Math.min(baseThick, Math.max(0.18, sp.z * 0.72));
          const deckBot = sp.z - th;
          if (deckBot < 2.0) continue; // Low ramp approaches don't need piers
          if (!canPlacePier(sp.x, sp.y, isRiver ? 18 : 11)) continue;

          const rx = -sp.ty, ry = sp.tx;
          const pcb = getChunkB(sp.x, sp.y);
          const capH = isRiver ? 1.55 : 1.3;
          const capZ0 = Math.max(1.2, deckBot - capH);
          const capHalfW = Math.min(halfW * 0.92, halfW - 0.35);

          // Hammerhead / bent cap beam directly under girder soffit
          addOrientedBox(pcb.pierCap, sp.x, sp.y, sp.tx, sp.ty, rx, ry, isRiver ? 1.55 : 1.3, capHalfW, capZ0, deckBot + 0.25);

          const twinCols = isRiver || w >= 10.5;
          const colOffsets = twinCols ? [-halfW * 0.38, halfW * 0.38] : [0];
          const colR = isRiver ? 1.45 : (twinCols ? 1.15 : 1.28);

          // River bridge cutwater footing / plinth rising cleanly out of the river water
          if (isRiver) {
            const footHalfW = Math.max(Math.abs(colOffsets[colOffsets.length - 1]) + colR + 1.1, halfW * 0.72);
            addOrientedBox(pcb.pierFoot, sp.x, sp.y, sp.tx, sp.ty, rx, ry, 2.8, footHalfW, -0.5, 2.4);
          }

          for (const off of colOffsets) {
            const px = sp.x + rx * off;
            const py = sp.y + ry * off;
            // Ground pedestal base on land viaducts so pier base is unmistakably anchored
            if (!isRiver) {
              addOctagonColumn(pcb.pierFoot, px, py, colR * 1.32, -0.3, 1.15);
            }
            // Column extends solidly from footing up into cap beam
            addOctagonColumn(pcb.pier, px, py, colR, -0.3, capZ0 + 0.3);
            // Lightweight 2-quad crossed pier shadow rib (connects pier base z=0 to deck shadow at 1/7th GPU cost!)
            const sr = colR * 1.1;
            pushQuad(pcb.shadow, px - sr, py, 0, px + sr, py, 0, px + sr, py, sp.z, px - sr, py, sp.z);
            pushQuad(pcb.shadow, px, py - sr, 0, px, py + sr, 0, px, py + sr, sp.z, px, py - sr, sp.z);

            // Register column footprint in O(1) walking collision hash!
            const [pLon, pLat] = this.localToLngLat(px, py);
            const pierEntry = { lon: pLon, lat: pLat, x: px, y: py, r: colR + 0.95, zTop: sp.z, name: segRec.name };
            this.piers.push(pierEntry);
            const hk = this.hashCellKey(pLon, pLat);
            if (!this.pierHash.has(hk)) this.pierHash.set(hk, []);
            this.pierHash.get(hk).push(pierEntry);
          }
        }

        // 7. Subtle discrete night-mode bridge streetlights (no giant halo!)
        const lampSpacing = isRiver ? 48 : 54;
        for (let d = 18; d < totalLen - 12; d += lampSpacing) {
          const sp = this._sampleSegAtDist(segRec, d);
          if (!sp || sp.z < 2.0) continue;
          const rx = -sp.ty, ry = sp.tx;
          const lcb = getChunkB(sp.x, sp.y);
          const lx = sp.x + rx * (halfW - 0.35);
          const ly = sp.y + ry * (halfW - 0.35);
          // Small crisp warm luminaire box atop a subtle post height
          addOrientedBox(lcb.lamp, lx, ly, sp.tx, sp.ty, rx, ry, 0.55, 0.38, sp.z + 4.4, sp.z + 4.75);
          addOrientedBox(lcb.pier, lx, ly, sp.tx, sp.ty, rx, ry, 0.12, 0.12, sp.z + 0.9, sp.z + 4.45);
        }
      }

      // Finalize Three.js BufferGeometries per spatial chunk
      this.chunks.clear();
      for (const [key, cb] of chunkBuilders.entries()) {
        const group = new THREE.Group();
        const addM = (builder, mat, order, name) => {
          const geom = finalizeGeometry(builder);
          if (!geom) return null;
          const mesh = new THREE.Mesh(geom, mat);
          mesh.renderOrder = order;
          mesh.frustumCulled = false;
          mesh.name = name;
          group.add(mesh);
          return mesh;
        };
        addM(cb.pierFoot, this.materials.pierFoot, 1, 'pierFoot');
        addM(cb.pier, this.materials.pier, 2, 'pier');
        addM(cb.pierCap, this.materials.pierCap, 2, 'pierCap');
        addM(cb.deckSide, this.materials.deckSide, 3, 'deckSide');
        addM(cb.deckTop, this.materials.deckTop, 4, 'deckTop');
        addM(cb.guardrail, this.materials.guardrail, 5, 'guardrail');
        addM(cb.laneMark, this.materials.laneMark, 6, 'laneMark');
        const lampMesh = addM(cb.lamp, this.materials.lampPole, 7, 'lamp');
        if (lampMesh) lampMesh.visible = this.night;

        let shadowMesh = null;
        const shGeom = finalizeGeometry(cb.shadow);
        if (shGeom) {
          shadowMesh = new THREE.Mesh(shGeom, this.shadowMat);
          shadowMesh.renderOrder = 1;
          shadowMesh.frustumCulled = false;
          shadowMesh.visible = (this.coolMode === 'shade');
          this.shadowRoot.add(shadowMesh);
        }

        this.scene.add(group);
        this.chunks.set(key, {
          cx: cb.cx,
          cy: cb.cy,
          minX: cb.cx * CELL_SIZE_M - 150,
          maxX: (cb.cx + 1) * CELL_SIZE_M + 150,
          minY: cb.cy * CELL_SIZE_M - 150,
          maxY: (cb.cy + 1) * CELL_SIZE_M + 150,
          group,
          lampMesh,
          shadowMesh
        });
      }

      this._seedElevatedTraffic(ORIGIN_LNG, ORIGIN_LAT);
    }

    _sampleSegAtDist(seg, distM) {
      const cum = seg.cumD;
      const pts = seg.pts;
      if (!pts || pts.length < 2) return null;
      const d = Math.max(0, Math.min(seg.totalLen, distM));
      let lo = 0, hi = cum.length - 2;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (cum[mid] <= d) lo = mid; else hi = mid - 1;
      }
      const segLen = Math.max(0.001, cum[lo + 1] - cum[lo]);
      const t = Math.max(0, Math.min(1, (d - cum[lo]) / segLen));
      const a = pts[lo], b = pts[lo + 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const l = Math.hypot(dx, dy) || 1;
      return {
        x: a.x + dx * t,
        y: a.y + dy * t,
        z: a.z + (b.z - a.z) * t,
        tx: dx / l,
        ty: dy / l
      };
    }

    _createVehicleMesh(kind) {
      const THREE = global.THREE;
      const g = new THREE.Group();
      const isBus = kind === 'bus';
      if (isBus) {
        const body = new THREE.Mesh(this.vehGeoms.busBody, this.vehMats.bus);
        body.position.set(0, 0, 1.45);
        g.add(body);
        const hl = new THREE.Mesh(this.vehGeoms.lightStrip, this.vehMats.headlight);
        hl.position.set(4.82, 0, 0.72);
        hl.name = 'hl';
        hl.visible = this.night;
        g.add(hl);
        const tl = new THREE.Mesh(this.vehGeoms.lightStrip, this.vehMats.taillight);
        tl.position.set(-4.82, 0, 0.72);
        tl.name = 'tl';
        tl.visible = this.night;
        g.add(tl);
      } else {
        const mat = this.vehMats[kind] || this.vehMats.white;
        const body = new THREE.Mesh(this.vehGeoms.sedanBody, mat);
        body.position.set(0, 0, 0.55);
        g.add(body);
        const cab = new THREE.Mesh(this.vehGeoms.sedanCabin, this.vehMats.glass);
        cab.position.set(-0.2, 0, 1.25);
        g.add(cab);
        const hl = new THREE.Mesh(this.vehGeoms.lightStrip, this.vehMats.headlight);
        hl.position.set(2.22, 0, 0.55);
        hl.name = 'hl';
        hl.visible = this.night;
        g.add(hl);
        const tl = new THREE.Mesh(this.vehGeoms.lightStrip, this.vehMats.taillight);
        tl.position.set(-2.22, 0, 0.55);
        tl.name = 'tl';
        tl.visible = this.night;
        g.add(tl);
      }
      g.renderOrder = 8;
      g.traverse(obj => { obj.frustumCulled = false; });
      return g;
    }

    _seedElevatedTraffic(centerLon, centerLat) {
      if (!this.trafficGroup || !this.segments.length) return;
      const [cx, cy] = this.lngLatToLocal(centerLon, centerLat);
      this.trafficLastSeedCenter = [cx, cy];

      // Clear previous vehicle meshes
      while (this.trafficGroup.children.length) {
        this.trafficGroup.remove(this.trafficGroup.children[0]);
      }
      this.vehicles = [];

      // Pick nearby segments within 2.4km with length >= 45m
      const candidates = this.segments.filter(s => s.totalLen >= 42 && Math.hypot(s.midX - cx, s.midY - cy) < 2400);
      if (!candidates.length) return;
      // Sort by distance & length so the closest prominent bridges/viaducts always have lively traffic
      candidates.sort((a, b) => (Math.hypot(a.midX - cx, a.midY - cy) - b.totalLen * 0.25) - (Math.hypot(b.midX - cx, b.midY - cy) - a.totalLen * 0.25));

      const kinds = ['white', 'taxi', 'silver', 'blue', 'dark', 'bus'];
      const maxVehicles = Math.min(54, Math.max(18, candidates.length * 2));
      for (let i = 0; i < maxVehicles; i++) {
        const seg = candidates[i % Math.min(candidates.length, 32)];
        const kind = kinds[i % kinds.length];
        const dir = (!seg.oneway && i % 2 === 1) ? -1 : 1;
        const laneOff = seg.width >= 8 ? (dir * Math.min(seg.width * 0.24, 2.6)) : 0;
        const mesh = this._createVehicleMesh(kind);
        this.trafficGroup.add(mesh);
        this.vehicles.push({
          seg,
          dist: (seg.totalLen * ((i * 0.37) % 1)),
          dir,
          speed: (kind === 'bus' ? 11.5 : (13.5 + (i % 5) * 1.8)), // m/s (~42-72 km/h)
          laneOff,
          mesh
        });
      }
      this._updateVehicles(0);
    }

    _updateVehicles(dt) {
      if (!this.vehicles.length) return;
      for (const v of this.vehicles) {
        v.dist += v.dir * v.speed * dt;
        if (v.dist > v.seg.totalLen) v.dist -= v.seg.totalLen;
        if (v.dist < 0) v.dist += v.seg.totalLen;

        const p0 = this._sampleSegAtDist(v.seg, v.dist);
        const pNext = this._sampleSegAtDist(v.seg, Math.max(0, Math.min(v.seg.totalLen, v.dist + v.dir * 3.0)));
        if (!p0) continue;
        const tx = p0.tx * v.dir, ty = p0.ty * v.dir;
        const rx = -p0.ty, ry = p0.tx;
        const vx = p0.x + rx * v.laneOff;
        const vy = p0.y + ry * v.laneOff;
        const vz = Math.max(0.22, p0.z + 0.06); // Strictly ON TOP of bridge deck!
        v.mesh.position.set(vx, vy, vz);
        const yaw = Math.atan2(ty, tx);
        const slope = pNext ? Math.atan2(pNext.z - p0.z, Math.max(0.5, Math.hypot(pNext.x - p0.x, pNext.y - p0.y))) : 0;
        v.mesh.rotation.set(0, -slope, yaw);
      }
    }

    _updateChunkCulling() {
      if (!this.map || !this.originMerc) return;
      const b = this.map.getBounds();
      const [x0, y0] = this.lngLatToLocal(b.getWest(), b.getNorth());
      const [x1, y1] = this.lngLatToLocal(b.getEast(), b.getSouth());
      const minX = Math.min(x0, x1) - 450, maxX = Math.max(x0, x1) + 450;
      const minY = Math.min(y0, y1) - 450, maxY = Math.max(y0, y1) + 450;

      let visCount = 0;
      for (const ch of this.chunks.values()) {
        const vis = !(ch.maxX < minX || ch.minX > maxX || ch.maxY < minY || ch.minY > maxY);
        ch.group.visible = vis;
        if (ch.shadowMesh) ch.shadowMesh.visible = vis && (this.coolMode === 'shade');
        if (vis) visCount++;
      }
      this.visibleChunkCount = visCount;

      // Re-seed elevated vehicles if camera moved > 1.1km from last seed center
      const ctr = this.map.getCenter();
      const [cx, cy] = this.lngLatToLocal(ctr.lng, ctr.lat);
      if (!this.trafficLastSeedCenter || Math.hypot(cx - this.trafficLastSeedCenter[0], cy - this.trafficLastSeedCenter[1]) > 1100) {
        this._seedElevatedTraffic(ctr.lng, ctr.lat);
      }
    }

    setTheme({ night, coolMode, sunAzDeg, sunAltDeg, is3d }) {
      if (typeof night === 'boolean') this.night = night;
      if (typeof coolMode === 'string') this.coolMode = coolMode;
      if (typeof is3d === 'boolean') this.is3d = is3d;

      const pal = this.night ? PALETTE_NIGHT : PALETTE_DAY;
      if (this.materials) {
        this.materials.deckTop.color.setHex(pal.deckTop);
        this.materials.deckSide.color.setHex(pal.deckSide);
        this.materials.guardrail.color.setHex(pal.guardrail);
        this.materials.pier.color.setHex(pal.pier);
        if (this.materials.pierCap) this.materials.pierCap.color.setHex(pal.pierCap);
        if (this.materials.pierFoot) this.materials.pierFoot.color.setHex(pal.pierFoot);
        this.materials.laneMark.color.setHex(pal.laneMark);
      }
      if (this.hemiLight && this.dirLight) {
        this.hemiLight.intensity = this.night ? 0.56 : 0.72;
        this.dirLight.intensity = this.night ? 0.42 : 0.62;
      }

      // Sync viaduct ground shadow vector & opacity identically with building shadows
      if (typeof sunAzDeg === 'number' && typeof sunAltDeg === 'number') {
        const shadowBearing = (sunAzDeg + 180) % 360;
        const brg = shadowBearing * Math.PI / 180;
        const factor = sunAltDeg > 1 ? Math.min(3.5, 1 / Math.tan(sunAltDeg * Math.PI / 180)) : 3.5;
        this.shadowDirX = Math.sin(brg) * factor;
        this.shadowDirY = -Math.cos(brg) * factor;
        this.shadowOpacity = sunAltDeg <= 1 ? 0.54 : Math.min(0.70, 0.60 + sunAltDeg / 260);
      }
      this._updateShadowMatrix();
      if (this.shadowMat) {
        this.shadowMat.color.setHex(pal.shadowColor);
        this.shadowMat.opacity = this.coolMode === 'shade' ? this.shadowOpacity : 0.0;
      }

      for (const ch of this.chunks.values()) {
        if (ch.lampMesh) ch.lampMesh.visible = this.night;
        if (ch.shadowMesh) ch.shadowMesh.visible = (this.coolMode === 'shade') && ch.group.visible;
      }
      for (const v of this.vehicles) {
        const hl = v.mesh.getObjectByName('hl');
        const tl = v.mesh.getObjectByName('tl');
        if (hl) hl.visible = this.night;
        if (tl) tl.visible = this.night;
      }
      if (this.map) this.map.triggerRepaint();
    }

    _makeShadowCustomLayer() {
      const self = this;
      return {
        id: 'viaduct-shadow-layer',
        type: 'custom',
        renderingMode: '3d',
        onAdd(map, gl) {
          self._ensureRenderer(map, gl);
        },
        render(gl, args) {
          if (!self.loaded || !self.renderer || !self.shadowScene || self.coolMode !== 'shade') return;
          if (self.map && self.map.getZoom() < 12.2) return;
          self._updateChunkCulling();
          self._updateShadowMatrix();
          self._renderScene(self.shadowScene, args);
        }
      };
    }

    _makeMainCustomLayer() {
      const self = this;
      return {
        id: 'viaduct-3d-layer',
        type: 'custom',
        renderingMode: '3d',
        onAdd(map, gl) {
          self._ensureRenderer(map, gl);
        },
        render(gl, args) {
          if (!self.loaded || !self.renderer || !self.scene) return;
          if (self.map && self.map.getZoom() < 11.2) return;
          self._updateChunkCulling();
          const now = performance.now();
          const dt = Math.min(0.06, Math.max(0, (now - self.lastFrameT) / 1000));
          self.lastFrameT = now;
          const showVehs = !self.map || self.map.getZoom() >= 13.8;
          if (self.trafficGroup) self.trafficGroup.visible = showVehs;
          if (showVehs && !document.hidden) {
            self._updateVehicles(dt);
          }
          self._renderScene(self.scene, args);
          if (showVehs && !document.hidden && self.map && !self._repaintTimer) {
            self._repaintTimer = setTimeout(() => {
              self._repaintTimer = null;
              if (self.map && !document.hidden) self.map.triggerRepaint();
            }, 65);
          }
        }
      };
    }

    _ensureRenderer(map, gl) {
      this.map = map;
      this._ensureThreeObjects();
      if (!this.renderer || this.renderer.getContext() !== gl) {
        this.renderer = new global.THREE.WebGLRenderer({
          canvas: map.getCanvas(),
          context: gl,
          antialias: true
        });
        this.renderer.autoClear = false;
      }
    }

    _renderScene(targetScene, args) {
      const THREE = global.THREE;
      const matArr = (args && args.defaultProjectionData && args.defaultProjectionData.mainMatrix)
        ? args.defaultProjectionData.mainMatrix
        : args;
      if (!matArr || matArr.length < 16 || !this.modelMatrix) return;

      const proj = new THREE.Matrix4().fromArray(matArr);
      this.camera.projectionMatrix = proj.multiply(this.modelMatrix);
      this.renderer.resetState();
      this.renderer.render(targetScene, this.camera);
    }

    attachToMap(map) {
      this.map = map;
      this.initProjection();
      if (!this.loaded && !this.loading) {
        this.loadData();
      }
      // 1. Insert viaduct ground shadow layer right after building-shadow-high (BELOW building-3d!)
      if (!map.getLayer('viaduct-shadow-layer')) {
        const beforeShadow = map.getLayer('building-hit') ? 'building-hit'
          : (map.getLayer('building-3d') ? 'building-3d' : undefined);
        map.addLayer(this._makeShadowCustomLayer(), beforeShadow);
      }
      // 2. Insert 3D viaduct deck/piers/vehicles layer AFTER building-3d and BEFORE labels/markers/nav!
      if (!map.getLayer('viaduct-3d-layer')) {
        const beforeMain = map.getLayer('lamp-glow') ? 'lamp-glow'
          : (map.getLayer('water-label') ? 'water-label' : undefined);
        map.addLayer(this._makeMainCustomLayer(), beforeMain);
      }
    }

    // ── Walking Collision & Spatial Queries (unified height data!) ──

    // True if player hits any concrete bridge pier column
    hitsPier(lon, lat) {
      if (!this.loaded || !this.originMerc) return false;
      const [px, py] = this.lngLatToLocal(lon, lat);
      const gx = Math.floor(lon / PIER_HASH_DEG), gy = Math.floor(lat / PIER_HASH_DEG);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const list = this.pierHash.get(`${gx + dx},${gy + dy}`);
          if (!list) continue;
          for (const p of list) {
            if (Math.hypot(px - p.x, py - p.y) <= p.r) return true;
          }
        }
      }
      return false;
    }

    // True if player hits a low ramp guardrail boundary (prevents walking onto expressway)
    hitsRampBarrier(lon, lat) {
      if (!this.loaded || !this.originMerc) return false;
      const [px, py] = this.lngLatToLocal(lon, lat);
      const gx = Math.floor(lon / PIER_HASH_DEG), gy = Math.floor(lat / PIER_HASH_DEG);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const list = this.rampBarrierHash.get(`${gx + dx},${gy + dy}`);
          if (!list) continue;
          for (const b of list) {
            if (this._distPointToSeg(px, py, b.x1, b.y1, b.x2, b.y2) <= 1.8) return true;
          }
        }
      }
      return false;
    }

    // Returns info if player is walking underneath an elevated deck (z >= 3.5m)
    isUnderViaduct(lon, lat) {
      if (!this.loaded || !this.originMerc) return null;
      const [px, py] = this.lngLatToLocal(lon, lat);
      const gx = Math.floor(lon / PIER_HASH_DEG), gy = Math.floor(lat / PIER_HASH_DEG);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const list = this.deckSegHash.get(`${gx + dx},${gy + dy}`);
          if (!list) continue;
          for (const s of list) {
            const info = this._projPointToSeg(px, py, s.ax, s.ay, s.bx, s.by);
            const zAt = s.az + (s.bz - s.az) * info.t;
            if (zAt >= 3.5 && info.dist <= s.halfW) {
              return { under: true, name: s.name || '高架橋', deckZ: zAt };
            }
          }
        }
      }
      return null;
    }

    // Returns true if (lon, lat) falls inside any viaduct's sunny ground shadow
    isInViaductShadow(lon, lat) {
      if (!this.loaded || !this.originMerc || this.coolMode !== 'shade') return false;
      const [px, py] = this.lngLatToLocal(lon, lat);
      // Reverse-project by typical deck height (~9m) to find candidate hash cell
      const [srcLon, srcLat] = this.localToLngLat(px - this.shadowDirX * 9, py - this.shadowDirY * 9);
      const gx = Math.floor(srcLon / PIER_HASH_DEG), gy = Math.floor(srcLat / PIER_HASH_DEG);
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const list = this.deckSegHash.get(`${gx + dx},${gy + dy}`);
          if (!list) continue;
          for (const s of list) {
            const sax = s.ax + this.shadowDirX * s.az, say = s.ay + this.shadowDirY * s.az;
            const sbx = s.bx + this.shadowDirX * s.bz, sby = s.by + this.shadowDirY * s.bz;
            const d = this._distPointToSeg(px, py, sax, say, sbx, sby);
            if (d <= s.halfW + 1.0) return true;
          }
        }
      }
      return false;
    }

    _projPointToSeg(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay;
      const l2 = dx * dx + dy * dy;
      let t = l2 > 1e-6 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + dx * t, cy = ay + dy * t;
      return { t, dist: Math.hypot(px - cx, py - cy) };
    }

    _distPointToSeg(px, py, ax, ay, bx, by) {
      return this._projPointToSeg(px, py, ax, ay, bx, by).dist;
    }

    // Find nearest pier for test/QA inspection
    findNearestPier(lon, lat) {
      if (!this.loaded || !this.piers.length) return null;
      const [px, py] = this.lngLatToLocal(lon, lat);
      let best = null, bestD = Infinity;
      for (const p of this.piers) {
        const d = Math.hypot(px - p.x, py - p.y);
        if (d < bestD) { bestD = d; best = p; }
      }
      return best ? { ...best, distM: bestD } : null;
    }

    getStats() {
      return {
        loaded: this.loaded,
        segments: this.segments.length,
        chunks: this.chunks.size,
        visibleChunks: this.visibleChunkCount,
        piers: this.piers.length,
        activeVehicles: this.vehicles.length,
        coolMode: this.coolMode,
        night: this.night
      };
    }

    onReady(fn) {
      if (this.loaded) fn();
      else this._onLoadCallbacks.push(fn);
    }
  }

  global.Viaduct3D = new ViaductSystem();
})(window);
