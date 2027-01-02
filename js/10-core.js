/* HKIA flight board - 10-core.js */
/* 數據源：2026-10-21 起主源改經自己嘅 Worker 轉發（Worker 即場攞 GitHub 最新版＋no-store，
   避開 GitHub CDN／用戶端中間 cache 派舊貨 — 試過用戶部機困喺舊數據 15 分鐘）；
   直讀 GitHub raw 留做後備。2026-10-20 前係經 Pages、之後直讀 raw。 */
/* 2026-12-07 Domain lock（防抄襲）：授權域名清單——淨係呢啲域名先行得。
   要加／減域名，改下面呢個 list 再重新部署。主頁＋T1M 共用呢個檔，一改兩邊齊；
   後備站嗰邊另外有自己一份。同事嗰個域名已經喺 list 入面。 */
var ALLOWED_HOSTS = ["xiaojian.app", "xiaojianhk-lgtm.github.io", "hkiaflight.pages.dev", "hkia-flight-board.pages.dev", "redesign.kimhkg.pages.dev"];
var __HOST_OK = (function(){ try { return ALLOWED_HOSTS.indexOf(location.hostname) !== -1; } catch(e){ return false; } })();
/* 暗記：呢個字串係呢塊板獨有嘅標記 */
var __BOARD_FP = "hkia-b252265f5066";
if (!__HOST_OK) {
  (function(){
    var msg = '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1220;color:#e6edf3;font-family:sans-serif;text-align:center;padding:24px;box-sizing:border-box;"><div><div style="font-size:20px;font-weight:700;margin-bottom:8px;">此頁面未獲授權使用</div><div style="font-size:14px;color:#8fa8bd;">This page is not authorized to run here.</div></div></div>';
    function show(){ try { document.body.innerHTML = msg; } catch(e){} }
    if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", show); } else { show(); }
  })();
}
var DATA_URL = "https://raw.githubusercontent.com/xiaojianhk-lgtm/hkia-flight-board/main/data.json";
var DATA_URL_W = "https://hkia-push.xiaojian-hk.workers.dev/data.json";
var DATA_URL_BACKUP = "https://hkia-backup-data.xiaojian-hk.workers.dev/data.json";
/* 2026-12-19 主頁數據後備（用戶下令）：連續 3 次攞唔到自己數據（Worker＋raw 都失敗）
   或數據舊過 25 分鐘，自動改拉後備站數據並提示；之後每輪先試返自己，
   成功兼新鮮即切回並提示恢復。T1M 本身用後備站數據，唔行呢套，行為零變動。 */
var _mainDataFail = 0, _usingBackupData = false;
var _t1mDataFail = 0, _t1mUsingMainData = false;
function _setT1MMainMode(on){
  if(on === _t1mUsingMainData) return;
  _t1mUsingMainData = on;
  try{
    if(typeof showToast === "function")
      showToast(on ? "T1M 數據異常，暫用主頁數據" : "T1M 數據已恢復", true);
  }catch(e){}
}
function _fetchJsonTO(url, ms){
  var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function(){ try{ ctrl.abort(); }catch(e){} }, ms) : null;
  return fetch(url+"?_="+Date.now(), {cache:"no-store", signal: ctrl ? ctrl.signal : undefined})
    .then(function(r){ if(timer) clearTimeout(timer); if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
    .catch(function(e){ if(timer) clearTimeout(timer); throw e; });
}
function _dataAgeMin(d){
  try{
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec((d && d.generated_at) || "");
    if(!m) return Infinity;
    var t = Date.parse(m[1]+"-"+m[2]+"-"+m[3]+"T"+m[4]+":"+m[5]+":00+08:00");
    if(isNaN(t)) return Infinity;
    return (Date.now() - t) / 60000;
  }catch(e){ return Infinity; }
}
function _validData(d){ return !!(d && d.generated_at && d.dates && d.days); }
function _setBackupMode(on){
  if(on === _usingBackupData) return;
  _usingBackupData = on;
  try{
    if(typeof showToast === "function")
      showToast(on ? "主頁數據異常，暫用後備站數據" : "主頁數據已恢復", true);
  }catch(e){}
}
function _fetchDataJsonRaw(){
  if (!__HOST_OK) return Promise.reject(new Error("unauthorized host"));
  /* T1M 專頁：t1m.html 設咗 window.__T1M_DATA_URL（後備站 Worker，即場打機管局 API），
     主頁唔設呢個 flag，行返原路，行為零變動 */
  if (typeof window !== "undefined" && window.__T1M_DATA_URL) {
    /* T1M 數據後備（2026-12-19 用戶下令）：本身用後備站數據，連續 3 次攞唔到
       或數據舊過 12 分鐘，自動改拉主頁數據（hkia-push Worker，唔得再試 raw）並提示；
       之後每輪先試返後備站，成功兼新鮮即切回並提示恢復。主頁唔行呢段。 */
    var primary = window.__T1M_DATA_URL;
    var ownT = function(){ return _fetchJsonTO(primary, 5000); };
    var mainT = function(){ return _fetchJsonTO(DATA_URL_W, 4000).catch(function(){ return _fetchJsonTO(DATA_URL, 4000); }); };
    return ownT().then(function(d){
      if(!_validData(d)) throw new Error("bad data");
      if(_dataAgeMin(d) > 12){
        return mainT().then(function(m){
          if(_validData(m) && _dataAgeMin(m) < _dataAgeMin(d)){ _setT1MMainMode(true); return m; }
          return d;
        }).catch(function(){ return d; });
      }
      _t1mDataFail = 0;
      _setT1MMainMode(false);
      return d;
    }).catch(function(err){
      _t1mDataFail++;
      if(_t1mDataFail >= 3 || _t1mUsingMainData){
        return mainT().then(function(m){
          if(!_validData(m)) throw err;
          _setT1MMainMode(true);
          return m;
        });
      }
      throw err;
    });
  }
  function own(){
    return _fetchJsonTO(DATA_URL_W, 4000).catch(function(){ return _fetchJsonTO(DATA_URL, 4000); });
  }
  function backup(){ return _fetchJsonTO(DATA_URL_BACKUP, 5000); }
  return own().then(function(d){
    if(!_validData(d)) throw new Error("bad data");
    if(_dataAgeMin(d) > 25){
      return backup().then(function(b){
        if(_validData(b) && _dataAgeMin(b) < _dataAgeMin(d)){ _setBackupMode(true); return b; }
        return d;
      }).catch(function(){ return d; });
    }
    _mainDataFail = 0;
    _setBackupMode(false);
    return d;
  }).catch(function(err){
    _mainDataFail++;
    if(_mainDataFail >= 3 || _usingBackupData){
      return backup().then(function(b){
        if(!_validData(b)) throw err;
        _setBackupMode(true);
        return b;
      });
    }
    throw err;
  });
}
function _rsDisplayOn(){
  try{
    var isT1M = !!(typeof window !== "undefined" && window.__T1M_DATA_URL);
    if(typeof BS !== "undefined") return isT1M ? BS.remoteStandT1M !== false : BS.remoteStandMain !== false;
  }catch(e){}
  return true;
}
function _applyRemoteDisplay(d){
  try{
    if(!d || !d.days) return d;
    var on = _rsDisplayOn();
    Object.keys(d.days).forEach(function(dk){
      ((d.days[dk] && d.days[dk].departure) || []).forEach(function(f){
        if(!f.remote_gate) return;
        if(on){ if(f.remote_stand) f.stand = f.remote_stand; return; }
        var actual = f.remote_stand || f.stand;
        f.remote_stand = actual;
        f.stand = f.remote_gate;
        if(f.stand_old && f.remote_prev_gate && f.stand_old === f.remote_prev_stand) f.stand_old = f.remote_prev_gate;
        else if(f.stand_old && f.stand_old !== f.remote_gate && !/^(227|228|229|230|511|512|513|514|515|520|521|522|523|524)$/.test(f.stand_old)) delete f.stand_old;
        if(Array.isArray(f.stand_hist)) f.stand_hist = f.stand_hist.map(function(x){ return x === actual ? f.remote_gate : (x === f.remote_prev_stand && f.remote_prev_gate ? f.remote_prev_gate : x); });
      });
    });
  }catch(e){}
  return d;
}
function fetchDataJson(){ return _fetchDataJsonRaw().then(_applyRemoteDisplay); }
  var detailAnimKey = null; /* 淨 T1M 用：點開詳情先播滑下動畫，刷新唔重播 */
  var DB = null, dateIdx = 1, query = "", starOnly = false, chgOnly = false; /* starOnly：星掣篩選（2026-11-21），淨顯示關注＋有備註航班；chgOnly：變動掣篩選（2026-12-08，T1M 跟後備站），淨顯示有變動又未完航班 */
  var hideCargo = true, hidePax = false, onlyHas = true, hideCX = false, dirMode = "both";
  /* T1M 專頁 config：t1m.html 經 window.__T1M_AIRLINES 傳航空公司名單、window.__T1M_WATCH_KEY 分開存備註；
     主頁唔設呢兩個 flag，行為完全唔變 */
  var T1M_AIRLINES = window.__T1M_AIRLINES || null;
  var T1M_LOCAL_WATCH = !!(window.__T1M_NO_WATCH && window.__T1M_LOCAL_WATCH);
  var TEAM_ON = T1M_LOCAL_WATCH; /* 組數功能淨 T1M（2026-12-16 由後備站移植）；主頁 false，組數 code 全部唔行 */
  var WATCH_KEY = window.__T1M_WATCH_KEY || "hkia-watch-v1";
  /* 次次預設客機，唔記住上次 */
  var expanded = false, detailKey = null, lastItems = [];
  var DATE_NAMES = ["昨天","今天","明天"];
  /* 異步完成／收起動畫後重畫前統一 guard：編輯備註中／詳情開住／搜尋框 focus 緊／
     關於 overlay 開住，一律唔重畫，免抹走未 save 嘅備註輸入同閂走詳情。
     2026-12-14：repo 之前有兩處調用 renderIfIdle 但冇定義（跟後備站補返）。 */
  function renderGuardBusy(){
    try{
      if((typeof noteEditingKey !== "undefined" && noteEditingKey) || detailKey) return true;
      if(document.activeElement && document.activeElement.id === "q") return true;
      var ov = $("aboutOverlay");
      if(ov && ov.classList && ov.classList.contains("open")) return true;
    }catch(e){}
    return false;
  }
  function renderIfIdle(){
    if(renderGuardBusy()) return false;
    if(typeof render === "function") render();
    return true;
  }

  /* ---------- 備註／手動泊位（localStorage） ---------- */
  var WATCH = (function(){
    try{
      var w = JSON.parse(localStorage.getItem(WATCH_KEY));
      if(!w || typeof w !== "object" || Array.isArray(w)) w = {};
      /* 舊無日期 ack key（ack|方向|航班）：2026-12-13 CX663 證實搬做今日會跨日壓紅
         （舊已讀 bay 啱啱同今日一樣，bay 唔紅但時間紅）。改為載入即刪，
         已讀只認當日嗰班；舊 key 冇咗最多係嗰班紅返嚟，再撳一次已讀就得。
         後備站同日已修，呢度同步 T1M（主頁冇已讀，行為唔變）。 */
      Object.keys(w).forEach(function(k){
        if(/^ack\|(arrival|departure)\|(.+)$/.test(k)) delete w[k];
      });
      Object.keys(w).forEach(function(k){ if(!w[k] || (!w[k].note && !w[k].stand && !(TEAM_ON && w[k].team) && !w[k].insp && !w[k].ackStand && !w[k].ackEst)) delete w[k]; }); /* T1M：淨得組數嘅 entry 開頁唔好刪（跟後備站）；主頁清理行為不變 */
      return w;
    }catch(e){ return {}; }
  })();
  /* Batch4 第20項：localStorage save 失敗（爆 quota／私隱模式）唔好靜默——
     用現有 toast 話返用戶，60 秒節流免得連續 save 彈到冇停。 */
  var _saveFailToastAt = 0;
  function saveFailToast(){
    var now = Date.now();
    if(now - _saveFailToastAt < 60000) return;
    _saveFailToastAt = now;
    try{ if(typeof showToast === "function") showToast("儲存失敗，資料可能未保存", true); }catch(e){}
  }
  function saveWatch(){
    /* T1M 跟後備站（2026-12-19）：用量超 80%（約 4MB）自動整理舊通知記錄，備註組數不動；主頁不變 */
    if(typeof T1M_LOCAL_WATCH !== "undefined" && T1M_LOCAL_WATCH){
      try{
        var total = 0;
        for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); total += (k||"").length + (localStorage.getItem(k)||"").length; }
        if(total > 2000000) localStorage.removeItem("hkia-t1m-hasseen-v1");
      }catch(e){}
      try{ localStorage.setItem(WATCH_KEY, JSON.stringify(WATCH)); return; }
      catch(e){ try{ localStorage.removeItem("hkia-t1m-hasseen-v1"); localStorage.setItem(WATCH_KEY, JSON.stringify(WATCH)); return; }catch(e2){} saveFailToast(); return; }
    }
    try{ localStorage.setItem(WATCH_KEY, JSON.stringify(WATCH)); }catch(e){ saveFailToast(); }
  }
  /* ---------- 隱藏已取消航班（localStorage，淨係呢部機；撳詳情「已取消」即隱藏） ---------- */
  var HIDDEN_KEY = WATCH_KEY + "-hidden";
  var HIDDEN = (function(){
    try{ var h = JSON.parse(localStorage.getItem(HIDDEN_KEY)); return (h && typeof h === "object" && !Array.isArray(h)) ? h : {}; }catch(e){ return {}; }
  })();
  function saveHidden(){ try{ localStorage.setItem(HIDDEN_KEY, JSON.stringify(HIDDEN)); }catch(e){ saveFailToast(); } }
  function pruneHidden(){
    if(!DB || !DB.dates || !DB.dates.length) return;
    var earliest = DB.dates[0];
    for(var i=1;i<DB.dates.length;i++){ if(DB.dates[i] < earliest) earliest = DB.dates[i]; }
    var removed = false;
    Object.keys(HIDDEN).forEach(function(k){
      var m = /^(\d{4}-\d{2}-\d{2})\|/.exec(k);
      if(m && m[1] < earliest){ delete HIDDEN[k]; removed = true; }
    });
    if(removed) saveHidden();
  }
  function hideFlight(typ, f){
    HIDDEN[watchKey(typ, f)] = 1; saveHidden();
    try{
      var fid = opId(f).toUpperCase();
      /* Batch2 A：淨 disarm 顯示緊嗰個實例（sdate 對得上先），唔誤刪另一日 watch */
      var _matchInst = function(w){ return w && (!w.sdate || !f._sdate || w.sdate === f._sdate); };
      var fwKey = (typeof flightWatches !== "undefined" && _matchInst(flightWatches[fid]) && fid) || (typeof flightWatches !== "undefined" && _matchInst(flightWatches[fid + "|" + typ]) && fid + "|" + typ);
      if(fwKey && typeof disarmFlightWatch === "function") disarmFlightWatch(fwKey);
    }catch(e){}
    try{ showToast("已隱藏 " + opId(f)); }catch(e){}
  }
  /* Batch5：還原全部已隱藏已取消航班（列表底低調細掣調用）；回傳還原班數 */
  function unhideAllFlights(){
    var n = Object.keys(HIDDEN).length;
    if(n){ HIDDEN = {}; saveHidden(); }
    return n;
  }
  function watchKey(typ, f){
    /* key 用航班自己嘅原定日期（_sdate，getLists 掃嗰陣記低），唔係而家睇緊邊頁：
       延誤跨日嗰陣，同一航班編號會喺唔同日出現兩行，舊寫法兩行撞同一個 key，
       長按會一齊開兩個備註，備註亦會共用。_sdate 未有嗰陣（例如關注頁直接讀 DB）跌返頁面日期，行為同舊版一樣 */
    var d = (f && f._sdate) || (DB && DB.dates && DB.dates[dateIdx]) || ("d"+dateIdx);
    return d + "|" + typ + "|" + opId(f);
  }
  function hasNote(typ, f){
    var k = watchKey(typ, f), w = WATCH[k];
    return !!(w && w.note);
  }
  function manualStand(typ, f){ var w = WATCH[watchKey(typ, f)]; return (w && w.stand) || ""; }
  /* Team 隊號／組數（2026-12-16 由後備站移植，淨 T1M）：TEAM_ON 跟 T1M_LOCAL_WATCH，
     主頁 TEAM_ON=false，以下函數一律回空／唔做嘢，主頁行為零變動。
     組數存 WATCH.team（T1M 用 hkia-t1m-watch-v1，天然同主頁隔離）；
     今日清單／最近用過／日界線 key 用 hkia-t1m-team-*，唔同主頁任何 key 撈亂。
     顯示喺對面時間欄（到港出 ETD 位、離港出 ETA 位），唔入星標，搜尋隊號搵到。 */
  function teamOf(typ, f){ if(!TEAM_ON) return ""; var w = WATCH[watchKey(typ, f)]; return (w && w.team) || ""; }
  /* 一班兩組（跟後備站方案 A）：WATCH.team 存 "A02 B03" 空格分隔，
     膠囊顯示 "A02·B03"；長按高亮／搜尋任一組都中。每組限 6 字。 */
  function teamList(typ, f){ var t = teamOf(typ, f); return t ? t.split(/\s+/).filter(Boolean) : []; }
  /* 組數 24 色（2026-12-17 由後備站同步）：同組同色，膠囊邊框＋Bay 圈同色追組；
     按今日清單次序分配，清單外組號用 hash 配色。主頁 TEAM_ON=false 唔會行到。 */
  var TEAM_COLORS = ["#ff6b6b","#4dabf7","#51cf66","#ffd43b","#b197fc","#ffa94d","#3bc9db","#f783ac","#a9e34b","#748ffc","#e599f7","#63e6be","#ff8787","#74c0fc","#8ce99a","#ffe066","#d0bfff","#ffc078","#66d9e8","#faa2c1","#c0f060","#91a7ff","#f3d9fa","#96f2d7"];
  function teamColor(t){
    t = String(t || "").toUpperCase();
    var i = teamPresets().indexOf(t);
    if(i < 0){ var h = 0; for(var j = 0; j < t.length; j++) h = (h * 31 + t.charCodeAt(j)) >>> 0; i = h; }
    return TEAM_COLORS[i % TEAM_COLORS.length];
  }
  function teamDisplay(typ, f){ return teamList(typ, f).join("·"); }
  /* 同組最後一班（2026-12-21 用戶定）：時間後面再無相同組數嗰班，
     膠囊轉國泰綠；後面仲有同組就維持灰色。一班兩組逐組判斷，
     兩組都係最後一班先綠，任一組後面仲有同組就維持灰色。
     掃全部日期數據（唔受篩選／顯示窗口影響），
     次序同組數時間差提示一致（離港提早 50 分鐘計工作次序），
     取消航班唔計。回傳 {watchKey:true}。 */
  function teamLastMap(){
    var out = {};
    if(!TEAM_ON) return out; /* 淨 T1M，主頁零變動 */
    if(!DB || !DB.days) return out;
    var anyTeam = false;
    Object.keys(WATCH).forEach(function(k){ if(WATCH[k] && WATCH[k].team) anyTeam = true; });
    if(!anyTeam) return out;
    var best = {}; /* team -> {key, sort, abs} */
    var flightTeams = {}; /* watchKey -> [team,...] 去重 */
    Object.keys(DB.days).forEach(function(dk){
      ["arrival", "departure"].forEach(function(typ){
        ((DB.days[dk] && DB.days[dk][typ]) || []).forEach(function(f){
          if(!f || f.cancelled) return;
          f._sdate = dk;
          var teams = teamList(typ, f);
          if(!teams.length) return;
          var abs = flightAbsMs(f, dk);
          if(abs === null) abs = -9e15; /* 無時間排最前：有同組喺後面就唔係最後，淨得佢一班就係最後 */
          var sort = abs - (typ === "departure" ? 50 * 60000 : 0);
          var key = watchKey(typ, f);
          var seenT = {};
          flightTeams[key] = flightTeams[key] || [];
          teams.forEach(function(t){
            if(seenT[t]) return; seenT[t] = 1;
            if(flightTeams[key].indexOf(t) === -1) flightTeams[key].push(t);
            var b = best[t];
            if(!b || sort > b.sort || (sort === b.sort && (abs > b.abs || (abs === b.abs && key > b.key))))
              best[t] = {key: key, sort: sort, abs: abs};
          });
        });
      });
    });
    Object.keys(flightTeams).forEach(function(key){
      var ts = flightTeams[key];
      if(ts.length && ts.every(function(t){ return best[t] && best[t].key === key; })) out[key] = true;
    });
    return out;
  }
  var TEAM_PRESET_KEY = "hkia-t1m-team-presets-v1", TEAM_RECENT_KEY = "hkia-t1m-team-recent-v1", TEAM_DAY_KEY = "hkia-t1m-team-day-v1";
  /* 組數日界線 05:00（跟後備站：每日 05:00 清空組數＋今日清單＋最近用過，備註／關注不受影響） */
  function teamDayStr(){ var d = new Date(Date.now() - 5*3600*1000); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function clearTeamsIfNewDay(){
    if(!TEAM_ON) return;
    try{
      var day = teamDayStr();
      var prevDay = localStorage.getItem(TEAM_DAY_KEY);
      if(prevDay === day) return;
      if(!prevDay){ localStorage.setItem(TEAM_DAY_KEY, day); return; } /* 首次啟用不清現有組數 */
      var changed = false;
      Object.keys(WATCH).forEach(function(k){ if(WATCH[k] && WATCH[k].team){ delete WATCH[k].team; changed = true; } });
      if(changed) saveWatch();
      localStorage.removeItem(TEAM_PRESET_KEY);
      localStorage.removeItem(TEAM_RECENT_KEY);
      try{ localStorage.removeItem(TEAM_GAP_KEY); }catch(e){} /* 新一日舊衝突簽名唔好擋新提示 */
      localStorage.setItem(TEAM_DAY_KEY, day);
    }catch(e){}
  }
  /* 組數清單由小至大（2026-12-21 用戶要求）：自然排序，A01 A05 A10 B02，
     數字段按數值比（唔係字串 A10 排喺 A2 前）。保存同顯示都排，
     舊清單未排序顯示時亦自動排好。 */
  function sortTeamList(list){
    return (list || []).slice().sort(function(a, b){
      var ta = String(a).toUpperCase().match(/\d+|\D+/g) || [], tb = String(b).toUpperCase().match(/\d+|\D+/g) || [];
      for(var i = 0; i < Math.max(ta.length, tb.length); i++){
        if(ta[i] === undefined) return -1;
        if(tb[i] === undefined) return 1;
        var na = /^\d+$/.test(ta[i]), nb = /^\d+$/.test(tb[i]);
        if(na && nb){ var d = parseInt(ta[i], 10) - parseInt(tb[i], 10); if(d) return d; }
        else if(ta[i] !== tb[i]) return ta[i] < tb[i] ? -1 : 1;
      }
      return String(a) < String(b) ? -1 : (String(a) > String(b) ? 1 : 0);
    });
  }
  function teamPresets(){
    if(!TEAM_ON) return [];
    try{
      var o = JSON.parse(localStorage.getItem(TEAM_PRESET_KEY));
      if(o && o.date === teamDayStr() && Array.isArray(o.list)) return sortTeamList(o.list);
    }catch(e){}
    return [];
  }
  function saveTeamPresets(list){ if(!TEAM_ON) return; try{ localStorage.setItem(TEAM_PRESET_KEY, JSON.stringify({date: teamDayStr(), list: sortTeamList(list)})); }catch(e){ saveFailToast(); } }
  function teamRecent(){
    if(!TEAM_ON) return [];
    try{ var a = JSON.parse(localStorage.getItem(TEAM_RECENT_KEY)); if(Array.isArray(a)) return a; }catch(e){}
    return [];
  }
  function pushTeamRecent(v){
    if(!TEAM_ON || !v) return;
    var a = teamRecent().filter(function(x){ return x !== v; });
    a.unshift(v); a = a.slice(0, 8);
    try{ localStorage.setItem(TEAM_RECENT_KEY, JSON.stringify(a)); }catch(e){}
  }
  function teamChipsHtml(){
    if(!TEAM_ON) return "";
    var recent = teamRecent(), presets = teamPresets().filter(function(x){ return recent.indexOf(x) === -1; });
    var h = "<div id='teamChips' style='display:none;margin-top:6px;'>";
    recent.forEach(function(v){ h += "<span class='teamchip recent' data-act='team-chip' data-v='"+esc(v)+"'>"+esc(v)+"</span>"; });
    /* 今日清單按首字母分組摺疊（每日 45-50 組），點組名展開，組名顯示數量 */
    var groups = {}, order = [];
    presets.forEach(function(v){
      var g = (v.charAt(0) || "").toUpperCase();
      if(!groups[g]){ groups[g] = []; order.push(g); }
      groups[g].push(v);
    });
    order.sort();
    order.forEach(function(g){
      h += "<div style='margin-top:4px;'><span class='teamchip edit' data-act='team-group' data-g='"+esc(g)+"'>"+esc(g)+" 組（"+groups[g].length+"）›</span>"+
           "<span class='teamgroup' data-g='"+esc(g)+"' style='display:none;'>";
      groups[g].forEach(function(v){ h += "<span class='teamchip' data-act='team-chip' data-v='"+esc(v)+"'>"+esc(v)+"</span>"; });
      h += "</span></div>";
    });
    h += "<span class='teamchip edit' data-act='team-edit-list' style='margin-top:4px;'>編輯今日清單</span></div>"+
         "<div id='teamListEdit' style='display:none;margin-top:6px;'>"+
         "<div class='notewrap'><input id='teamListInput' class='noteinput' style='flex:1;min-width:0;width:auto;' placeholder='輸入今日組數，以空格分隔' value='"+esc(teamPresets().join(" ")).replace(/"/g,"&quot;")+"'>"+
         "<button class='nbtn' data-act='team-save-list' style='padding:6px 10px;font-size:13px;white-space:nowrap;'>保存清單</button></div></div>";
    return h;
  }
  /* 組數時間差提示（2026-12-21 用戶定案）：同組航班按工作次序相鄰兩班檢查，
     保存組數後照保存、撞規則即彈提示；之後航班時間／狀態變動令相差改變，
     重新檢查再提示一次（簽名去重，同一相差唔會每 3 分鐘重複彈）。
     工作次序同板面排序一致：到港用有效時間，離港提早 50 分鐘計次序
     （離港工作喺起飛前已開始／完成，所以離港→到港可以負 5 分鐘，
     淨按有效時間排嗰條規則永遠唔會觸發）。相差一律用有效時間計：
     到港 A 用 ata、L／E 用 ata／est、S（未有 est）用原定時間當 E 計；
     離港用 ata／est／原定。取消航班唔計。
     規則門檻讀統一設定 BS.teamGap*（管理頁可調，預設：到港E→到港E
     差<35 或 >50 提示（35–50 唔提示）；到港E→離港 差<100；
     到港A→到港E 差<25；到港A→離港 差<80；離港→到港差<-5；
     離港→離港 差<50）。 */
  var TEAM_GAP_KEY = "hkia-t1m-team-gap-v2";
  try{ localStorage.removeItem("hkia-t1m-team-gap-v1"); }catch(e){} /* v1 殘留簽名清走 */ /* v2（2026-12-21）：v1 期間 teamGapConflicts 有未定義變數令提示全死，換 key 令現有衝突重新提示一次 */
  function teamGapKind(typ, f){
    if(typ !== "arrival") return "dep";
    return isAtGateArr(f) ? "arrA" : "arrE"; /* L（落地未到閘）當 E 計，未到閘工作未完 */
  }
  function teamGapMark(typ, f){
    if(f.ata && f.ata !== "—"){
      if(typ === "arrival") return /^landed/i.test(f.status_raw || "") ? "L" : "A";
      return "A";
    }
    return (f.est && f.est !== "—") ? "E" : "S";
  }
  function teamGapReason(prev, next, diff){
    var g = (typeof BS !== "undefined" && BS) ? BS : {};
    var v = function(k, fb){ return (typeof g[k] === "number" && isFinite(g[k])) ? g[k] : fb; };
    if(prev.kind === "arrE" && next.kind === "arrE"){
      var mn = v("teamGapArrEArrEMin", 35), mx = v("teamGapArrEArrEMax", 50);
      if(diff < mn) return "少於" + mn + "分鐘";
      if(diff > mx) return "多於" + mx + "分鐘";
      return "";
    }
    if(prev.kind === "arrE" && next.kind === "dep"){ var a = v("teamGapArrEDep", 100); return diff < a ? "少於" + a + "分鐘" : ""; }
    if(prev.kind === "arrA" && next.kind === "arrE"){ var b = v("teamGapArrAArrE", 25); return diff < b ? "少於" + b + "分鐘" : ""; }
    if(prev.kind === "arrA" && next.kind === "dep"){ var c = v("teamGapArrADep", 80); return diff < c ? "少於" + c + "分鐘" : ""; }
    if(prev.kind === "arrA" && next.kind === "arrA"){ var b2 = v("teamGapArrAArrE", 25); return diff < b2 ? "少於" + b2 + "分鐘" : ""; }
    if(prev.kind === "dep" && next.kind !== "dep"){ var d = v("teamGapDepArr", -5); return diff < d ? (d < 0 ? ("↓早過↑多於" + (-d) + "分鐘") : ("相差少於" + d + "分鐘")) : ""; }
    if(prev.kind === "dep" && next.kind === "dep"){ var e = v("teamGapDepDep", 50); return diff < e ? "少於" + e + "分鐘" : ""; }
    return "";
  }
  function teamGapThresholdSig(){
    var g = (typeof BS !== "undefined" && BS) ? BS : {};
    var v = function(k, fb){ return (typeof g[k] === "number" && isFinite(g[k])) ? g[k] : fb; };
    return [v("teamGapArrEArrEMin",35), v("teamGapArrEArrEMax",50), v("teamGapArrEDep",100),
            v("teamGapArrAArrE",25), v("teamGapArrADep",80), v("teamGapDepArr",-5), v("teamGapDepDep",50)].join(",");
  }
  function teamGapConflicts(){
    var out = [];
    if(!DB || !DB.days) return out;
    var anyTeam = false;
    Object.keys(WATCH).forEach(function(k){ if(WATCH[k] && WATCH[k].team) anyTeam = true; });
    if(!anyTeam) return out;
    var byTeam = {};
    Object.keys(DB.days).forEach(function(dk){
      ["arrival", "departure"].forEach(function(typ){
        ((DB.days[dk] && DB.days[dk][typ]) || []).forEach(function(f){
          if(!f || f.cancelled) return;
          f._sdate = dk;
          var teams = teamList(typ, f);
          if(!teams.length) return;
          var abs = flightAbsMs(f, dk);
          if(abs === null) return;
          var ed = null;
          try{ ed = effDate(f); }catch(e){}
          var it = {
            key: watchKey(typ, f), typ: typ, f: f, abs: abs,
            sort: abs - (typ === "departure" ? 50 * 60000 : 0),
            kind: teamGapKind(typ, f), tm: eff(f), mark: teamGapMark(typ, f),
            date: ed || dk
          };
          var seenT = {};
          teams.forEach(function(t){
            if(seenT[t]) return; seenT[t] = 1;
            (byTeam[t] = byTeam[t] || []).push(it);
          });
        });
      });
    });
    Object.keys(byTeam).sort().forEach(function(team){
      var list = byTeam[team].slice().sort(function(a, b){
        return (a.sort - b.sort) || (a.abs - b.abs) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
      });
      for(var i = 1; i < list.length; i++){
        var prev = list[i - 1], next = list[i];
        if(prev.key === next.key) continue;
        var diff = Math.round((next.abs - prev.abs) / 60000);
        var reason = teamGapReason(prev, next, diff);
        if(!reason) continue;
        out.push({
          team: team, prev: prev, next: next, diff: diff, reason: reason,
          sig: team + "|" + prev.key + "|" + prev.kind + prev.tm + "|" + next.key + "|" + next.kind + next.tm + "|" + diff + "|" + teamGapThresholdSig() /* 簽名含門檻：改門檻後現有衝突按新門檻重新提示一次 */
        });
      }
    });
    return out;
  }
  function teamGapLoadSeen(){
    try{
      var o = JSON.parse(localStorage.getItem(TEAM_GAP_KEY));
      if(o && Array.isArray(o.sigs)) return o.sigs;
    }catch(e){}
    return null; /* 未建立基準（v2 首次）：現有衝突照彈一次，之後靠簽名去重 */
  }
  function teamGapSaveSeen(sigs, prev){
    var next = sigs.slice(-2000); /* 上限要大過可能衝突數，唔係截走嘅簽名下一輪當未見過重複彈 */
    if(prev && prev.length === next.length && prev.every(function(s, i){ return s === next[i]; })) return;
    try{ localStorage.setItem(TEAM_GAP_KEY, JSON.stringify({sigs: next})); }catch(e){}
  }
  function teamGapLine(c){
    var today = (DB && DB.dates) ? DB.dates[1] : "";
    function fmt(it){
      var dtag = (it.date && today && it.date !== today) ? "（" + md(it.date) + "）" : "";
      return "<b>" + esc(opId(it.f)) + "</b> " + (it.typ === "arrival" ? "🛬" : "🛫") +
             " <b>" + esc(it.tm) + it.mark + "</b>" + dtag;
    }
    var gap = c.diff < 0 ? ("到港早" + (-c.diff) + "分鐘") : ("相差" + c.diff + "分鐘");
    return "<div>" + esc(c.team) + "：" + fmt(c.prev) + " → " + fmt(c.next) +
           "，" + gap + "</div>";
  }
  /* forceTeams（可選）：保存組數嗰陣傳入涉及組別，嗰啲組嘅衝突即彈（唔理去重）；
     冇傳＝數據更新後全檢，淨彈簽名未見過嘅（時間／狀態變咗簽名就變）。
     唔 render、唔郁詳情／編輯狀態，淨係經現有提醒隊列彈 banner。 */
  function checkTeamGaps(forceTeams, undo){
    if(!TEAM_ON) return; /* 淨 T1M，主頁零變動 */
    try{
      if(!DB || !DB.days) return;
      var conflicts = teamGapConflicts();
      var seen = teamGapLoadSeen();
      var toShow = [];
      if(forceTeams && forceTeams.length){
        toShow = conflicts.filter(function(c){ return forceTeams.indexOf(c.team) !== -1; });
        if(seen === null){
          teamGapSaveSeen(conflicts.map(function(c){ return c.sig; }));
        }else{
          var kept = seen.filter(function(s){
            var t = String(s).split("|")[0];
            return forceTeams.indexOf(t) === -1;
          });
          conflicts.forEach(function(c){
            if(forceTeams.indexOf(c.team) !== -1) kept.push(c.sig);
          });
          teamGapSaveSeen(kept, seen);
        }
      }else{
        /* 首次全檢（seen 未建立）：現有衝突照彈一次——組數係用戶自己派嘅，
           唔彈就會好似 A10 CX434／CX994 咁以為提示壞咗；彈完記低簽名去重。 */
        toShow = (seen === null) ? conflicts.slice()
                 : conflicts.filter(function(c){ return seen.indexOf(c.sig) === -1; });
        teamGapSaveSeen(conflicts.map(function(c){ return c.sig; }), seen);
      }
      if(toShow.length && typeof queueAlert === "function"){
        queueAlert("⚠️ 組數時間提示", toShow.map(teamGapLine).join(""), (forceTeams && undo) ? undo : null);
        if(typeof flushAlerts === "function") flushAlerts();
      }
    }catch(e){ try{ console.error("checkTeamGaps failed", e); }catch(_){} /* 唔再全靜默：上次未定義變數就係咁令全部提示無聲失效 */ }
  }
  /* 取消撤銷組數後：現有衝突當基準，唔即刻再彈返出嚟 */
  function teamGapResetBaseline(){
    try{ teamGapSaveSeen(teamGapConflicts().map(function(c){ return c.sig; })); }catch(e){}
  }
  /* 已讀確認（T1M 專用，2026-12-08，跟後備站；主頁唔用呢幾個函數，主頁紅色邏輯照舊 inline）。
     到港時間紅 2026-12-28 加（淨 T1M）：延誤 >= BS.anomalyArrMin（預設 120）先紅。 */
  function ackKey(typ, f){
    /* Batch2 E：ack 後備 key 帶 sdate（原定日期），唔再跨日壓紅；冇 _sdate 跌返頁面日期 */
    try{
      var d = (f && f._sdate) || (DB && DB.dates && DB.dates[dateIdx]) || "";
      return d ? ("ack|" + d + "|" + typ + "|" + opId(f)) : "";
    }catch(e){ return ""; }
  }
  function ackEntry(typ, f){
    try{
      var w = WATCH[watchKey(typ, f)];
      var a = WATCH[ackKey(typ, f)];
      if(!w && !a) return null;
      return { ackStand: (w && w.ackStand) || (a && a.ackStand), ackEst: (w && w.ackEst) || (a && a.ackEst) };
    }catch(e){ return null; }
  }
  function isAtGateArr(f){
    if(!(f.ata && f.ata !== "—")) return false;
    return !/^landed/i.test(f.status_raw || "");
  }
  function changeRed(typ, f){
    var w = ackEntry(typ, f);
    var ms = manualStand(typ, f);
    var bay = !ms && f.stand_old && f.stand_old !== f.stand && isRealBay(f.stand)
      && f.stand !== (w && w.ackStand)
      && !(typ === "arrival" && isAtGateArr(f));
    var time = false;
    if(typ === "arrival" && typeof T1M_LOCAL_WATCH !== "undefined" && T1M_LOCAL_WATCH
        && !f.cancelled && !(f.ata && f.ata !== "—") && f.est && f.est !== "—" && f.eta && f.eta !== "—"){
      /* 到港延誤紅（淨 T1M，2026-12-28）：延誤 >= anomalyArrMin（管理設定，預設 120）；
         跨午夜用 est_date 同原定日期（_sdate）計，冇日期先 ±720 兜圈；
         已知後再變少於 ackReredMin（15）唔重新紅，同離港一致。 */
      var emA = toMin(f.est), smA = toMin(f.eta);
      if(emA !== 99999 && smA !== 99999){
        var delayA = emA - smA;
        var etaDA = f._sdate, estDA = f.est_date || etaDA;
        if(etaDA && estDA && etaDA !== estDA){
          var dayDiffA = Math.round((new Date(estDA+"T00:00:00") - new Date(etaDA+"T00:00:00")) / 86400000);
          if(!isNaN(dayDiffA)) delayA += dayDiffA * 1440;
        }else if(!etaDA){
          if(delayA > 720) delayA -= 1440; else if(delayA < -720) delayA += 1440;
        }
        var ackDiffA = (w && w.ackEst) ? Math.abs(emA - toMin(w.ackEst)) : 999;
        if(ackDiffA > 720) ackDiffA = 1440 - ackDiffA;
        time = delayA >= BS.anomalyArrMin && ackDiffA >= BS.ackReredMin;
      }
    }
    if(typ === "departure" && !(f.ata && f.ata !== "—")){
      if(typeof T1M_LOCAL_WATCH !== "undefined" && T1M_LOCAL_WATCH){
        /* T1M 跟後備站（2026-12-19）：已讀後時間再變少於 15 分鐘不重新紅 */
        var ackDiff = (w && w.ackEst && f.est) ? Math.abs(toMin(f.est) - toMin(w.ackEst)) : 999;
        if(ackDiff > 720) ackDiff = 1440 - ackDiff;
        time = !!(f.est && f.est !== "—" && f.est !== f.eta && ackDiff >= BS.ackReredMin);
      }else{
        time = !!(f.est && f.est !== "—" && f.est !== f.eta && f.est !== (w && w.ackEst));
      }
    }
    return { time: time, bay: bay };
  }
  function ackChange(typ, f){
    /* 2026-12-13 CX663：bay／時間已讀一齊寫，唔好邊樣有先寫邊樣——
       唔係會出現 bay 唔紅、時間紅嘅半截已讀。嗰刻冇 est 就記原定 eta，
       之後真係改時間先再紅；冇 bay 就記空。後備站同日已修，同步 T1M。 */
    var ackStandV = (f.stand && f.stand !== "—") ? f.stand : "";
    var ackEstV = "";
    if(typ === "departure") ackEstV = (f.est && f.est !== "—") ? f.est : (f.eta || "");
    else ackEstV = ((f.ata && f.ata !== "—") ? f.ata : (f.est && f.est !== "—" ? f.est : "")) || "";
    var k = watchKey(typ, f);
    if(!WATCH[k]) WATCH[k] = {};
    WATCH[k].ackStand = ackStandV;
    WATCH[k].ackEst = ackEstV;
    var ak = ackKey(typ, f);
    if(ak){
      if(!WATCH[ak]) WATCH[ak] = {};
      WATCH[ak].ackStand = ackStandV;
      WATCH[ak].ackEst = ackEstV;
    }
    saveWatch();
  }
  /* 已巡視級別 0/1/2（localStorage，同備註共用 WATCH） */
  function inspLevel(typ, f){ var w = WATCH[watchKey(typ, f)]; return (w && w.insp) || 0; }
  function setInspLevel(typ, f, lvl){
    var k = watchKey(typ, f), w = WATCH[k];
    if(lvl > 0){ if(!w) w = WATCH[k] = {}; w.insp = lvl; }
    else if(w){ delete w.insp; if(!w.note && !w.stand && !(TEAM_ON && w.team) && !w.ackStand && !w.ackEst) delete WATCH[k]; }
    saveWatch();
  }
  /* 泊位區（S/N/W/R/X1-8，數字歸R組；冇泊位返 ""） */
  function standArea(typ, f){
    var s = ((manualStand(typ, f) || f.stand || "").trim().toUpperCase());
    if(!s || s === "—") return "";
    /* T1M 專用（2026-12-04）：遠機位細分組——D3／D2／W1／S1／N1 各自一隻色；L/R 尾唔計 */
    if(window.__T1M_AIRLINES){
      var m = s.replace(/[LR]$/, "").match(/^([A-Z]+)(\d+)$/);
      if(m){
        var n = parseInt(m[2], 10);
        if(m[1] === "D" && n >= 300 && n < 400) return "D3";
        if(m[1] === "D" && n >= 200 && n < 300) return "D2";
        if(m[1] === "W" && n >= 100 && n < 200) return "W1";
        if(m[1] === "S" && n >= 100 && n < 200) return "S1";
        if(m[1] === "N" && n >= 100 && n < 200) return "N1";
      }
    }
    var c = s.charAt(0);
    if(c === "S" || c === "N" || c === "W") return c;
    if(c === "R" || /^\d+$/.test(s)) return "R";
    // X1-X8 貨機區（通宵貨機用）
    if(c === "X"){
      var n = parseInt(s.substring(1), 10);
      if(n >= 1 && n <= 8) return "X";
    }
    return "";
  }
  /* 同區高亮狀態（唔 save，純睇嘢用） */
  var hlArea = null;
  /* 精確 Bay 高亮狀態（2026-11-29：長按航班編號，唔 save，純睇嘢用；同 hlArea 互斥） */
  var hlBay = null;
  var hlTeam = null; /* 長按組數高亮同組（淨 T1M，跟後備站方案二；主頁永遠 null） */

  var HAS_PAX_CODES = ["CX","PX","JX","KE","JL","QR","FJ","BI","LH","LX","DL","UO","AK","FD","Z2","QZ","GK","9G","7C"];
  var HAS_CARGO_CODES = ["CX","LD","3V","C6","D4","MS","CK","AK","Z2","GH"];
  /* 航空公司名單（2026-12-02）：由 KV 攞（用戶自己喺管理頁剔），攞唔到／KV 空就用上面寫死嗰張做後備 */
  var AIRLINES_URL = "https://hkia-cargo-bays.xiaojian-hk.workers.dev/airlines.json";
  function loadAirlineLists(){
    if(T1M_AIRLINES) return; /* T1M 用自己嗰張單（t1m.html 另外攞），唔使攞客／貨嗰兩張 */
    try{
      fetch(AIRLINES_URL, {cache:"no-store"}).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
        if(!d) return;
        var changed = false;
        if(d.pax && Array.isArray(d.pax) && d.pax.length){ HAS_PAX_CODES = d.pax; changed = true; }
        if(d.cargo && Array.isArray(d.cargo) && d.cargo.length){ HAS_CARGO_CODES = d.cargo; changed = true; }
        /* Batch4 第17項：異步攞名單返嚟 render 前再 check guard，打緊備註／開緊詳情唔好重畫抹字 */
        if(changed && typeof DB !== "undefined" && DB && typeof render === "function" && !detailKey && !(typeof noteEditingKey !== "undefined" && noteEditingKey)){ try{ render(); }catch(e){} }
      }).catch(function(){});
    }catch(e){}
  }
  loadAirlineLists();
  /* 統一設定（2026-12-20 管理空間）：管理頁／管理空間改，呢度開頁讀；
     讀唔到用下面舊寫死預設，絕不白屏。 */
  var _rsCacheDisp = {}; try{ _rsCacheDisp = JSON.parse(localStorage.getItem("hkia-rs-display") || "{}"); }catch(e){}
  var BS = { remoteStandMain: _rsCacheDisp.main !== false, remoteStandT1M: _rsCacheDisp.t1m !== false, remindArrMin: 10, remindDepMin: 60, anomalyArrMin: 120, anomalyDepMin: 15, ackReredMin: 15,
    teamGapArrEArrEMin: 35, teamGapArrEArrEMax: 50, teamGapArrEDep: 100, teamGapArrAArrE: 25, teamGapArrADep: 80, teamGapDepArr: -5, teamGapDepDep: 50 }; /* teamGap*：組數提示門檻，管理頁可調（淨 T1M 用） */
  var BOARD_SETTINGS_URL = "https://hkia-cargo-bays.xiaojian-hk.workers.dev/settings.json";
  function loadBoardSettings(){
    try{
      fetch(BOARD_SETTINGS_URL, { cache: "no-store" }).then(function(r){
        if(!r.ok) return null; return r.json();
      }).then(function(st){
        if(!st) return;
        try{ localStorage.setItem("hkia-block-desktop", st.blockDesktop === false ? "0" : "1"); }catch(e){}
        var changed = false;
        var _gapBefore = (typeof teamGapThresholdSig === "function") ? teamGapThresholdSig() : "";
        function num(k, lo, hi){ if(typeof st[k] === "number" && st[k] >= lo && st[k] <= hi && st[k] !== BS[k]){ BS[k] = st[k]; changed = true; } }
        num("remindArrMin", 1, 180); num("remindDepMin", 1, 360);
        num("anomalyArrMin", 5, 720); num("anomalyDepMin", 5, 720); num("ackReredMin", 1, 180);
        num("teamGapArrEArrEMin", 0, 720); num("teamGapArrEArrEMax", 0, 720); num("teamGapArrEDep", 0, 720);
        num("teamGapArrAArrE", 0, 720); num("teamGapArrADep", 0, 720); num("teamGapDepArr", -720, 720); num("teamGapDepDep", 0, 720);
        if(BS.teamGapArrEArrEMax < BS.teamGapArrEArrEMin) BS.teamGapArrEArrEMax = BS.teamGapArrEArrEMin;
        var _rsMain = st.remoteStandMain !== false, _rsT1M = st.remoteStandT1M !== false;
        if(_rsMain !== BS.remoteStandMain || _rsT1M !== BS.remoteStandT1M){
          BS.remoteStandMain = _rsMain; BS.remoteStandT1M = _rsT1M; changed = true;
          try{ localStorage.setItem("hkia-rs-display", JSON.stringify({ main: _rsMain, t1m: _rsT1M })); }catch(e){}
          if(typeof DB !== "undefined" && DB) fetchDataJson().then(function(d){ DB = d; if(typeof render === "function" && !detailKey) render(); }).catch(function(){});
        }
        
        /* 公告橫額（2026-12-20 用戶要求跟雷暴警告 banner 顯示）：同警告一樣紅底、✕ 收起；
           收起記低公告內容，公告改字先再出（跟警告 sig 邏輯）。 */
        try{
          var ann = document.getElementById("announceBar");
          if(ann){
            var txt = (typeof st.announcement === "string") ? st.announcement.trim() : "";
            var scope = (typeof st.announcementScope === "string") ? st.announcementScope : "all";
            var isT1M = (typeof T1M_AIRLINES !== "undefined" && !!T1M_AIRLINES);
            if(scope !== "all" && scope !== (isT1M ? "t1m" : "main")) txt = "";
            var dismissed = "";
            try{ dismissed = localStorage.getItem("hkia-announce-dismissed") || ""; }catch(e){}
            if(txt && dismissed !== txt){
              var atx = document.getElementById("announceText");
              if(atx) atx.textContent = "📢 " + txt; else ann.textContent = "📢 " + txt;
              ann._annSig = txt;
              ann.style.display = "flex";
            }else{
              ann.style.display = "none";
            }
            var ax = document.getElementById("announceX");
            if(ax && !ax._bound){
              ax._bound = true;
              ax.addEventListener("click", function(){
                ann.style.display = "none";
                if(typeof setBarH === "function") setBarH();
                if(ann._annSig){ try{ localStorage.setItem("hkia-announce-dismissed", ann._annSig); }catch(e){} }
              });
            }
            if(typeof setBarH === "function") setBarH();
          }
        }catch(e){}
        /* 預設顯示：淨係用戶未撳過篩選、且唔係 T1M 先套用 */
        try{
          if(!window.__filterTouched && !(typeof T1M_AIRLINES !== "undefined" && T1M_AIRLINES)){
            if(st.defaultCargo === true){ hideCargo = false; hidePax = true; changed = true;
              var seg = document.getElementById("modeSeg");
              if(seg){ var bs2 = seg.querySelectorAll("button"); for(var i=0;i<bs2.length;i++) bs2[i].classList.toggle("on", bs2[i].getAttribute("data-mode") === "cargo"); }
            }
            if(typeof st.defaultWeHandle === "boolean" && st.defaultWeHandle !== onlyHas){ onlyHas = st.defaultWeHandle; changed = true;
              var sh = document.getElementById("showHas"); if(sh) sh.checked = onlyHas; }
            if(typeof st.defaultOther === "boolean" && st.defaultOther !== hideCX){ hideCX = st.defaultOther; changed = true;
              var hc = document.getElementById("hideCX"); if(hc) hc.checked = hideCX; }
          }
        }catch(e){}
        if(changed && typeof DB !== "undefined" && DB){ try{ if(typeof renderIfIdle === "function") renderIfIdle(); else if(typeof render === "function" && !detailKey) render(); }catch(e){} }
        try{ if(TEAM_ON && _gapBefore && typeof teamGapThresholdSig === "function" && teamGapThresholdSig() !== _gapBefore && typeof DB !== "undefined" && DB && typeof checkTeamGaps === "function") checkTeamGaps(); }catch(e){}
      }).catch(function(){});
    }catch(e){}
  }
  try{
    document.addEventListener("click", function(e){
      if(e.target && e.target.closest && e.target.closest("#modeSeg,#showHas,#hideCX")) window.__filterTouched = true;
    }, true);
  }catch(e){}
  loadBoardSettings();
  /* 切回前景重讀設定（淨 T1M，2026-12-23 跟後備站）：改完組數門檻切返嚟即生效；10 秒節流，失敗唔計 */
  if(TEAM_ON){
    var _bsLastLoad = 0, _bsOrig = loadBoardSettings;
    loadBoardSettings = function(){ var n = Date.now(); if(n - _bsLastLoad < 10000) return; _bsLastLoad = n; _bsOrig(); };
    document.addEventListener("visibilitychange", function(){ if(!document.hidden) loadBoardSettings(); });
    window.addEventListener("focus", loadBoardSettings);
    window.addEventListener("pageshow", loadBoardSettings);
  }

  var LCC_HIDE = ["UO","Z2","QZ","AK","FD"];
  function isHasFlight(f){
    var code = opId(f).replace(/\s/g,"").substring(0,2).toUpperCase();
    if(T1M_AIRLINES) return T1M_AIRLINES.indexOf(code) !== -1; /* T1M：唔行 LCC_HIDE，直接用名單 */
    if(!f.cargo && LCC_HIDE.indexOf(code) !== -1) return false;
    return (f.cargo ? HAS_CARGO_CODES : HAS_PAX_CODES).indexOf(code) !== -1;
  }
  function isCX(f){
    return opId(f).replace(/\s/g,"").substring(0,2).toUpperCase() === "CX";
  }

  function $(id){ return document.getElementById(id); }
  function esc(s){
    return String(s==null?"":s).replace(/[&<>"']/g, function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function norm(s){ return (s||"").replace(/\s+/g,"").toUpperCase(); }
  function md(iso){ var p = String(iso).split("-"); return (+p[1]) + "/" + (+p[2]); }
  function opId(f){ return (f.flight_id || "").split(/\s*\/\s*/)[0].replace(/\s/g,""); }
  function apCode(typ, f){
    /* 到港取最後一個航點，離港取第一個航點 */
    var parts = (f.via || "").split(/\s*\/\s*/).map(function(s){ return s.trim(); }).filter(Boolean);
    if(!parts.length) return "—";
    return typ === "arrival" ? parts[parts.length-1] : parts[0];
  }
  function eff(f){
    if(f.ata && f.ata !== "—") return f.ata;
    if(f.est && f.est !== "—") return f.est;
    return f.eta || "—";
  }
  /* 到港時間顯示：已降落＋A、預計＋E、只有STA淺灰＋S（排序照用 eff） */
  function arrTimeHtml(f){
    var noAta = !(f.ata && f.ata !== "—");
    var estShown = f.est && f.est !== "—";  /* 有est就出E，唔理同eta同唔同 */
    if(!noAta){
      /* L=落地（Landed），A=到閘口（At gate） */
      var landed = /^landed/i.test(f.status_raw || "");
      var mk = landed ? "L" : "A";
      return esc(f.ata)+"<span class='tmark'>"+mk+"</span>";
    }
    if(estShown){
      /* T1M 到港延誤 >=120 時間紅（2026-12-28）；主頁 T1M_LOCAL_WATCH false，零變動 */
      if(typeof T1M_LOCAL_WATCH !== "undefined" && T1M_LOCAL_WATCH && changeRed("arrival", f).time)
        return "<span class='tchg'>"+esc(f.est)+"</span><span class='tmark tchg'>E</span>";
      return esc(f.est)+"<span class='tmark'>E</span>";
    }
    return "<span class='tsta'>"+esc(f.eta || "—")+"<span class='tmark'>S</span></span>";
  }
  /* 離港時間顯示：已起飛正常顯示＋A、有變（預計同原定唔同）就紅色，否則原色。
     T1M 用 changeRed（識 ack，已讀會清紅）；主頁照舊 inline 邏輯，零變動。 */
  function depTimeHtml(f){
    var t = eff(f);
    var flown = f.ata && f.ata !== "—";
    if(flown) return esc(t)+"<span class='tmark'>A</span>";
    var changed;
    if(T1M_AIRLINES){ changed = changeRed("departure", f).time; }
    else { changed = f.est && f.est !== "—" && f.est !== f.eta; }
    if(changed) return "<span class='tchg'>"+esc(t)+"</span><span class='tmark tchg'>E</span>";
    return esc(t)+"<span class='tmark'>E</span>";
  }
  /* 2027-01-01 用戶報（後備站同日已修）：切回前景嗰刻畫面仲係幾小時前舊數據，
     過舊警告出咗，新數據一拉到即刻收返，一閃而過睇唔清出咩事。改做：警告轉新鮮
     嗰陣唔即刻消失，轉成「剛才顯示的是舊數據，現已更新至 HH:MM」留夠時間睇
     （由警告出現起最少 12 秒、恢復訊息最少 8 秒），點按可即時收起；
     真係停更（>60 分鐘）照舊長駐。 */
  var _staleShownAt = 0, _staleAgeH = 0, _staleRecovered = false, _staleHideTimer = null;
  function _hideStaleWarn(el){
    if(_staleHideTimer){ clearTimeout(_staleHideTimer); _staleHideTimer = null; }
    _staleShownAt = 0; _staleRecovered = false;
    el.onclick = null; el.style.cursor = "";
    if(!el.hidden){ el.hidden = true; setBarH(); }
  }
  function checkStale(genAt){
    var el = $("staleWarn"); if(!el) return;
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(genAt || "");
    var hts = $("headTs");
    if(!m){ if(!_staleRecovered) _hideStaleWarn(el); if(hts) hts.classList.remove("stale"); return; }
    var gen = new Date(Date.UTC(+m[1], +m[2]-1, +m[3], +m[4]-8, +m[5])); /* generated_at 係 HKT */
    var ageMin = (Date.now() - gen.getTime()) / 60000;
    /* 2026-12-07：數據更新時間過舊（≥12 分鐘）紅色閃爍（淨 T1M，主頁唔郁） */
    if(hts){ if(T1M_AIRLINES && ageMin >= 12){ hts.classList.add("stale"); } else { hts.classList.remove("stale"); } }
    if(ageMin > 60){
      if(_staleHideTimer){ clearTimeout(_staleHideTimer); _staleHideTimer = null; }
      _staleRecovered = false;
      el.onclick = null; el.style.cursor = "";
      var h = Math.floor(ageMin / 60);
      _staleAgeH = h;
      el.innerHTML = "⚠️ 數據已超過 <b>約 " + h + " 小時</b> 未更新，自動更新可能已停止";
      if(el.hidden){ el.hidden = false; _staleShownAt = Date.now(); setBarH(); }
      else if(!_staleShownAt) _staleShownAt = Date.now();
    } else if(!el.hidden && !_staleRecovered){
      /* 由過舊轉返新鮮：唔即刻收，講明剛才係舊數據、而家更新到幾點，留夠時間睇 */
      _staleRecovered = true;
      var shownFor = _staleShownAt ? (Date.now() - _staleShownAt) : 0;
      var holdMs = Math.max(8000, 12000 - shownFor);
      el.innerHTML = "⚠️ 剛才顯示的是約 " + (_staleAgeH || 1) + " 小時前的舊數據，現已更新至 <b>" + m[4] + ":" + m[5] + "</b>（點按收起）";
      el.style.cursor = "pointer";
      el.onclick = function(){ _hideStaleWarn(el); };
      setBarH();
      if(_staleHideTimer) clearTimeout(_staleHideTimer);
      _staleHideTimer = setTimeout(function(){ _hideStaleWarn(el); }, holdMs);
    }
  }
  /* 更新時間短顯示：generated_at 係 "2026-11-19 04:57 HKT"，淨攞 HH:MM */
  function updHM(s){
    if(!s) return "—";
    var m = /(\d{1,2}:\d{2})/.exec(s);
    return m ? m[1] : s;
  }
  /* headTs 顯示：T1M 新 header 細格淨放得低 HH:MM；主頁沿用完整時間串（唔好郁主頁） */
  function headTsText(s){
    if(T1M_AIRLINES) return updHM(s);
    return s || "—";
  }
  function toMin(t){
    var m = /^(\d{1,2}):(\d{2})/.exec(t || "");
    if(!m) return 99999;
    var hh = +m[1], mm = +m[2];
    if(hh > 23 || mm > 59) return 99999;
    return hh*60 + mm;
  }
  function nowHHMM(){
    var d = new Date();
    var hkt = new Date(d.getTime() + (d.getTimezoneOffset() + 480) * 60000);
    return ("0"+hkt.getHours()).slice(-2) + ":" + ("0"+hkt.getMinutes()).slice(-2);
  }

  function setBarH(){
    var b = document.querySelector(".stickybar");
    if(b) document.documentElement.style.setProperty("--barH", b.offsetHeight + "px");
  }

  /* 泊位色 */
  /* L15：真 bay 先算數——"—"／空唔係 bay，唔好紅住個 — */
  function isRealBay(s){ return !!s && s !== "—"; }
  function standColorCls(s){
    s = (s || "").trim();
    /* T1M 專用（2026-12-04）：同 standArea 嘅細分組對應嘅 pill class */
    if(window.__T1M_AIRLINES){
      var m2 = s.toUpperCase().replace(/[LR]$/, "").match(/^([A-Z]+)(\d+)$/);
      if(m2){
        var n2 = parseInt(m2[2], 10);
        if(m2[1] === "D" && n2 >= 300 && n2 < 400) return "stD3";
        if(m2[1] === "D" && n2 >= 200 && n2 < 300) return "stD2";
        if(m2[1] === "W" && n2 >= 100 && n2 < 200) return "stW1";
        if(m2[1] === "S" && n2 >= 100 && n2 < 200) return "stS1";
        if(m2[1] === "N" && n2 >= 100 && n2 < 200) return "stN1";
      }
    }
    var c = s.charAt(0).toUpperCase();
    if(c === "S") return "stS";
    if(c === "N") return "stN";
    if(c === "W") return "stW";
    if(c === "R" || /^\d+$/.test(s)) return "stR";
    if(c === "X"){
      var n = parseInt(s.substring(1), 10);
      if(n >= 1 && n <= 8) return "stX";
    }
    return "";
  }
  function standHtml(typ, f){
    var ms = manualStand(typ, f);
    var shown = ms || f.stand;
    /* L15：stand 係 —／空但 stand_old 存在嗰陣唔紅；L16：高亮 pill 入面唔用紅字（紅落藍／紫底睇唔到）。
       T1M 用 changeRed（識 ack，已讀會清紅）；主頁照舊 inline 邏輯，零變動。 */
    var changed;
    if(T1M_AIRLINES){ changed = changeRed(typ, f).bay; }
    else { changed = !ms && f.stand_old && f.stand_old !== f.stand && isRealBay(f.stand); }
    var c = standColorCls(shown);
    var inner = changed ? "<span class='stchg'>"+esc(shown)+"</span>" : esc(shown);
    /* 長按航班編號高亮相同 Bay（2026-11-29，B 金底）：精確 bay 優先過同區，唔使靠顏色 class。
       T1M 唔做（2026-12-01，跟後備站刪金底高亮；主頁照舊） */
    if(hlBay && !window.__T1M_NO_WATCH && isRealBay(shown) && (shown + "").toUpperCase() === hlBay) return "<span class='sthb'>"+esc(shown)+"</span>";
    if(!c) return inner;
    if(hlArea && standArea(typ, f) === hlArea) return "<span class='sthl "+c+"'>"+esc(shown)+"</span>";
    /* 純數字 bay 用灰色，同 S 時間一樣（2026-12-02）；轉 bay 紅字優先 */
    var isNumBay = /^\d+$/.test((shown || "").trim());
    var numCls = (isNumBay && !changed) ? " stnum" : "";
    return "<span class='st "+c+numCls+"'>"+inner+"</span>";
  }

  function badge(f){
    var h = "";
    if(f.cancelled) h += '<span class="cbadge cancel" aria-label="已取消"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></span>'; /* 2027-01-02 用戶揀A：實心紅方章白✕，同備註章同尺寸；詳情照有「已取消」字 */
    return h;
  }

  /* 自動清理舊備註（淨留 3 日窗口）：刪返早過窗口最早日嘅日期 key，窗口內＋非日期 key 唔郁；
     冇數據嗰陣唔做（防誤刪）；淨係真係刪咗先 save */
  function pruneWatch(){
    if(!DB || !DB.dates || !DB.dates.length) return;
    var earliest = DB.dates[0];
    for(var i=1;i<DB.dates.length;i++){ if(DB.dates[i] < earliest) earliest = DB.dates[i]; }
    var removed = false;
    Object.keys(WATCH).forEach(function(k){
      var m = /^(\d{4}-\d{2}-\d{2})\|/.exec(k);
      /* Batch2 E：ack|<sdate>|... 早過窗口首日一併清走 */
      var mAck = /^ack\|(\d{4}-\d{2}-\d{2})\|/.exec(k);
      if((m && m[1] < earliest) || (mAck && mAck[1] < earliest)){ delete WATCH[k]; removed = true; }
    });
    if(removed) saveWatch();
  }

  /* M16：留返舊 est（跟主站 old_ests 一模一樣）——班機 status 轉做 Gate Closed／Final Call／Boarding 之後，
     機場唔再俾「Est at」，新數據 est 變 —；舊 est 未有實際時間之前仍然有效，留返佢，唔好跌返原定時間唔紅。
     條件（同主站一樣）：新 est 係 —、新 ata 係 —（未飛）、舊 DB 有實 est。飛咗就唔留（ata 一出 est 無用），
     跌出 3 日窗口就自動唔留。舊 DB 入面嘅 est 本身可能已經係留返嚟嘅，所以保留會一路鏈落去。
     喺每個 M12 覆寫點（新數據取代舊 DB 之前）調用，改新數據 in-place。 */
  function mergeOldEst(d){
    if(!DB || !d || !d.days) return;
    /* Batch5：舊 est 只填新數據 est 係 — 嘅位，永遠唔蓋新 est；
       同日同方向同編號有多班（key 撞）嗰陣分唔清邊班打邊班，兩邊都唔套用，
       免得 A 班嘅舊 est 冚咗 B 班；已取消航班唔復活舊 est。 */
    var oldMap = {}, oldSeen = {}, newCount = {};
    var od = DB.days || {};
    Object.keys(od).forEach(function(date){
      ["arrival", "departure"].forEach(function(tk){
        (od[date][tk] || []).forEach(function(f){
          if(f && f.flight_id){
            var k = date + "|" + tk + "|" + f.flight_id;
            if(oldSeen[k]){ delete oldMap[k]; } /* 撞 key：邊班都唔套用 */
            else { oldSeen[k] = 1; if(f.est && f.est !== "—") oldMap[k] = [f.est, f.est_date || ""]; }
          }
        });
      });
    });
    Object.keys(d.days || {}).forEach(function(date){
      ["arrival", "departure"].forEach(function(tk){
        (d.days[date][tk] || []).forEach(function(f){
          if(f && f.flight_id){
            var k = date + "|" + tk + "|" + f.flight_id;
            newCount[k] = (newCount[k] || 0) + 1;
          }
        });
      });
    });
    Object.keys(d.days || {}).forEach(function(date){
      ["arrival", "departure"].forEach(function(tk){
        (d.days[date][tk] || []).forEach(function(f){
          if(f && f.est === "—" && f.ata === "—" && !f.cancelled && f.flight_id){
            var k = date + "|" + tk + "|" + f.flight_id;
            if(newCount[k] !== 1) return;
            var oe = oldMap[k];
            if(oe){ f.est = oe[0]; f.est_date = oe[1]; }
          }
        });
      });
    });
  }
  function getLists(){
    if(!DB || !DB.dates || !DB.days) return {arr:[], dep:[]};
    pruneWatch(); pruneHidden();
    /* 按實際日期分頁：掃全部日期，取有效日期等於目標日期嘅航班 */
    var target = DB.dates[dateIdx];
    var arr = [], dep = [];
    /* H1：effDate 可以跌出 3 日窗口（例如原定 11-17、實際 11-16 到達；或原定 11-19、預計 11-20），
       未 clamp 嗰陣三個 tab 全部搵唔到。出窗口就當佢留喺原定嗰日（bucket d），淨係影響顯示邊日；
       effDate 本身唔郁，所以排序（skDate 嘅跨日 offset）同 dateTag 唔受影響 */
    var effClamped = function(f, d){
      var ed = effDate(f);
      if(ed && DB.dates.indexOf(ed) === -1) return d;
      return ed || d;
    };
    Object.keys(DB.days).forEach(function(d){
      var day = DB.days[d];
      ((day && day.arrival) || []).forEach(function(f){
        if(effClamped(f, d) === target){ f._sdate = d; arr.push(f); }
      });
      ((day && day.departure) || []).forEach(function(f){
        if(effClamped(f, d) === target){ f._sdate = d; dep.push(f); }
      });
    });
    /* 隱藏咗嘅已取消航班：呢度剔走（主頁＋關注頁一齊生效） */
    arr = arr.filter(function(f){ return !HIDDEN[watchKey('arrival', f)]; }); dep = dep.filter(function(f){ return !HIDDEN[watchKey('departure', f)]; });
    var flt = function(f){
      if(T1M_AIRLINES){ /* T1M 專頁：永遠只出名單內客機，唔受篩選掣影響 */
        var tcode = opId(f).replace(/\s/g,"").substring(0,2).toUpperCase();
        if(T1M_AIRLINES.indexOf(tcode) === -1) return false;
        if(f.cargo) return false;
        return true; /* MED-23：名單內客機一定出，切貨機都唔會成頁空白 */
      }
      if(hideCargo && f.cargo) return false;
      if(hidePax && !f.cargo) return false;
      if(hideCX && isCX(f)) return false;
      if(onlyHas && !isHasFlight(f)) return false;
      return true;
    };
    arr = arr.filter(function(f){ return dirMode !== "dep" && flt(f); }); dep = dep.filter(function(f){ return dirMode !== "arr" && flt(f); });
    var nq = norm(query);
    if(nq){
      var mf = function(typ){
        return function(f){
          var w = WATCH[watchKey(typ, f)];
          /* 淨 match 主航班編號，唔 match 聯合航班；v225 加：本地機尾號（淨主頁有數據先中，冇數據一律唔中） */
          return norm(opId(f)).indexOf(nq) !== -1 ||
                 norm(f.via).indexOf(nq) !== -1 ||
                 norm(manualStand(typ, f) || f.stand).indexOf(nq) !== -1 ||
                 norm(w && w.note).indexOf(nq) !== -1 ||
                 (TEAM_ON && norm(w && w.team).indexOf(nq) !== -1) ||
                 (typeof regSearchMatch === "function" && regSearchMatch(typ, f, nq));
        };
      };
      arr = arr.filter(mf('arrival')); dep = dep.filter(mf('departure'));
    }
    return {arr:arr, dep:dep};
  }

  /* 星掣／關注頁共用：呢班機係咪「關注＋有備註」——航班關注、bay 關注、有備註，任一中即係 */
  function isStarFlight(typ, f){
    var fid = "";
    try{ fid = opId(f).toUpperCase(); }catch(e){}
    /* 1. 航班關注（@ 或 +） */
    try{
      if(typeof flightWatches !== "undefined"){
        var _w1 = flightWatches[fid], _w2 = flightWatches[fid + "|" + typ];
        var _mi = function(w){ return w && (!w.sdate || !f._sdate || w.sdate === f._sdate); };
        if(_mi(_w1) || _mi(_w2)) return true;
      }
    }catch(e){}
    /* 2. Bay 關注：而家個 bay 喺 watch list 入面 */
    try{
      if(typeof watchBays !== "undefined"){
        var bay = ((manualStand(typ, f) || f.stand || "") + "").toUpperCase();
        if(bay && watchBays[bay]) return true;
      }
    }catch(e){}
    /* 3. 有備註 */
    try{ if(hasNote(typ, f)) return true; }catch(e){}
    return false;
  }
  /* 星掣數字章：而家呢日（已過基本篩選）有幾多班關注＋有備註 */
  function starOnlyCount(){
    if(!DB || !DB.dates || !DB.days) return 0;
    var g = getLists(), n = 0, i;
    for(i=0;i<g.arr.length;i++) if(isStarFlight('arrival', g.arr[i])) n++;
    for(i=0;i<g.dep.length;i++) if(isStarFlight('departure', g.dep[i])) n++;
    return n;
  }
  /* 變動掣（T1M，2026-12-08，跟後備站；主頁唔用）：有變動又未完嘅航班先計。到港延誤紅（>=120，2026-12-28）經 changeRed.time 計入。 */
  function isChangedFlight(typ, f){
    if(!f) return false;
    if(f.cancelled) return false;
    if(typ === "arrival" && isAtGateArr(f)) return false;
    if(typ === "departure" && f.ata && f.ata !== "—") return false;
    var cr = changeRed(typ, f);
    if(cr.bay) return true;
    if(cr.time){
      if(typ === "arrival") return true;
      /* 離港：早到唔計，淨係 est 遲過 eta 先算延誤。Batch3 第10項：同詳情頁
         一致用日期計（est_date 空＝同原定同日），唔再 ±720 wrap——延誤超
         12 小時唔會倒轉計成提早而漏出變動篩選；完全冇日期資料先兜圈。 */
      var em = toMin(f.est), sm = toMin(f.eta);
      if(em === 99999 || sm === 99999) return false;
      var diff = em - sm;
      var etaD = f._sdate, estD = f.est_date || etaD;
      if(etaD && estD && etaD !== estD){
        var dayDiff = Math.round((new Date(estD+"T00:00:00") - new Date(etaD+"T00:00:00")) / 86400000);
        if(!isNaN(dayDiff)) diff += dayDiff * 1440;
      }else if(!etaD){
        if(diff > 720) diff -= 1440; else if(diff < -720) diff += 1440;
      }
      if(diff > 0) return true;
    }
    return false;
  }
  function chgOnlyCount(){
    if(!DB || !DB.dates || !DB.days) return 0;
    var g = getLists(), n = 0, i;
    for(i=0;i<g.arr.length;i++) if(isChangedFlight('arrival', g.arr[i])) n++;
    for(i=0;i<g.dep.length;i++) if(isChangedFlight('departure', g.dep[i])) n++;
    return n;
  }

  function merged(){
    if(!DB || !DB.dates || !DB.days) return [];
    var g = getLists();
    var items = [];
    var fdate = DB.dates[dateIdx];
    g.arr.forEach(function(f){ items.push({sk:skDate(f, fdate, false), typ:'arrival', f:f}); });
    g.dep.forEach(function(f){ items.push({sk:skDate(f, fdate, true), typ:'departure', f:f}); });
    items.sort(function(a,b){ return a.sk-b.sk; });
    /* 星掣：淨顯示關注航班／關注 bay／有備註嘅航班 */
    if(starOnly){
      items = items.filter(function(it){ return isStarFlight(it.typ, it.f); });
    }
    /* 變動掣（T1M，2026-12-08，跟後備站）：淨顯示有變動又未完嘅航班；主頁冇呢個掣，唔會入呢度 */
    if(chgOnly && T1M_AIRLINES){
      items = items.filter(function(it){ return isChangedFlight(it.typ, it.f); });
    }
    return items;
  }
  /* 排序鍵（認日期）：實際／預計時間若同航班日期唔同，加減 1440；離港客機減 50 分鐘，離港貨機減 65 分鐘 */
  function skDate(f, fdate, isDep){
    var t = eff(f);
    var m = toMin(t);
    var ad = effDate(f);
    if(ad && fdate && ad !== fdate){
      var diff = Math.round((new Date(ad+"T00:00:00") - new Date(fdate+"T00:00:00")) / 86400000);
      if(isNaN(diff)) diff = 0;
      m += diff * 1440;
    }
    if(!isDep) return m;
    return f && f.cargo ? m - 65 : m - 50;
  }
  /* 有效時間嘅日期（ata/est 有 date 就用佢；數據唔產出 atd／eta_date，Batch5 已清走嗰啲分支） */
  function effDate(f){
    var t = eff(f);
    if(t === f.ata && f.ata_date) return f.ata_date;
    if(t === f.est && f.est_date) return f.est_date;
    return null;
  }
  /* 原定同實際唔同日，顯示原定嘅 DD（單行並排） */
  function dateTag(f){
    var sd = f._sdate;  /* getLists 掃嗰陣記低嘅原定日期 */
    var fdate = DB.dates[dateIdx];
    if(!sd || !fdate || sd === fdate) return "";
    var p = sd.split("-");
    if(p.length !== 3) return "";
    return "<span class='ddate'>"+esc(p[2])+"</span>";
  }

  function itemKey(it){ return watchKey(it.typ, it.f); }

  /* 到開配對（2026-11-30，後備站；2026-12-01 同步去 T1M 專頁，主頁唔用）：
     到港 -> 同 bay、之後最近一班離港；離港 -> 同 bay、之前最近一班到港。
     狀態唔篩（A／L／E／S 都計，最主要係之前／之後最近）；取消咗嘅唔配。
     用絕對時間比較，跨午夜照配對（例：7C6013 11-29 23:50 到 R16，7C6014 11-30 00:35 由 R16 走）。 */
  function flightAbsMs(f, dayBucket){
    var d = null;
    try{ d = effDate(f); }catch(e){}
    if(!d) d = f._sdate || dayBucket;
    var t = eff(f);
    if(!d || !t || t === "—") return null;
    var ms = Date.parse(d + "T" + t + ":00+08:00");
    return isNaN(ms) ? null : ms;
  }
  function findPairFlight(typ, f, dayBucket){
    var bay = ((manualStand(typ, f) || f.stand || "") + "").toUpperCase();
    if(!bay || !isRealBay(bay)) return null;
    var t0 = flightAbsMs(f, dayBucket);
    if(t0 === null) return null;
    var otherTyp = typ === "arrival" ? "departure" : "arrival";
    var best = null, bestMs = null, bestDay = null;
    var days = (DB && DB.days) || {};
    Object.keys(days).forEach(function(dd){
      var list = (days[dd] && days[dd][otherTyp]) || [];
      for(var i=0;i<list.length;i++){
        var g = list[i];
        g._sdate = dd; /* Batch4 第18項：manualStand key 用原定日期，唔好跌返 tab 日期攞錯日 */
        var gb = ((manualStand(otherTyp, g) || g.stand || "") + "").toUpperCase();
        if(!gb || gb !== bay) continue;
        /* 取消咗嘅航班唔配（唔係真係飛） */
        if(g.cancelled) continue;
        /* 到港唔使有 ata，A／L／E／S 都計，最主要係之前最近嗰班；
           有效時間由 flightAbsMs 把關（冇時間／冇 bay 嘅自動剔走） */
        var gm = flightAbsMs(g, dd);
        if(gm === null) continue;
        /* 配對時間窗上限 3 小時（2026-12-12 用戶定案，跟後備站同步去 T1M；主頁唔顯示配對行，行為不變）：
           相差超過 3 小時唔配，剛好 3 小時照配。 */
        if(Math.abs(gm - t0) > 3 * 3600000) continue;
        if(typ === "arrival"){
          if(gm >= t0 && (bestMs === null || gm < bestMs)){ best = g; bestMs = gm; bestDay = dd; }
        }else{
          if(gm <= t0 && (bestMs === null || gm > bestMs)){ best = g; bestMs = gm; bestDay = dd; }
        }
      }
    });
    return best ? {f: best, day: bestDay} : null;
  }
  /* 配對航班同原航班唔同日（跨午夜）：顯示配對航班嘅日期 MM/DD */
  function pairDateTag(origF, pairF){
    var d1 = null, d2 = null;
    try{ d1 = effDate(origF) || origF._sdate; }catch(e){}
    try{ d2 = effDate(pairF) || pairF._sdate; }catch(e){}
    if(!d1 || !d2 || d1 === d2) return "";
    var p = d2.split("-");
    if(p.length !== 3) return "";
    return "<span class='pairdate'>"+esc(p[1])+"/"+esc(p[2])+"</span>";
  }

  function detailInner(typ, f){
    var h = "";
    if(f.cancelled) h += "<div class='cancelrow'><span class='cancelstatus'><span class='canceldot'></span>已取消</span><button class='nbtn cancelhide' data-act='hide-flight'>隱藏此航班</button></div>"; /* 2027-01-02 詳情A：狀態同操作分開 */
    var wk = watchKey(typ, f), w = WATCH[wk];
    var note = w ? (w.note || "") : "";
    var fwFid = opId(f).toUpperCase();
    /* Batch2 A：詳情掣「已關注」淨計顯示緊嗰個實例；另一日 watch 唔當呢班已關注 */
    var _fwMi = function(w){ return w && (!w.sdate || !f._sdate || w.sdate === f._sdate); };
    var fwOn = !!(typeof flightWatches !== "undefined" && (_fwMi(flightWatches[fwFid]) || _fwMi(flightWatches[fwFid + "|" + typ])));
    var followBtn = "";
    if(!window.__T1M_NO_WATCH || T1M_LOCAL_WATCH){
      followBtn = "<button class='nbtn' data-act='flight-follow' style='padding:6px " + (T1M_LOCAL_WATCH ? "10px" : "12px") + ";font-size:13px;" + (T1M_LOCAL_WATCH ? "white-space:nowrap;" : "") + (fwOn ? "border-color:var(--accent2);color:var(--accent2);" : "") + "'>" + (fwOn ? "已關注" : "關注") + "</button>";
    }
    /* T1M 有備註詳情檢視都直接出關注掣，唔使入編輯先撳到（2026-12-14 用戶要求） */
    var followBtnSmall = T1M_LOCAL_WATCH
      ? " <button class='nbtn' data-act='flight-follow' style='padding:2px 8px;font-size:12px;" + (fwOn ? "border-color:var(--accent2);color:var(--accent2);" : "") + "'>" + (fwOn ? "已關注" : "關注") + "</button>"
      : "";
    if(noteEditingKey === wk){
      if(f.cargo){
        h += "<div class='notewrap'><span>泊位：</span><input id='standInput' class='noteinput' maxlength='10' style='width:35%;' value='"+esc(manualStand(typ,f)).replace(/"/g,"&quot;")+"' placeholder='手動輸入'>"+
             "<button class='nbtn' data-act='note-save' style='padding:6px 12px;font-size:13px;border-color:var(--accent2);color:var(--accent2);'>保存</button><button class='nbtn' data-act='note-cancel' style='padding:6px 12px;font-size:13px;'>刪除</button>"+followBtn+"</div>";
      }else{
        h += "<div class='notewrap'><span>備註：</span><input id='noteInput' class='noteinput' maxlength='140' style='width:35%;' value='"+esc(note).replace(/"/g,"&quot;")+"'>"+
             "<button class='nbtn' data-act='note-save' style='padding:6px 12px;font-size:13px;border-color:var(--accent2);color:var(--accent2);'>保存</button><button class='nbtn' data-act='note-cancel' style='padding:6px 12px;font-size:13px;'>刪除</button>"+followBtn+"</div>";
        /* 組數行（淨 T1M，跟後備站方案 A：備註、組數兩個輸入框各存各的，
           撳任何地方／滑動一齊自動保存；有組數先出保存＋刪除掣，冇就出提示） */
        if(TEAM_ON){
          h += "<div class='notewrap' style='margin-top:6px;'><span style='white-space:nowrap;flex:0 0 auto;'>組數：</span><input id='teamInput' class='noteinput' maxlength='13' style='flex:0 0 96px;width:96px;text-align:center;' value='"+esc(teamOf(typ,f)).replace(/"/g,"&quot;")+"'>"+(teamOf(typ,f)
             ? "<button class='nbtn' data-act='note-save' style='padding:6px 10px;font-size:13px;white-space:nowrap;border-color:var(--accent2);color:var(--accent2);'>保存</button><button class='nbtn' id='teamClearBtn' data-act='team-clear' style='padding:6px 10px;font-size:13px;white-space:nowrap;'>刪除</button>"
             : "<span id='teamHint' style='color:var(--muted);font-size:11.5px;white-space:nowrap;'>點按選擇或手動輸入</span>")+"</div>"+teamChipsHtml();
        }
      }
    }else if(note){
      h += "<div><span>備註：</span>"+esc(note)+" <button class='nbtn' data-act='note-edit' style='padding:2px 8px;font-size:12px;'>編輯</button>"+followBtnSmall+"</div>";
    }
    /* 變動狀態（2026-12-08，T1M）：時間／bay 行要括號顯示變動鐘點、下面已讀行要判斷，呢度計一次，兩邊共用；主頁唔用（括號用 T1M_AIRLINES 閘住） */
        var cr = changeRed(typ, f);
    var _ackBtn = (T1M_AIRLINES && (cr.time || cr.bay)) ? " <button class='nbtn' data-act='ack-change' style='padding:6px 10px;font-size:13px;white-space:nowrap;border-color:var(--accent2);color:var(--accent2);'>已知</button>" : "";
    var _ackUsed = false;
    /* 已讀後保留變動鐘點（2026-12-13 用戶要求）：撳已讀清紅之後，詳情板括號鐘點照留，
       唔跟紅色一齊消失；之後再變新值，ack 對唔上新值，重新變紅＋鐘點更新。 */
    var _ackW = ackEntry(typ, f) || {};
    var _curT = typ === "departure" ? f.est : ((f.ata && f.ata !== "—") ? f.ata : f.est);
    var _showEstAt = !!(f.est_changed_at && (cr.time || (_ackW.ackEst && _ackW.ackEst === _curT)));
    var _showStandAt = !!(f.stand_changed_at && (cr.bay || (_ackW.ackStand && _ackW.ackStand === f.stand)));
    /* 時間變動（離港）／延誤（到港） */
    if(f.est && f.est !== "—" && f.eta && f.eta !== "—" && f.est !== f.eta){
      var m1 = toMin(f.eta), m2 = toMin(f.est), dd = m2 - m1;
      /* 跨日延誤：用埋日期計（est_date 有就用佢；原定日期用 _sdate）；
         est_date 空 = API 冇寫日期 = 同日（API 只會喺跨日嗰陣寫日期，例如 "Est at 05:00 (29/11/2026)"），
         所以 estD 預設用 etaD，唔兜圈。完全冇日期資料（_sdate 都冇）先用返 ±720 分鐘兜圈。
         舊寫法 est_date 空就兜圈，同日延超過 12 小時會倒轉計成提早
         （DL087：07:40 → 同日 21:30 應為延誤 830 分鐘，舊算法計成提早 610 分鐘；
          CX361：11:30 → 翌日 01:02 應為延誤 812 分鐘，舊算法計成提早 628 分鐘） */
      var etaD = f._sdate, estD = f.est_date || etaD;
      if(etaD && estD && etaD !== estD){
        var dayDiff = Math.round((new Date(estD+"T00:00:00") - new Date(etaD+"T00:00:00")) / 86400000);
        dd += dayDiff * 1440;
      }else if(!etaD){
        // 完全冇日期資料先用 ±720 兜圈
        if(dd > 720) dd -= 1440; else if(dd < -720) dd += 1440;
      }
      if(dd !== 0){
        if(typ === "departure"){
          // 改動歷史鏈：有就顯示成條鏈（07:50 → 08:15 → 08:45），冇就原定 → 而家。
          var th = (f.est_hist && f.est_hist.length >= 2) ? f.est_hist : [f.eta, f.est];
          h += "<div><span>時間變動：</span>"+th.map(function(x){ return esc(x); }).join(" → ")+(T1M_AIRLINES && _showEstAt ? " <span style='color:var(--muted);'>("+esc(f.est_changed_at)+")</span>" : "")+(!(f.stand_old && f.stand_old !== f.stand && isRealBay(f.stand)) ? _ackBtn : "")+"</div>"; if(!(f.stand_old && f.stand_old !== f.stand && isRealBay(f.stand))) _ackUsed = !!_ackBtn;
        }else{
          // 到港（主頁＋T1M）：淨係延誤分鐘數（2026-12-01 20:50 用戶話時間鏈太長、冇必要；2026-12-01 21:21 bay 鏈都刪埋，A 咗之後紀錄留唔住）。
          var _ddTxt = esc(dd > 0 ? "延誤 "+dd+" 分鐘" : "提早 "+(-dd)+" 分鐘");
          if(T1M_AIRLINES && cr.time) _ddTxt = "<span class='tchg'>"+_ddTxt+"</span>";
          h += "<div><span>時間：</span>"+_ddTxt+(T1M_AIRLINES && _showEstAt ? " <span style='color:var(--muted);'>("+esc(f.est_changed_at)+")</span>" : "")+(!(f.stand_old && f.stand_old !== f.stand && isRealBay(f.stand)) ? _ackBtn : "")+"</div>"; if(!(f.stand_old && f.stand_old !== f.stand && isRealBay(f.stand))) _ackUsed = !!_ackBtn;
        }
      }
    }
    if(typ === "arrival"){
      if(f.baggage && f.baggage !== "—") h += "<div><span>行李帶：</span>"+esc(f.baggage)+"</div>";
    }else{
      if(f.hall && f.hall !== "—") h += "<div><span>大堂：</span>"+esc(f.hall)+"</div>";
    }
    /* L15：stand 係 —／空嗰陣唔好話「泊位變動：S35 → —」（bay 唔見咗，唔係轉咗） */
    if(f.stand_old && f.stand_old !== f.stand && isRealBay(f.stand)){
      // 改動歷史鏈：離港顯示成條鏈（W40 → S23 → S11）；到港淨舊 → 新（2026-11-29 決定；2026-12-01 曾經試過到港都加鏈，但 A 咗之後紀錄會消失，用戶 2026-12-01 21:21 叫刪返）。
      var bh = (typ === "departure" && f.stand_hist && f.stand_hist.length >= 2) ? f.stand_hist : [f.stand_old, f.stand];
      /* T1M bay 鏈每段被取代時間（2026-12-24，後備站+T1M，主頁零變動）：
         stand_hist_at 與 stand_hist 對齊（同長或少一格），舊記錄留空唔估算。 */
      var _bhHtml = null;
      if(T1M_AIRLINES && typ === "departure" && Array.isArray(f.stand_hist_at) && f.stand_hist_at.length){
        var _at = f.stand_hist_at;
        _bhHtml = bh.map(function(x, i){
          var t = (_at.length === bh.length) ? _at[i] : _at[i]; /* at[i]＝hist[i] 被取代時間，現行段留空 */
          return esc(x) + (t ? " <span style='color:var(--muted);'>("+esc(t)+")</span>" : "");
        }).join(" → ");
      }
      h += "<div><span>"+(typ==="arrival"?"泊位變動：":"閘口變動：")+"</span>"+(_bhHtml || bh.map(function(x){ return esc(x); }).join(" → "))+(!_bhHtml && T1M_AIRLINES && _showStandAt ? " <span style='color:var(--muted);'>("+esc(f.stand_changed_at)+")</span>" : "")+_ackBtn+"</div>"; _ackUsed = !!_ackBtn;
    }
    /* L16：手動泊位遮住真 bay 變動嗰陣，詳情行講明真 bay 已經變咗，唔好靜默遮住 */
    var msD = manualStand(typ, f);
    if(msD && f.stand_old && f.stand_old !== f.stand && isRealBay(f.stand)){
      var bh2 = (typ === "departure" && f.stand_hist && f.stand_hist.length >= 2) ? f.stand_hist : [f.stand_old, f.stand];
      h += "<div><span>手動泊位：</span>"+esc(msD)+"（真實泊位已變動："+bh2.map(function(x){ return esc(x); }).join(" → ")+"）</div>";
    }
    /* 到開配對連結（2026-12-01，T1M 專頁）：備註頁顯示配對航班，撳一下跳去嗰班機；冇配對唔顯示。
       主頁唔顯示（跟後備站同步去 T1M 嘅安排，主頁要另外開口先加）。
       配對一定係同一個 bay（findPairFlight 用同 bay 配），所以唔顯示 bay——航班編號＋時間就夠（2026-12-08 用戶話 W65 嗰個顯示多餘）。 */
    if(window.__T1M_NO_WATCH){
      try{
        var pr0 = findPairFlight(typ, f);
        if(pr0){
          var pTyp0 = typ === "arrival" ? "departure" : "arrival";
          var pTime0 = pTyp0 === "arrival" ? arrTimeHtml(pr0.f) : depTimeHtml(pr0.f);
          var pDate0 = pairDateTag(f, pr0.f);
          h += "<div><span>到開配對：</span><a class='pairlink' data-act='pair-jump'>"+esc(opId(pr0.f))+" · "+pTime0+(pDate0 ? " · "+pDate0 : "")+" ›</a></div>";
        }
      }catch(e){}
    }
    // FR24 用嘅 flight id：去空格＋去數字前導零（CX091→cx91）
    var frId = opId(f).toLowerCase().replace(/^([a-z]+)0+(\d)/, "$1$2");
    // 到港先有飛行時間（avg_dur 如 "3h30m" → "~03:30"；2026-12-01 改短做 "FLT ~"——三個掣加埋闊過面板，移位解決唔到，改短先顯示到）
    var fltHtml = "";
    if(typ === "arrival" && f.avg_dur){
      var dm = /(\d+)h(\d+)m/.exec(f.avg_dur) || /(\d+)h/.exec(f.avg_dur);
      if(dm){
        var hh = dm[1].padStart(2, "0");
        var mm = dm[2] ? dm[2].padStart(2, "0") : "00";
        fltHtml = " <span class='nbtn' style='cursor:default;'>FLT ~"+hh+":"+mm+"</span>";
      }
    }
    /* 已讀確認＋變動鐘點（T1M 專用，2026-12-08，跟後備站；主頁唔出呢行）。
       有未確認變動（紅）嗰陣先出，撳一下清走呢班機嘅紅，詳情板唔閂。
       變動鐘點（括號版）：鐘點跟返各自嗰行（時間行／閘口行後面括號），呢度淨低已讀連結，獨立一行右對齊。 */
    if(_ackBtn && !_ackUsed){
      h += "<div style='margin-top:6px;'>"+_ackBtn.trim()+"</div>";
    }
    h += "<div style='margin-top:6px;white-space:nowrap;'><button class='nbtn' data-act='copy-flight'>📋 複製航班資料</button> "+
         "<a class='nbtn' style='text-decoration:none;display:inline-block;font-family:inherit;line-height:normal;vertical-align:baseline;' href='https://www.flightradar24.com/data/flights/"+esc(frId)+"' rel='noopener'>✈️ Flightradar24</a>"+fltHtml;
    h += "</div>";
    return h;
  }


  function copyFlight(typ, f){
    var w = WATCH[watchKey(typ, f)];
    var note = w ? (w.note || "") : "";
    var bay = manualStand(typ, f) || f.stand || "—";
    /* 日期：DD/MM/YYYY，用航班實際日期（effDate：ata_date／est_date），
       冇就用原定日期 _sdate，最後先跌返而家睇緊嗰日 tab（Batch5：唔好用 tab 日期冒充航班日期） */
    var dstr = effDate(f) || f._sdate || (DB && DB.dates && DB.dates[dateIdx]) || "";
    var dp = dstr.split("-");
    var dateline = dp.length === 3 ? dp[2] + "/" + dp[1] + "/" + dp[0] : dstr;
    /* 時間：有實際時間用 ATA（到港）／ATD（離港，ata 欄離港即實際起飛），
       有 EST 用 ETA（到港）／ETD（離港），得 STA 用 STA/STD */
    var tm, tlabel;
    if(f.ata && f.ata !== "—"){ tm = f.ata; tlabel = typ === "arrival" ? "ATA" : "ATD"; }
    else if(f.est && f.est !== "—"){ tm = f.est; tlabel = typ === "arrival" ? "ETA" : "ETD"; }
    else { tm = f.eta || "—"; tlabel = typ === "arrival" ? "STA" : "STD"; }
    var txt = dateline + "\n" + opId(f) + " (" + bay + " / " + tlabel + " " + tm + ")";
    if(note) txt += "\n" + note;
    var done = function(){ showToast("已複製：" + opId(f)); };
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(done, function(){ fallbackCopy(txt); done(); });
    }else{ fallbackCopy(txt); done(); }
  }
  function fallbackCopy(txt){
    try{
      var ta = document.createElement("textarea");
      ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); document.body.removeChild(ta);
    }catch(e){}
  }
  var toastTimer = null;
  function showToast(msg, big){
    var el = $("toast");
    if(!el){
      el = document.createElement("div");
      el.id = "toast";
      document.body.appendChild(el);
    }
    /* 2026-11-23 統一提示：全部貼住頂部（搜尋欄下面，stickybar 高度＋8px）、國泰綠底白字，不再分大細／上下黑白 */
    el.style.cssText = "position:fixed;left:50%;top:calc(var(--barH,180px) + 8px);transform:translateX(-50%);background:#006b6e;color:#fff;padding:12px 22px;border-radius:10px;font-size:16px;font-weight:700;z-index:9999;white-space:nowrap;box-shadow:0 4px 16px rgba(0,0,0,.25);";
    el.textContent = msg; el.style.display = "block";
    if(toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ el.style.display = "none"; }, big ? 2500 : 1800);
  }

  var noteEditingKey = null, noteFocus = false;