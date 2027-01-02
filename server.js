/**
 * 《雙北漫遊偵探：都會行蹤》✕《城市脈動：通勤偵探》
 * 專屬私服器 (Dedicated Private Server) - Node.js + WebSocket
 * 
 * 核心功能：
 * 1. 提供 HTTP 靜態網頁服務 (可直接透過瀏覽器開啟 http://localhost:3000)
 * 2. 提供 WebSocket 即時多人同屏世界同步 (Player Co-Presence)
 * 3. 即時廣播玩家 3D 座標、朝向、步行動畫、頭頂暱稱與動作氣泡
 * 4. 全服破案即時號外推播 (Server-wide Breaking News Broadcast)
 * 5. 線上偵探即時文字與表情廣播
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer, WebSocket } = require('ws');
const transitLiveService = require('./transit-live-service');

// 載入獨立都會調查員偵探核心引擎 (落實伺服器版本雙軌並行)
const CORE_REPO_DIR = process.env.CORE_REPO_DIR || (fs.existsSync(path.join(__dirname, 'src', 'index.js')) ? __dirname : path.join(__dirname, '../taipei-detective-core'));
let detectiveEngine = null;
if (!fs.existsSync(CORE_REPO_DIR)) {
  console.warn('⚠️ [ISSUE-08 前置檢查] 未偵測到兄弟倉庫 ' + CORE_REPO_DIR);
  console.warn('   /detective 與 /api/detective/* 需與 taipei-detective-core 並排置於同一父目錄（或設定 CORE_REPO_DIR 環境變數）：');
  console.warn('   cd .. && git clone https://github.com/hsiaoyujui114-code/taipei-detective-core.git');
} else {
  try {
    const detectiveModule = require(path.join(CORE_REPO_DIR, 'src/index'));
    detectiveEngine = detectiveModule.createDetectiveEngine();
  } catch (e) {
    console.warn('⚠️ Detective core module not loaded in server:', e.message);
  }
}

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

// MIME 類型對照表
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// 1. 建立 HTTP 伺服器
const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let reqPath = urlObj.pathname;
  if (reqPath === '/') reqPath = '/index.html';
  if (reqPath === '/map' || reqPath === '/realmap' || reqPath === '/cyber-map') reqPath = '/cyber-realmap.html';

  // 獨立都會調查員偵探測試工作台與伺服器版本支援
  if (reqPath === '/detective' || reqPath === '/detective/') {
    const detectiveHtml = path.join(CORE_REPO_DIR, 'public/index.html');
    if (fs.existsSync(detectiveHtml)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(detectiveHtml).pipe(res);
      return;
    }
    res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!DOCTYPE html><html lang="zh-TW"><head><meta charset="utf-8"><title>需要並排部署 taipei-detective-core</title></head><body style="font-family:sans-serif;background:#0f172a;color:#e2e8f0;padding:32px;line-height:1.7"><h2>⚠️ 找不到偵探核心兄弟倉庫 (<code>../taipei-detective-core</code>)</h2><p>本路徑 <code>/detective</code> 需與 <code>taipei-detective-core</code> 倉庫置於同一父目錄並排協作。</p><pre style="background:#1e293b;padding:12px;border-radius:8px;">cd ..\ngit clone https://github.com/hsiaoyujui114-code/taipei-detective-core.git</pre><p><a href="/" style="color:#38bdf8;">返回主地圖 (index.html)</a> ｜ <a href="/cyber-realmap.html" style="color:#34d399;">開啟 1:1 真實地圖</a></p></body></html>');
    return;
  }

  // 50 宗歷史風情與生活科學案件全集展示支援
  if (reqPath === '/cases' || reqPath === '/cases/' || reqPath === '/cases.html') {
    const casesHtml = path.join(__dirname, 'cases.html');
    if (fs.existsSync(casesHtml)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(casesHtml).pipe(res);
      return;
    }
  }

  // 偵探核心 REST API 路由
  if (reqPath.startsWith('/api/detective/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (!detectiveEngine) {
      res.writeHead(503);
      res.end(JSON.stringify({
        success: false,
        error: 'DETECTIVE_CORE_NOT_FOUND',
        message: '未偵測到 ../taipei-detective-core 兄弟倉庫，請於父目錄執行 git clone https://github.com/hsiaoyujui114-code/taipei-detective-core.git 後重啟伺服器。'
      }));
      return;
    }

    function parseBody(request) {
      return new Promise((resolve) => {
        let b = '';
        request.on('data', c => { b += c; });
        request.on('end', () => {
          try { resolve(b ? JSON.parse(b) : {}); } catch (err) { resolve({}); }
        });
      });
    }

    if (reqPath === '/api/detective/status' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        investigator: detectiveEngine.investigator.getStatus(),
        inventory: detectiveEngine.investigator.inventory.listAll(),
        activeCase: detectiveEngine.caseManager.getActiveCaseState()
      }));
      return;
    }

    if (reqPath === '/api/detective/cases' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        cases: detectiveEngine.loader.listCases()
      }));
      return;
    }

    if (reqPath === '/api/detective/case/accept' && req.method === 'POST') {
      parseBody(req).then(body => {
        const result = detectiveEngine.caseManager.acceptCase(body.caseId, detectiveEngine.investigator);
        res.writeHead(result.success ? 200 : 400);
        res.end(JSON.stringify(result));
      });
      return;
    }

    if (reqPath === '/api/detective/evidence/examine' && req.method === 'POST') {
      parseBody(req).then(body => {
        const result = detectiveEngine.evidenceEngine.examineEvidence(body.evidenceId, body.toolId, detectiveEngine.investigator);
        res.writeHead(result.success ? 200 : 400);
        res.end(JSON.stringify(result));
      });
      return;
    }

    if (reqPath === '/api/detective/dialogue/start' && req.method === 'POST') {
      parseBody(req).then(body => {
        const result = detectiveEngine.dialogueEngine.startDialogue(body.sessionId || 'session_web', body.npcId);
        res.writeHead(result.success ? 200 : 400);
        res.end(JSON.stringify(result));
      });
      return;
    }

    if (reqPath === '/api/detective/dialogue/select' && req.method === 'POST') {
      parseBody(req).then(body => {
        const result = detectiveEngine.dialogueEngine.selectOption(body.sessionId || 'session_web', body.optionIndex, detectiveEngine.investigator);
        res.writeHead(result.success ? 200 : 400);
        res.end(JSON.stringify(result));
      });
      return;
    }

    if (reqPath === '/api/detective/deduction/solve' && req.method === 'POST') {
      parseBody(req).then(body => {
        const result = detectiveEngine.caseManager.resolveCase(body.caseId, body.suspectId, body.evidenceIds || [], detectiveEngine.investigator);
        res.writeHead(result.success ? 200 : 400);
        res.end(JSON.stringify(result));
      });
      return;
    }

    if (reqPath === '/api/detective/bridge/events' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        events: detectiveEngine.bridge.getRecentEvents(30)
      }));
      return;
    }

    if (reqPath === '/api/detective/bridge/event' && req.method === 'POST') {
      parseBody(req).then(body => {
        const entry = detectiveEngine.bridge.dispatch(body.event, body.payload);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, dispatched: entry }));
      });
      return;
    }

    // ─── 地圖搭配專屬端點 (Map Pairing APIs) ───
    if (reqPath === '/api/detective/map/pairing-status' && req.method === 'GET') {
      const caseId = urlObj.searchParams.get('caseId');
      res.writeHead(200);
      res.end(JSON.stringify(detectiveEngine.mapCoordinator.getCaseMapOverlays(caseId)));
      return;
    }

    if (reqPath === '/api/detective/map/geojson' && req.method === 'GET') {
      const caseId = urlObj.searchParams.get('caseId');
      res.writeHead(200);
      res.end(JSON.stringify(detectiveEngine.mapCoordinator.exportGeoJson(caseId)));
      return;
    }

    if (reqPath === '/api/detective/map/sync-location' && req.method === 'POST') {
      parseBody(req).then(body => {
        const coords = body.coords || [body.lat, body.lon];
        const result = detectiveEngine.mapCoordinator.syncLocationFromMap(
          coords,
          body.locationName || '雙北街區',
          body.isWalk !== false
        );
        res.writeHead(result.success ? 200 : (result.isForbidden ? 403 : 400));
        res.end(JSON.stringify(result));
      });
      return;
    }

    if (reqPath === '/api/detective/map/mode' && req.method === 'POST') {
      parseBody(req).then(body => {
        const result = detectiveEngine.mapCoordinator.setPairingMode(body.mode);
        res.writeHead(result.success ? 200 : 400);
        res.end(JSON.stringify(result));
      });
      return;
    }
  }

  // REST API 路由支援 (落實委託人指示：真實網路地圖圖資與伺服器雙軌同步)
  if (reqPath.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (reqPath === '/api/info') {
      res.writeHead(200);
      res.end(JSON.stringify({
        project: 'Taipei Metro Detective RPG / City Pulse Detective',
        version: '1.0.0',
        onlinePlayers: players ? players.size : 0,
        storesCount: 377,
        sectorsCount: 41,
        casesCount: 10,
        mapEngine: 'Leaflet 1.9.4 Real Slippy Map (OpenStreetMap / Esri)',
        transitLiveSync: true
      }));
      return;
    }

    // 1. 大眾運輸即時同步 API (公車真實 GPS 與行止狀態 + 捷運/高鐵/臺鐵即時營運時刻表)
    if (reqPath === '/api/transit/live') {
      transitLiveService.getFullLiveTransitSnapshot().then(snapshot => {
        res.writeHead(200);
        res.end(JSON.stringify(snapshot));
      }).catch(err => {
        res.writeHead(500);
        res.end(JSON.stringify({ success: false, error: err.message }));
      });
      return;
    }

    // 2. 施工狀態即時同步 API (支援即時查詢與真實世界停止施工開放通行機制)
    if (reqPath === '/api/construction/status') {
      res.writeHead(200);
      res.end(JSON.stringify({
        success: true,
        timestamp: new Date().toISOString(),
        sites: transitLiveService.getConstructionStatus()
      }));
      return;
    }

    if (reqPath === '/api/construction/toggle') {
      const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost:3000'}`);
      const siteId = urlObj.searchParams.get('id');
      const newStatus = urlObj.searchParams.get('status');
      const updated = transitLiveService.toggleConstructionStatus(siteId, newStatus);
      res.writeHead(updated ? 200 : 404);
      res.end(JSON.stringify({
        success: !!updated,
        updatedSite: updated,
        sites: transitLiveService.getConstructionStatus()
      }));
      return;
    }

    try {
      const sharedCode = fs.readFileSync(path.join(PUBLIC_DIR, 'shared-data.js'), 'utf-8');
      const vm = require('vm');
      const sandbox = { module: { exports: {} } };
      sandbox.window = sandbox;
      vm.createContext(sandbox);
      vm.runInContext(sharedCode, sandbox);
      const data = sandbox.module.exports || sandbox.TaipeiSharedData || {};

      if (reqPath === '/api/stores') {
        res.writeHead(200);
        res.end(JSON.stringify(data.REAL_WORLD_STORES || data.stores || []));
        return;
      }
      if (reqPath === '/api/sectors') {
        res.writeHead(200);
        res.end(JSON.stringify(data.SHUANGBEI_41_SECTORS || data.sectors || []));
        return;
      }
      if (reqPath === '/api/cases') {
        res.writeHead(200);
        res.end(JSON.stringify(data.DEMO_10_CASES || data.cases || []));
        return;
      }
    } catch (apiErr) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: apiErr.message }));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Endpoint not found' }));
    return;
  }

  const filePath = path.join(PUBLIC_DIR, reqPath);

  // 安全檢查：防止路徑跳躍
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

// 2. 建立 WebSocket 多人連線私服器
const wss = new WebSocketServer({ server });

// 在線玩家資料字典
const players = new Map();

function broadcast(msgObj, excludeWs = null) {
  const jsonStr = JSON.stringify(msgObj);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN && client !== excludeWs) {
      client.send(jsonStr);
    }
  }
}

wss.on('connection', (ws, req) => {
  const playerId = 'det_' + Math.random().toString(36).substring(2, 8);
  const clientIp = req.socket.remoteAddress;

  const playerState = {
    id: playerId,
    nickname: `市民_${playerId.substring(4)}`,
    badge: '🛰️ 雙北巡航官',
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
    state: 'idle',
    bubble: '🔍 巡視街頭',
    lastSeen: Date.now()
  };

  players.set(ws, playerState);

  console.log(`[+] 玩家連線: ${playerState.nickname} (${playerId}) 來自 ${clientIp} | 目前在線: ${players.size} 人`);

  // 發送初始迎賓包給該玩家
  ws.send(JSON.stringify({
    type: 'init',
    playerId: playerId,
    myState: playerState,
    onlineCount: players.size,
    players: Array.from(players.values()).filter(p => p.id !== playerId)
  }));

  // 向其他人廣播新玩家加入
  broadcast({
    type: 'player_join',
    player: playerState,
    onlineCount: players.size
  }, ws);

  // 接收用戶端訊息
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      const cur = players.get(ws);
      if (!cur) return;

      if (data.type === 'join') {
        if (data.nickname) cur.nickname = data.nickname.substring(0, 15);
        if (data.badge) cur.badge = data.badge;
        broadcast({
          type: 'player_update',
          player: cur
        });
      }
      else if (data.type === 'move') {
        cur.x = data.x || 0;
        cur.y = data.y || 0;
        cur.z = data.z || 0;
        cur.rotY = data.rotY || 0;
        cur.state = data.state || 'idle';
        cur.bubble = data.bubble || cur.bubble;
        cur.lastSeen = Date.now();

        // 廣播給其他在線玩家更新座標
        broadcast({
          type: 'player_move',
          id: cur.id,
          x: cur.x,
          y: cur.y,
          z: cur.z,
          rotY: cur.rotY,
          state: cur.state,
          bubble: cur.bubble
        }, ws);
      }
      else if (data.type === 'chat') {
        const text = String(data.text || '').substring(0, 80);
        cur.bubble = text;
        broadcast({
          type: 'chat_broadcast',
          id: cur.id,
          nickname: cur.nickname,
          text: text,
          time: new Date().toLocaleTimeString('zh-TW', { hour12: false })
        });
      }
      else if (data.type === 'case_solved') {
        // #20（v35）：全服破案號外即時推播 + eventId 去重，避免重複送出或重連重播
        if (!server._seenBreakingEventIds) server._seenBreakingEventIds = new Set();
        const eventId = String(data.eventId || `bn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
        if (server._seenBreakingEventIds.has(eventId)) return;
        server._seenBreakingEventIds.add(eventId);
        if (server._seenBreakingEventIds.size > 300) {
          const oldest = server._seenBreakingEventIds.values().next().value;
          server._seenBreakingEventIds.delete(oldest);
        }
        const title = data.title || '雙北失竊懸案';
        const caseId = data.caseId || null;
        console.log(`[🏆 破案快報] ${cur.nickname} 率先破獲了【${title}】 (eventId=${eventId})！`);
        broadcast({
          type: 'breaking_news',
          eventId,
          caseId,
          solver: cur.nickname,
          title: title,
          timestamp: Date.now()
        });
      }
      else if (data.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', time: Date.now() }));
      }
    } catch (e) {
      console.warn('無效的 WebSocket 訊息格式', e);
    }
  });

  // 玩家斷線清理
  ws.on('close', () => {
    const cur = players.get(ws);
    if (cur) {
      console.log(`[-] 玩家離線: ${cur.nickname} (${cur.id}) | 剩餘在線: ${players.size - 1} 人`);
      players.delete(ws);
      broadcast({
        type: 'player_leave',
        id: cur.id,
        onlineCount: players.size
      });
    }
  });

  ws.on('error', (err) => {
    console.error(`Socket 錯誤: ${err.message}`);
  });
});

// 啟動伺服器監聽
server.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`🕵️‍♂️ 《雙北漫遊偵探 ✕ 城市脈動》專屬私服器已成功啟動！`);
  console.log(`🌐 本地網頁遊戲入口 : http://localhost:${PORT}`);
  console.log(`🔌 多人 WebSocket 位址: ws://localhost:${PORT}`);
  console.log(`🔍 偵探核心掛載狀態 : ${detectiveEngine ? '✅ 已掛載 ../taipei-detective-core (/detective)' : '⚠️ 未掛載 ../taipei-detective-core（需並排 clone 核心倉庫）'}`);
  console.log(`🎮 支援所有局域網同學連入同一個 3D 台北世界同屏辦案！`);
  console.log(`================================================================`);
});
