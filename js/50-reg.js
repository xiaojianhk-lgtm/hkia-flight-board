/* HKIA flight board - 50-reg.js (v225) */
/* 機尾號本地層：只存呢部機 localStorage，唔上傳、唔入 repo、唔入 Worker。
   主頁專用：顯示（APT 欄改為兩行細字）＋搜尋（打機尾號搵到班機）＋匯入（搜尋欄暗號 Callsign3577）。
   淨係 hkiaflight.html 載入呢個檔（其他頁冇載入）；匯入入口淨主頁先開。
   呢個檔載入失敗、本地數據損壞，成個板都會跌返去今日嘅樣（顯示航點），唔會死頁。
   呢個檔載入嗰陣唔掂 DOM，淨係定義函數；所有 DOM 操作都等用戶觸發先做。 */
var REG_KEY = "hkia-reg-v1";
/* Batch4 第19項：記憶體 cache——之前 regFor 每行 render／每班搜尋都重新
   JSON.parse 成份 localStorage，匯入機尾號後打字卡頓。而家 parse 一次
   存 cache，匯入／清除嗰陣更新／失效，render 同搜尋路徑都行 cache。 */
var _regCache = null, _regCacheLoaded = false;
function normReg(s){ return String(s == null ? "" : s).replace(/\s+/g, "").toUpperCase(); }
function regLoadData(){
  if(_regCacheLoaded) return _regCache;
  try{
    var d = JSON.parse(localStorage.getItem(REG_KEY) || "null");
    if(!d || typeof d !== "object" || Array.isArray(d)) d = null;
    _regCache = d; _regCacheLoaded = true;
    return d;
  }catch(e){ _regCache = null; _regCacheLoaded = true; return null; }
}
function regFmtDate(dt){
  return dt.getFullYear() + "-" + ("0" + (dt.getMonth() + 1)).slice(-2) + "-" + ("0" + dt.getDate()).slice(-2);
}
/* 對位：用航班自己嘅原定日期（f._sdate，getLists 掃嗰陣記低）＋方向＋航班編號（去空格大寫）；
   冇 _sdate 先跌返而家睇緊嗰日 tab 嘅日期。延誤過午夜顯示去咗下一日 tab，
   key 仍然對返匯入嗰日（原定日期），機尾號唔會消失。
   同一日同編號同方向有多班（極少），就用班機顯示時間最近嗰個。
   時間只認 HH:MM（00–23:00–59），唔啱格式當無效時間；比對嗰陣用班機全部
   已知時間（eta／est／ata／atd）取最近距離，唔淨係靠 eff 一個值。 */
function regToMin(t){
  var m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t || "");
  return m ? (+m[1]) * 60 + (+m[2]) : 99999;
}
function regFor(typ, f){
  try{
    if(typeof DB === "undefined" || !DB || !DB.dates || typeof dateIdx === "undefined" || !DB.dates[dateIdx]) return null;
    if(typeof opId !== "function" || typeof eff !== "function" || typeof toMin !== "function") return null;
    var data = regLoadData(); if(!data) return null;
    var date = (f && f._sdate) || DB.dates[dateIdx];
    var key = date + "|" + typ + "|" + opId(f);
    var arr = data[date] && data[date][key];
    if(!arr || !arr.length) return null;
    if(arr.length === 1) return arr[0];
    var cands = [eff(f), f.eta, f.est, f.ata, f.atd].map(regToMin).filter(function(v){ return v !== 99999; });
    if(!cands.length) return arr[0];
    var best = arr[0], bd = 1e9;
    for(var i = 0; i < arr.length; i++){
      var it = regToMin(arr[i].time), d = 1e9;
      for(var j = 0; j < cands.length; j++){ var dd = Math.abs(it - cands[j]); if(dd < d) d = dd; }
      if(d < bd){ bd = d; best = arr[i]; }
    }
    return best;
  }catch(e){ return null; }
}
/* 搜尋：淨 match 機尾號（唔 match 機型，免得 351 同 CX351 撞）。冇數據／出錯一律唔中。 */
function regSearchMatch(typ, f, nq){
  try{
    var r = regFor(typ, f);
    return !!(r && normReg(r.reg).indexOf(nq) !== -1);
  }catch(e){ return false; }
}
/* APT 欄：主頁＋有本地機尾號先畫兩行細字，其他情況一律畫返航點。 */
function regApcCell(typ, f){
  try{
    if(!/hkiaflight\.html$/.test(location.pathname)) return "<td class='apc'>" + esc(apCode(typ, f)) + "</td>";
    var r = regFor(typ, f);
    if(r) return "<td class='apc regcell'><span class='reg'>" + esc(r.reg) + "</span><span class='typ'>" + esc(r.type) + "</span></td>";
  }catch(e){}
  try{ return "<td class='apc'>" + esc(apCode(typ, f)) + "</td>"; }catch(e2){ return "<td class='apc'>—</td>"; }
}
/* 匯入驗證＋寫入：成個 JSON 驗證通過先寫，任何錯都唔寫入。回傳 {ok, date, count} 或 {ok:false, error}。 */
function regImportJson(text){
  try{
    if(typeof text !== "string" || !text.trim() || text.length > 500000) return {ok: false, error: "內容太長或係空嘅"};
    var j = JSON.parse(text);
    if(!j || typeof j !== "object" || Array.isArray(j)) return {ok: false, error: "需要一個 JSON 物件"};
    if(!/^\d{4}-\d{2}-\d{2}$/.test(j.date || "")) return {ok: false, error: "需要 date: YYYY-MM-DD"};
    if(!Array.isArray(j.flights) || !j.flights.length || j.flights.length > 2000) return {ok: false, error: "flights 唔啱（要 1–2000 班）"};
    var map = {};
    for(var i = 0; i < j.flights.length; i++){
      var fl = j.flights[i];
      if(!fl || typeof fl !== "object") return {ok: false, error: "第 " + (i + 1) + " 班格式唔啱"};
      var fn = normReg(String(fl.f == null ? "" : fl.f).split(" / ")[0]), dir = fl.dir, tm = fl.time, rg = normReg(fl.reg), ty = normReg(fl.type);
      if(!fn || (dir !== "arrival" && dir !== "departure") || !/^\d{1,2}:\d{2}$/.test(tm || "") || !rg || !ty)
        return {ok: false, error: "第 " + (i + 1) + " 班資料唔齊（要 f / dir / time / reg / type）"};
      var k = j.date + "|" + dir + "|" + fn;
      if(!map[k]) map[k] = [];
      map[k].push({time: tm, reg: rg, type: ty});
    }
    var data = {};
    var _old = regLoadData() || {};
    Object.keys(_old).forEach(function(d){ data[d] = _old[d]; });
    data[j.date] = map;
    var cut = new Date(Date.now() + 8 * 3600 * 1000 - 86400000).toISOString().slice(0, 10); /* HKT 昨日，唔用裝置本地午夜 */
    Object.keys(data).forEach(function(d){ if(d < cut) delete data[d]; });
    localStorage.setItem(REG_KEY, JSON.stringify(data));
    _regCache = data; _regCacheLoaded = true; /* 匯入成功先更新 cache，寫入失敗 cache 唔受污染 */
    return {ok: true, date: j.date, count: j.flights.length};
  }catch(e){ return {ok: false, error: "JSON 解唔開"}; }
}
function regClearData(){
  try{ localStorage.removeItem(REG_KEY); _regCache = null; _regCacheLoaded = true; return true; }catch(e){ return false; }
}
function regStoredSummary(){
  try{
    var d = regLoadData(); if(!d) return "未匯入任何機尾號";
    var bad = false, parts = [];
    Object.keys(d).sort().forEach(function(date){
      var day = d[date];
      if(!day || typeof day !== "object" || Array.isArray(day)){ bad = true; return; }
      var n = 0, okDay = true;
      Object.keys(day).forEach(function(k){
        var arr = day[k];
        if(!Array.isArray(arr)){ bad = true; okDay = false; return; }
        n += arr.length;
      });
      if(okDay) parts.push(date + "（" + n + " 班）");
    });
    if(!parts.length) return bad ? "數據損壞" : "未匯入任何機尾號";
    return parts.join("、") + (bad ? "、部分數據損壞" : "");
  }catch(e){ return "未匯入任何機尾號"; }
}
/* 匯入介面：淨主頁先開，其他頁撳暗號只會提示。介面本身唔發任何網絡請求。 */
function regOpenImport(){
  try{
    if(!/hkiaflight\.html$/.test(location.pathname)){
      if(typeof showToast === "function") showToast("機尾號匯入只限主頁");
      return;
    }
    var box = document.getElementById("regImportBox");
    if(box){ box.style.display = ""; var ta0 = document.getElementById("regImportText"); if(ta0) ta0.value = ""; var st = document.getElementById("regImportStatus"); if(st) st.textContent = "而家存咗：" + regStoredSummary(); return; }
    box = document.createElement("div");
    box.id = "regImportBox";
    box.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;";
    box.innerHTML = "<div style='background:var(--card,#fff);color:var(--text,#111);width:100%;max-width:520px;border-radius:12px;padding:16px;box-shadow:0 8px 30px rgba(0,0,0,.3);'>"
      + "<div style='font-weight:700;font-size:16px;margin-bottom:4px;'>機尾號匯入</div>"
      + "<div style='font-size:12px;opacity:.7;line-height:1.6;margin-bottom:10px;'>淨存喺呢部機，唔上傳、其他人睇唔到。貼上 Muse 轉好嘅 JSON（{date, flights[]}），匯入後主頁 APT 欄就會顯示機尾號＋機型。</div>"
      + "<div id='regImportStatus' style='font-size:12px;margin-bottom:8px;'>而家存咗：" + regStoredSummary() + "</div>"
      + "<textarea id='regImportText' rows='8' placeholder='貼上 JSON…' style='width:100%;box-sizing:border-box;font-size:13px;padding:8px;border:1px solid #ccc;border-radius:8px;'></textarea>"
      + "<div id='regImportMsg' style='font-size:12px;min-height:18px;margin:6px 0;color:#b00;'></div>"
      + "<div style='display:flex;gap:8px;'>"
      + "<button id='regImportDo' style='flex:1;padding:10px;border:0;border-radius:8px;background:#006b6e;color:#fff;font-size:15px;'>匯入</button>"
      + "<button id='regImportClear' style='flex:1;padding:10px;border:1px solid #ccc;border-radius:8px;background:transparent;font-size:15px;'>清除全部</button>"
      + "<button id='regImportCancel' style='flex:1;padding:10px;border:1px solid #ccc;border-radius:8px;background:transparent;font-size:15px;'>取消</button>"
      + "</div></div>";
    document.body.appendChild(box);
    document.getElementById("regImportDo").addEventListener("click", function(){
      var msg = document.getElementById("regImportMsg");
      var r = regImportJson(document.getElementById("regImportText").value);
      if(!r.ok){ msg.textContent = "匯入失敗：" + r.error; return; }
      document.getElementById("regImportText").value = "";
      box.style.display = "none";
      try{ if(typeof render === "function") render(); }catch(e){}
      try{ if(typeof showToast === "function") showToast("已匯入 " + r.date + "，共 " + r.count + " 班"); }catch(e){}
    });
    document.getElementById("regImportClear").addEventListener("click", function(){
      if(!window.confirm("清除全部已匯入嘅機尾號？")) return;
      regClearData();
      box.style.display = "none";
      try{ if(typeof render === "function") render(); }catch(e){}
      try{ if(typeof showToast === "function") showToast("已清除機尾號"); }catch(e){}
    });
    document.getElementById("regImportCancel").addEventListener("click", function(){ box.style.display = "none"; });
    box.addEventListener("click", function(ev){ if(ev.target === box) box.style.display = "none"; });
  }catch(e){}
}
