/**
 * ============================================================================
 * EVENTS & TRAFFIC PURSUIT ENGINE
 * 四季節慶突發案 (#27) ✕ 隨機突發事件 (#13) ✕ 交通脈動大規模圍捕戰略 (#20/#34)
 * ============================================================================
 * 嚴守專案最高憲法級規範：
 * - 一律稱呼「都會調查員」或「市民」
 * - 全程非暴力智力截停（調控號誌、封閉捷運閘門、路障圍捕）
 * - 嚴禁瞬移（僅提供目標座標與導航指引）
 */

const SEASONAL_FESTIVAL_CASES = [
  {
    id: 'FEST-SPRING-01',
    season: 'spring',
    seasonLabel: '春季限定（3–5 月）',
    title: '平溪天燈節：熱對流異常升力墜燈案',
    location: '新北市平溪老街十分廣場',
    lat: 25.0258,
    lon: 121.7385,
    scienceTopic: '熱空氣密度變化與熱對流浮力升力（108 課綱熱傳導與對流）',
    summary: '施放祈福天燈時，某盞巨型主燈剛升空 12 公尺便異常傾斜急墜，現場發現燈罩邊緣被偷塞重物且燃燒棉紙異常潮濕。',
    question: '為什麼加熱燈內空氣能讓天燈升空，而偷塞濕紙與加重塊會導致急墜？',
    options: [
      { key: 'A', text: '空氣受熱膨脹、密度變小產生向上浮力；加重使總重超過熱空氣浮力即墜落', correct: true },
      { key: 'B', text: '天燈靠電力風扇吹氣升空，潮濕只是讓燈籠變色', correct: false },
      { key: 'C', text: '熱空氣比冷空氣重，所以加熱越久天燈會越往下掉', correct: false }
    ],
    explanation: '正確！熱空氣受熱體積膨脹、密度小於周圍冷空氣而產生向上浮力；當重量大於浮力或受潮熱量不足時，天燈便會失去升力。',
    rewardBadge: '🏮 平溪熱對流鑑識徽章'
  },
  {
    id: 'FEST-SUMMER-01',
    season: 'summer',
    seasonLabel: '夏季限定（6–8 月）',
    title: '大稻埕夏日煙火：聲光 3 秒時差破局案',
    location: '臺北市大同區大稻埕碼頭五號水門',
    lat: 25.0567,
    lon: 121.5082,
    scienceTopic: '光速與常溫聲速（340 m/s × 3 秒 = 1,020 公尺）測距原理',
    summary: '嫌犯宣稱煙火引爆瞬間自己正站在 50 公尺外的攤位買冰，但手機錄影顯示看到空中花火閃光後整整過了 3 秒才傳來爆炸聲。',
    question: '錄影中「看到閃光 3 秒後才聽到煙火巨響」，代表拍攝者實際距離煙火施放點約多遠？',
    options: [
      { key: 'A', text: '約 50 公尺（就在攤位正旁邊）', correct: false },
      { key: 'B', text: '約 1,020 公尺（常溫聲速 340 m/s × 3 秒，戳破 50 公尺謊言！）', correct: true },
      { key: 'C', text: '約 10 公里（聲音在空氣中每秒跑 3,400 公尺）', correct: false }
    ],
    explanation: '正確！光速極快幾乎瞬間抵達，而常溫空氣聲速約 340 m/s，3 秒延遲代表距離約 1,020 公尺，直接戳破嫌犯的不在場謊言。',
    rewardBadge: '🎆 大稻埕聲光測距徽章'
  },
  {
    id: 'FEST-AUTUMN-01',
    season: 'autumn',
    seasonLabel: '秋季限定（9–11 月）',
    title: '台北燈會：花燈偏光鏡隱形暗號案',
    location: '臺北市萬華區中華路一段西門燈區',
    lat: 25.0422,
    lon: 121.5081,
    scienceTopic: '光的偏振現象與 90° 偏光片消光角顯影',
    summary: '花燈展板表面肉眼看來是一片純白發光面板，巡查員卻發現失竊案聯絡人靠著太陽眼鏡就能讀出隱藏在光幕上的交貨時間。',
    question: '為什麼肉眼看不到面板上的暗號，戴上特定角度的偏光片卻能清晰顯現？',
    options: [
      { key: 'A', text: '面板貼了偏振膜，僅讓特定震動方向的橫波通過；旋轉偏光片至正交角便能顯出明暗字樣', correct: true },
      { key: 'B', text: '因為偏光片具有 X 光透視功能，可以直接穿透金屬板', correct: false },
      { key: 'C', text: '光線沒有震動方向，純粹是太陽眼鏡把面板放大了十倍', correct: false }
    ],
    explanation: '正確！光是橫波，偏振膜會篩選特定偏振方向的光線，利用偏光片旋轉角度即可讓肉眼看不見的暗號浮現。',
    rewardBadge: '🏮 台北燈會光學解密徽章'
  },
  {
    id: 'FEST-WINTER-01',
    season: 'winter',
    seasonLabel: '冬季限定（12–2 月）',
    title: '新北耶誕城：板橋車站人流防踩踏動力學案',
    location: '新北市板橋區新北市民廣場與地下連通道',
    lat: 25.0124,
    lon: 121.4655,
    scienceTopic: '瓶頸通道流速、單位面積人流密度與單向分流疏導',
    summary: '主燈秀散場時，有人惡意撤除連通道單向導引牌導致雙向對沖回堵；都會調查員必須在人流密度突破危險值前重新計算安全分流動線。',
    question: '當大量市民同時湧向狹窄地下連通道時，哪一種疏導方案最符合人流動力學安全原則？',
    options: [
      { key: 'A', text: '把所有出入口鎖起來讓大家停在原地不動', correct: false },
      { key: 'B', text: '強制雙向對衝，讓進站與出站的人混在同一條 2 公尺走道內', correct: false },
      { key: 'C', text: '實施單向分流（只進不出／只出不進）並採間歇放行降低瓶頸密度', correct: true }
    ],
    explanation: '正確！消除雙向對沖並以單向分流搭配間歇放行，能大幅降低單位面積人流密度、避免瓶頸踩踏風險。',
    rewardBadge: '🎄 新北耶誕安全分流徽章'
  }
];

const RANDOM_INCIDENT_POOL = [
  {
    id: 'RAND-CAFE-01',
    title: '☕ 西門町連鎖咖啡店突發封鎖事件',
    triggerArea: '西門町／中正站前商圈',
    lat: 25.0426,
    lon: 121.5072,
    timeLimitMinutes: 25,
    linkedCaseId: 'CASE-01',
    description: '你路過街角連鎖咖啡館時，店內突然傳來驚呼——4 號桌顧客喝下熱焦糖瑪奇朵後出現不適，店長緊急拉下鐵捲門請求現場都會調查員協助查明真相！',
    hint: '可選擇立即接案展開 25 分鐘限時調查，或先略過繼續悠閒漫遊雙北。'
  },
  {
    id: 'RAND-MRT-02',
    title: '🚇 台北車站尖峰刷卡時差突發事件',
    triggerArea: '台北車站地下街走廊',
    lat: 25.0478,
    lon: 121.5170,
    timeLimitMinutes: 15,
    linkedCaseId: 'CASE-04',
    description: '剛經過捷運閘門，站務人員攔下求助：有乘客回報手提公事包在列車急煞 3 秒間被調包，悠遊卡刷卡時間軸出現異常！',
    hint: '結合牛頓慣性力與悠遊卡閘門刷卡時序，15 分鐘內鎖定嫌疑動線。'
  },
  {
    id: 'RAND-MARKET-03',
    title: '🌿 大稻埕中藥鋪天平異常突發事件',
    triggerArea: '大稻埕迪化街歷史街區',
    lat: 25.0555,
    lon: 121.5108,
    timeLimitMinutes: 20,
    linkedCaseId: 'CASE-05',
    description: '逛到老中藥行門口時，掌櫃焦急表示批發來的珍貴藥材重量正確卻體積異常，懷疑遭摻假調包！',
    hint: '利用阿基米德排水量筒測密度即可迅速辨真偽。'
  }
];

const PURSUIT_OPERATIONS = [
  {
    id: 'PURSUIT-01',
    title: '台北車站至西門町地下街三路全封鎖圍捕',
    region: '中正區 ⇄ 萬華區',
    lat: 25.0455,
    lon: 121.5125,
    summary: '嫌疑目標試圖從台北車站站前地下街經忠孝西路、中華路與捷運板南線三路脫逃。運用非暴力交通戰略封鎖全部 3 條逃逸線！',
    routes: [
      { id: 'r1', name: '忠孝西路一段地面幹道', requiredAction: 'toggle_signal', actionLabel: '🚦 調控忠孝西路連鎖紅燈' },
      { id: 'r2', name: '板南線北車⇄西門連通閘門', requiredAction: 'close_mrt_gate', actionLabel: '🚇 協調站務封閉捷運連通閘門' },
      { id: 'r3', name: '中華路一段西門徒步區出口', requiredAction: 'deploy_barricade', actionLabel: '🚧 部署巡邏車與三角錐路障' }
    ]
  },
  {
    id: 'PURSUIT-02',
    title: '淡水河水陸空全域大追緝',
    region: '淡水區 ⇄ 八里區',
    lat: 25.1697,
    lon: 121.4414,
    summary: '古物走私目標正沿淡水老街、渡船頭碼頭與淡金公路撤離。同步協調渡輪靠泊管制、路口號誌與陸橋路障實施智力截停！',
    routes: [
      { id: 'r1', name: '中正路淡金幹道車流', requiredAction: 'toggle_signal', actionLabel: '🚦 切換紅樹林路口號誌延滯' },
      { id: 'r2', name: '淡海輕軌與淡水站閘門', requiredAction: 'close_mrt_gate', actionLabel: '🚇 封鎖淡水站月台出入口' },
      { id: 'r3', name: '淡水渡船頭防波堤出口', requiredAction: 'deploy_barricade', actionLabel: '🚧 設置碼頭警戒路障與渡輪暫停離岸' }
    ]
  },
  {
    id: 'PURSUIT-03',
    title: '新板特區空中迴廊天羅地網搜捕',
    region: '板橋區新板特區',
    lat: 25.0143,
    lon: 121.4637,
    summary: '竊案目標穿梭於板橋三鐵共構車站與空中連通廊道，須在 5 回合內同步封鎖縣民大道、環狀線／板南線轉乘閘門與府中地面幹道。',
    routes: [
      { id: 'r1', name: '縣民大道二段主幹道', requiredAction: 'toggle_signal', actionLabel: '🚦 啟動縣民大道全紅號誌控管' },
      { id: 'r2', name: '板橋三鐵共構轉乘閘門', requiredAction: 'close_mrt_gate', actionLabel: '🚇 封閉板橋站連通轉乘閘門' },
      { id: 'r3', name: '文化路空中迴廊地面出口', requiredAction: 'deploy_barricade', actionLabel: '🚧 部署府中商圈巡邏車路障' }
    ]
  }
];

class EventsAndPursuitEngine {
  constructor() {
    this.completedFestivals = new Set();
    this.activeIncident = null;
    this.lastIncidentRollMs = 0;
    this.activePursuit = null;
  }

  getCurrentSeason(date = new Date()) {
    const m = date.getMonth() + 1;
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
  }

  listSeasonalCases() {
    const curSeason = this.getCurrentSeason();
    return SEASONAL_FESTIVAL_CASES.map(c => ({
      ...c,
      isCurrentSeason: c.season === curSeason,
      completed: this.completedFestivals.has(c.id)
    }));
  }

  getActiveSeasonalCase(seasonOverride = null) {
    const s = seasonOverride || this.getCurrentSeason();
    const found = SEASONAL_FESTIVAL_CASES.find(c => c.season === s) || SEASONAL_FESTIVAL_CASES[0];
    return { ...found, completed: this.completedFestivals.has(found.id) };
  }

  verifySeasonalScience(caseId, optionKey) {
    const found = SEASONAL_FESTIVAL_CASES.find(c => c.id === caseId);
    if (!found) return { success: false, error: `找不到節慶突發案 ${caseId}` };
    const opt = found.options.find(o => o.key === String(optionKey || '').toUpperCase());
    if (!opt) return { success: false, error: '無效的選項代碼' };
    if (opt.correct) {
      this.completedFestivals.add(found.id);
      return {
        success: true,
        correct: true,
        caseId: found.id,
        title: found.title,
        explanation: found.explanation,
        rewardBadge: found.rewardBadge,
        message: `🎉 節慶突發案【${found.title}】破案成功！獲得 ${found.rewardBadge}`
      };
    }
    return {
      success: true,
      correct: false,
      caseId: found.id,
      message: '再想想這個現象背後的 108 課綱自然科學原理，換一個選項試試！'
    };
  }

  rollRandomIncident(lat, lon, options = {}) {
    const now = Date.now();
    const force = Boolean(options.force);
    const cooldownMs = typeof options.cooldownMs === 'number' ? options.cooldownMs : 60000;
    if (!force && this.activeIncident && this.activeIncident.status === 'pending') {
      return { triggered: true, incident: this.activeIncident };
    }
    if (!force && (now - this.lastIncidentRollMs) < cooldownMs) {
      return { triggered: false, reason: 'cooldown' };
    }
    this.lastIncidentRollMs = now;

    // 依距離挑選最近或隨機事件
    let chosen = RANDOM_INCIDENT_POOL[0];
    if (typeof lat === 'number' && typeof lon === 'number') {
      let bestD = Infinity;
      for (const inc of RANDOM_INCIDENT_POOL) {
        const d = Math.hypot(lat - inc.lat, lon - inc.lon);
        if (d < bestD) { bestD = d; chosen = inc; }
      }
    } else {
      chosen = RANDOM_INCIDENT_POOL[Math.floor(Math.random() * RANDOM_INCIDENT_POOL.length)];
    }

    this.activeIncident = {
      ...chosen,
      status: 'pending',
      triggeredAt: new Date(now).toISOString(),
      expiresAt: new Date(now + chosen.timeLimitMinutes * 60000).toISOString()
    };
    return { triggered: true, incident: this.activeIncident };
  }

  acceptIncident(incidentId) {
    if (!this.activeIncident || (incidentId && this.activeIncident.id !== incidentId)) {
      return { success: false, error: '目前沒有待接取的隨機突發事件。' };
    }
    this.activeIncident.status = 'accepted';
    return {
      success: true,
      incident: this.activeIncident,
      message: `🚨 已接受限時突發事件【${this.activeIncident.title}】（限時 ${this.activeIncident.timeLimitMinutes} 分鐘）！`
    };
  }

  dismissIncident() {
    if (this.activeIncident) {
      this.activeIncident.status = 'dismissed';
    }
    return { success: true, message: '🍃 已暫時略過突發事件，繼續自由漫遊雙北街廓。' };
  }

  listPursuitOperations() {
    return PURSUIT_OPERATIONS.map(op => ({
      id: op.id,
      title: op.title,
      region: op.region,
      lat: op.lat,
      lon: op.lon,
      summary: op.summary,
      routeCount: op.routes.length
    }));
  }

  startPursuit(operationId) {
    const op = PURSUIT_OPERATIONS.find(o => o.id === operationId) || PURSUIT_OPERATIONS[0];
    this.activePursuit = {
      operationId: op.id,
      title: op.title,
      region: op.region,
      summary: op.summary,
      turn: 0,
      maxTurns: 5,
      escapeProgress: 15, // 100% 代表逃逸失敗
      sealedRoutes: [],
      routes: op.routes.map(r => ({ ...r, sealed: false })),
      status: 'active',
      log: [`🚨 啟動【${op.title}】！請在 5 回合內以非暴力交通戰略封鎖全部 3 條逃逸路徑。`]
    };
    return { success: true, pursuit: this.activePursuit };
  }

  executePursuitAction(actionType, routeId) {
    const p = this.activePursuit;
    if (!p || p.status !== 'active') {
      return { success: false, error: '目前沒有進行中的交通圍捕行動，請先啟動圍捕。' };
    }
    const route = p.routes.find(r => r.id === routeId) || p.routes.find(r => !r.sealed && r.requiredAction === actionType);
    p.turn += 1;

    let actionSuccess = false;
    if (route && !route.sealed && route.requiredAction === actionType) {
      route.sealed = true;
      p.sealedRoutes.push(route.id);
      p.escapeProgress = Math.max(0, p.escapeProgress + 10); // 目標受阻，僅前進少許
      actionSuccess = true;
      p.log.push(`✅ 第 ${p.turn} 回合：執行「${route.actionLabel}」，成功封鎖【${route.name}】！`);
    } else {
      p.escapeProgress = Math.min(100, p.escapeProgress + 28);
      p.log.push(`⚠️ 第 ${p.turn} 回合：指令與未封鎖路徑不符，嫌疑目標趁隙推進至逃逸度 ${p.escapeProgress}%！`);
    }

    const allSealed = p.routes.every(r => r.sealed);
    if (allSealed) {
      p.status = 'captured';
      p.log.push(`🏆 全部 3 條交通逃逸線封鎖完畢！成功完成【${p.title}】非暴力智力截停！`);
    } else if (p.escapeProgress >= 100 || p.turn >= p.maxTurns) {
      p.status = 'escaped';
      p.log.push('💨 嫌疑目標突破包圍網逃逸，案件移交追蹤檔案，可重新部署圍捕！');
    }

    return {
      success: true,
      actionSuccess,
      pursuit: p
    };
  }
}

module.exports = {
  EventsAndPursuitEngine,
  SEASONAL_FESTIVAL_CASES,
  RANDOM_INCIDENT_POOL,
  PURSUIT_OPERATIONS
};
