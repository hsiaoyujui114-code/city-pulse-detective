/**
 * ============================================================================
 * PROPOSAL GAMEPLAY ADDON (3D 街道地圖互動模組)
 * ============================================================================
 * 1. 全 50 宗案件分支筆錄對話樹詰問系統（不做短片，純文字分支互動＋心理防線）
 * 2. 四季節慶突發案（#27：平溪天燈、大稻埕煙火、台北燈會、新北耶誕城）
 * 3. 隨機突發事件（#13：西門咖啡店 25 分鐘封鎖、北車刷卡時差、大稻埕中藥鋪）
 * 4. 交通脈動大規模圍捕戰略（#20/#34：調控紅綠燈、封閉捷運閘門、巡邏路障）
 *
 * 100% 靜態站可用（GitHub Pages 直接執行），嚴守四大憲法紅線與不瞬移原則。
 */
(function () {
  'use strict';

  const SEASONAL_CASES = [
    {
      id: 'FEST-SPRING-01', season: 'spring', seasonLabel: '🌸 春季限定（3–5 月）',
      title: '平溪天燈節：熱對流異常升力墜燈案', location: '新北市平溪老街十分廣場', lat: 25.0258, lon: 121.7385,
      scienceTopic: '熱空氣密度變小與熱對流浮力升力（108 課綱）',
      summary: '施放祈福天燈時，巨型主燈剛升空 12 公尺便異常傾斜急墜，燈罩邊緣被偷塞濕紙與重物。',
      question: '為什麼加熱燈內空氣能讓天燈升空，而偷塞濕紙與加重塊會導致急墜？',
      options: [
        { key: 'A', text: '空氣受熱膨脹、密度變小產生向上浮力；加重使總重超過熱空氣浮力即墜落', correct: true },
        { key: 'B', text: '天燈靠電力風扇吹氣升空，潮濕只是讓紙張變色', correct: false },
        { key: 'C', text: '熱空氣比冷空氣重，加熱越久天燈越容易往下掉', correct: false }
      ],
      explanation: '熱空氣受熱體積膨脹、密度小於周圍冷空氣而產生向上浮力；總重超過浮力時天燈便失速急墜。',
      rewardBadge: '🏮 平溪熱對流鑑識徽章'
    },
    {
      id: 'FEST-SUMMER-01', season: 'summer', seasonLabel: '🎆 夏季限定（6–8 月）',
      title: '大稻埕夏日煙火：聲光 3 秒時差破局案', location: '臺北市大同區大稻埕碼頭五號水門', lat: 25.0567, lon: 121.5082,
      scienceTopic: '光速與常溫聲速（340 m/s × 3 秒 = 1,020 公尺）測距',
      summary: '嫌犯宣稱煙火引爆時正站在 50 公尺外攤位買冰，但錄影顯示看到閃光 3 秒後才聽到巨響。',
      question: '錄影中「看到閃光 3 秒後才聽到煙火巨響」，代表拍攝者距離施放點約多遠？',
      options: [
        { key: 'A', text: '約 50 公尺（就在攤位旁邊）', correct: false },
        { key: 'B', text: '約 1,020 公尺（常溫聲速 340 m/s × 3 秒，戳破 50 公尺謊言！）', correct: true },
        { key: 'C', text: '約 10 公里（聲音在空氣每秒跑 3,400 公尺）', correct: false }
      ],
      explanation: '光幾乎瞬間抵達，常溫空氣聲速約 340 m/s，3 秒延遲即代表約 1,020 公尺，直接戳破不在場謊言！',
      rewardBadge: '🎆 大稻埕聲光測距徽章'
    },
    {
      id: 'FEST-AUTUMN-01', season: 'autumn', seasonLabel: '🏮 秋季限定（9–11 月）',
      title: '台北燈會：花燈偏光鏡隱形暗號案', location: '臺北市萬華區中華路一段西門燈區', lat: 25.0422, lon: 121.5081,
      scienceTopic: '橫波偏振光與 90° 偏光片消光角顯影',
      summary: '花燈展板肉眼看來是一片純白光幕，但聯絡人戴上偏光眼鏡竟能讀出隱藏交貨暗號。',
      question: '為什麼肉眼看不到白板暗號，旋轉偏光片卻能清晰顯現字樣？',
      options: [
        { key: 'A', text: '面板貼有偏振膜僅讓特定方向橫波通過，旋轉偏光片至正交角即可顯影明暗字樣', correct: true },
        { key: 'B', text: '偏光片具有 X 光透視功能可以穿透鐵板', correct: false },
        { key: 'C', text: '純粹是眼鏡把白光放大了十倍', correct: false }
      ],
      explanation: '光是橫波，利用偏振膜與偏光片正交消光原理即可讓肉眼看不見的暗號浮現。',
      rewardBadge: '🏮 台北燈會光學解密徽章'
    },
    {
      id: 'FEST-WINTER-01', season: 'winter', seasonLabel: '🎄 冬季限定（12–2 月）',
      title: '新北耶誕城：板橋車站人流防踩踏動力學案', location: '新北市板橋區新北市民廣場', lat: 25.0124, lon: 121.4655,
      scienceTopic: '瓶頸流速、單位面積人流密度與單向分流疏導',
      summary: '主燈秀散場時有人惡意撤除地下連通道單向導引牌導致雙向對沖，須即時擬定安全疏導方案。',
      question: '大量市民湧向狹窄地下連通道時，哪一種做法最符合防踩踏動力學安全原則？',
      options: [
        { key: 'A', text: '把所有出入口鎖死讓市民原地等待', correct: false },
        { key: 'B', text: '維持雙向對衝讓進站與出站人潮混走同一狹道', correct: false },
        { key: 'C', text: '實施單向分流（只進不出／只出不進）並搭配間歇放行降低瓶頸密度', correct: true }
      ],
      explanation: '單向分流可消除對沖摩擦力，搭配間歇放行能將瓶頸密度控制在安全範圍內。',
      rewardBadge: '🎄 新北耶誕安全分流徽章'
    }
  ];

  const RANDOM_INCIDENTS = [
    {
      id: 'RAND-CAFE-01', title: '☕ 西門町連鎖咖啡店 25 分鐘限時突發事件', linkedCaseId: 'CASE-01',
      timeLimitMinutes: 25, lat: 25.0426, lon: 121.5072,
      description: '路過街角連鎖咖啡店時，4 號桌顧客喝下熱焦糖瑪奇朵後不適，店家緊急拉下鐵捲門請求現場都會調查員協助！'
    },
    {
      id: 'RAND-MRT-02', title: '🚇 台北車站尖峰刷卡時差突發事件', linkedCaseId: 'CASE-04',
      timeLimitMinutes: 15, lat: 25.0478, lon: 121.5170,
      description: '站務員攔下求助：板南線列車急煞 3 秒間有乘客公事包遭調包，悠遊卡閘門紀錄出現異常！'
    },
    {
      id: 'RAND-MARKET-03', title: '🌿 大稻埕中藥鋪天平密度突發事件', linkedCaseId: 'CASE-05',
      timeLimitMinutes: 20, lat: 25.0555, lon: 121.5108,
      description: '逛經迪化街老中藥鋪時，掌櫃焦急指出剛送來的藥材重量正常卻體積異常，懷疑遭摻假調包！'
    }
  ];

  const PURSUIT_OPS = [
    {
      id: 'PURSUIT-01', title: '台北車站至西門町地下街三路全封鎖圍捕', region: '中正區 ⇄ 萬華區',
      summary: '目標正沿忠孝西路、板南線連通閘門與中華路徒步區三路撤離。請在 5 回合內完成非暴力交通截停！',
      routes: [
        { id: 'r1', name: '忠孝西路一段地面幹道', requiredAction: 'toggle_signal', actionLabel: '🚦 調控忠孝西路連鎖紅燈' },
        { id: 'r2', name: '板南線北車⇄西門連通閘門', requiredAction: 'close_mrt_gate', actionLabel: '🚇 封閉捷運連通閘門' },
        { id: 'r3', name: '中華路一段西門出口', requiredAction: 'deploy_barricade', actionLabel: '🚧 部署巡邏車與三角錐路障' }
      ]
    },
    {
      id: 'PURSUIT-02', title: '淡水河水陸空全域大追緝', region: '淡水區 ⇄ 八里區',
      summary: '目標正沿淡水老街、捷運淡水站與渡船頭碼頭撤離，請同步封鎖三條水陸脫逃線！',
      routes: [
        { id: 'r1', name: '中正路淡金幹道車流', requiredAction: 'toggle_signal', actionLabel: '🚦 切換紅樹林路口紅燈延滯' },
        { id: 'r2', name: '捷運淡水站出入口閘門', requiredAction: 'close_mrt_gate', actionLabel: '🚇 封閉淡水站月台閘門' },
        { id: 'r3', name: '淡水渡船頭碼頭出口', requiredAction: 'deploy_barricade', actionLabel: '🚧 部署碼頭路障並暫停渡輪離岸' }
      ]
    },
    {
      id: 'PURSUIT-03', title: '新板特區空中迴廊天羅地網搜捕', region: '板橋區新板特區',
      summary: '目標穿梭於板橋三鐵共構車站與空中迴廊，請在 5 回合內封鎖三條立體連通道！',
      routes: [
        { id: 'r1', name: '縣民大道二段主幹道', requiredAction: 'toggle_signal', actionLabel: '🚦 啟動縣民大道全紅號誌控管' },
        { id: 'r2', name: '板橋站轉乘連通閘門', requiredAction: 'close_mrt_gate', actionLabel: '🚇 封閉板橋站轉乘閘門' },
        { id: 'r3', name: '文化路府中地面出口', requiredAction: 'deploy_barricade', actionLabel: '🚧 部署府中商圈巡邏路障' }
      ]
    }
  ];

  let fiftyDialoguesCache = null;
  let currentDialogueState = null;
  let activeHubTab = 'seasonal';
  let completedFestivals = new Set();
  let activeIncident = null;
  let activePursuit = null;

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function injectAddonStyles() {
    if (document.getElementById('proposalGameplayAddonCss')) return;
    const style = document.createElement('style');
    style.id = 'proposalGameplayAddonCss';
    style.textContent = `
      .pg-tabs { display:flex; gap:6px; margin-bottom:12px; flex-wrap:wrap; }
      .pg-tab-btn { flex:1; min-width:96px; padding:7px 10px; border-radius:8px; border:1px solid #334155; background:#0f172a; color:#cbd5e1; font-size:12px; font-weight:700; cursor:pointer; }
      .pg-tab-btn.active { background:#0284c7; border-color:#38bdf8; color:#fff; }
      .pg-card { background:rgba(15,23,42,0.85); border:1px solid #334155; border-radius:10px; padding:12px; margin-bottom:10px; }
      .pg-card h4 { margin:0 0 6px; font-size:14px; color:#f8fafc; }
      .pg-meta { font-size:11px; color:#94a3b8; margin-bottom:6px; }
      .pg-opt-btn { display:block; width:100%; text-align:left; margin:6px 0; padding:8px 10px; border-radius:8px; border:1px solid #475569; background:#1e293b; color:#f1f5f9; font-size:12px; cursor:pointer; line-height:1.45; }
      .pg-opt-btn:hover { background:#334155; border-color:#38bdf8; }
      .pg-opt-btn.sealed { background:#064e3b; border-color:#10b981; color:#a7f3d0; cursor:default; }
      .pg-bar-wrap { width:100%; height:10px; background:#1e293b; border-radius:99px; overflow:hidden; margin:6px 0 8px; border:1px solid #334155; }
      .pg-bar-fill { height:100%; transition:width 0.25s ease; }
      .pg-clue-box { background:rgba(245,158,11,0.14); border:1px solid rgba(245,158,11,0.45); color:#fde68a; border-radius:8px; padding:8px 10px; font-size:12px; margin:8px 0; }
      .pg-log { font-size:11px; color:#cbd5e1; background:#020617; border-radius:8px; padding:8px 10px; max-height:130px; overflow-y:auto; line-height:1.55; }
      .pg-badge { display:inline-block; padding:2px 7px; border-radius:99px; font-size:10px; font-weight:800; background:#0f766e; color:#ccfbf1; margin-left:6px; }
    `;
    document.head.appendChild(style);
  }

  async function loadFiftyDialogues() {
    if (fiftyDialoguesCache) return fiftyDialoguesCache;
    try {
      const resp = await fetch('src/data/dialogues/fifty_cases_dialogues.json');
      if (resp.ok) {
        fiftyDialoguesCache = await resp.json();
        return fiftyDialoguesCache;
      }
    } catch (_) {}
    fiftyDialoguesCache = {};
    return fiftyDialoguesCache;
  }

  function ensureModals() {
    if (!document.getElementById('caseDialogueModal')) {
      const dlgEl = document.createElement('div');
      dlgEl.id = 'caseDialogueModal';
      dlgEl.className = 'modal-backdrop';
      dlgEl.hidden = true;
      dlgEl.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="dlgModalTitle">
          <div class="modal-header">
            <div>
              <span class="modal-case-id" id="dlgModalCaseId">CASE-01</span>
              <h2 id="dlgModalTitle">🗣️ 分支筆錄詰問</h2>
              <div class="modal-subtitle" id="dlgModalSub">心理防線：100%</div>
            </div>
            <button type="button" class="modal-close-btn" id="btnCloseDlgModal">✕</button>
          </div>
          <div class="modal-body" id="dlgModalBody"></div>
        </div>`;
      document.body.appendChild(dlgEl);
      dlgEl.querySelector('#btnCloseDlgModal').addEventListener('click', () => { dlgEl.hidden = true; });
    }

    if (!document.getElementById('proposalEventsHubModal')) {
      const hubEl = document.createElement('div');
      hubEl.id = 'proposalEventsHubModal';
      hubEl.className = 'modal-backdrop';
      hubEl.hidden = true;
      hubEl.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="hubModalTitle">
          <div class="modal-header">
            <div>
              <h2 id="hubModalTitle">🎆 節慶突發案 ✕ 隨機事件 ✕ 交通圍捕</h2>
              <div class="modal-subtitle">企劃書 #13／#20／#27／#34 互動玩法中心（全程嚴禁瞬移）</div>
            </div>
            <button type="button" class="modal-close-btn" id="btnCloseHubModal">✕</button>
          </div>
          <div class="modal-body">
            <div class="pg-tabs">
              <button type="button" class="pg-tab-btn active" data-pg-tab="seasonal">🎆 四季節慶 (#27)</button>
              <button type="button" class="pg-tab-btn" data-pg-tab="incident">⚡ 隨機突發 (#13)</button>
              <button type="button" class="pg-tab-btn" data-pg-tab="pursuit">🚦 交通圍捕 (#20/#34)</button>
            </div>
            <div id="proposalHubContent"></div>
          </div>
        </div>`;
      document.body.appendChild(hubEl);
      hubEl.querySelector('#btnCloseHubModal').addEventListener('click', () => { hubEl.hidden = true; });
      hubEl.querySelectorAll('[data-pg-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeHubTab = btn.dataset.pgTab;
          hubEl.querySelectorAll('[data-pg-tab]').forEach(b => b.classList.toggle('active', b === btn));
          renderHubContent();
        });
      });
    }
  }

  // ─── 1. 全 50 宗案件分支筆錄對話樹 ───
  async function openCaseDialogueModal(caseId) {
    ensureModals();
    const m = String(caseId || '').match(/\d+/);
    const key = m ? `CASE-${m[0].padStart(2, '0')}` : String(caseId || 'CASE-01');
    const data = await loadFiftyDialogues();
    const tree = data[key];
    if (!tree || !tree.root) {
      if (typeof showToast === 'function') showToast(`⚠️ 尚未載入 ${key} 分支對話樹`);
      return;
    }
    currentDialogueState = { key, tree, nodeId: 'root', defense: 100, clues: [] };
    renderDialogueModal();
    document.getElementById('caseDialogueModal').hidden = false;
  }

  function renderDialogueModal() {
    if (!currentDialogueState) return;
    const { key, tree, nodeId, defense, clues } = currentDialogueState;
    const node = tree[nodeId] || tree.root;
    document.getElementById('dlgModalCaseId').textContent = key;
    document.getElementById('dlgModalTitle').textContent = `🗣️ ${tree.caseTitle || key} — ${tree.suspectName || '涉案關係人'}`;
    document.getElementById('dlgModalSub').textContent = `身分：${tree.suspectIdentity || '關係人'} ｜ 心理防線：${defense}%`;

    const barColor = defense > 60 ? '#ef4444' : (defense > 20 ? '#f59e0b' : '#10b981');
    const body = document.getElementById('dlgModalBody');
    const optsHtml = (node.options || []).map((opt, idx) =>
      `<button type="button" class="pg-opt-btn" data-dlg-opt="${idx}">${esc(opt.text)}</button>`
    ).join('');

    body.innerHTML = `
      <div class="pg-bar-wrap"><div class="pg-bar-fill" style="width:${defense}%;background:${barColor}"></div></div>
      <div class="pg-card">
        <div class="pg-meta">📍 ${esc(tree.location || '雙北都會區')}</div>
        <div style="font-size:13px;line-height:1.65;color:#f8fafc;">${esc(node.npcText)}</div>
      </div>
      ${clues.length ? `<div class="pg-clue-box"><strong>📝 已解鎖筆錄線索：</strong><br>${clues.map(c => '• ' + esc(c)).join('<br>')}</div>` : ''}
      ${node.caseClosed ? `
        <div class="pg-card" style="border-color:#10b981;background:rgba(6,78,59,0.45);">
          <h4>🏆 筆錄閉環！嫌犯心理防線徹底歸零</h4>
          <p style="font-size:12px;color:#d1fae5;margin:4px 0 0;">科學物證與動機完全吻合，案件【${esc(key)}】已完成偵查筆錄對質！</p>
        </div>
        <button type="button" class="pg-opt-btn" id="btnDlgRestart">🔄 重新檢視本案對話分支</button>
      ` : optsHtml}
    `;

    body.querySelectorAll('[data-dlg-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.dlgOpt);
        const opt = (node.options || [])[idx];
        if (!opt) return;
        const nextNode = tree[opt.next];
        if (!nextNode) return;
        currentDialogueState.nodeId = opt.next;
        if (nextNode.clueAwarded && !currentDialogueState.clues.includes(nextNode.clueAwarded)) {
          currentDialogueState.clues.push(nextNode.clueAwarded);
        }
        if (nextNode.caseClosed) {
          currentDialogueState.defense = 0;
        } else if (opt.next.includes('confront')) {
          currentDialogueState.defense = Math.max(20, currentDialogueState.defense - 50);
        } else if (opt.next.includes('motive') || opt.next.includes('witness')) {
          currentDialogueState.defense = Math.max(40, currentDialogueState.defense - 20);
        }
        renderDialogueModal();
      });
    });

    const restartBtn = body.querySelector('#btnDlgRestart');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        currentDialogueState.nodeId = 'root';
        currentDialogueState.defense = 100;
        currentDialogueState.clues = [];
        renderDialogueModal();
      });
    }
  }

  // ─── 2. 節慶／突發／圍捕互動中心 ───
  function renderHubContent() {
    const box = document.getElementById('proposalHubContent');
    if (!box) return;

    if (activeHubTab === 'seasonal') {
      box.innerHTML = SEASONAL_CASES.map(sc => {
        const done = completedFestivals.has(sc.id);
        return `
          <div class="pg-card" data-fest="${sc.id}">
            <h4>${esc(sc.seasonLabel)}｜${esc(sc.title)} ${done ? `<span class="pg-badge">${esc(sc.rewardBadge)}</span>` : ''}</h4>
            <div class="pg-meta">📍 ${esc(sc.location)} ｜ 🔬 ${esc(sc.scienceTopic)}</div>
            <p style="font-size:12px;color:#e2e8f0;margin:4px 0 6px;">${esc(sc.summary)}</p>
            <div style="font-size:12px;color:#fde68a;font-weight:700;margin-bottom:4px;">❓ ${esc(sc.question)}</div>
            ${sc.options.map(o => `<button type="button" class="pg-opt-btn ${done && o.correct ? 'sealed' : ''}" data-fest-ans="${sc.id}|${o.key}">${o.key}. ${esc(o.text)}</button>`).join('')}
            <div id="festMsg_${sc.id}" style="font-size:12px;color:#6ee7b7;margin-top:4px;">${done ? '✅ ' + esc(sc.explanation) : ''}</div>
          </div>`;
      }).join('');

      box.querySelectorAll('[data-fest-ans]').forEach(btn => {
        btn.addEventListener('click', () => {
          const [cid, key] = btn.dataset.festAns.split('|');
          const sc = SEASONAL_CASES.find(x => x.id === cid);
          if (!sc) return;
          const opt = sc.options.find(o => o.key === key);
          const msgEl = document.getElementById(`festMsg_${cid}`);
          if (opt && opt.correct) {
            completedFestivals.add(cid);
            renderHubContent();
            if (typeof showToast === 'function') showToast(`🎉 節慶案破案！獲得 ${sc.rewardBadge}`);
          } else if (msgEl) {
            msgEl.style.color = '#fca5a5';
            msgEl.textContent = '❌ 原理再想想看，換一個選項試試！';
          }
        });
      });
      return;
    }

    if (activeHubTab === 'incident') {
      box.innerHTML = `
        <div class="pg-card">
          <h4>⚡ 不定時隨機突發事件引擎（企劃書 #13）</h4>
          <p style="font-size:12px;color:#cbd5e1;margin:4px 0 8px;">自由漫遊雙北街頭時可不定期觸發限時突發案，亦可點下方按鈕立即模擬遇上突發事件（絕不強制打斷慢活）。</p>
          <button type="button" class="pg-opt-btn" id="btnRollRandomIncident">🎲 立即偵測附近隨機突發事件</button>
        </div>
        ${activeIncident ? `
          <div class="pg-card" style="border-color:#f59e0b;">
            <h4>${esc(activeIncident.title)} <span class="pg-badge" style="background:#b45309;">限時 ${activeIncident.timeLimitMinutes} 分鐘</span></h4>
            <p style="font-size:12px;color:#f8fafc;margin:6px 0;">${esc(activeIncident.description)}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <button type="button" class="pg-tab-btn active" id="btnAcceptIncident">🚨 立即接案並展開筆錄 (${esc(activeIncident.linkedCaseId)})</button>
              <button type="button" class="pg-tab-btn" id="btnDismissIncident">🍃 略過繼續慢活漫遊</button>
            </div>
          </div>` : ''}
      `;
      box.querySelector('#btnRollRandomIncident').addEventListener('click', () => {
        activeIncident = RANDOM_INCIDENTS[Math.floor(Math.random() * RANDOM_INCIDENTS.length)];
        renderHubContent();
      });
      const accBtn = box.querySelector('#btnAcceptIncident');
      if (accBtn) {
        accBtn.addEventListener('click', () => {
          const cid = activeIncident.linkedCaseId;
          document.getElementById('proposalEventsHubModal').hidden = true;
          openCaseDialogueModal(cid);
        });
      }
      const disBtn = box.querySelector('#btnDismissIncident');
      if (disBtn) {
        disBtn.addEventListener('click', () => {
          activeIncident = null;
          renderHubContent();
          if (typeof showToast === 'function') showToast('🍃 已略過突發事件，繼續自由漫遊雙北街廓。');
        });
      }
      return;
    }

    // Tab 3: Traffic Pursuit (#20 / #34)
    if (!activePursuit) {
      box.innerHTML = PURSUIT_OPS.map(op => `
        <div class="pg-card">
          <h4>🚨 ${esc(op.title)}</h4>
          <div class="pg-meta">📍 ${esc(op.region)} ｜ 共 3 條交通逃逸線</div>
          <p style="font-size:12px;color:#e2e8f0;margin:4px 0 8px;">${esc(op.summary)}</p>
          <button type="button" class="pg-opt-btn" data-start-pursuit="${op.id}">🚦 啟動非暴力交通圍捕行動</button>
        </div>
      `).join('');
      box.querySelectorAll('[data-start-pursuit]').forEach(btn => {
        btn.addEventListener('click', () => {
          const op = PURSUIT_OPS.find(o => o.id === btn.dataset.startPursuit);
          if (!op) return;
          activePursuit = {
            ...op,
            turn: 0, maxTurns: 5, escapeProgress: 15, status: 'active',
            routes: op.routes.map(r => ({ ...r, sealed: false })),
            log: [`🚨 啟動【${op.title}】！請依各條逃逸路徑選擇正確的交通戰略封鎖！`]
          };
          renderHubContent();
        });
      });
      return;
    }

    const p = activePursuit;
    const barColor = p.status === 'captured' ? '#10b981' : (p.escapeProgress >= 75 ? '#ef4444' : '#f59e0b');
    box.innerHTML = `
      <div class="pg-card">
        <h4>🚨 ${esc(p.title)} <span class="pg-badge">${p.status === 'captured' ? '🏆 圍捕成功' : (p.status === 'escaped' ? '💨 目標逃逸' : `第 ${p.turn}/${p.maxTurns} 回合`)}</span></h4>
        <div class="pg-meta">目標逃逸進度：${p.escapeProgress}%（封鎖全部 3 條逃逸線即完成智力截停）</div>
        <div class="pg-bar-wrap"><div class="pg-bar-fill" style="width:${p.escapeProgress}%;background:${barColor}"></div></div>
        ${p.routes.map(r => `
          <button type="button" class="pg-opt-btn ${r.sealed ? 'sealed' : ''}" data-pursuit-route="${r.id}" data-pursuit-act="${r.requiredAction}" ${r.sealed || p.status !== 'active' ? 'disabled' : ''}>
            ${r.sealed ? '✅ 已封鎖：' : '🔓 未封鎖：'}${esc(r.name)} ➔ ${esc(r.actionLabel)}
          </button>
        `).join('')}
        <div class="pg-log">${p.log.map(l => esc(l)).join('<br>')}</div>
        <button type="button" class="pg-opt-btn" id="btnPursuitBack" style="margin-top:8px;">↩️ 返回圍捕行動清單</button>
      </div>
    `;
    box.querySelectorAll('[data-pursuit-route]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!activePursuit || activePursuit.status !== 'active') return;
        const r = activePursuit.routes.find(x => x.id === btn.dataset.pursuitRoute);
        if (!r || r.sealed) return;
        activePursuit.turn += 1;
        r.sealed = true;
        activePursuit.escapeProgress = Math.min(95, activePursuit.escapeProgress + 10);
        activePursuit.log.push(`✅ 第 ${activePursuit.turn} 回合：執行「${r.actionLabel}」，成功封鎖【${r.name}】！`);
        if (activePursuit.routes.every(x => x.sealed)) {
          activePursuit.status = 'captured';
          activePursuit.log.push(`🏆 全部 3 條逃逸線封鎖完成！成功非暴力智力截停【${activePursuit.title}】！`);
          if (typeof showToast === 'function') showToast('🏆 交通脈動大圍捕成功！');
        } else if (activePursuit.turn >= activePursuit.maxTurns) {
          activePursuit.status = 'escaped';
          activePursuit.log.push('💨 回合耗盡，目標突破包圍，可重新部署圍捕！');
        }
        renderHubContent();
      });
    });
    box.querySelector('#btnPursuitBack').addEventListener('click', () => {
      activePursuit = null;
      renderHubContent();
    });
  }

  function wireUI() {
    injectAddonStyles();
    ensureModals();

    const hubBtn = document.getElementById('btnOpenProposalEventsHub');
    if (hubBtn) {
      hubBtn.addEventListener('click', () => {
        renderHubContent();
        document.getElementById('proposalEventsHubModal').hidden = false;
      });
    }

    const dlgBtn = document.getElementById('btnCaseInterrogate');
    if (dlgBtn) {
      dlgBtn.addEventListener('click', () => {
        const cidEl = document.getElementById('caseModalId');
        const cid = cidEl ? cidEl.textContent.trim() : 'CASE-01';
        const brief = document.getElementById('caseBriefModal');
        if (brief) brief.hidden = true;
        openCaseDialogueModal(cid);
      });
    }

    window.ProposalGameplayAddon = {
      openCaseDialogueModal,
      openEventsHub: (tab) => {
        if (tab) activeHubTab = tab;
        ensureModals();
        renderHubContent();
        document.getElementById('proposalEventsHubModal').hidden = false;
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireUI);
  } else {
    wireUI();
  }
})();
