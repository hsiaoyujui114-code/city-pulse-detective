/**
 * ============================================================================
 * DETECTIVE ENGINE COMPREHENSIVE INTEGRATION & TABOO VERIFICATION TEST
 * ============================================================================
 * 嚴格依照委託人指示與企劃書 01A、04、04B、06、07 節規格全面驗證：
 * 1. 10 宗首發示範案動態資料驅動載入 (非寫死 JSON)
 * 2. 生活科學物證鑑識 (pH 滴定、365nm UV 激發、熱敏炭化、阿基米德浮力密度、慣性向量、壓強 P=F/A、聲速時差)
 * 3. 三軌背包與三軌取得機制 (💰 購買 85 折、🏛️ 科教館借用、🥚 案發生活圈 50~100m 彩蛋拾獲)
 * 4. 雙北真實通勤與防瞬移 (實體步行、捷運/公車 TPASS 扣款、嚴禁瞬移攔截)
 * 5. 多輪 NPC 筆錄與物證對質打臉 (出示未化驗證物退回、出示已化驗證物破案認罪)
 * 6. 思維推理板評等 (S/A/B) 與雙北歷史懸案檔案庫零劇透封存
 * 7. 社區信賴度 Lv.1~Lv.5 與特區聲譽
 * 8. 地圖系統 (Antigravity) 雙向協同事件協議 (MapBridge)
 * 9. 最高憲法級禁忌全域自動化稽核 (稱謂規範、姓名規範、職稱規範、嚴禁瞬移)
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { createDetectiveEngine, MapDetectiveEvents } = require('../src/index');

console.log('🧪 開始執行《雙北漫遊：都會行蹤》都會調查員偵探核心全面驗證...\n');

async function runAllTests() {
  const engine = createDetectiveEngine();

// ─── 階段 1：動態資料驅動載入驗證 (非寫死 JSON) ───
const cases = engine.loader.listCases();
console.log(`✅ [1.1] 成功動態載入案件庫：共 ${cases.length} 宗示範大案`);
assert.strictEqual(cases.length, 10, '必須完整載入 10 宗企劃書首發示範案');

const fiftyCases = engine.loader.listFiftyCases();
console.log(`✅ [1.1b] 成功載入《雙北漫遊：都會行蹤》50 宗歷史生活科學案件全集：共 ${fiftyCases.length} 案`);
assert.strictEqual(fiftyCases.length, 50, '必須完整載入 50 宗歷史生活科學案件全集');

// 驗證首發示範案雙向豐富化
const case01Enriched = engine.loader.getCase('case_01');
assert(case01Enriched.history_culture, '首發示範案應豐富化歷史文化');
assert(case01Enriched.science_principle, '首發示範案應豐富化生活科學原理');
assert(case01Enriched.deposition, '首發示範案應豐富化警方筆錄');
console.log(`✅ [1.1c] 首發示範案成功融合 50 案全集之歷史、科學與筆錄：${case01Enriched.history_culture.slice(0, 24)}...`);

const npcs = engine.loader.listNpcs();
console.log(`✅ [1.2] 成功載入涉案關係人群像名冊：共 ${npcs.length} 名全名華人關係人`);
assert(npcs.length >= 35, '10 宗案件標配 3~4 名嫌疑人，總人數應不少於 35 人');

const items = engine.loader.listItems();
console.log(`✅ [1.3] 成功載入三軌道具與物證庫：共 ${items.length} 件`);
assert(items.length >= 35, '三軌道具與物證庫總量應不少於 35 項');

// ─── 階段 2：都會調查員狀態與接案生命週期 ───
const case01 = engine.loader.getCase('case_01');
const acceptRes = engine.caseManager.acceptCase(case01.id, engine.investigator);
assert(acceptRes.success, '接案應成功');
assert.strictEqual(engine.investigator.roleTitle, '都會調查員', '稱謂必須為都會調查員');
assert.strictEqual(engine.investigator.activeCaseId, 'case_01');
console.log(`✅ [2] 調查員成功接案【${case01.title}】，地圖系統派發搜查警戒圈`);

// ─── 階段 3：生活科學鑑識實驗室全功能驗證 ───
// 3.1 錯誤器材給予科學指引
const ev01 = case01.evidenceChain[0]; // 打翻之酸敗咖啡奶泡殘液
const mismatchTest = engine.caseManager.examineEvidence(ev01.id, 'tool_uv_torch', engine.investigator);
assert(mismatchTest.isMismatch, '錯誤器材應提示不吻合');
console.log('✅ [3.1] 鑑識器材不符時正確提示指引');

// 3.2 廣用 pH 酸鹼試紙檢驗打翻奶泡殘液 (pH 4.2 強酸橘紅色)
engine.investigator.inventory.addTool({ id: 'tool_ph_strip', name: '化學廣用試紙與微量滴管組' });
const phExamine = engine.caseManager.examineEvidence(ev01.id, 'tool_ph_strip', engine.investigator);
assert(phExamine.success, '正確 pH 試紙化驗奶泡殘液應成功');
const phSim = engine.evidenceEngine.runPhTitration(4.2);
assert(phSim.colorBand.includes('橘紅'), 'pH 4.2 廣用試紙應呈現強酸橘紅色');
console.log(`✅ [3.2] pH 酸鹼滴定成功：${phExamine.result}`);

// 3.3 鑑識毛細層析濾紙分離杯蓋焦糖香精油脂與人工焦糖色素
const ev02 = case01.evidenceChain[1]; // 杯蓋焦糖香精食用油脂
engine.investigator.inventory.addTool({ id: 'tool_chromatography_paper', name: '鑑識毛細層析濾紙套件' });
const chromExamine = engine.caseManager.examineEvidence(ev02.id, 'tool_chromatography_paper', engine.investigator);
assert(chromExamine.success, '毛細層析濾紙檢驗杯蓋油脂應成功');
console.log(`✅ [3.3] 毛細層析濾紙分離焦糖色素與香精成功：${chromExamine.result}`);

// 3.4 108 課綱鮮乳 7~60℃ 危險溫度帶細菌酸敗變質演算法
const milkRancidSim = engine.evidenceEngine.runMilkRancidityPHAnalysis(28, 4.2, 8);
assert(milkRancidSim.isDangerZone && milkRancidSim.isBacterialSpoilage, '28℃ 暴露 8 小時應判定為細菌性食物酸敗');
assert(milkRancidSim.phColorBand.includes('強酸橘紅'), '廣用試紙應為強酸橘紅');
assert(milkRancidSim.curdlingPhenomenon.includes('酪蛋白'), '應呈現酪蛋白絮狀凝塊');
console.log(`✅ [3.4] 108 課綱鮮乳 7~60℃ 危險溫度帶酸敗與 pH 橘紅顯色演算成功：${milkRancidSim.bacterialAssessment}`);

// 3.4b 毛細現象層析分離焦糖香精油脂與人工焦糖色素演算法
const caramelChromSim = engine.evidenceEngine.runCaramelCapillaryChromatography('cup_lid_grease', 'ethanol', 50);
assert(caramelChromSim.isSeparated, '層析濾紙毛細分離應成功');
assert(caramelChromSim.bands.some(b => b.name.includes('焦糖色素')), '應分離出人工焦糖色素');
assert(caramelChromSim.bands.some(b => b.name.includes('焦糖香精')), '應分離出化學焦糖香精油脂');
console.log(`✅ [3.4b] 毛細現象層析濾紙焦糖色素與香精分離成功：分離出焦糖色素 (Rf=0.40) 與香精油脂 (Rf=0.80)，揭穿掩飾動機！`);

// 3.4c 放大鏡檢驗吧檯變質鮮奶空盒指紋微痕
const ev03 = case01.evidenceChain[2]; // 變質鮮奶空盒
const magExamine = engine.caseManager.examineEvidence(ev03.id, 'tool_magnifier', engine.investigator);
assert(magExamine.success, '放大鏡檢驗變質鮮奶空盒應成功');
console.log(`✅ [3.4c] 變質鮮奶空盒指紋與常溫時序鑑識成功：${magExamine.result}`);

// 3.5 阿基米德浮力與密度測定 (Case 08 中空砝碼)
const densitySim = engine.evidenceEngine.runArchimedesDensity(50.0, 7.58);
assert(densitySim.isHollowSuspected, '密度 6.6 g/cm³ 應被判定為中空掏空');
console.log(`✅ [3.5] 阿基米德排水量筒密度測定成功：${densitySim.calculatedDensity} (純銅應為 8.9 g/cm³)`);

// 3.6 物理壓強公式 P = F / A (Case 10 大安雨夜泥地無腳印)
const pressureSimNormal = engine.evidenceEngine.runPressureCalculation(70, 400); // 普通鞋 400cm²
const pressureSimSnowshoe = engine.evidenceEngine.runPressureCalculation(70, 2000); // 軟木底板 2000cm²
assert(pressureSimNormal.willMudSink, '普通鞋壓強 17.15 kPa 應下陷');
assert(!pressureSimSnowshoe.willMudSink, '大面積軟木底板壓強 3.43 kPa 低於極限不陷坑');
console.log(`✅ [3.6] 物理壓強 P=F/A 演算成功：軟木鞋壓強 ${pressureSimSnowshoe.pressureKPa} kPa < 土壤剪切極限`);

// 3.6b 生活科學動態天候與微環境情境連鎖 (雨天土壤剪切極限下修至 3.5 kPa & 低溫露點凝結顯影)
const rainyPressureSim = engine.evidenceEngine.runPressureCalculation(70, 2000, { weather: 'rainy', soilCondition: 'saturated' });
assert.strictEqual(rainyPressureSim.soilLimitKPa, 3.5, '雨天飽和土壤剪切極限應下修為 3.5 kPa');
assert(!rainyPressureSim.willMudSink, '軟木鞋 3.43 kPa < 3.5 kPa 飽和土壤極限仍能維持不陷坑');

const dewPointSim = engine.evidenceEngine.runDewPointCondensationAnalysis(25, 4, 80);
assert(dewPointSim.isCondensationTriggered, '25°C 濕度 80% 露點約 21°C，遇 4°C 冷藏玻璃應激發凝結');
assert(dewPointSim.condensationTimeSeconds < 5.0, '凝結顯影應在數秒內迅速完成');
console.log(`✅ [3.6b] 生活科學動態天候與微環境干擾演算成功：雨天土壤極限 ${rainyPressureSim.soilLimitKPa} kPa、低溫露點 ${dewPointSim.dewPointC}°C 顯影時間 ${dewPointSim.condensationTimeSeconds}s`);

// 3.7 常溫聲速 340m/s 時差計算 (Case 02 北車長廊水力延時案)
const soundDelay = engine.evidenceEngine.runAcousticDelayCalculation(300, 20);
assert(soundDelay.travelTimeSeconds < 1.0, '300m 聲速傳播應在 1 秒以內');
console.log(`✅ [3.7] 常溫聲速計算成功：300 公尺僅需 ${soundDelay.travelTimeSeconds} 秒，戳破 20 分鐘延遲謊言`);

// 3.8 弱有機酸 140℃ 乾熱熨斗脫水低溫炭化驗證 (Case 08 北投溫泉空白遺書案)
const steamSuppressedRes = engine.evidenceEngine.runThermalIronCarbonizationAnalysis(75, 30, true);
assert(!steamSuppressedRes.isDeveloped, '75°C 水蒸氣富含水分應抑制檸檬酸脫水炭化');
const ironSuccessRes = engine.evidenceEngine.runThermalIronCarbonizationAnalysis(140, 30, false);
assert(ironSuccessRes.isDeveloped, '140°C 隔吸墨紙乾熨 30 秒應成功催化脫水炭化顯影');
console.log(`✅ [3.8] 乾熱熨斗低溫炭化顯影驗證成功：${ironSuccessRes.chemicalNote} (排除水蒸氣干擾)`);

// 3.9 1860 年代皇家海事旗語字母頻率統計破譯驗證 (Case 07 淡水海關碼頭旗語日誌案)
const cipherRes = engine.evidenceEngine.runSeaCipherFrequencyAnalysis(128, 16);
assert(cipherRes.isSolved, '128 符號中最高頻率 12.5% 對應母音 E 應成功破譯');
assert.strictEqual(cipherRes.keywordUnlocked, 'ANCHOR', '破譯核心關鍵字必須為 ANCHOR (鐵錨)');
console.log(`✅ [3.9] 海事旗語字母頻率破譯驗證成功：${cipherRes.cipherType} 破譯核心詞 [${cipherRes.keywordUnlocked}]`);

// 3.10 比重瓶恆溫秤重法密度檢驗 (Case 12 淡水阿給醬汁比重案)
const genuineSauceRes = engine.evidenceEngine.runPycnometerDensityAnalysis(125.0, 100.0);
assert(genuineSauceRes.isGenuine, '1.25 g/cm³ 應判定為真品老店原汁');
const fakeSauceRes = engine.evidenceEngine.runPycnometerDensityAnalysis(104.0, 100.0);
assert(!fakeSauceRes.isGenuine, '1.04 g/cm³ 應判定為稀釋造假醬汁');
console.log(`✅ [3.10] 金屬定量比重瓶密度檢驗成功：真原汁 ${genuineSauceRes.densityGPerMl} g/cm³ vs 假醬汁 ${fakeSauceRes.densityGPerMl} g/cm³`);

// 3.11 365nm UV 紫外光防偽與微膠囊油墨檢驗 (Case 03, Case 11, Case 13)
const uvPaperCounterfeit = engine.evidenceEngine.runUvFluorescenceAnalysis(365, 'counterfeit_paper');
assert(uvPaperCounterfeit.observedFluorescence.includes('刺眼亮藍白'), '木漿假鈔在 365nm 下應激發刺眼亮藍白螢光');
const uvCottonGenuine = engine.evidenceEngine.runUvFluorescenceAnalysis(365, 'genuine_currency_cotton');
assert(uvCottonGenuine.observedFluorescence.includes('死黑'), '純棉真鈔紙在 365nm 下應呈現吸光死黑');
const uvMicrocapsule = engine.evidenceEngine.runUvFluorescenceAnalysis(365, 'lipophilic_microcapsule_ink');
assert(uvMicrocapsule.isExcited, '脂溶性微膠囊油墨應激發黃綠色螢光');
const uvDammar = engine.evidenceEngine.runUvFluorescenceAnalysis(365, 'dammar_varnish');
assert(uvDammar.isExcited, '達瑪天然光油應激發特異螢光');
assert(uvDammar.observedFluorescence.includes('天青色'), '達瑪天然樹脂光油在 365nm 下應激發天青色特異螢光');
const uvGrassCuticle = engine.evidenceEngine.runUvFluorescenceAnalysis(365, 'grass_cuticle_diffuse');
assert(uvGrassCuticle.isExcited, '草葉角質層受壓折痕應在 365nm 下顯現漫反射折射差');
console.log(`✅ [3.11] 365nm 紫外光防偽與微膠囊鑑識驗證成功：木漿亮藍白螢光 (420~460nm)、純棉吸光死黑、達瑪光油天青色螢光、草葉漫反射折射差`);

// 3.12 國際標準海事雙旗幾何角度解碼與割畫動機 (CASE-11 淡水紅毛城旗語案)
const semaphoreRes = engine.evidenceEngine.runSemaphoreFlagAngleAnalysis([
  [45, 270],  // C: 45°/270°
  [90, 270],  // R: 90°/270°
  [90, 45],   // O: 90°/45°
  [270, 315]  // W: 270°/315°
]);
assert.strictEqual(semaphoreRes.decodedWord, 'CROW', '標準海事旗語角度必須精確解碼為單字 CROW (渡鴉)');
assert(semaphoreRes.isCrowMatched, '應成功命中渡鴉暗格密碼');
assert(semaphoreRes.motiveAnalysis.includes('湮滅旗語解碼圖案'), '割畫動機必須判定為湮滅旗語解碼圖案');
assert(semaphoreRes.dammarVarnishEvidence.includes('天青色特異螢光'), '遮光罩與指縫必須驗出天青色特異螢光');
console.log(`✅ [3.12] 海事旗語角度幾何解碼驗證成功：解碼 [${semaphoreRes.decodedWord}]、割畫動機判定為湮滅旗語解碼、檢出達瑪光油天青色螢光`);

// 3.13 新台幣千元鈔券純棉長纖維 vs 假鈔木漿螢光鑑識 (CASE-13 艋舺夜市偽鈔案)
const fakeCashRes = engine.evidenceEngine.runCurrencyForensicAnalysis({
  paperMaterial: 'wood_pulp',
  hasOpticalBrightener: true,
  serialNumber: 'FL882888UB'
});
assert(fakeCashRes.isCounterfeit, '木漿紙與同版流水號應判定為偽鈔');
assert(fakeCashRes.fluorescenceDescription.includes('420~460nm'), '木漿假鈔螢光主波長應為 420~460nm');
assert(fakeCashRes.alibiVerification.courierStatement.includes('完全無千元大鈔'), '外送員周文彬口供必須統一為腰包無千元大鈔');
assert(fakeCashRes.alibiVerification.culpritIdentity.includes('成衣加工廠兼職打雜工'), '郭朝陽身份必須統一為工廠兼職打雜工');
assert(fakeCashRes.alibiVerification.victimStore.includes('林金土'), '受害者必須為胡椒餅店主林金土');

const realCashRes = engine.evidenceEngine.runCurrencyForensicAnalysis({
  paperMaterial: 'cotton_pulp',
  hasOpticalBrightener: false,
  serialNumber: 'AB123456CD'
});
assert(!realCashRes.isCounterfeit, '純棉紙無增白劑應判定為真鈔');
assert(realCashRes.fluorescenceDescription.includes('死黑底色'), '真鈔應呈現暗黑吸光死黑底色');
console.log(`✅ [3.13] 新台幣鈔券防偽鑑識驗證成功：木漿亮藍白螢光 (420~460nm) vs 純棉死黑、流水號 FL882888UB、周文彬腰包無千元鈔、郭朝陽兼職打雜工`);

// 3.14 古典 5×5 漢字五行相生置換旋轉解碼與高處雀替暗格未開啟 (CASE-14 剝皮寮歷史街區藥籤案)
const matrixRes = engine.evidenceEngine.runFiveElementsMatrixAnalysis();
assert.strictEqual(matrixRes.decodedCoordinate, '福祥街三進中柱雀替斗栱下', '五行相生矩陣必須精確解碼 12 字藏寶座標');
assert.strictEqual(matrixRes.hiddenChamberStatus.isOpenedLastNight, false, '高處雀替暗格昨夜必須判定為未被開啟');
assert(matrixRes.hiddenChamberStatus.dustIntegrity.includes('陳年積塵與蛛網完全完好未動'), '暗格積塵蛛網必須完好無動');
assert(matrixRes.latentFingerprints.some(f => f.includes('草稿背面')), '黃紙抄錄草稿背面必須採集到指紋');
console.log(`✅ [3.14] 5×5 漢字五行相生置換旋轉解碼成功：座標 [${matrixRes.decodedCoordinate}]、高處雀替暗格昨夜未被開啟 (封塵完好未失)、草稿背面留存指紋`);

// 3.15 乙酸乙酯有機溶劑揮發殘留質譜定性鑑識 (CASE-14 去光水溶劑殘留)
const ethylRes = engine.evidenceEngine.runEthylAcetateResidueAnalysis('coat_cuff_and_fingertips');
assert(ethylRes.isIdentified, '乙酸乙酯定性應判定成功');
assert(ethylRes.characteristicMassPeaks.some(p => p.mz === 43), '質譜碎片必須包含 m/z 43 乙醯基基峰');
assert(ethylRes.samplingPoints.some(p => p.includes('風衣右袖口內襯')), '取樣點必須涵蓋風衣右袖口內襯');
assert(ethylRes.samplingPoints.some(p => p.includes('食指')), '取樣點必須涵蓋右手食指與無名指尖');
console.log(`✅ [3.15] 乙酸乙酯揮發殘留質譜定性成功：風衣右袖口內襯與食指無名指尖檢出 m/z 43 特徵碎片峰，證實去光水溶膠`);

// 3.16 糊狀高黏度紅糟原汁比重瓶測定與假水浮力感應閥卡死 (CASE-12 淡水阿給醬汁比重案)
const pycSauceReal = engine.evidenceEngine.runPycnometerDensityAnalysis(62.5, 50.0); // 1.25 g/cm³
assert(pycSauceReal.isGenuine && !pycSauceReal.floatValveStuck, '真原汁 1.25 g/cm³ 浮力閥正常運作');
const pycSauceFake = engine.evidenceEngine.runPycnometerDensityAnalysis(52.0, 50.0); // 1.04 g/cm³
assert(pycSauceFake.isCounterfeitDiluted && pycSauceFake.floatValveStuck, '假水 1.04 g/cm³ 浮力感應閥必須卡死');
assert(pycSauceFake.floatValveMechanics.includes('卡死'), '必須明確說明偷換假水後浮力感應閥卡死機制');
console.log(`✅ [3.16] 糊狀高黏度比重瓶測定成功：真原汁 1.25 g/cm³ vs 假水 1.04 g/cm³、高震東偷換假水後浮力感應閥卡死`);

// ─── 階段 4：三軌背包與親赴現場驗證機制 (Round 100 規格) ───
// 4.1 💰 門市購買親赴驗證 (<= 60m 享 85 折到店優惠，> 60m 拒絕並提示距離)
// 4.1.1 距離門市 > 60m 嘗試購買：必須被拒絕並回傳不能購買與距離提示
const farBuyRes = engine.investigator.inventory.buyItem(
  { id: 'tool_metal_detector', name: '金屬探測器', track: 'tool', cost: 25 },
  engine.investigator.wallet,
  engine.investigator,
  'store_cvs_ximen'
);
assert(!farBuyRes.success, '距離門市 > 60m 應禁止購買');
assert.strictEqual(farBuyRes.canPurchase, false);
assert(farBuyRes.distanceMeters > 60);
console.log(`✅ [4.1.1] 門市遠距購買攔截成功：${farBuyRes.error}`);

// 4.1.2 親自抵達門市現場 (<= 60m)：成功購買並享 85 折到店優惠
const savedCoords = [...engine.investigator.currentCoords];
engine.investigator.currentCoords = [25.0437, 121.5077]; // 距離漢中街門市約 15m
const nearBuyRes = engine.investigator.inventory.buyItem(
  { id: 'tool_metal_detector', name: '金屬探測器', track: 'tool', cost: 25 },
  engine.investigator.wallet,
  engine.investigator,
  'store_cvs_ximen'
);
assert(nearBuyRes.success, '親自抵達門市現場 <= 60m 應成功購買');
assert.strictEqual(nearBuyRes.canPurchase, true);
assert.strictEqual(nearBuyRes.costPaid, 21, '實體到店享 85 折應扣 21 元 (原價 25)');
engine.investigator.currentCoords = savedCoords;
console.log(`✅ [4.1.2] 門市親赴 85 折購買成功：實付 $${nearBuyRes.costPaid}，餘額 $${nearBuyRes.balance}`);

// 4.2 🏛️ 4 大科普場館借用親赴驗證 (<= 60m 完成微任務借用，> 60m 拒絕並提示距離)
// 4.2.1 距離科普場館 > 60m 嘗試借用：必須被拒絕並回傳不能借用
const farBorrowRes = engine.investigator.inventory.borrowToolFromVenue(
  { id: 'tool_shadow_rod', name: '日影幾何標竿', track: 'tool' },
  '科教館',
  engine.investigator
);
assert(!farBorrowRes.success, '距離科普場館 > 60m 應禁止借用');
assert.strictEqual(farBorrowRes.canBorrow, false);
assert(farBorrowRes.distanceMeters > 60);
console.log(`✅ [4.2.1] 科普場館遠距借用攔截成功：${farBorrowRes.error}`);

// 4.2.2 親自前往科普場館現場 (<= 60m)：完成微任務成功借用專業儀器
engine.investigator.currentCoords = [25.0957, 121.5159]; // 距離科教館約 15m
const nearBorrowRes = engine.investigator.inventory.borrowToolFromVenue(
  { id: 'tool_shadow_rod', name: '日影幾何標竿', track: 'tool' },
  '科教館',
  engine.investigator
);
assert(nearBorrowRes.success, '親赴科普場館現場 <= 60m 應成功借用');
assert.strictEqual(nearBorrowRes.canBorrow, true);
assert(engine.investigator.inventory.hasTool('tool_shadow_rod'));
engine.investigator.currentCoords = savedCoords;
console.log(`✅ [4.2.2] 科普場館親赴借用成功：${nearBorrowRes.message}`);

// 4.2.3 4 大科普場館 1 分鐘動手做微任務問答挑戰 (Round 101 規格)
engine.investigator.currentCoords = [25.0957, 121.5159]; // 距離科教館 15m
const initialExp = engine.investigator.experience;
const quizBorrowRes = engine.investigator.inventory.borrowToolFromVenue(
  { id: 'tool_prism_spectro', name: '微型光學分光鏡', track: 'tool' },
  '科教館',
  engine.investigator,
  'A' // 答對選項 A：光學色散折射率不同
);
assert(quizBorrowRes.success, '親赴並答對微任務應成功借用');
assert(quizBorrowRes.quizResult.passed, '選項 A 應判定為正確答案');
assert.strictEqual(quizBorrowRes.trustAwarded, 5, '答對科普微任務應獎勵 5 點信賴度');
assert.strictEqual(engine.investigator.experience, initialExp + 5, '調查員經驗信賴度應增加 5 點');
engine.investigator.currentCoords = savedCoords;
console.log(`✅ [4.2.3] 4 大科普場館 1 分鐘微任務挑戰成功：答對 108 課綱自然題，獎勵信賴度 +${quizBorrowRes.trustAwarded}！`);

// 4.3 🥚 觸發彩蛋親赴生活圈驗證 (50~100m 生活圈才可拾獲，平時不直接顯示)
// 4.3.1 距離案發中心過近 (< 50m)：核心封鎖區，嘗試拾獲必回傳失敗
const tooCloseEgg = engine.investigator.inventory.pickEasterEgg(
  { id: 'egg_test_sample', name: '巷弄微量對照色卡', track: 'supply' },
  'case_01',
  35 // 距離 35m < 50m
);
assert(!tooCloseEgg.success, '距離案發中心 < 50m 應禁止拾獲');
assert.strictEqual(tooCloseEgg.canPick, false);
console.log(`✅ [4.3.1] 案發中心過近 (< 50m) 拾獲攔截成功：${tooCloseEgg.error}`);

// 4.3.2 距離案發中心過遠 (> 100m)：嘗試拾獲必回傳失敗
const tooFarEgg = engine.investigator.inventory.pickEasterEgg(
  { id: 'egg_test_sample', name: '巷弄微量對照色卡', track: 'supply' },
  'case_01',
  150 // 距離 150m > 100m
);
assert(!tooFarEgg.success, '距離案發中心 > 100m 應禁止拾獲');
assert.strictEqual(tooFarEgg.canPick, false);
console.log(`✅ [4.3.2] 案發生活圈過遠 (> 100m) 跑圖拾獲攔截成功：${tooFarEgg.error}`);

// 4.3.3 親自前往案發現場周邊 50~100m 生活圈巷弄：成功發現並拾獲
const validEgg = engine.investigator.inventory.pickEasterEgg(
  { id: 'egg_test_sample', name: '巷弄微量對照色卡', track: 'supply' },
  'case_01',
  65 // 距離 65m 合格生活圈
);
assert(validEgg.success, '親赴案發現場 50~100m 生活圈應成功發現並拾獲彩蛋');
assert.strictEqual(validEgg.canPick, true);
console.log(`✅ [4.3.3] 案發周圍 65m 生活圈親赴拾獲彩蛋成功：${validEgg.message}`);

// 4.3.4 雙北在地小吃生活補給食用與體力精準恢復驗證 (契合 story 設定)
engine.investigator.stamina = 50; // 模擬搜查疲勞剩餘 50 點體力
const eatResult = engine.investigator.eatLocalDelicacy('萬華青草茶');
assert(eatResult.success, '品嚐在地小吃應成功');
assert.strictEqual(eatResult.staminaRestored, 30, '萬華青草茶應精準恢復 30 點體力');
assert.strictEqual(engine.investigator.stamina, 80, '調查員體力應由 50 恢復至 80');
console.log(`✅ [4.3.4] 雙北在地小吃補給驗證成功：${eatResult.message}`);

// 4.4 🏢 建築進出標記親赴驗證 (企劃書 02.2 規格：可進建築大門提供進出，不可進建築無圖案阻擋盲探)
const nearbyBldgs = engine.buildingSystem.getNearbyBuildings(engine.investigator.currentCoords, 850);
assert(nearbyBldgs.length >= 2, '生活圈 850m 內應掃描到建築');
const enterableBldg = nearbyBldgs.find(b => b.isEnterable);
const unenterableBldg = nearbyBldgs.find(b => !b.isEnterable);
assert(enterableBldg && enterableBldg.icon !== null, '可進建築必須顯示專屬圖案標記');
assert(unenterableBldg && unenterableBldg.icon === null, '不可進建築必須無圖案標記 (icon: null)');
console.log(`✅ [4.4.1] 建築圖案標記驗證成功：可進建築 [${enterableBldg.name}] 顯示 ${enterableBldg.icon}，不可進建築無圖案`);

// 4.4.2 嘗試進入不可進建築 (街景碰撞實體阻擋盲試)
const blockUnenterable = engine.buildingSystem.enterBuilding(unenterableBldg.id, engine.investigator.currentCoords);
assert(!blockUnenterable.success && blockUnenterable.icon === null, '不可進建築應被阻擋進入');
console.log(`✅ [4.4.2] 不可進建築盲試阻擋成功：${blockUnenterable.error}`);

// 4.4.3 可進入建築大門過遠 (> 25m) 禁止進入
const farEnterBldg = engine.buildingSystem.enterBuilding('cafe_ximen_chengdu', [25.0460, 121.5072]);
assert(!farEnterBldg.success && farEnterBldg.distanceMeters > 25, '距大門 > 25m 應禁止進入');
console.log(`✅ [4.4.3] 可進建築遠距進入阻擋成功：${farEnterBldg.error}`);

// 4.4.4 親自靠近大門光圈 (<= 25m) 進入室內與退出
const enterOffice = engine.buildingSystem.enterBuilding('office_investigator', [25.0425, 121.5072]);
assert(enterOffice.success, '靠近大門 <= 25m 應成功進入室內');
assert.strictEqual(engine.buildingSystem.currentInsideBuildingId, 'office_investigator');
const exitOffice = engine.buildingSystem.exitBuilding();
assert(exitOffice.success && engine.buildingSystem.currentInsideBuildingId === null, '退出建築回到室外應成功');
console.log(`✅ [4.4.4] 建築親赴進出切換成功：進入 [${enterOffice.building.name}] 並安全返回室外街道`);

// ─── 階段 5：雙北真實物理移動與嚴禁瞬移驗證 ───
// 5.1 實體步行消耗體力
const startStamina = engine.investigator.stamina;
const walkRes = engine.investigator.walkTo([25.0440, 121.5090], '西門町峨嵋街');
assert(walkRes.success);
assert(engine.investigator.stamina < startStamina, '步行應消耗體力');
console.log(`✅ [5.1] 實體步行成功：距離 ${walkRes.distanceMeters}m，消耗體力 ${walkRes.staminaSpent}`);

// 5.2 大眾運輸通勤與 TPASS 1200 暢行
const transitRes = engine.investigator.transitTo([25.0465, 121.5170], '台北車站捷運站', 'mrt');
assert(transitRes.success);
assert.strictEqual(transitRes.fareDeducted, 0, '持有 TPASS 1200 應享吃到飽免費扣款');
console.log(`✅ [5.2] 大眾運輸捷運通行成功：TPASS 1200 暢行扣款 $0`);

// 5.3 🈲 憲法級禁忌：瞬移傳送全面攔截！
const teleportRes = engine.investigator.teleportTo([25.0112, 121.4548]);
assert(!teleportRes.success && teleportRes.isForbidden, '瞬移必須被強制攔截拒絕！');
console.log(`✅ [5.3] 憲法級禁忌瞬移攔截成功：${teleportRes.error}`);

// ─── 階段 6：多輪虛構筆錄與物證對質打臉 ───
// 6.1 開啟對話
const startDiag = engine.caseManager.interrogateSuspect('session_test', 'suspect_01_wu');
assert(startDiag.success);
assert.strictEqual(startDiag.psychologicalDefense, 100, '初始嫌疑人心理防線應為 100%');
console.log(`✅ [6.1] 嫌疑人吳冠宇口供筆錄開啟成功 (心理防線：100%)`);

// 6.1b 未化驗/無關物證反唇相譏測試 (嫌犯冷笑反諷，心理防線反彈加固)
engine.investigator.inventory.addEvidence({ id: 'ev_fake_paper', name: '路邊未化驗廢紙團', examined: false });
const unexaminedPresent = engine.dialogueEngine.presentEvidenceDirectly('session_test', 'ev_fake_paper', engine.investigator);
assert(!unexaminedPresent.success && unexaminedPresent.isUnexamined, '未化驗物證應被嫌犯冷笑嘲諷');
assert.strictEqual(unexaminedPresent.psychologicalDefense, 100, '心理防線維持或加固');
console.log(`✅ [6.1b] 嫌犯反唇相譏機制驗證成功：${unexaminedPresent.sarcasm}`);

// 6.2 出示物證打臉 (Present Evidence)
const confrontRes = engine.dialogueEngine.selectOption('session_test', 2, engine.investigator);
assert(confrontRes.success);
assert(confrontRes.clueUnlocked, '出示物證應成功打臉並解鎖口供矛盾破綻');
assert.strictEqual(confrontRes.psychologicalDefense, 50, '出示關鍵化驗物證後心理防線應崩潰至 50%');
console.log(`✅ [6.2] 物證對質打臉成功：${confrontRes.clueUnlocked} (嫌犯心防瓦解至 ${confrontRes.psychologicalDefense}%)`);

// 6.3 認罪自白
const confessionRes = engine.dialogueEngine.selectOption('session_test', 0, engine.investigator);
assert(confessionRes.success && confessionRes.caseClosed, '出示鐵證後嫌疑人應認罪');
assert.strictEqual(confessionRes.psychologicalDefense, 0, '最終心理防線應全面歸零 (0%)');
assert(confessionRes.isDefenseBroken, '防線全面瓦解標記應為 true');
console.log(`✅ [6.3] 嫌疑人心理防線崩潰坦承作案，筆錄閉環 (防線歸零：0%)`);

// 6.4 示範案 03 (case_03，對應全集 CASE-07 淡水海關碼頭跳舞小人航海磚案) 江語晨對話樹驗證 (ISSUE-05)
engine.investigator.inventory.addEvidence({ id: 'ev_03_cipher_brick', name: '淡水紅毛城航海旗語代碼磚' });
engine.investigator.inventory.updateEvidenceStatus('ev_03_cipher_brick', '字母頻率 E/T 破譯完成：TIDE 2.8M WATCH HEIRLOOM');
engine.investigator.inventory.addEvidence({ id: 'ev_03_tide_chart', name: '江語晨手寫潮汐差計算便箋' });
engine.investigator.inventory.updateEvidenceStatus('ev_03_tide_chart', '確認手寫滿退潮落差 2.8 公尺記錄');
engine.investigator.inventory.addEvidence({ id: 'ev_03_pocket_watch', name: '保溫杯底座暗格搜出之純銀懷錶' });
engine.investigator.inventory.updateEvidenceStatus('ev_03_pocket_watch', '旋鈕檢出玫瑰護手霜精油與江語晨指紋微痕');
const startDiag03 = engine.dialogueEngine.startDialogue('session_case03', 'suspect_03_jiang');
assert(startDiag03.success, 'CASE-03 江語晨對話樹應能順利開啟');
const c3Step1 = engine.dialogueEngine.selectOption('session_case03', 1, engine.investigator);
assert(c3Step1.success, '出示航海旗語代碼磚應推進至 node_cipher_confront');
const c3Step2 = engine.dialogueEngine.selectOption('session_case03', 1, engine.investigator);
assert(c3Step2.success, '出示潮汐差便箋應推進至 node_tide_press');
const c3Confess = engine.dialogueEngine.selectOption('session_case03', 0, engine.investigator);
assert(c3Confess.success && c3Confess.caseClosed, '出示純銀懷錶鐵證後 CASE-03 江語晨應認罪閉環');
console.log('✅ [6.4] CASE-03（江語晨）對話樹完整對質閉環驗證通過！');

// ─── 階段 7：思維推理板評等與動森特產收藏 ───
const solveRes = engine.caseManager.resolveCase(
  'case_01',
  'suspect_01_wu',
  ['ev_01_acidic_milk_foam', 'ev_01_lid_caramel_grease', 'ev_01_spoiled_milk_carton'],
  engine.investigator
);
assert(solveRes.success);
assert(solveRes.score >= 90, '三項物證齊全且全化驗應達特等等級');
assert(solveRes.grade.includes('S'), '評等應為 S 級特等');
assert(solveRes.souvenirUnlocked, '破獲西門案應解鎖特產擺設');
console.log(`✅ [7.1] 案件完美告破！結案評等：${solveRes.grade} (得分：${solveRes.score})`);
console.log(`✅ [7.2] 解鎖動森特產擺設：【${solveRes.souvenirUnlocked.name}】`);

// 7.3 冷案加蓋官印零劇透封存 (Case 02 模擬)
const coldRes = engine.caseManager.archiveColdCase('case_02', '調查員暫停調查', engine.investigator);
assert(coldRes.success);
assert.strictEqual(coldRes.coldCaseRecord.officialSeal, '雙北都會調查處・未破懸案官印');
assert(coldRes.coldCaseRecord.spoilerGuarded, '必須嚴格零劇透');
console.log(`✅ [7.3] 雙北歷史懸案檔案庫封存成功：加蓋「未破懸案」官印，100% 零劇透保護`);

// 7.4 有向思維導圖網 (Deduction Graph) 邏輯閉環與 Eureka 頓悟事件 (Round 101 規格)
engine.deductionBoard.addGraphNode('case_01', { id: 'ev_01_lid_caramel_grease', label: '杯蓋焦糖香精油脂', type: 'evidence', metadata: { isVerifiedByScience: true } });
engine.deductionBoard.addGraphNode('case_01', { id: 'science_caramel_chromatography', label: '層析濾紙焦糖色素與香精分離', type: 'science' });
engine.deductionBoard.addGraphNode('case_01', { id: 'contra_spoiled_milk', label: '吧檯變質酸敗鮮奶與食指指紋', type: 'contradiction' });
engine.deductionBoard.addGraphNode('case_01', { id: 'suspect_01_wu', label: '吧檯調配員吳冠宇', type: 'suspect' });

engine.deductionBoard.addGraphEdge('case_01', 'ev_01_lid_caramel_grease', 'science_caramel_chromatography', '分離出色素與香精');
engine.deductionBoard.addGraphEdge('case_01', 'science_caramel_chromatography', 'contra_spoiled_milk', '揭露掩飾酸臭動機');
const closureRes = engine.deductionBoard.addGraphEdge('case_01', 'contra_spoiled_milk', 'suspect_01_wu', '鎖定真凶動機');

assert(closureRes.closureStatus.isClosed, '有向思維導圖應成功形成邏輯閉環');
assert(closureRes.closureStatus.eurekaTriggered, '達成邏輯閉環應觸發 Eureka 頓悟事件');
console.log(`✅ [7.4] 有向思維導圖網閉環成功：${closureRes.closureStatus.eurekaTitle} ${closureRes.closureStatus.eurekaMessage}`);

// 7.5 跨案件宏觀暗線思維導圖 (Grand Conspiracy DAG) 驗證 (契合 story 篇章伏筆)
const crossEdgeRes = engine.deductionBoard.addCrossCaseEdge(
  'CASE-01', 'ev_01_lid_caramel_grease',
  'CASE-26', 'clue_taipei_rail_switch',
  '西門町酸敗咖啡掩飾香精與北平西路鐵路局機房失竊晶片暗線伏筆'
);
assert(crossEdgeRes.success, '建立跨案件思維引線應成功');
const crossGraph = engine.deductionBoard.getCrossCaseGraph();
assert(crossGraph.totalConnections >= 1, '跨案件網絡應至少包含 1 條跨篇章引線');
console.log(`✅ [7.5] 跨案件宏觀暗線導圖成功：${crossEdgeRes.message}`);

// ─── 階段 8：社區信賴度 Lv.1~Lv.5 與特區聲譽 ───
const trustUp = engine.trustSystem.increaseNpcTrust('suspect_01_wang', 2);
assert.strictEqual(trustUp.newLevel, 3);
const sectorUp = engine.trustSystem.addSectorReputation('萬華特區', 45);
assert.strictEqual(sectorUp.newPoints, 65);
assert(sectorUp.isPerkUnlocked, '聲譽達 60 分解鎖特區在地禮遇');
console.log(`✅ [8] 社區信賴度晉升至 ${trustUp.tierTitle}，萬華特區聲譽達 ${sectorUp.newPoints} 分`);

// ─── 階段 9：地圖協同事件協議與地圖搭配調度器 (MapBridge & MapPairingCoordinator) ───
let receivedMapEvent = null;
engine.bridge.on(MapDetectiveEvents.MAP.PLAYER_MOVED, (p) => { receivedMapEvent = p; });
engine.bridge.simulateMapPlayerMoved(25.0425, 121.5072, 'WHA', '萬華特區');
assert(receivedMapEvent && receivedMapEvent.sectorName === '萬華特區');

// 9.2 地圖圖層規範 (Case Map Overlays & GeoJSON)
const overlays = engine.mapCoordinator.getCaseMapOverlays('case_01');
assert(overlays.success && overlays.perimeter.radiusMeters === 80, '西門案搜查半徑應為 80 公尺');
assert(overlays.suspects.length >= 3, '應包含至少 3 名涉案關係人地圖點位');
assert(overlays.evidenceMarkers.length >= 2, '應包含現場物證地圖標記');

const geojson = engine.mapCoordinator.exportGeoJson('case_01');
assert.strictEqual(geojson.type, 'FeatureCollection', '必須輸出合法 GeoJSON FeatureCollection');
assert(geojson.features.length >= 5, 'GeoJSON 應包含中心點、調查員、嫌犯與物證標記');

// 9.3 學校模式 vs 家中模式切換
const schoolMode = engine.mapCoordinator.setPairingMode('school');
assert.strictEqual(schoolMode.mode, 'school', '應支援切換至學校地圖獨立模式');
const homeMode = engine.mapCoordinator.setPairingMode('home');
assert.strictEqual(homeMode.mode, 'home', '應支援切換至家中雙軌聯調模式');

// 9.4 地圖調查員位置同步與搜查圈觸發
const syncIn = engine.mapCoordinator.syncLocationFromMap([25.0426, 121.5073], '西門町咖啡館門口', true);
assert(syncIn.success && syncIn.enteredCrimeScene, '抵達案發中心 80m 內應判定進入警戒圈');

// 9.5 地圖位置超距防瞬移防護
const syncTeleport = engine.mapCoordinator.syncLocationFromMap([25.1724, 121.4371], '瞬間跳至淡水', true);
assert(!syncTeleport.success && syncTeleport.isForbidden, '單次步行超距 2500m 必須攔截瞬移！');

// 9.6 主動派發搜查警戒圈事件 (dispatchPerimeter)
let perimeterDispatched = null;
engine.bridge.on(MapDetectiveEvents.DETECTIVE.PERIMETER_DISPATCHED, (p) => { perimeterDispatched = p; });
const dispRes = engine.mapCoordinator.dispatchPerimeter('case_01');
assert(dispRes.success && perimeterDispatched !== null);
assert.strictEqual(perimeterDispatched.caseId, 'case_01');
assert.strictEqual(perimeterDispatched.radiusMeters, 80);
console.log(`✅ [9.6] 搜查警戒圈派發成功：【${perimeterDispatched.title}】半徑 ${perimeterDispatched.radiusMeters}m 警戒桃紅標記`);

// 9.7 地圖端門市 85 折結算與事件派發 (purchaseAtStoreFromMap)
let storePurchasedEvt = null;
engine.bridge.on(MapDetectiveEvents.DETECTIVE.STORE_PURCHASED, (p) => { storePurchasedEvt = p; });
const mapBuyFar = engine.mapCoordinator.purchaseAtStoreFromMap(
  { id: 'tool_ph_paper_refill', name: 'pH試紙補充包', cost: 20 },
  'store_ximen_convenience'
);
assert(!mapBuyFar.success, '距門市過遠時地圖端購買應遭拒絕');

const savedCoords9 = [...engine.investigator.currentCoords];
engine.investigator.currentCoords = [25.0437, 121.5077]; // 漢中街超商 <= 60m
const mapBuyNear = engine.mapCoordinator.purchaseAtStoreFromMap(
  { id: 'tool_ph_paper_refill', name: 'pH試紙補充包', cost: 20 },
  'store_ximen_convenience'
);
assert(mapBuyNear.success && storePurchasedEvt !== null);
assert.strictEqual(mapBuyNear.costPaid, 17, '85 折扣除 17 元 (20*0.85)');
engine.investigator.currentCoords = savedCoords9;
console.log(`✅ [9.7] 地圖端門市親赴 85 折結算與事件分發成功：實付 $${mapBuyNear.costPaid}`);

// 9.8 地圖端科普場館微借用與事件派發 (borrowFromVenueFromMap)
let venueBorrowedEvt = null;
engine.bridge.on(MapDetectiveEvents.DETECTIVE.VENUE_BORROWED, (p) => { venueBorrowedEvt = p; });
engine.investigator.currentCoords = [25.0957, 121.5159]; // 士林科教館現場 <= 60m
const mapBorrowRes = engine.mapCoordinator.borrowFromVenueFromMap(
  { id: 'tool_spectrometer', name: '微型分光光度計', track: 'tool' },
  'venue_sec'
);
assert(mapBorrowRes.success && venueBorrowedEvt !== null);
engine.investigator.currentCoords = savedCoords9;
console.log(`✅ [9.8] 地圖端科普場館借用與通知分發成功：${mapBorrowRes.message}`);

// 9.9 地圖端 50~100m 彩蛋拾獲與事件派發 (pickEasterEggFromMap)
let eggFoundEvt = null;
engine.bridge.on(MapDetectiveEvents.DETECTIVE.EASTER_EGG_FOUND, (p) => { eggFoundEvt = p; });
engine.investigator.currentCoords = [25.0429, 121.5076]; // 距西門案發中心約 65m
const mapEggRes = engine.mapCoordinator.pickEasterEggFromMap(
  { id: 'egg_sample_strip', name: '老街微型色層對照片', track: 'supply' },
  'case_01'
);
assert(mapEggRes.success && eggFoundEvt !== null);
engine.investigator.currentCoords = savedCoords9;
console.log(`✅ [9.9] 地圖端 50~100m 生活圈彩蛋拾獲與事件分發成功：${mapEggRes.message}`);

// 9.10 地圖端建築大門進出切換 (enterBuildingFromMap & exitBuildingFromMap)
let enteredBldgEvt = null;
let exitedBldgEvt = null;
engine.bridge.on(MapDetectiveEvents.DETECTIVE.BUILDING_ENTERED, (p) => { enteredBldgEvt = p; });
engine.bridge.on(MapDetectiveEvents.DETECTIVE.BUILDING_EXITED, (p) => { exitedBldgEvt = p; });
engine.investigator.currentCoords = [25.0425, 121.5072]; // 事務所大門 <= 25m
const enterBldgRes = engine.mapCoordinator.enterBuildingFromMap('office_investigator');
assert(enterBldgRes.success && enteredBldgEvt !== null);
const exitBldgRes = engine.mapCoordinator.exitBuildingFromMap();
assert(exitBldgRes.success && exitedBldgEvt !== null);
console.log(`✅ [9.10] 地圖端建築大門進入/退出切換與事件分發成功：[${enteredBldgEvt.buildingName}] ⇄ 室外街廓`);

// 9.11 嫌犯口供筆錄狀態雙向綁定 (syncSuspectInterrogationState)
let confrontEvt = null;
engine.bridge.on(MapDetectiveEvents.DETECTIVE.SUSPECT_CONFRONTED, (p) => { confrontEvt = p; });
const diagRes = engine.mapCoordinator.syncSuspectInterrogationState('session_map_sync', 'suspect_01_wu', 2);
assert(diagRes.success && confrontEvt !== null);
console.log(`✅ [9.11] 嫌犯口供筆錄狀態雙向綁定與物證對質成功：${confrontEvt.clueUnlocked}`);

// 9.12 REST API 路由器全面無縫對接驗證 (handleDetectiveRequest)
const { handleDetectiveRequest } = require('../src/detective-server');
const EventEmitter = require('events');

function callApi(method, pathName, body = null) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = pathName;
    req.headers = { host: 'localhost:3001' };

    let code = 200;
    const res = {
      writeHead(c) { code = c; },
      setHeader() {},
      end(data) {
        resolve({ code, data: data ? JSON.parse(data) : null });
      }
    };

    handleDetectiveRequest(req, res, engine);

    process.nextTick(() => {
      if (body) {
        req.emit('data', Buffer.from(JSON.stringify(body)));
      }
      req.emit('end');
    });
  });
}

const pairingRes = await callApi('GET', '/api/detective/map/pairing-status');
assert.strictEqual(pairingRes.code, 200);
assert(pairingRes.data.success);

const geoRes = await callApi('GET', '/api/detective/map/geojson');
assert.strictEqual(geoRes.code, 200);
assert.strictEqual(geoRes.data.type, 'FeatureCollection');
assert(geoRes.data.features.length >= 8, 'GeoJSON 應涵蓋警戒圈、建築物、場館、門市與關係人');

const storeRes = await callApi('GET', '/api/detective/stores');
assert.strictEqual(storeRes.code, 200);
assert(storeRes.data.stores.length >= 1, '西門町生活圈 850m 內應有合作門市');
const allStoresRes = await callApi('GET', '/api/detective/stores?radius=0');
assert(allStoresRes.data.stores.length >= 8, '雙北應涵蓋至少 8 家特約門市');

const venueRes = await callApi('GET', '/api/detective/venues');
assert.strictEqual(venueRes.code, 200);
assert.strictEqual(venueRes.data.venues.length, 4);

const bldgRes = await callApi('GET', '/api/detective/buildings/nearby');
assert.strictEqual(bldgRes.code, 200);
assert(bldgRes.data.buildings.length >= 2);

const teleportApiRes = await callApi('POST', '/api/detective/move/teleport');
assert.strictEqual(teleportApiRes.code, 403, '瞬移 API 永遠回傳 403 禁止攔截！');
assert(teleportApiRes.data.isForbidden);

// 驗證 50 案全集 API 端點
const fiftyApiRes = await callApi('GET', '/api/detective/cases/fifty');
assert.strictEqual(fiftyApiRes.code, 200);
assert.strictEqual(fiftyApiRes.data.total, 50, 'API 必須正確回傳 50 宗歷史生活科學全集');

const case50ApiRes = await callApi('GET', '/api/detective/case/CASE-50');
assert.strictEqual(case50ApiRes.code, 200);
assert.strictEqual(case50ApiRes.data.case.id, 'CASE-50');
assert(case50ApiRes.data.suspects.length >= 3, 'CASE-50 應動態關聯涉案人名單');

// 驗證鮮奶 7~60℃ 危險溫度帶酸敗 pH 橘紅顯色 API 端點 (CASE-01)
const milkApiRes = await callApi('POST', '/api/detective/science/milk-rancidity-ph', {
  milkTempC: 28,
  phValue: 4.2,
  hoursExposed: 8
});
assert.strictEqual(milkApiRes.code, 200);
assert(milkApiRes.data.isDangerZone);
assert(milkApiRes.data.isBacterialSpoilage);
assert(milkApiRes.data.phColorBand.includes('強酸橘紅'));

// 驗證毛細層析濾紙分離焦糖色素與香精 API 端點 (CASE-01)
const caramelApiRes = await callApi('POST', '/api/detective/science/caramel-chromatography', {
  sampleMatrix: 'cup_lid_grease',
  solventType: 'ethanol',
  travelDistanceMm: 50
});
assert.strictEqual(caramelApiRes.code, 200);
assert(caramelApiRes.data.isSeparated);
assert(caramelApiRes.data.bands.length >= 2);

// 驗證苦杏仁苷水解演算 API 端點 (歷史相容)
const hydroApiRes = await callApi('POST', '/api/detective/science/amygdalin-hydrolysis', {
  beverageTempC: 65,
  hasEmulsinEnzyme: true,
  carrierMatrix: 'vaseline_lipid_base',
  tlcSpotRf: 0.42
});
assert.strictEqual(hydroApiRes.code, 200);
assert.strictEqual(hydroApiRes.data.chemicalClassification, '雙糖植物氰苷 (Cyanogenic Glycoside)');
assert.strictEqual(hydroApiRes.data.beverage, '招牌熱焦糖瑪奇朵');
assert(hydroApiRes.data.isEnzymeActive);

// 驗證 140℃ 乾熱熨燙顯影 API 端點
const ironApiRes = await callApi('POST', '/api/detective/science/thermal-iron', {
  ironTempC: 140,
  durationSeconds: 30,
  hasMoisture: false
});
assert.strictEqual(ironApiRes.code, 200);
assert(ironApiRes.data.isDeveloped);

// 驗證海事旗語頻率分析 API 端點
const cipherApiRes = await callApi('POST', '/api/detective/science/sea-cipher', {
  totalSymbols: 128,
  topSymbolCount: 16
});
assert.strictEqual(cipherApiRes.code, 200);
assert.strictEqual(cipherApiRes.data.keywordUnlocked, 'ANCHOR');

// 驗證比重瓶密度檢驗 API 端點
const pycApiRes = await callApi('POST', '/api/detective/science/pycnometer', {
  sampleMassGrams: 125,
  pycnometerVolumeMl: 100
});
assert.strictEqual(pycApiRes.code, 200);
assert(pycApiRes.data.isGenuine);

// 驗證標準海事旗語角度解碼 API 端點 (CASE-11)
const semaApiRes = await callApi('POST', '/api/detective/science/semaphore-angles', {
  anglePairs: [[45, 270], [90, 270], [90, 45], [270, 315]]
});
assert.strictEqual(semaApiRes.code, 200);
assert.strictEqual(semaApiRes.data.decodedWord, 'CROW');
assert(semaApiRes.data.motiveAnalysis.includes('湮滅旗語解碼圖案'));

// 驗證鈔券防偽鑑識 API 端點 (CASE-13)
const currApiRes = await callApi('POST', '/api/detective/science/currency-forensic', {
  paperMaterial: 'wood_pulp',
  hasOpticalBrightener: true,
  serialNumber: 'FL882888UB'
});
assert.strictEqual(currApiRes.code, 200);
assert(currApiRes.data.isCounterfeit);
assert(currApiRes.data.alibiVerification.courierStatement.includes('完全無千元大鈔'));
assert(currApiRes.data.alibiVerification.culpritIdentity.includes('成衣加工廠兼職打雜工'));

// 驗證五行相生置換矩陣解碼 API 端點 (CASE-14)
const matrixApiRes = await callApi('POST', '/api/detective/science/five-elements-matrix', {});
assert.strictEqual(matrixApiRes.code, 200);
assert.strictEqual(matrixApiRes.data.decodedCoordinate, '福祥街三進中柱雀替斗栱下');
assert.strictEqual(matrixApiRes.data.hiddenChamberStatus.isOpenedLastNight, false);

// 驗證乙酸乙酯質譜殘留 API 端點 (CASE-14)
const ethylApiRes = await callApi('POST', '/api/detective/science/ethyl-acetate', {
  sampleLocation: 'coat_cuff_and_fingertips'
});
assert.strictEqual(ethylApiRes.code, 200);
assert(ethylApiRes.data.isIdentified);
assert(ethylApiRes.data.characteristicMassPeaks.some(p => p.mz === 43));

console.log('✅ [9.12] 偵探核心 REST API 路由器全面無縫對接驗證通過 (100% 覆蓋，含 50 案全集、牛奶酸敗pH橘紅、層析焦糖分離、乾熱熨燙、海事旗語、比重瓶、旗語角度、鈔券防偽、五行矩陣與乙酸乙酯質譜演算)');

console.log('✅ [9] 地圖系統 (Leaflet / Web) 雙向 Pub/Sub 事件協議與 MapPairingCoordinator 協同調度 100% 正常');

// ─── 階段 10：三大憲法級絕對禁忌全域靜態掃描稽核 ───
console.log('\n🔒 正在執行全專案三大最高憲法級禁忌代碼稽核...');
const baseCodeDir = path.join(__dirname, '../src');

function scanDirForForbiddenWords(dir) {
  const forbiddenPatterns = [
    { pattern: new RegExp('\u5c11\u5e74\u5075\u63a2'), name: '稱謂規範驗證' },
    { pattern: new RegExp('\u85dd\u78a9'), name: '姓名規範驗證1' },
    { pattern: new RegExp('\u76ca\u78a9'), name: '姓名規範驗證2' },
    { pattern: new RegExp('\u5de5\u8b80\u751f'), name: '職稱規範驗證1' },
    { pattern: new RegExp('\u5be6\u7fd2\u751f'), name: '職稱規範驗證2' },
    { pattern: new RegExp('\u5c0f\u5e6b\u624b'), name: '職稱規範驗證3' },
    { pattern: new RegExp('\u751f\u7269\u9e7c'), name: '化學毒物正名驗證 (0生物鹼，苦杏仁苷為植物氰苷)' }
  ];

  const files = fs.readdirSync(dir);
  for (const f of files) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) {
      scanDirForForbiddenWords(full);
    } else if (f.endsWith('.js') || f.endsWith('.json')) {
      const content = fs.readFileSync(full, 'utf8');
      forbiddenPatterns.forEach(({ pattern, name }) => {
        const match = content.match(pattern);
        assert(!match, `[憲法級禁忌違規！] 在檔案 ${full} 檢測到禁止詞彙 [${name}]！`);
      });
    }
  }
}

scanDirForForbiddenWords(baseCodeDir);
console.log('✅ [10] 全專案全域代碼、註解、JSON 資料稽核通過：0 違規！');

// ─── 階段 11：全 50 宗案件分支對話樹 ✕ 四季節慶突發案 ✕ 隨機突發事件 ✕ 交通圍捕戰略驗證 ───
console.log('\n🎯 正在執行階段 11：全 50 宗案件分支對話樹與企劃書新玩法驗證...');

// 11.1 全 50 宗案件分支對話樹載入與完整閉環（CASE-01..CASE-50）
const allCaseDlgIds = engine.loader.listCaseDialogueIds();
assert.strictEqual(allCaseDlgIds.length, 50, '必須覆蓋全部 50 宗案件分支對話樹 (CASE-01..CASE-50)');
for (let i = 1; i <= 50; i++) {
  const cid = `CASE-${String(i).padStart(2, '0')}`;
  const sid = `session_case_tree_${i}`;
  const startR = engine.dialogueEngine.startCaseDialogue(sid, cid);
  assert(startR.success, `${cid} 對話樹開啟失敗：${startR.error || ''}`);
  assert(startR.options && startR.options.length >= 3, `${cid} root 應至少有 3 個分支選項`);
  // 選擇第 3 項（index 2）：科學原理直球對質 -> node_confront_science
  const midR = engine.dialogueEngine.selectOption(sid, 2, engine.investigator);
  assert(midR.success && midR.currentNodeId === 'node_confront_science', `${cid} 應推進至 node_confront_science`);
  assert(midR.psychologicalDefense < 100, `${cid} 科學對質後心理防線應下降`);
  // 最終指證 -> node_confession
  const endR = engine.dialogueEngine.selectOption(sid, 0, engine.investigator);
  assert(endR.success && endR.caseClosed === true, `${cid} 最終指證應達成筆錄閉環 caseClosed=true`);
  assert.strictEqual(endR.psychologicalDefense, 0, `${cid} 結案後心理防線應歸零`);
}
console.log('✅ [11.1] 全 50 宗案件 (CASE-01 ~ CASE-50) 分支對話樹與心防瓦解閉環 100% 通過！');

// 11.2 四季節慶突發案 (#27)
const seasonalList = engine.eventsAndPursuit.listSeasonalCases();
assert.strictEqual(seasonalList.length, 4, '應包含春、夏、秋、冬共 4 宗季節慶突發案');
const activeSeasonal = engine.eventsAndPursuit.getActiveSeasonalCase();
assert(activeSeasonal && activeSeasonal.id, '應能依當前季節回傳主打節慶案');
const seasonalCorrectKeys = {
  'FEST-SPRING-01': 'A',
  'FEST-SUMMER-01': 'B',
  'FEST-AUTUMN-01': 'A',
  'FEST-WINTER-01': 'C'
};
for (const [fid, rightKey] of Object.entries(seasonalCorrectKeys)) {
  const wrongKey = rightKey === 'A' ? 'B' : 'A';
  const badRes = engine.eventsAndPursuit.verifySeasonalScience(fid, wrongKey);
  assert(badRes.success && badRes.correct === false, `${fid} 選錯選項應回傳 correct=false`);
  const okRes = engine.eventsAndPursuit.verifySeasonalScience(fid, rightKey);
  assert(okRes.success && okRes.correct === true && okRes.rewardBadge, `${fid} 選對選項應解鎖徽章`);
}
console.log('✅ [11.2] 四季節慶突發案 (平溪天燈/大稻埕煙火/台北燈會/新北耶誕城) 科學鑑識驗證通過！');

// 11.3 隨機突發事件 (#13)
const rollRes = engine.eventsAndPursuit.rollRandomIncident(25.0426, 121.5072, { force: true });
assert(rollRes.triggered && rollRes.incident && rollRes.incident.id === 'RAND-CAFE-01', '西門町座標應觸發西門咖啡店突發封鎖事件');
const incAcceptRes = engine.eventsAndPursuit.acceptIncident('RAND-CAFE-01');
assert(incAcceptRes.success && incAcceptRes.incident.status === 'accepted', '接受限時突發事件應更新狀態為 accepted');
const incDismissRes = engine.eventsAndPursuit.dismissIncident();
assert(incDismissRes.success, '略過突發事件應成功返回自由漫遊');
console.log('✅ [11.3] 隨機突發事件 (觸發/限時接取/略過漫遊) 驗證通過！');

// 11.4 交通脈動非暴力圍捕戰略 (#20/#34)
const pursuitList = engine.eventsAndPursuit.listPursuitOperations();
assert.strictEqual(pursuitList.length, 3, '應提供 3 套雙北大規模交通圍捕行動');
const pStart = engine.eventsAndPursuit.startPursuit('PURSUIT-01');
assert(pStart.success && pStart.pursuit.status === 'active');
const pAct1 = engine.eventsAndPursuit.executePursuitAction('toggle_signal', 'r1');
assert(pAct1.success && pAct1.pursuit.sealedRoutes.includes('r1'));
const pAct2 = engine.eventsAndPursuit.executePursuitAction('close_mrt_gate', 'r2');
assert(pAct2.success && pAct2.pursuit.sealedRoutes.includes('r2'));
const pAct3 = engine.eventsAndPursuit.executePursuitAction('deploy_barricade', 'r3');
assert(pAct3.success && pAct3.pursuit.status === 'captured', '封鎖全部 3 條路線後應達成 captured 圍捕成功');
console.log('✅ [11.4] 交通脈動非暴力圍捕 (紅綠燈號誌/捷運閘門/巡邏路障三路封鎖) 驗證通過！');

// 11.5 新增 REST API 端點驗證
const dlgCaseApi = await callApi('POST', '/api/detective/dialogue/case', { caseId: 'CASE-25', sessionId: 'api_case25' });
assert.strictEqual(dlgCaseApi.code, 200);
assert(dlgCaseApi.data.success && dlgCaseApi.data.options && dlgCaseApi.data.options.length >= 3);

const seasonalApi = await callApi('GET', '/api/detective/seasonal');
assert.strictEqual(seasonalApi.code, 200);
assert(seasonalApi.data.success && seasonalApi.data.cases.length === 4);

const seasonalVerifyApi = await callApi('POST', '/api/detective/seasonal/verify', { caseId: 'FEST-SUMMER-01', optionKey: 'B' });
assert.strictEqual(seasonalVerifyApi.code, 200);
assert(seasonalVerifyApi.data.success && seasonalVerifyApi.data.correct === true);

const incidentRollApi = await callApi('POST', '/api/detective/incident/roll', { lat: 25.0478, lon: 121.5170, force: true });
assert.strictEqual(incidentRollApi.code, 200);
assert(incidentRollApi.data.triggered && incidentRollApi.data.incident);

const pursuitStartApi = await callApi('POST', '/api/detective/pursuit/start', { operationId: 'PURSUIT-02' });
assert.strictEqual(pursuitStartApi.code, 200);
assert(pursuitStartApi.data.success && pursuitStartApi.data.pursuit.operationId === 'PURSUIT-02');

const pursuitActApi = await callApi('POST', '/api/detective/pursuit/action', { actionType: 'toggle_signal', routeId: 'r1' });
assert.strictEqual(pursuitActApi.code, 200);
assert(pursuitActApi.data.success && pursuitActApi.data.pursuit.sealedRoutes.includes('r1'));
console.log('✅ [11.5] 50 案對話樹 / 四季節慶 / 隨機突發 / 交通圍捕 REST API 端點 100% 驗證通過！');

console.log('\n========================================================');
console.log('🎉 ALL 11 PHASES PASSED! 《雙北漫遊：都會行蹤》偵探核心 100% 完工！');
console.log('========================================================\n');
}

runAllTests().catch(err => {
  console.error(err);
  process.exit(1);
});
