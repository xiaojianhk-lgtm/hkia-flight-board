/* HKIA flight board - 30-watch.js */
  /* ---------- 事件 ---------- */
  var q = $("q");
  /* 搜尋捲走修復（2026-12-24 跟後備站，淨 T1M）：有搜尋字鎖 main 最少一屏高並捲至標題欄下，
     清走還原（星掣／變動模式開緊唔清）。主頁唔行，行為不變。 */
  function searchMainMinH(on){
    if(!T1M_LOCAL_WATCH) return;
    var m = document.querySelector("main");
    if(!m) return;
    if(on) m.style.minHeight = window.innerHeight + "px";
    else if(!starOnly && !chgOnly) m.style.minHeight = "";
  }
  if(q) q.addEventListener("input", function(){
    var v = q.value.trim();
    /* 暗號開機尾號匯入：主頁保留，T1M 唔要（打咩都係正常搜尋）
       （2026-12-02：Cargo3577 跳 nld 已刪除——nld 頁已刪，貨機 Bay 改去後備站 Cargo3577 解鎖） */
    if(!window.__T1M_NO_WATCH){
      /* 暗號開機尾號匯入（v225，本地專用；其他頁會由 regOpenImport 提示只限主頁） */
      if(v === "Callsign3577"){
        q.value = ""; query = "";
        $("qclear").parentElement.classList.remove("hasq");
        try{ if(typeof regOpenImport === "function") regOpenImport(); }catch(e){}
        return;
      }
    }
    /* T1M 唔開搜尋 +/@ 關注（bay 關注同伺服器推送都唔開）；航班關注去詳情撳掣 */
    if(window.__T1M_NO_WATCH && /^([A-Za-z]?\d+|[A-Za-z0-9]{2,}\d+)[@+]$/i.test(v)){
      showToast(T1M_LOCAL_WATCH ? "T1M 請在航班詳情點按「關注」" : "T1M 專頁不設提醒功能");
      q.value = ""; query = "";
      $("qclear").parentElement.classList.remove("hasq");
      expanded = false; searchMainMinH(false); render();
      q.blur();
      return;
    }
    /* BAY@：靜默加入 bay 關注 */
    var mBayAt = /^([A-Za-z]?\d+)@$/.exec(v);
    if(mBayAt){
      /* H8：armWatch 係異步，等佢回傳結果先 toast——DB 未載入／arm 失敗嗰陣唔好假話「已添加」 */
      var bayAt = mBayAt[1].toUpperCase();
      var pBay = armWatch(bayAt, true);
      if(pBay && typeof pBay.then === "function"){
        pBay.then(function(ok){ showToast(ok ? ("已添加 " + bayAt) : ("未能添加 " + bayAt), true); },
                  function(){ showToast("未能添加 " + bayAt, true); });
      }else{
        showToast(pBay ? ("已添加 " + bayAt) : ("未能添加 " + bayAt), true);
      }
      q.value = ""; query = "";
      $("qclear").parentElement.classList.remove("hasq");
      expanded = false; searchMainMinH(false); render();
      q.blur();
      return;
    }
    /* FLIGHT@：靜默加入航班關注 */
    var mFlightAt = /^([A-Za-z0-9]{2,}\d+)@$/i.exec(v);
    if(mFlightAt){
      /* M10＋H7/H8：armFlightWatch 而家係異步（先 fetch 新數據），等結果返嚟先 toast；
         arm 失敗（三日都無呢班機／數據載入唔到）就唔好話「已添加」 */
      var fidAt = mFlightAt[1].toUpperCase();
      var pF = armFlightWatch(fidAt, true);
      if(pF && typeof pF.then === "function"){
        pF.then(function(okF){ showToast(okF ? ("已添加 " + fidAt) : "呢三日無呢班機", true); },
                function(){ showToast("未能添加 " + fidAt, true); });
      }else{
        showToast(pF ? ("已添加 " + fidAt) : "呢三日無呢班機", true);
      }
      q.value = ""; query = "";
      $("qclear").parentElement.classList.remove("hasq");
      expanded = false; searchMainMinH(false); render();
      q.blur();
      return;
    }
    var mBay = /^([A-Za-z]?\d+)\+$/.exec(v);
    if(mBay){
      /* BAY+：淨係 arm 泊位提醒，唔過濾列表；等 armWatch 回傳先 toast「已關注」（之前完全冇提示） */
      var bayPlus = mBay[1].toUpperCase();
      var pBayPlus = armWatch(bayPlus);
      if(pBayPlus && typeof pBayPlus.then === "function"){
        pBayPlus.then(function(ok){ if(ok) showToast("已關注 " + bayPlus, true); });
      }else if(pBayPlus){
        showToast("已關注 " + bayPlus, true);
      }
      q.value = ""; query = "";
      $("qclear").parentElement.classList.remove("hasq");
      expanded = false; searchMainMinH(false); render();
      q.blur();
      return;
    }
    var mBayMinus = /^([A-Za-z]?\d+)\-$/.exec(v);
    if(mBayMinus){
      /* BAY-（2026-11-21）：取消泊位提醒，對稱於 BAY+；未關注就話返俾用戶知 */
      var bayMinus = mBayMinus[1].toUpperCase();
      var wasArmed = false;
      try{ if(typeof disarmWatch === "function") wasArmed = !!disarmWatch(bayMinus); }catch(e){}
      showToast(wasArmed ? ("已取消關注 " + bayMinus) : (bayMinus + " 未關注"), true);
      q.value = ""; query = "";
      $("qclear").parentElement.classList.remove("hasq");
      expanded = false; searchMainMinH(false); render();
      q.blur();
      return;
    }
    var mFlight = /^([A-Za-z0-9]{2,}\d+)\+$/i.exec(v);
    if(mFlight){
      /* FLIGHT+：arm 指定航班泊位提醒，嗰班機一有 Bay 就彈 banner */
      armFlightWatch(mFlight[1].toUpperCase());
      q.value = ""; query = "";
      $("qclear").parentElement.classList.remove("hasq");
      expanded = false; searchMainMinH(false); render();
      q.blur();
      return;
    }
    query = v;
    $("qclear").parentElement.classList.toggle("hasq", !!q.value);
    expanded = false;
    if(T1M_LOCAL_WATCH && v){
      var _hdrEl2 = document.querySelector("header");
      var _hdrVisible2 = window.scrollY < (_hdrEl2 ? _hdrEl2.offsetHeight : 60);
      searchMainMinH(true);
      render();
      window.scrollTo(0, _hdrVisible2 ? 0 : (_hdrEl2 ? _hdrEl2.offsetHeight + 4 : 64)); /* +4 理由見 20-render 日期切換 */
    }else{
      searchMainMinH(false);
      render();
    }
  });
  /* ---------- 泊位到位提醒（隱藏功能：搜尋欄輸入 BAY+） ---------- */
  var watchBays = {};  /* bay -> {seen:{...}}，可同時 watch 多個 */
  /* M11：bay watch seen key 缺失 grace 計數（bay -> {seenKey: 連續缺失轉數}），淨係放喺記憶體，唔寫入 localStorage */
  var bayMiss = {};
  var WB_KEY = "hkia-watchbay-v1";
  function saveBayWatch(){
    try{ localStorage.setItem(WB_KEY, JSON.stringify({bays:watchBays})); }catch(e){ if(typeof saveFailToast === "function") saveFailToast(); }
  }
  function loadWatch(){
    if(window.__T1M_NO_WATCH) return;
    try{
      var wb = JSON.parse(localStorage.getItem(WB_KEY) || "null");
      /* M9：載入值唔係純物件就唔接受，免得損壞數據拖垮成個檢查 */
      if(wb && typeof wb === "object"){
        if(wb.bays && typeof wb.bays === "object" && !Array.isArray(wb.bays)){ watchBays = wb.bays; }
        else if(wb.bay){ watchBays[wb.bay] = {seen:{}}; }  /* 舊單一格式遷移 */
      }
      /* M7：清理過期 bay watch——date 早過數據窗口第一日（DB.dates[0]，即係尋日）；
         DB 未載入嗰陣用 HKT 尋日計，效果一樣。M9：損壞值（唔係物件）一併清走。
         H6：留一日 grace——班機延誤轆去下一日嗰陣，armDate 本身已跌出窗口但班機仲喺窗口內
         （armDate+1），唔好喺 load 嗰陣刪咗佢；checkBayWatch 會喺覆蓋範圍全部跌出先刪。 */
      var cutoff = "";
      if(DB && DB.dates && DB.dates.length){ cutoff = DB.dates[0]; }
      else{
        var _t = new Date(Date.now() + 8*3600*1000);
        _t.setUTCDate(_t.getUTCDate() - 1);
        cutoff = _t.toISOString().slice(0, 10);
      }
      var changed = false;
      Object.keys(watchBays).forEach(function(bay){
        var wbv = watchBays[bay];
        if(!wbv || typeof wbv !== "object"){ delete watchBays[bay]; changed = true; try{ pushWatchRemove("bay", bay); }catch(e){} return; }
        var wd = wbv.date || "";
        var wdNext = wd ? (addDaysStr(wd, 1) || wd) : "";
        if(wd && wdNext < cutoff){ var _sil = !!wbv.silent; delete watchBays[bay]; if(bayMiss[bay]) delete bayMiss[bay]; changed = true; if(!_sil){ try{ pushWatchRemove("bay", bay); }catch(e){} } }
      });
      if(changed) saveBayWatch();
    }catch(e){}
  }
  function watchCount(){ return Object.keys(watchBays).length; }
  /* 關注中卡片（2026-11-22，方案 A；2026-11-30 主頁都見到）：
     有任何關注就喺列表頂顯示卡片；冇關注嗰陣保持乾淨，淨係星掣模式先顯示「暫無關注」＋點關注嘅說明。 */
  function updateWatchCard(){
    var card = $("watchCard");
    if(!card) return;
    var on = (typeof starOnly !== "undefined" && starOnly);
    var bays = [];
    try{ if(typeof watchBays !== "undefined") bays = Object.keys(watchBays); }catch(e){}
    var flights = [];
    try{ if(typeof flightWatches !== "undefined") flights = Object.keys(flightWatches); }catch(e){}
    var hasAny = bays.length || flights.length;
    if(!hasAny && !on){ card.hidden = true; card.innerHTML = ""; return; }
    bays.sort();
    flights.sort(function(a,b){ var fa=(a||"").split("|")[0], fb=(b||"").split("|")[0]; return fa<fb?-1:(fa>fb?1:0); });
    var html = "<div class='wc-title'>關注中</div>";
    if(!hasAny){
      /* T1M 冇 CX479+/W63+ 搜尋關注；詳情關注／加備註自動關注會出現喺星掣列表 */
      var _isT1M = (typeof window !== "undefined" && window.__T1M_NO_WATCH);
      html += "<div class='wc-none'>暫無關注</div><div class='wc-none'>" + (_isT1M ? (T1M_LOCAL_WATCH ? "喺航班詳情撳「關注」，或添加備註，即會顯示於此。" : "點擊航班添加備註，即會顯示於此。") : "在搜尋欄輸入 <b>CX479+</b> 關注航班，<b>W63+</b> 關注泊位。") + "</div>";
    }else{
      if(bays.length){
        html += "<div class='wc-row'><span class='wc-lb'>Bay</span>" + bays.map(function(b){
          return "<span class='wchip'>" + esc(b) + " <button type='button' class='wx' data-disarm-bay='" + esc(b) + "' aria-label='取消關注 " + esc(b) + "'>✕</button></span>";
        }).join("") + "</div>";
      }
      if(flights.length){
        html += "<div class='wc-row'><span class='wc-lb'>航班</span>" + flights.map(function(k){
          var fid = (k || "").split("|")[0];
          return "<span class='wchip'>" + esc(fid) + " <button type='button' class='wx' data-disarm-flight='" + esc(k) + "' aria-label='取消關注 " + esc(fid) + "'>✕</button></span>";
        }).join("") + "</div>";
      }
    }
    card.innerHTML = html;
    card.hidden = false;
  }
  /* bay watch seen key：日期釘死 arm 嗰陣嘅日期，唔跟住而家睇緊邊日郁（舊 watch 冇 .date 就跌返現行 tab 日期） */
  function baySeenKey(it, dateStr){ return (dateStr || "") + "|" + it.typ + "|" + opId(it.f); }
  function bayWatchDate(bay){ return (watchBays[bay] && watchBays[bay].date) || (DB && DB.dates ? DB.dates[dateIdx] : ""); }
  function flightsAt(bay, dateOverride){
    /* 注意：唔用 getLists()，因為嗰個會受搜尋 query／filter 影響；
       watch 要睇原始數據，唔理顯示緊咩 */
    var out = [];
    if(!DB || !DB.dates || !DB.days) return out;
    var target = dateOverride || DB.dates[dateIdx];
    var b = (bay || "").toUpperCase();
    Object.keys(DB.days).forEach(function(d){
      var day = DB.days[d];
      /* Batch5：stand_old 只喺現行 stand 跌咗（—／空）嗰陣先當仲喺舊 bay（最後已知）；
         現行 stand 係另一真 bay 即係已經搬走，唔好再當喺呢個 bay——唔係 arm 後第一次
         見到「stand_old=關注 bay、stand=第二個 bay」嘅班機會誤彈「新入 bay」，
         搬走又搬返入嚟亦會俾舊 seen 壓住唔彈。手動泊位存在嗰陣以手動為準。 */
      var atBay = function(typ, f){
        var ms = manualStand(typ, f);
        var st = (ms || f.stand || "").toUpperCase();
        if(st === b) return true;
        return !ms && (!f.stand || f.stand === "—") && (f.stand_old || "").toUpperCase() === b;
      };
      (day.arrival || []).forEach(function(f){
        if(effClampedDate(f, d) !== target) return;
        f._sdate = d; /* Batch4 第18項：manualStand key 用原定日期（bucket），唔好跌返 tab 日期 */
        /* H6：記低每班機嘅實際日期（date＝effDate＝target）同原定日期（sdate＝bucket），
           checkBayWatch 嘅 seen key 要跟實際日期走，唔係跟 armDate */
        if(atBay("arrival", f)) out.push({typ:"arrival", f:f, date:target, sdate:d});
      });
      (day.departure || []).forEach(function(f){
        if(effClampedDate(f, d) !== target) return;
        f._sdate = d; /* Batch4 第18項：同上 */
        if(atBay("departure", f)) out.push({typ:"departure", f:f, date:target, sdate:d});
      });
    });
    return out;
  }
  /* H6：日期加減（ISO 日期字串，唔合格式回傳 ""） */
  function addDaysStr(dateStr, n){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || "");
    if(!m) return "";
    var t = Date.UTC(+m[1], +m[2]-1, +m[3]) + n * 86400000;
    return new Date(t).toISOString().slice(0, 10);
  }
  /* H6：bay watch 檢查／快照範圍——armDate 前後一日，夾返 3 日數據窗口。
     armDate 唔知（舊 watch 冇 .date）就成個窗口都掃。 */
  function bayWatchDates(armDate){
    if(!DB || !DB.dates || !DB.dates.length) return [];
    if(!armDate) return DB.dates.slice();
    var lo = addDaysStr(armDate, -1), hi = addDaysStr(armDate, 1);
    return DB.dates.filter(function(d){ return d >= lo && d <= hi; });
  }
  /* H6：跨幾日掃 flightsAt（每班機淨喺佢 effDate 嗰日出現一次，各日結果唔會重疊） */
  function flightsAtRange(bay, dates){
    var out = [];
    (dates || []).forEach(function(d){ out = out.concat(flightsAt(bay, d)); });
    return out;
  }
  /* Batch5：arm 拉新數據加 15 秒 timeout——之前 fetch 吊住唔返，關注掣嘅
     followBusy 鎖同搜尋 handler 嘅 toast 都會一齊吊死。逾時當 fetch 失敗，
     跌返用現有 DB arm（下面 catch），promise 一定 settle，鎖一定解得開；
     底層 fetch 之後完成亦冇人寫 DB，唔會倒退數據。 */
  var ARM_FETCH_TIMEOUT_MS = 15000;
  function fetchDataJsonArm(){
    return Promise.race([
      fetchDataJson(),
      new Promise(function(_, reject){
        setTimeout(function(){ reject(new Error("arm fetch timeout")); }, ARM_FETCH_TIMEOUT_MS);
      })
    ]);
  }
  function armWatch(bay, silent){
    if(window.__T1M_NO_WATCH) return Promise.resolve(false);
    /* arm 即刻拉一次新數據 */
    if(typeof fetchDataJson !== "function"){ if(!silent) showToast("數據載入緊，稍後再試"); return Promise.resolve(false); }
    /* H8：回傳 Promise<boolean>——arm 成先 true，失敗就 false；silent 嗰陣入面唔出 toast，
       靠回傳值話畀 handler 知，等佢先至 toast「已添加」／「未能添加」。唔用返回值嘅舊調用（BAY+）唔受影響。 */
    var doArm = function(){
      /* M7：guard dateIdx 越界，攞唔到有效日期就唔 arm */
      var armDate = (DB && DB.dates && dateIdx >= 0 && dateIdx < DB.dates.length) ? DB.dates[dateIdx] : "";
      if(!armDate){ if(!silent) showToast("數據載入緊，稍後再試"); return false; }
      /* 2026-12-13：silent 只准升級唔准降格——手動正式關注（BAY+）一律非靜默，
         之前 @ 靜默關注過都要開通推送；@ 重 arm 唔可以將正式關注降格做靜默，
         唔係之後 disarm 刪唔走伺服器嗰份，留孤兒 watch 繼續推。 */
      var _prevBaySilent = watchBays[bay] ? !!watchBays[bay].silent : null;
      if(!watchBays[bay]) watchBays[bay] = {seen:{}};
      watchBays[bay].seen = {};
      watchBays[bay].silent = !silent ? false : (_prevBaySilent === null ? true : _prevBaySilent);
      watchBays[bay].date = armDate;
      /* H6：快照覆蓋同檢查一樣嘅範圍（armDate ±1 日），唔係淨係 armDate 嗰日——
         跨午夜航班 arm 嗰刻已經喺 bay，但 effDate 係隔籬日，唔 snapshot 就會即刻誤報 */
      flightsAtRange(bay, bayWatchDates(armDate)).forEach(function(it){ watchBays[bay].seen[baySeenKey(it, it.date || armDate)] = 1; });
      saveBayWatch();
      if(!silent) pushWatchAdd("bay", bay);
      return true;
    };
    var p;
    try{
      p = fetchDataJsonArm();
    }catch(e){
      return Promise.resolve(doArm());
    }
    return p
      .then(function(d){
        /* M12：淨係新過現有 DB 嗰陣先覆蓋，舊回應唔好倒退數據 */
        if(d && d.generated_at && d.dates && d.days && (!DB || !DB.generated_at || d.generated_at > DB.generated_at)){
          if(typeof mergeOldEst === "function") mergeOldEst(d); /* M16：新數據覆寫前留返舊 est */
          DB = d;
          var hts = $("headTs"); if(hts) hts.textContent = headTsText(d.generated_at); if(typeof checkStale === "function") checkStale(d.generated_at);
          if(typeof buildDates==="function") buildDates();
          /* Batch4 第17項：異步返嚟 render 前再 check guard，唔好抹走未存備註 */
          if(!detailKey && !(typeof noteEditingKey !== "undefined" && noteEditingKey)) render();
        }
        return doArm();
      })
      .catch(function(){
        /* fetch 失敗：用現有 DB 照 arm（舊行為）；DB 完全冇嗰陣 doArm 會回傳 false */
        return doArm();
      });
  }
  /* BAY-（2026-11-21）：取消泊位提醒。回傳 true＝嗰個 bay 本來有關注（已取消），false＝本來無關注。
     對稱於 BAY+（armWatch），搜尋欄取消 bay 關注嘅方法。 */
  function disarmWatch(bay){
    var was = !!(bay && watchBays[bay]);
    if(bay){ var wasSilent = !!(watchBays[bay] && watchBays[bay].silent); delete watchBays[bay]; if(bayMiss[bay]) delete bayMiss[bay]; if(!wasSilent) pushWatchRemove("bay", bay); }
    else{
      Object.keys(watchBays).forEach(function(b){ if(!(watchBays[b] && watchBays[b].silent)) pushWatchRemove("bay", b); });
      watchBays = {}; bayMiss = {};
    }
    saveBayWatch();
    return was;
  }
  function checkBayWatch(){
    if(window.__T1M_NO_WATCH) return;
    if(!watchCount() || !DB) return;
    var allFresh = [];
    var changed = false;
    Object.keys(watchBays).forEach(function(bay){
      var wbv = watchBays[bay];
      /* M9：損壞值唔係物件就刪，唔好中斷成個檢查 */
      if(!wbv || typeof wbv !== "object"){ delete watchBays[bay]; if(bayMiss[bay]) delete bayMiss[bay]; changed = true; try{ pushWatchRemove("bay", bay); }catch(e){} return; }
      var seen = wbv.seen || (wbv.seen = {});
      var bd = bayWatchDate(bay);
      /* H6：檢查覆蓋 armDate 前後一日（bayWatchDates），唔再釘死單一日。
         M7：成個覆蓋範圍都跌出數據窗口先刪 watch——淨係 armDate 跌出唔刪，
         班機可能延誤轆去下一日，仲喺窗口內。 */
      var covered = bayWatchDates(bd);
      if(bd && DB.dates && DB.dates.length && !covered.length){
        var _silB = !!wbv.silent;
        delete watchBays[bay];
        if(bayMiss[bay]) delete bayMiss[bay];
        changed = true;
        if(!_silB){ try{ pushWatchRemove("bay", bay); }catch(e){} }
        return;
      }
      /* H6：seen key 用每班機自己嘅實際日期（it.date＝effDate），唔係用 armDate——
         同掃描範圍一致，班機轆日之後新 key 先認到，舊 key 就由 M11 正常老化刪走，唔會誤刪 watch */
      var cur = flightsAtRange(bay, covered), curKeys = {}, fresh = [];
      cur.forEach(function(it){
        var k = baySeenKey(it, it.date || bd); curKeys[k] = 1;
        if(!seen[k]) fresh.push({bay:bay, typ:it.typ, f:it.f});
      });
      /* M11：seen key 缺失唔即刻刪，連續 3 轉缺失先刪；重現就清計數 */
      var miss = bayMiss[bay] || (bayMiss[bay] = {});
      Object.keys(seen).forEach(function(k){
        if(curKeys[k]){ if(miss[k]) delete miss[k]; }
        else{
          miss[k] = (miss[k] || 0) + 1;
          if(miss[k] >= 3){ delete seen[k]; delete miss[k]; }
        }
      });
      cur.forEach(function(it){ seen[baySeenKey(it, it.date || bd)] = 1; });
      if(fresh.length) allFresh = allFresh.concat(fresh);
    });
    saveBayWatch();
    if(allFresh.length) bayAlert(allFresh);
  }
  /* 統一提醒隊列：同一輪檢查有多個觸發，一次過顯示，唔互相覆蓋。
     2026-12-13：banner 持久化——未撳「知道了」嘅提醒存 localStorage，
     重開 PWA 再彈，撳咗先清；超過 6 小時自動過期。
     （之前偵測到即記低已見，banner 彈嗰陣用戶唔喺度就永遠唔見，
     收到推送開返 PWA 冇 banner。）T1M 同主頁同 origin，要用獨立 key，唔好撈埋主頁提醒。 */
  var ALERT_KEY = T1M_LOCAL_WATCH ? "hkia-t1m-pending-alerts-v1" : "hkia-pending-alerts-v1";
  var pendingAlerts = [];
  function loadPendingAlerts(){
    try{
      var raw = JSON.parse(localStorage.getItem(ALERT_KEY) || "[]");
      if(!Array.isArray(raw)) return [];
      var cutoff = Date.now() - 6*3600*1000;
      var arr = raw.filter(function(a){
        return a && typeof a.title === "string" && typeof a.html === "string" && typeof a.ts === "number" && a.ts > cutoff;
      });
      if(arr.length !== raw.length) savePendingAlerts(arr);
      return arr;
    }catch(e){ return []; }
  }
  function savePendingAlerts(arr){
    try{
      if(arr.length) localStorage.setItem(ALERT_KEY, JSON.stringify(arr.slice(-8)));
      else localStorage.removeItem(ALERT_KEY);
    }catch(e){}
  }
  /* 通知記錄（2026-12-21）：所有頁內通知經 queueAlert 入隊嗰陣一併記錄，
     存 localStorage 俾鈴鐺清單翻看；組數提示、變動（開關開時改 bay／延誤）、
     關注航班改 bay／時間、到港起飛提醒全部涵蓋。清除只清記錄，
     未確認 banner 照舊。最多留 100 條。 */
  var NOTIF_KEY = "hkia-t1m-notif-history-v1";
  function dedupeNotifHistory(arr){
    var seen = {}, out = [];
    arr.forEach(function(a){
      var k = a.ts + "\n" + a.title + "\n" + a.html;
      if(seen[k]) return;
      seen[k] = 1; out.push(a);
    });
    return out;
  }
  function loadNotifHistory(){
    try{
      var raw = localStorage.getItem(NOTIF_KEY);
      if(raw === null){
        /* 首次：未確認嘅現有提醒先入記錄，唔好一開清單係空 */
        var seed = dedupeNotifHistory(loadPendingAlerts().map(function(a){ return {title:a.title, html:a.html, ts:a.ts}; }));
        if(seed.length) localStorage.setItem(NOTIF_KEY, JSON.stringify(seed));
        return seed;
      }
      var arr = JSON.parse(raw || "[]");
      if(!Array.isArray(arr)) return [];
      arr = dedupeNotifHistory(arr.filter(function(a){ return a && typeof a.title === "string" && typeof a.html === "string" && typeof a.ts === "number"; }));
      return arr;
    }catch(e){ return []; }
  }
  function recordNotif(title, html, ts){
    try{
      var when = ts || Date.now();
      var arr = loadNotifHistory();
      /* 首次種入未確認提醒時，剛入隊嗰條已喺 pending 入面，
         種入後再 push 會重複；同標題＋內容＋時間已存在就唔再寫。 */
      var exists = arr.some(function(a){ return a.title === title && a.html === html && a.ts === when; });
      if(!exists) arr.push({title:title, html:html, ts:when});
      arr = dedupeNotifHistory(arr).sort(function(a, b){ return a.ts - b.ts; });
      localStorage.setItem(NOTIF_KEY, JSON.stringify(arr.slice(-100)));
    }catch(e){}
  }
  function renderNotifHistory(){
    var list = $("nhList"); if(!list) return;
    var arr = loadNotifHistory().slice().sort(function(a, b){ return b.ts - a.ts; }); /* 最新事件在上 */
    if(!arr.length){ list.innerHTML = "<div class='nh-empty'>暫時沒有通知記錄</div>"; return; }
    var today = new Date(); today.setHours(0,0,0,0);
    list.innerHTML = arr.map(function(a){
      var d = new Date(a.ts);
      var hm = ("0"+d.getHours()).slice(-2) + ":" + ("0"+d.getMinutes()).slice(-2);
      if(d < today) hm = (d.getMonth()+1) + "/" + d.getDate() + " " + hm;
      var key = encodeURIComponent(a.ts + "\n" + a.title + "\n" + a.html).replace(/'/g, "%27");
      return "<div class='nh-row'><button class='nh-del' data-nh-del='"+key+"'>刪除</button><div class='nh-item' data-nh-item='"+key+"'><div class='nh-head'><span>"+a.title+"</span><span class='nh-time'>"+hm+"</span></div>"+a.html+"</div></div>";
    }).join("");
  }
  /* 左滑刪除單條（2026-12-24 跟後備站，淨 T1M 鈴鐺）：左滑露出紅色刪除掣，點按只刪嗰條；
     刪除後停留通知記錄頁及原捲動位置（stopPropagation 免誤判面板外關閉）。 */
  function deleteNotifHistory(key){
    var list = $("nhList");
    var scrollTop = list ? list.scrollTop : 0;
    try{
      var arr = loadNotifHistory().filter(function(a){ return (a.ts + "\n" + a.title + "\n" + a.html) !== key; });
      localStorage.setItem(NOTIF_KEY, JSON.stringify(arr));
    }catch(e){}
    renderNotifHistory();
    if(list) list.scrollTop = scrollTop;
    if(typeof showToast === "function") showToast("已刪除該條通知記錄");
  }
  if(T1M_LOCAL_WATCH) (function(){
    var list = $("nhList"); if(!list) return;
    var NH_OPEN_X = -76;
    function showDel(item){
      var row = item.parentElement; if(!row) return;
      if(row._nhHideTimer){ clearTimeout(row._nhHideTimer); row._nhHideTimer = null; }
      row.classList.add("show-del");
    }
    function hideDelLater(item){
      var row = item.parentElement; if(!row) return;
      if(row._nhHideTimer) clearTimeout(row._nhHideTimer);
      row._nhHideTimer = setTimeout(function(){
        row._nhHideTimer = null;
        if(!item.classList.contains("open")) row.classList.remove("show-del");
      }, 240);
    }
    function closeOthers(except){
      list.querySelectorAll(".nh-item.open").forEach(function(el){
        if(el === except) return;
        el.classList.remove("open"); el.classList.add("snap"); el.style.transform = "";
        hideDelLater(el);
      });
    }
    list.addEventListener("click", function(e){
      var btn = e.target && e.target.closest ? e.target.closest("[data-nh-del]") : null;
      if(!btn) return;
      e.stopPropagation();
      deleteNotifHistory(decodeURIComponent(btn.getAttribute("data-nh-del")));
    });
    var swipe = null;
    list.addEventListener("pointerdown", function(e){
      var item = e.target && e.target.closest ? e.target.closest(".nh-item") : null;
      if(!item) return;
      closeOthers(item);
      swipe = {item:item, id:e.pointerId, x0:e.clientX, y0:e.clientY,
               base:item.classList.contains("open") ? NH_OPEN_X : 0, cur:null, horiz:false};
    });
    list.addEventListener("pointermove", function(e){
      if(!swipe || e.pointerId !== swipe.id) return;
      var dx = e.clientX - swipe.x0, dy = e.clientY - swipe.y0;
      if(!swipe.horiz){
        if(Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if(Math.abs(dy) >= Math.abs(dx)){ swipe = null; return; }
        swipe.horiz = true;
        showDel(swipe.item);
        swipe.item.classList.remove("snap");
        try{ swipe.item.setPointerCapture(e.pointerId); }catch(err){}
      }
      swipe.cur = Math.max(NH_OPEN_X, Math.min(0, swipe.base + dx));
      swipe.item.style.transform = "translateX(" + swipe.cur + "px)";
    });
    function endSwipe(e, cancelled){
      if(!swipe || e.pointerId !== swipe.id) return;
      var s = swipe; swipe = null;
      s.item.classList.add("snap");
      if(cancelled){
        s.item.style.transform = s.base ? "translateX(" + s.base + "px)" : "";
        if(!s.base) hideDelLater(s.item);
        return;
      }
      if(!s.horiz){
        if(s.base){ s.item.classList.remove("open"); s.item.style.transform = ""; hideDelLater(s.item); }
        return;
      }
      var open = s.cur < NH_OPEN_X / 2;
      s.item.classList.toggle("open", open);
      s.item.style.transform = open ? "translateX(" + NH_OPEN_X + "px)" : "";
      if(open) showDel(s.item); else hideDelLater(s.item);
    }
    list.addEventListener("pointerup", function(e){ endSwipe(e, false); });
    list.addEventListener("pointercancel", function(e){ endSwipe(e, true); });
  })();
  function closeNotifHistory(){
    var p = $("notifhist"); if(p) p.hidden = true;
    var b = $("bellBtn"); if(b) b.classList.remove("on");
  }
  var bellBtn = T1M_LOCAL_WATCH ? $("bellBtn") : null; /* 鈴鐺淨 T1M，主頁冇此掣 */
  if(bellBtn) bellBtn.addEventListener("click", function(){
    var p = $("notifhist"); if(!p) return;
    if(p.hidden){ renderNotifHistory(); p.hidden = false; bellBtn.classList.add("on"); }
    else closeNotifHistory();
  });
  var nhClose = $("nhClose");
  if(nhClose) nhClose.addEventListener("click", closeNotifHistory);
  var nhClear = $("nhClear");
  if(nhClear) nhClear.addEventListener("click", function(){
    try{ localStorage.setItem(NOTIF_KEY, "[]"); }catch(e){}
    renderNotifHistory();
    if(typeof showToast === "function") showToast("已清除通知記錄");
  });
  document.addEventListener("click", function(e){
    var p = $("notifhist");
    if(!p || p.hidden) return;
    if(e.target && e.target.closest && (e.target.closest("#notifhist") || e.target.closest("#bellBtn"))) return;
    closeNotifHistory();
  });
  /* 鈴鐺記錄時間＝事件本身時間，唔係開頁見到嗰刻（2026-12-23 用戶要求）：
     轉 bay／延誤用變動鐘點，提醒用應彈時間，冇就用數據生成時間。 */
  function hmEventTs(hm, dateStr){
    var m = /^(\d{1,2}):(\d{2})$/.exec(hm || "");
    if(!m) return null;
    var d = dateStr || (DB && DB.dates && DB.dates[1]) || "";
    if(!d) return null;
    var ts = Date.parse(d + "T" + ("0"+m[1]).slice(-2) + ":" + m[2] + ":00+08:00");
    if(isNaN(ts)) return null;
    if(ts > Date.now() + 12*3600*1000) ts -= 24*3600*1000; /* 跨午夜鐘點屬尋日 */
    return ts;
  }
  function dataGenTs(){
    if(DB && DB.generated_at){
      var ts = Date.parse(String(DB.generated_at).replace(" HKT","").replace(" ","T") + ":00+08:00");
      if(!isNaN(ts)) return ts;
    }
    return Date.now();
  }
  function queueAlert(title, html, undo, eventTs){
    if(window.__T1M_NO_WATCH && !T1M_LOCAL_WATCH) return;
    var arr = loadPendingAlerts();
    for(var i = 0; i < arr.length; i++){
      if(arr[i].title === title && arr[i].html === html){
        if(undo && T1M_LOCAL_WATCH){ arr[i].undo = undo; savePendingAlerts(arr); pendingAlerts = arr; }
        return; /* 同一提醒未確認唔重複入隊 */
      }
    }
    var item = {title:title, html:html, ts:Date.now()};
    if(undo && T1M_LOCAL_WATCH) item.undo = undo; /* 組數提示取消＝撤銷今次組數 */
    arr.push(item);
    savePendingAlerts(arr);
    pendingAlerts = arr;
    if(T1M_LOCAL_WATCH) recordNotif(title, html, eventTs || item.ts); /* 鈴鐺記錄淨 T1M，時間用事件時間 */
  }
  function flushAlerts(){
    if(window.__T1M_NO_WATCH && !T1M_LOCAL_WATCH) return;
    var arr = loadPendingAlerts();
    pendingAlerts = arr;
    if(!arr.length) return;
    var html = arr.map(function(a){
      return "<div style='margin-bottom:10px'><div style='font-weight:700;color:var(--accent);margin-bottom:4px'>"+a.title+"</div>"+a.html+"</div>";
    }).join("");
    document.querySelector("#watchalert .wa-title").innerHTML = "🔔 提醒";
    $("waList").innerHTML = html;
    if(T1M_LOCAL_WATCH){
      var isGap = arr.some(function(a){ return a.title.indexOf("組數時間提示") !== -1; });
      var hasUndo = arr.some(function(a){ return a.undo && a.undo.key; });
      var okBtn = $("waOk"), cancelBtn = $("waCancel");
      if(okBtn) okBtn.textContent = isGap ? "確定" : "知道了";
      if(cancelBtn) cancelBtn.hidden = !hasUndo;
    }
    $("watchalert").hidden = false;
  }
  function bayAlert(list){
    /* 按 bay 分組顯示；淨彈 banner，唔響唔震；
       每組按時間排序；淨顯示主要航班編號（唔顯示聯合航班號） */
    var byBay = {};
    list.forEach(function(it){
      (byBay[it.bay] = byBay[it.bay] || []).push(it);
    });
    var bayNames = Object.keys(byBay).sort().join("、");
    var html = Object.keys(byBay).sort().map(function(bay){
      var items = byBay[bay].slice().sort(function(a, b){
        return toMin(eff(a.f)) - toMin(eff(b.f));
      });
      return "<div style='margin-bottom:4px'><b>"+esc(bay)+"</b></div>" + items.map(function(it){
        return "<div><b>"+esc(opId(it.f))+"</b> "+(it.typ === "arrival" ? "到港" : "離港")+" · "+(T1M_LOCAL_WATCH ? "<b>"+esc(eff(it.f))+"</b>" : esc(eff(it.f)))+"</div>";
      }).join("");
    }).join("");
    queueAlert("🅿️ "+esc(bayNames)+(T1M_LOCAL_WATCH ? " 有航班停泊" : " 有航班到位"), html, null, dataGenTs());
  }
  /* T1M 變動頁內通知（2026-12-19 用戶定：只做頁內、唔做推送）：跟後備站同一邏輯，
     範圍淨 T1M 五間客機；開關喺「關於」頁，狀態存本機。主頁 T1M_LOCAL_WATCH 未定義，永遠唔行。 */
  var _t1mSeen = {};
  try{ _t1mSeen = JSON.parse(localStorage.getItem("hkia-t1m-hasseen-v1") || "{}"); }catch(e){}
  function checkT1MChangeAlerts(){
    if(typeof T1M_LOCAL_WATCH === "undefined" || !T1M_LOCAL_WATCH) return;
    var cfg = null;
    try{ cfg = JSON.parse(localStorage.getItem("hkia-t1m-chgalert-v1")); }catch(e){}
    if(!cfg || !cfg.on || !DB || !DB.days) return;
    var now = new Date(), nowMin = now.getHours()*60 + now.getMinutes();
    function recent(hm){ var m=/^(\d{2}):(\d{2})$/.exec(hm||""); if(!m) return false; var d=nowMin-(+m[1]*60+ +m[2]); if(d<-720)d+=1440; return d>=0&&d<=120; } /* 跟後備站：2 小時內變動開頁補入鈴鐺兼彈橫額（2026-12-24） */
    function mins(hm){ var m=/^(\d{1,2}):(\d{2})$/.exec(hm||""); return m?+m[1]*60+ +m[2]:null; }
    var today = DB.dates && DB.dates[1];
    Object.keys(DB.days).filter(function(dk){ return dk>=today; }).forEach(function(dk){
      ["arrival","departure"].forEach(function(typ){
        ((DB.days[dk] && DB.days[dk][typ]) || []).forEach(function(f){
          var fid = String(f.flight_id||"").replace(/\s/g,"").split("/")[0];
          if(f.cargo) return;
          if(T1M_AIRLINES.indexOf(fid.slice(0,2))===-1) return;
          var pre = dk!==today ? "明日 " : "";
          if(cfg.bay!==false && f.stand_old && f.stand && f.stand!=="—" && recent(f.stand_changed_at)){
            var k1 = dk+fid+typ+"bay"+f.stand_changed_at;
            if(!_t1mSeen[k1]){ _t1mSeen[k1]=1; queueAlert("✈️ 航班變動", "<div>"+esc(pre)+"<b>"+esc(fid)+"</b> 泊位更改：<b>"+esc(f.stand_old)+"</b> → <b>"+esc(f.stand)+"</b></div>", null, hmEventTs(f.stand_changed_at, dk) || dataGenTs()); }
          }
          var eta=mins(f.eta), est=mins(f.est);
          if(cfg.delay!==false && eta!==null && est!==null && recent(f.est_changed_at)){
            var delay=est-eta;
            /* 跨午夜／長延誤用日期計，同 changeRed 到港紅一致（2026-12-28）；est_date 空＝同原定日 */
            var _estD=f.est_date||dk;
            if(_estD!==dk){ var _dd=Math.round((new Date(_estD+"T00:00:00")-new Date(dk+"T00:00:00"))/86400000); if(!isNaN(_dd)) delay+=_dd*1440; }
            if(delay>=(typ==="arrival"?BS.anomalyArrMin:BS.anomalyDepMin)){
              var k2 = dk+fid+typ+"delay";
              if(!_t1mSeen[k2] || delay>=_t1mSeen[k2]+15){ _t1mSeen[k2]=delay; queueAlert("✈️ 航班變動", "<div>"+esc(pre)+"<b>"+esc(fid)+"</b> 延誤 "+delay+" 分鐘，預計 <b>"+esc(f.est)+"</b></div>", null, hmEventTs(f.est_changed_at, dk) || dataGenTs()); }
            }
          }
        });
      });
    });
    Object.keys(_t1mSeen).forEach(function(k){ if(k.slice(0,10) < today) delete _t1mSeen[k]; });
    try{ localStorage.setItem("hkia-t1m-hasseen-v1", JSON.stringify(_t1mSeen)); }catch(e){}
  }
  function clearGapAlertsOnly(){
    var arr = loadPendingAlerts();
    var rest = arr.filter(function(a){ return a.title.indexOf("組數時間提示") === -1; });
    if(rest.length === arr.length){ pendingAlerts = []; savePendingAlerts([]); $("watchalert").hidden = true; return; }
    pendingAlerts = rest; savePendingAlerts(rest);
    if(rest.length) flushAlerts(); else $("watchalert").hidden = true;
  }
  var waOk = $("waOk");
  if(waOk) waOk.addEventListener("click", function(){
    if(T1M_LOCAL_WATCH){ clearGapAlertsOnly(); return; } /* 確定淨清組數提示，唔清其他未確認提醒 */
    $("watchalert").hidden = true;
    if(!window.__T1M_NO_WATCH){ pendingAlerts = []; savePendingAlerts([]); }
  });
  var waCancel = T1M_LOCAL_WATCH ? $("waCancel") : null;
  if(waCancel) waCancel.addEventListener("click", function(){
    var arr = loadPendingAlerts(), changed = false;
    arr.forEach(function(a){
      if(!a.undo || !a.undo.key) return;
      var k = a.undo.key;
      var curTeam = (WATCH[k] && WATCH[k].team) || "";
      if(curTeam !== (a.undo.newTeam || "")) return; /* 之後改過就唔覆寫 */
      WATCH[k] = WATCH[k] || {};
      if(a.undo.oldTeam) WATCH[k].team = a.undo.oldTeam; else delete WATCH[k].team;
      if(!WATCH[k].note && !WATCH[k].stand && !WATCH[k].team && !WATCH[k].insp && !WATCH[k].ackStand && !WATCH[k].ackEst) delete WATCH[k];
      changed = true;
    });
    clearGapAlertsOnly();
    if(changed){
      saveWatch();
      if(typeof teamGapResetBaseline === "function") teamGapResetBaseline();
      render();
      if(typeof showToast === "function") showToast("已撤銷今次組數");
    }
  });
  document.addEventListener("click", function(e){
    /* 撳其他地方取消高亮（pill 已刪，data-unwatch／data-gotoflight 冇元素再產生，Batch5 清走） */
    clearFlightHighlight();
  });


  /* Batch2 D：effDate clamp 同顯示層（getLists effClamped）一致——effDate 跌出 3 日窗口
     就當留喺原定嗰日（bucket），板面見到嘅航班 find 系列要搵得返。 */
  function effClampedDate(f, bucket){
    var ed = null;
    try{ ed = effDate(f); }catch(e){}
    if(ed && DB && DB.dates && DB.dates.indexOf(ed) === -1) return bucket;
    return ed || bucket;
  }
  function todayHKTStr(){ return new Date(Date.now() + 8*3600*1000).toISOString().slice(0, 10); }
  /* 完成判斷分方向（同 checkFlightWatch／Worker 一致）：到港 At gate、離港 ata 出現、取消 */
  function isDoneFlight(typ, f){
    if(!f) return false;
    if(f.cancelled) return true;
    return typ === "arrival" ? /^At gate/.test(f.status_raw || "") : !!(f.ata && f.ata !== "—");
  }
  /* Batch2 A：按 sdate（bucket）＋方向釘死實例，唔掃描估邊班 */
  function findFlightInstance(fid, typ, sdate){
    if(!DB || !DB.days || !sdate || !DB.days[sdate]) return null;
    var fidU = (fid || "").toUpperCase();
    var found = null;
    [["arrival", DB.days[sdate].arrival || []], ["departure", DB.days[sdate].departure || []]].forEach(function(pair){
      if(found) return;
      if(typ && pair[0] !== typ) return;
      pair[1].forEach(function(f){
        if(found) return;
        if(opId(f).toUpperCase() === fidU){ f._sdate = sdate; found = {typ:pair[0], f:f, sdate:sdate}; } /* Batch4 第18項：flightBay/manualStand 用原定日期 */
      });
    });
    if(!found) return null;
    return {it: found, date: effClampedDate(found.f, sdate)};
  }
  /* Batch2 A：搜尋 CX123+ 冇指定實例——搵最近實例，但唔准配對過去已飛實例（向前掃）：
     未完成實例入面揀有效時間最接近而家之後嗰班；全部都過咗時間但未完成
     （延誤未更新）就揀最遲嗰班，唔揀已飛嗰班。 */
  function findNearestFlight(fid){
    if(!DB || !DB.days) return null;
    var fidU = (fid || "").toUpperCase();
    var now = Date.now();
    var bestFuture = null, bestPast = null;
    Object.keys(DB.days).forEach(function(d){
      [["arrival", (DB.days[d] || {}).arrival || []], ["departure", (DB.days[d] || {}).departure || []]].forEach(function(pair){
        pair[1].forEach(function(f){
          if(opId(f).toUpperCase() !== fidU) return;
          if(isDoneFlight(pair[0], f)) return;
          var ed = effClampedDate(f, d);
          var ms = Date.parse(ed + "T" + (eff(f) || "00:00") + ":00+08:00");
          if(isNaN(ms)) ms = Date.parse(ed + "T00:00:00+08:00");
          f._sdate = d; /* Batch4 第18項：同上 */
          var cand = {it:{typ:pair[0], f:f, sdate:d}, date:ed, ms:ms};
          if(ms >= now - 30*60000){ if(!bestFuture || ms < bestFuture.ms) bestFuture = cand; }
          else if(!bestPast || ms > bestPast.ms) bestPast = cand;
        });
      });
    });
    return bestFuture || bestPast;
  }

  /* 跳去指定航班＋高亮航班編號（M1：跨日自動切 tab；目標日存在但被篩選遮住就明講原因） */
  function gotoFlight(fid, sdate, typ){
    clearFlightHighlight();
    if(!window.lastItems) return;
    var fidKey = (fid || "").toUpperCase().replace(/\s/g, "");
    /* Batch2 D：以 sdate 為準跳啱 tab——延誤過午夜嗰班 effDate 轆去下一日，
       tab 要跟 effClampedDate（板面顯示嗰日），唔係跟原定日／w.date 猜。
       冇傳 sdate（推送 highlight）就用現有 watch 嘅 sdate／方向。 */
    if(!sdate || !typ){
      try{
        Object.keys(flightWatches).forEach(function(k){
          var p = k.split("|");
          if(p[0] !== fidKey) return;
          if(!sdate && flightWatches[k] && flightWatches[k].sdate) sdate = flightWatches[k].sdate;
          if(!typ && p[1]) typ = p[1];
        });
      }catch(e){}
    }
    var findIdx = function(){
      for(var i=0; i<lastItems.length; i++){
        try{
          if(opId(lastItems[i].f).toUpperCase() !== fidKey) continue;
          if(typ && lastItems[i].typ !== typ) continue;
          if(sdate && lastItems[i].f._sdate && lastItems[i].f._sdate !== sdate) continue;
          return i;
        }catch(e){}
      }
      return -1;
    };
    var goRow = function(idx){
      var row = document.querySelector("tr.rw[data-k='"+idx+"']");
      if(!row){ showToast("搵唔到 " + fid); return; }
      row.scrollIntoView({block:"center", behavior:"smooth"});
      var fidTxt = row.querySelector("td.fid .fidtxt");
      if(fidTxt) fidTxt.classList.add("hl");
    };
    var switchTab = function(di){
      if(di >= 0 && di !== dateIdx){
        dateIdx = di; expanded = false; detailKey = null;
        try{ buildDates(); }catch(e){}
        render();
      }
    };
    var tryHere = function(){
      var idx = findIdx();
      if(idx < 0 && !expanded){ expanded = true; render(); idx = findIdx(); }
      if(idx >= 0){ goRow(idx); return true; }
      return false;
    };
    /* 釘死實例：先跳去佢顯示嗰日 */
    if(sdate && DB && DB.dates){
      var inst = findFlightInstance(fidKey, typ || undefined, sdate);
      if(inst){
        var di = DB.dates.indexOf(inst.date);
        switchTab(di);
        if(tryHere()) return;
        showToast(fid + " 喺" + (DATE_NAMES[dateIdx] || "") + "，但被而家嘅篩選遮住咗");
        return;
      }
    }
    if(tryHere()) return;
    /* 跨日掃：今日→聽日→尋日（向前優先，唔好俾尋日已飛嗰班搶先） */
    var targetIdx = -1;
    if(DB && DB.dates){
      var today = todayHKTStr();
      var order = DB.dates.map(function(d, i){ return i; }).sort(function(a, b){
        var da = DB.dates[a] < today ? 1 : 0, db = DB.dates[b] < today ? 1 : 0;
        return da - db || a - b;
      });
      for(var oi=0; oi<order.length; oi++){
        var d = order[oi];
        if(d === dateIdx) continue;
        try{ if(findFlight(fid, DB.dates[d], typ || undefined)){ targetIdx = d; break; } }catch(e){}
      }
    }
    if(targetIdx < 0){
      showToast("搵唔到 " + fid + "（可能唔喺呢三日／已取消）");
      return;
    }
    switchTab(targetIdx);
    if(tryHere()) return;
    var onDate = false;
    try{ onDate = !!(DB && DB.dates && findFlight(fid, DB.dates[dateIdx], typ || undefined)); }catch(e){}
    if(onDate) showToast(fid + " 喺" + (DATE_NAMES[dateIdx] || "") + "，但被而家嘅篩選遮住咗");
    else showToast("搵唔到 " + fid);
  }
  function clearFlightHighlight(){
    var els = document.querySelectorAll(".fidtxt.hl");
    for(var i=0; i<els.length; i++) els[i].classList.remove("hl");
  }

  /* ---------- 指定航班泊位提醒（隱藏功能：搜尋欄輸入 FLIGHT@） ---------- */
  var flightWatches = {};  /* flightId -> {seenBay:""} */
  /* M11：flight watch bay 缺失 grace 計數（fid -> 連續缺失轉數），淨係放喺記憶體，唔寫入 localStorage */
  var flightMiss = {};
  /* Batch2 C：checkFlightWatch 單隻 watch 出錯計數——保留下轉再試，連續 3 轉真損壞先刪 */
  var flightErr = {};

  var PUSH_WORKER = "https://hkia-push.xiaojian-hk.workers.dev";
  var PUSH_TOKEN = "18d17be5005c63145881b72855c6851e575f68f5f7456d915ce0b22a067cf0aa";
  /* Batch2 C：pushWatchAdd／Remove 按同一 watch 串行化＋驗回應——
     快速 arm→disarm 唔會因為 add 慢過 remove 而喺伺服器復活；
     每個操作失敗自動重試一次，兩次都失敗先放棄（下次 resync 補）。 */
  var pushQueue = {};
  function pushEnqueue(id, task){
    var prev = pushQueue[id] || Promise.resolve();
    var run = prev.then(task, task);
    pushQueue[id] = run.catch(function(){});
    return run;
  }
  function pushFetchRetry(url, bodyObj){
    var attempt = function(n){
      return fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json", "X-API-Token": PUSH_TOKEN },
        body: JSON.stringify(bodyObj)
      }).then(function(r){
        if(!r.ok) throw new Error("HTTP " + r.status);
        return r.json().catch(function(){ return {ok:true}; });
      }).then(function(j){
        if(j && j.ok === false) throw new Error("server ok:false");
        return true;
      }).catch(function(e){
        if(n < 1) return new Promise(function(res){ setTimeout(res, 1000); }).then(function(){ return attempt(n + 1); });
        throw e;
      });
    };
    return attempt(0);
  }
  function pushDeviceId(){ try{ return localStorage.getItem("hkia-device-id") || ""; }catch(e){ return ""; } }
  function pushWatchAdd(type, value, date, seenBay, dir, quiet, sdate){
    if(T1M_LOCAL_WATCH) return Promise.resolve(false); /* T1M 淨頁內 banner，永遠唔同步去推送 Worker */
    var v = (value || "").toUpperCase().replace(/\s/g, "");
    var id = type + ":" + v + (dir ? ":" + dir : "");
    return pushEnqueue(id, async function(){
      var endpoint = "";
      try{
        var reg = await navigator.serviceWorker.ready;
        var sub = await reg.pushManager.getSubscription();
        if(sub) endpoint = sub.endpoint || "";
      }catch(e){}
      if(!endpoint){
        if(!quiet){ try{ showToast("請先去關於頁啟用推送通知"); }catch(e){} }
        return false;
      }
      try{
        await pushFetchRetry(PUSH_WORKER + "/push/watch/add",
          { type: type, value: value, deviceId: pushDeviceId(), date: date || "", seenBay: seenBay || "", dir: dir || "", sdate: sdate || "" });
        return true;
      }catch(e){ return false; }
    });
  }
  function pushWatchRemove(type, value, dir){
    if(T1M_LOCAL_WATCH) return Promise.resolve(false); /* T1M 關注從未上伺服器，唔使刪 */
    var id = type + ":" + (value || "").toUpperCase().replace(/\s/g, "") + (dir ? ":" + dir : "");
    return pushEnqueue(id, async function(){
      try{
        await pushFetchRetry(PUSH_WORKER + "/push/watch/remove", { id: id, deviceId: pushDeviceId() });
        return true;
      }catch(e){ return false; }
    });
  }
  /* Batch2 C：訂閱成功後補送現有本地 watches（非 silent）去伺服器——
     訂閱前 arm 嘅 watch 之前淨係存本地，伺服器冇，永遠唔推。40-ui 訂閱成功嗰陣調用。 */
  function resyncLocalWatches(){
    if(window.__T1M_NO_WATCH) return;
    try{
      Object.keys(flightWatches).forEach(function(k){
        var w = flightWatches[k];
        if(!w || w.silent) return;
        var parts = k.split("|");
        pushWatchAdd("flight", parts[0], w.date || "", w.seenBay || "", parts[1] || "", true, w.sdate || "");
      });
      Object.keys(watchBays).forEach(function(bay){
        if(watchBays[bay] && !watchBays[bay].silent) pushWatchAdd("bay", bay, "", "", "", true, "");
      });
    }catch(e){}
  }
  window.__hkiaResyncWatches = resyncLocalWatches;
  var FW_KEY = T1M_LOCAL_WATCH ? "hkia-t1m-flightwatch-v1" : "hkia-flightwatch-v1";
  function saveFlightWatch(){
    try{ localStorage.setItem(FW_KEY, JSON.stringify({flights:flightWatches})); }catch(e){ if(typeof saveFailToast === "function") saveFailToast(); }
    if(T1M_LOCAL_WATCH && typeof window.__t1mPushSync === "function") window.__t1mPushSync();
  }
  function loadFlightWatch(){
    if(window.__T1M_NO_WATCH && !T1M_LOCAL_WATCH) return;
    try{
      var fw = JSON.parse(localStorage.getItem(FW_KEY) || "null");
      /* M9：載入值唔係純物件就唔接受，免得損壞數據拖垮成個檢查 */
      if(fw && typeof fw === "object" && fw.flights && typeof fw.flights === "object" && !Array.isArray(fw.flights)) flightWatches = fw.flights;
      // 自動清理：冇日期嘅殭屍 watch 同日期已過（早過今日）嘅 watch 自動刪除
      var todayStr = new Date(Date.now() + 8*3600*1000).toISOString().slice(0, 10); /* HKT 今日（同 Worker todayHKT 一致） */
      var yestStr = new Date(Date.now() + 8*3600*1000 - 86400000).toISOString().slice(0, 10);
      var changed = false;
      Object.keys(flightWatches).forEach(function(fid){
        var w = flightWatches[fid];
        /* M9：損壞值（唔係物件／冇 date）一併清走。
           2026-12-12 CX251：w.date 早過今日但 sdate 係尋日／今日嘅唔刪——班機可能延誤過午夜未飛，
           留返 checkFlightWatch 用 sdate 配對判斷飛完未，唔好開頁就誤刪連伺服器嗰份。 */
        if(!w || typeof w !== "object" || !w.date || (w.date < todayStr && !(w.sdate && w.sdate >= yestStr))){
          var _silL = !!(w && typeof w === "object" && w.silent);
          delete flightWatches[fid];
          changed = true;
          if(!_silL){ try{ var p = (fid || "").split("|"); pushWatchRemove("flight", p[0], p[1] || ""); }catch(e){} }
        }
      });
      if(changed) saveFlightWatch();
    }catch(e){}
  }
  function flightWatchCount(){ return Object.keys(flightWatches).length; }
  function findFlight(fid, date, typ){
    /* 喺指定日期搵航班；唔用 getLists()，唔受 filter 影響 */
    if(!DB || !DB.dates || !DB.days) return null;
    var target = date || DB.dates[dateIdx];
    var fidU = (fid || "").toUpperCase();
    var found = null;
    Object.keys(DB.days).forEach(function(d){
      if(found) return;
      var day = DB.days[d];
      [["arrival", day.arrival || []], ["departure", day.departure || []]].forEach(function(pair){
        if(found) return;
        if(typ && pair[0] !== typ) return;
        pair[1].forEach(function(f){
          if(found) return;
          if(effClampedDate(f, d) !== target) return;
          if(opId(f).toUpperCase() === fidU){ f._sdate = d; found = {typ:pair[0], f:f, sdate:d}; }  /* sdate = 呢班機喺 data 入面屬於邊一日（原定日期）；Batch4 第18項順手記低俾 manualStand 用 */
        });
      });
    });
    return found;
  }
  /* H5/H7：跨三日搵航班——preferDate 先試，之後掃晒 DB.dates；搵到回傳 {it, date}（date＝實際日期，即傳入 findFlight 嗰個 target），搵唔到回傳 null */
  function findFlightAnyDay(fid, typ, preferDate){
    if(!DB || !DB.dates || !DB.dates.length) return null;
    var order = [];
    if(preferDate) order.push(preferDate);
    DB.dates.forEach(function(d){ if(order.indexOf(d) < 0) order.push(d); });
    for(var i = 0; i < order.length; i++){
      var it = findFlight(fid, order[i], typ);
      if(it) return {it: it, date: order[i]};
    }
    return null;
  }
  /* 2026-12-12 CX251：關注配對唔可以用 effDate 識別實例——延誤過午夜 effDate 轆去下一日，
     findFlightAnyDay 掃返過去日子會配對到尋日已飛走嗰班同號航班，誤刪 watch。
     有 sdate（原定日期＝bucket 日期，固定唔變）就用 sdate 配對實例；
     冇 sdate 嘅舊 watch 只准向前轆（日期 >= w.date），唔准掃 w.date 之前。 */
  function findWatchedFlight(fid, typ, w){
    if(!DB || !DB.dates || !DB.days) return null;
    var fidU = (fid || "").toUpperCase();
    if(w && w.sdate){
      var day = DB.days[w.sdate];
      if(!day) return null;
      var foundS = null;
      [["arrival", day.arrival || []], ["departure", day.departure || []]].forEach(function(pair){
        if(foundS) return;
        if(typ && pair[0] !== typ) return;
        pair[1].forEach(function(f){
          if(foundS) return;
          if(opId(f).toUpperCase() === fidU){ f._sdate = w.sdate; foundS = {typ:pair[0], f:f, sdate:w.sdate}; }
        });
      });
      if(!foundS) return null;
      return {it: foundS, date: effClampedDate(foundS.f, w.sdate)};
    }
    var dates = DB.dates.slice().sort();
    for(var i = 0; i < dates.length; i++){
      if(w && w.date && dates[i] < w.date) continue;
      var it = findFlight(fid, dates[i], typ);
      if(it) return {it: it, date: dates[i]};
    }
    return null;
  }
  function flightBay(f){
    return (manualStand("arrival", f) || manualStand("departure", f) || f.stand || "").toUpperCase();
  }
  /* H7：armFlightWatch 而家係異步，回傳 Promise<boolean>——先 fetchDataJson() 拉新數據再 snapshot
     （跟 armWatch 一樣，M12 guard 防止舊數據倒退），唔再用最舊可達 3 分鐘嘅 DB 做 seenBay 快照，
     免得 arm 嗰刻已有 bay 都誤報「新有泊位」。唔用返回值嘅舊調用（FLIGHT+、40-ui.js 詳情「關注」掣）唔受影響；
     要用結果嘅 FLIGHT@ handler 已改做等 Promise（見 H8）。 */
  function armFlightWatch(fid, silent, opts){
    if(window.__T1M_NO_WATCH && !T1M_LOCAL_WATCH) return Promise.resolve(false);
    fid = (fid || "").toUpperCase().replace(/\s/g, "");
    if(typeof fetchDataJson !== "function"){ if(!silent) showToast("數據載入緊，稍後再試"); return Promise.resolve(false); }
    var p;
    try{
      p = fetchDataJsonArm();
    }catch(e){
      return Promise.resolve(armFlightWatchFromDB(fid, silent, opts));
    }
    return p
      .then(function(d){
        /* M12：淨係新過現有 DB 嗰陣先覆蓋，舊回應唔好倒退數據 */
        if(d && d.generated_at && d.dates && d.days && (!DB || !DB.generated_at || d.generated_at > DB.generated_at)){
          if(typeof mergeOldEst === "function") mergeOldEst(d); /* M16：新數據覆寫前留返舊 est */
          DB = d;
          var hts = $("headTs"); if(hts) hts.textContent = headTsText(d.generated_at); if(typeof checkStale === "function") checkStale(d.generated_at);
          if(typeof buildDates==="function") buildDates(); /* M22：呢度唔再 render，render 由下面 armFlightWatchFromDB 成功嗰陣做一次 */
        }
        return armFlightWatchFromDB(fid, silent, opts);
      })
      .catch(function(){
        /* fetch 失敗：用現有 DB 照試（跟 armWatch 一樣）；DB 完全冇嗰陣 FromDB 會回傳 false */
        return armFlightWatchFromDB(fid, silent, opts);
      });
  }
  /* H7：真正 arm 嘅同步核心（對而家嘅 DB 做 M10 跨三日掃＋snapshot），由上面嘅異步殼調用 */
  function armFlightWatchFromDB(fid, silent, opts){
    if(window.__T1M_NO_WATCH && !T1M_LOCAL_WATCH) return false;
    fid = (fid || "").toUpperCase().replace(/\s/g, "");
    if(!DB || !DB.dates || !DB.dates.length){ if(!silent) showToast("數據載入緊，稍後再試"); return false; }  /* L2：DB 未載入就唔 arm，免留冇日期嘅殭屍 watch */
    var target = DB.dates[dateIdx] || "";
    if(!target){ if(!silent) showToast("數據載入緊，稍後再試"); return false; }
    /* Batch2 A：有指定實例（詳情掣／備註聯動傳方向＋sdate）就釘死嗰班，唔掃描估；
       冇指定（搜尋 CX123+／@）搵最近實例，但唔配對過去已飛實例。 */
    var found = null;
    if(opts && opts.sdate){
      found = findFlightInstance(fid, opts.typ || undefined, opts.sdate);
      if(!found){ if(!silent) showToast("呢班機唔喺數據入面，未能關注"); return false; }
    }else{
      found = findNearestFlight(fid);
      if(!found){ if(!silent) showToast("呢三日無呢班機"); return false; }
    }
    var it = found.it, effTarget = found.date;
    var bay = flightBay(it.f);
    var key = fid + "|" + it.typ;
    var newSdate = it.sdate || "";
    /* Batch2 A 覆寫保護：已有另一日實例 watch 就拒絕新 arm＋講明已關注邊日，
       唔靜默覆寫（arm 聽日同號唔可以冚咗今日嗰個）。舊無方向 key 一併檢查。 */
    var existKey = flightWatches[key] ? key : (flightWatches[fid] ? fid : null);
    var exist = existKey ? flightWatches[existKey] : null;
    if(exist && exist.sdate && newSdate && exist.sdate !== newSdate){
      if(!silent){
        var ep = exist.sdate.split("-");
        showToast("已關注 " + fid + "（" + (ep.length === 3 ? ep[1] + "/" + ep[2] : exist.sdate) + " 嗰班），請先取消先關注另一日", true);
      }
      return false;
    }
    /* 重 arm 同一實例：保留 rem／auto（同其他舊欄位），淨更新 bay 快照＋日期；
       手動 arm 唔再洗走 auto——刪備註嗰陣靠 auto 判斷，洗走咗會留低孤兒關注，
       保留先至同「備註自動關注」語意一致。
       silent 只准升級唔准降格（2026-12-13）：手動正式關注一律非靜默開通推送
       （之前 @ 靜默關注過都升級）；@ 重 arm 保留原旗標，唔降格正式關注。
       T1M 例外：淨頁內 banner，一律 silent，永遠唔開通推送。 */
    var entry = {};
    if(exist){ Object.keys(exist).forEach(function(k2){ entry[k2] = exist[k2]; }); }
    entry.seenBay = bay;
    if(T1M_LOCAL_WATCH && entry.seenEst === undefined){
      var _armEst = (it.f.est && it.f.est !== "—") ? it.f.est : null;
      entry.seenEst = _armEst;
    }
    entry.date = effTarget;
    entry.sdate = newSdate;
    if(T1M_LOCAL_WATCH) entry.silent = true;
    else if(!silent) entry.silent = false;
    else if(!exist) entry.silent = true;
    if(existKey && existKey !== key) delete flightWatches[existKey];
    flightWatches[key] = entry;
    saveFlightWatch();
    if(!entry.silent) pushWatchAdd("flight", fid, effTarget, bay, it.typ, false, newSdate);
    /* M22：arm 成功就呢度 render 一次（40-ui.js 詳情「關注」掣外層唔再 render，免 render 兩次閃爍） */
    /* Batch4 第17項：arm 係異步（先 fetch），完成嗰陣用戶可能打緊另一班備註，唔好 render 抹字 */
    /* 2026-12-24 主頁用戶報：詳情開住撳關注變「已關注」但行入面⭐️唔即時出，要撳第二度。
       根源：編輯備註中跳過 render 免抹字，補畫分支之前淨 T1M 有，主頁冇。
       改跟後備站：renderIfIdle 俾 guard 擋住（詳情開住／編輯中／搜尋聚焦）就直接補畫
       該行星＋關注卡＋星掣數字，唔重畫列表、唔抹未保存備註、詳情唔閂。 */
    if(!(typeof renderIfIdle === "function" && renderIfIdle())){
      try{ if(typeof updateWatchCard === "function") updateWatchCard(); }catch(e){}
      try{ if(typeof updateStarBtn === "function") updateStarBtn(); }catch(e){}
      try{
        var _rows2 = document.querySelectorAll("#rows tr.rw");
        for(var _ri = 0; _ri < lastItems.length && _ri < _rows2.length; _ri++){
          var _li = lastItems[_ri];
          if(_li.typ === it.typ && opId(_li.f).toUpperCase() === fid && (!_li.f._sdate || !newSdate || _li.f._sdate === newSdate)){
            var _fidCell = _rows2[_ri].querySelector("td.fid");
            if(_fidCell && !_fidCell.querySelector(".nst")){
              _fidCell.insertAdjacentHTML("beforeend", "<span class='nst fst'><svg viewBox='0 0 24 24' fill='currentColor' stroke='currentColor' stroke-width='1' stroke-linejoin='round'><polygon points='12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2'/></svg></span>");
            }
            break;
          }
        }
      }catch(e){}
    }
    return true;
  }
  function disarmFlightWatch(fid){
    if(fid){ var p = (fid || "").split("|"); var wasSilentF = !!(flightWatches[fid] && flightWatches[fid].silent); delete flightWatches[fid]; if(flightMiss[fid]) delete flightMiss[fid]; if(!wasSilentF) pushWatchRemove("flight", p[0], p[1] || ""); }
    else{ 
      Object.keys(flightWatches).forEach(function(f){ if(!(flightWatches[f] && flightWatches[f].silent)){ var p = (f || "").split("|"); pushWatchRemove("flight", p[0], p[1] || ""); } });
      flightWatches = {}; flightMiss = {};
    }
    saveFlightWatch();
  }
  /* 備註 ↔ 關注聯動（2026-11-22）：加備註自動關注航班（非靜默，要推 bay 通知）；
     刪備註嗰陣，淨係取消「備註自動加」嘅關注（entry 有 auto 標記），手動關注（CX123+／詳情關注掣）唔郁。
     手動再 arm 一次會成個 entry 覆寫，auto 標記自動消失，即係升級做手動關注。 */
  function syncNoteWatch(k, hasNoteNow){
    try{
      if(typeof flightWatches === "undefined") return;
      var parts = (k || "").split("|");
      if(parts.length < 3) return;
      /* Batch2 A：備註 key 本身帶齊 sdate＋方向＋航班，傳齊入 arm 釘死實例，
         唔再淨傳航班編號俾佢掃三日估（會 arm 錯日／錯方向）。 */
      var noteSdate = parts[0], typ = parts[1], fid = (parts[2] || "").toUpperCase();
      if(!fid) return;
      var wkey = fid + "|" + typ;
      var exist = flightWatches[wkey] || flightWatches[fid] || null;
      var sameInstance = !!(exist && (!exist.sdate || !noteSdate || exist.sdate === noteSdate));
      if(hasNoteNow){
        /* 已有同一實例關注（手動或自動）就唔郁，唔好將手動關注降格做 auto；
           已有另一日實例就交俾 arm 覆寫保護拒絕＋toast 講明。 */
        if(sameInstance) return;
        if(typeof armFlightWatch === "function"){
          var p = armFlightWatch(fid, false, {typ: typ, sdate: noteSdate});
          if(p && typeof p.then === "function"){
            p.then(function(ok){
              try{
                if(ok && flightWatches[wkey] && flightWatches[wkey].sdate === noteSdate){
                  /* Batch4 第18項競態：arm 未完成用戶已刪備註——刪嗰陣 watch
                     仲未存在／未有 auto 標記，disarm 唔到；arm 完成先發現
                     備註冇咗，就即刻取消返，唔留孤兒 auto watch。 */
                  var _noteStill = (typeof WATCH !== "undefined" && WATCH[k] && WATCH[k].note);
                  if(!_noteStill){
                    if(typeof disarmFlightWatch === "function") disarmFlightWatch(wkey);
                    return;
                  }
                  flightWatches[wkey].auto = true;
                  if(typeof saveFlightWatch === "function") saveFlightWatch();
                }
              }catch(e){}
            });
          }
        }
      }else{
        /* 刪備註淨取消同一實例嘅 auto 關注，唔好誤刪另一日嗰個 */
        if(flightWatches[wkey] && flightWatches[wkey].auto && sameInstance && typeof disarmFlightWatch === "function"){
          disarmFlightWatch(wkey);
        }else if(flightWatches[fid] && flightWatches[fid].auto && sameInstance && typeof disarmFlightWatch === "function"){
          disarmFlightWatch(fid);
        }
      }
    }catch(e){}
  }
  /* 起飛／到港前提醒窗口（跟後備站）：到港前 10 分鐘、離港前 60 分鐘，用預計時間。
     主頁唔用（checkFlightWatch 入面用 T1M_LOCAL_WATCH 閘住），主頁行為零變動。 */
  function remindDue(typ, it, nowMs){
    var f = it.f;
    var t = eff(f);
    if(!t || t === "—") return false;
    var d = null;
    try{ d = effDate(f); }catch(e){}
    if(!d) d = it.sdate || "";
    if(!d) return false;
    var absMs = Date.parse(d + "T" + t + ":00+08:00");
    if(isNaN(absMs)) return false;
    var remMin = typ === "arrival" ? BS.remindArrMin : BS.remindDepMin;
    return nowMs >= absMs - remMin * 60000 && nowMs < absMs;
  }
  function checkFlightWatch(){
    if(window.__T1M_NO_WATCH && !T1M_LOCAL_WATCH) return;
    if(!flightWatchCount() || !DB) return;
    var fresh = [];
    var remind = [];
    var changed = false;
    Object.keys(flightWatches).forEach(function(fid){
      try{
        var w = flightWatches[fid];
        /* M9：損壞值（唔係物件／冇 date）就刪，唔好中斷成個檢查 */
        if(!w || typeof w !== "object" || typeof w.date !== "string" || !w.date){
          var _silC = !!(w && typeof w === "object" && w.silent);
          delete flightWatches[fid];
          changed = true;
          if(flightMiss[fid]) delete flightMiss[fid];
          if(!_silC){ try{ var _pc = (fid || "").split("|"); pushWatchRemove("flight", _pc[0], _pc[1] || ""); }catch(e){} }
          return;
        }
        /* 遷移：舊 key（淨 fid）搵到方向就改名做 fid|typ；若新 key 已存在就淨刪舊 key（去重） */
        if(fid.indexOf("|") < 0 && DB){
          /* Batch2 D：舊 key 遷移只准向前掃（findWatchedFlight：有 sdate 釘 bucket，
             冇 sdate 只掃 w.date 之後），唔准配對過去已飛實例遷移錯方向。
             mig 搵唔到：唔喺呢度刪，留返下面統一嘅「搵唔到」處理 */
          var mig = findWatchedFlight(fid, undefined, w);
          if(mig){
            var nk = fid + "|" + mig.it.typ;
            if(flightWatches[nk]){
              delete flightWatches[fid];
              if(!w.silent){ try{ pushWatchRemove("flight", fid); }catch(e){} }
              return; /* 去重：新 key 嗰次 iteration 會處理，呢次跳過免重複彈 */
            }else{
              flightWatches[nk] = w; delete flightWatches[fid];
              w.date = mig.date;
              if(!w.sdate && mig.it.sdate) w.sdate = mig.it.sdate;
              if(!w.silent){
                try{ pushWatchRemove("flight", fid); }catch(e){}
                try{ pushWatchAdd("flight", fid, w.date, w.seenBay, mig.it.typ, true, w.sdate); }catch(e){}
              }
              fid = nk;
            }
          }
        }
        var parts = fid.split("|");
        /* 2026-12-12 CX251：用 sdate 配對實例（延誤過午夜都唔會配錯尋日嗰班）；舊 watch 冇 sdate 只准向前轆 */
        var found = findWatchedFlight(parts[0], parts.length > 1 ? parts[1] : undefined, w);
        if(!found){
          /* 三日都搵唔到，分兩種：
             (a) w.date 已跌出數據窗口（早過 DB.dates[0]）——班機已過／已跌出，清 watch，唔留死關注；
             (b) 未跌出——可能係班機延誤轆去窗口外（聽日之後）／數據暫時缺失，留返 watch 等窗口碌到佢，
                 唔好似以前咁靜靜 return 之餘又唔郁（嗰陣係死 watch）。 */
          /* Batch2 D：過期以 sdate 為準——sdate bucket 仲喺窗口內但班機暫時跌出 feed
             唔刪（可能延誤／數據缺失）；sdate（冇就 w.date）早過窗口首日先刪。 */
          var expDate = w.sdate || w.date;
          if(DB && DB.dates && DB.dates.length && expDate < DB.dates[0]){
            var _silX = !!w.silent;
            delete flightWatches[fid];
            changed = true;
            if(flightMiss[fid]) delete flightMiss[fid];
            if(!_silX){ try{ pushWatchRemove("flight", parts[0], parts[1] || ""); }catch(e){} }
          }
          return;
        }
        var it = found.it;
        /* 班機轆去另一日：跟住更新 w.date（關注卡片顯示繼續用 sdate，唔受影響）；sdate 缺失嗰陣補返。
           2026-12-12 CX251：w.date／sdate 有變要同步去伺服器，唔係伺服器日期一直舊、配對唔到唔通知。 */
        var watchChanged = false;
        if(!w.sdate && found.it.sdate){ w.sdate = found.it.sdate; changed = true; watchChanged = true; }
        if(found.date !== w.date){ w.date = found.date; watchChanged = true; }
        if(watchChanged && !w.silent){
          try{ pushWatchAdd("flight", parts[0], w.date, w.seenBay, parts[1] || it.typ, true, w.sdate); }catch(e){}
        }
        /* M8：已完成／已取消就自動刪 watch，唔好再誤彈（拖機轉 bay）。
           完成分方向（2026-12-12 真數據核實）：到港 ata 落地嗰刻已有，要 At gate
           先算完成，唔係落地即刪、到閘前轉 bay 唔通知；離港 ata 係實際起飛時間。
           atd 欄數據從不產出，唔再用。 */
        var done = isDoneFlight(it.typ, it.f);
        if(done){
          var _silD = !!w.silent;
          delete flightWatches[fid];
          changed = true;
          if(flightMiss[fid]) delete flightMiss[fid];
          if(!_silD){ try{ pushWatchRemove("flight", parts[0], parts[1] || ""); }catch(e){} }
          return;
        }
        if(flightErr[fid]) delete flightErr[fid];
        var bay = flightBay(it.f);
        if(bay && w.seenBay && bay !== w.seenBay && it.f.remote_gate && (w.seenBay === it.f.remote_gate || bay === it.f.remote_gate) && (bay === it.f.remote_stand || w.seenBay === it.f.remote_stand || bay === it.f.stand && w.seenBay === it.f.remote_gate)){
          w.seenBay = bay; changed = true;
          if(flightMiss[fid]) delete flightMiss[fid];
        }else if(bay && bay !== "—" && bay !== w.seenBay){
          /* 新有 Bay（或轉咗 Bay） */
          fresh.push({fid:fid, typ:it.typ, f:it.f, bay:bay, sdate:it.sdate});
          w.seenBay = bay;
          if(flightMiss[fid]) delete flightMiss[fid];
        }else if(!bay || bay === "—"){
          if(T1M_LOCAL_WATCH){
            /* 跟後備站：連續 3 轉兼至少 5 分鐘都無 bay 先清 seenBay，免手動密密刷新誤清再重彈 */
            var _fm = flightMiss[fid];
            if(!_fm || typeof _fm !== "object") _fm = flightMiss[fid] = {n:0, since:Date.now()};
            _fm.n++;
            if(_fm.n >= 3 && Date.now() - _fm.since >= 5 * 60 * 1000){ w.seenBay = ""; delete flightMiss[fid]; }
          }else{
            /* M11：bay 閃失唔即刻清 seenBay，連續 3 轉都無先清 */
            var mc = (flightMiss[fid] || 0) + 1;
            if(mc >= 3){ w.seenBay = ""; delete flightMiss[fid]; }
            else{ flightMiss[fid] = mc; }
          }
        }else{
          /* bay 無變：清 miss 計數 */
          if(flightMiss[fid]) delete flightMiss[fid];
        }
        /* T1M S 轉 E（跟後備站）：關注時只有 S，之後出現 E 彈頁內通知一次；
           舊 watch 未 seed 首次見 E 靜默 seed，唔誤報。 */
        if(T1M_LOCAL_WATCH){
          var _estNow = (it.f.est && it.f.est !== "—") ? it.f.est : "";
          if(_estNow && w.seenEst === undefined){ w.seenEst = _estNow; changed = true; }
          else if(_estNow && !w.seenEst){
            w.seenEst = _estNow; changed = true;
            queueAlert("✈️ 關注航班有預計時間", "<div><b>"+esc(parts[0])+"</b> "+(it.typ==="arrival"?"到港":"離港")+" · 預計 <b>"+esc(_estNow)+"E</b>（原定 <b>"+esc(it.f.eta)+"</b>）</div>", null, (typeof changeClockTs === "function" ? changeClockTs(it.f.est_changed_at) : null));
            if(typeof window.__t1mPushSync === "function") window.__t1mPushSync();
          }
        }
        /* T1M 起飛／到港前提醒：淨頁面 banner，唔推電話；每個關注淨彈一次（w.rem）。
           窗口由 remindDue 計（用而家嘅預計時間，延誤改咗時間會跟住郁，未彈嗰陣）。 */
        if(T1M_LOCAL_WATCH && !w.rem && remindDue(it.typ, it, Date.now())){
          remind.push({fid:fid, typ:it.typ, f:it.f, bay:bay, sdate:it.sdate});
          w.rem = 1;
        }
      }catch(e){
        /* Batch4 第20項：個別 watch 出錯唔中斷成個檢查，亦唔刪 watch——
           出錯可能係數據暫時缺欄／程式路徑問題，刪咗用戶關注救唔返；
           淨記計數（封頂免無限增長），保留下轉再試，用戶自己取消先算。 */
        try{
          flightErr[fid] = Math.min((flightErr[fid] || 0) + 1, 99);
        }catch(e2){}
      }
    });
    saveFlightWatch();
    if(fresh.length) flightAlert(fresh);
    if(remind.length) remindAlert(remind);
  }
  function remindAlert(list){
    var html = list.map(function(it){
      var dateLabel = "";
      var w = flightWatches[it.fid];
      var dispDate = it.sdate || (w && (w.sdate || w.date)) || "";
      if(dispDate){
        var parts = dispDate.split("-");
        if(parts.length === 3) dateLabel = " (" + parts[1] + "/" + parts[2] + ")";
      }
      var bayTxt = (it.bay && it.bay !== "—") ? " · 泊位 <b>"+esc(it.bay)+"</b>" : "";
      var whenTxt = it.typ === "arrival" ? "10 分鐘後到港" : "60 分鐘後起飛";
      return "<div style='margin-bottom:6px'><b>"+esc(it.fid.split("|")[0])+"</b>"+esc(dateLabel)+" "+(it.typ === "arrival" ? "到港" : "離港")+"</div>"+
        "<div>"+whenTxt+" · 時間 <b>"+esc(eff(it.f))+"</b>"+bayTxt+"</div>";
    }).join("");
    var _ets = list.map(function(it){
      var t = eff(it.f), d = null;
      try{ d = effDate(it.f); }catch(e){}
      if(!d) d = it.sdate || "";
      var absMs = (t && t !== "—" && d) ? Date.parse(d + "T" + t + ":00+08:00") : NaN;
      if(isNaN(absMs)) return dataGenTs();
      return absMs - (it.typ === "arrival" ? BS.remindArrMin : BS.remindDepMin) * 60000;
    });
    queueAlert("⏰ 即將到港／起飛", html, null, Math.min.apply(null, _ets));
  }
  function flightAlert(list){
    var html = list.map(function(it){
      var dateLabel = "";
      var w = flightWatches[it.fid];
      var dispDate = it.sdate || (w && (w.sdate || w.date)) || "";
      if(dispDate){
        var parts = dispDate.split("-");
        if(parts.length === 3) dateLabel = " (" + parts[1] + "/" + parts[2] + ")";
      }
      return "<div style='margin-bottom:6px'><b>"+esc(it.fid.split("|")[0])+"</b>"+esc(dateLabel)+" "+(it.typ === "arrival" ? "到港" : "離港")+"</div>"+
        "<div>時間：<b>"+esc(eff(it.f))+"</b></div>"+
        "<div>泊位：<b>"+esc(it.bay)+"</b></div>";
    }).join("");
    var _bts = list.map(function(it){ return hmEventTs(it.f.stand_changed_at, it.sdate) || dataGenTs(); });
    queueAlert(T1M_LOCAL_WATCH ? "🔔 指定航班已獲派泊位" : "🔔 指定航班已有泊位", html, null, Math.min.apply(null, _bts));
  }


  /* ---------- 天文台警告 banner（打風／暴雨先顯示） ---------- */
  /* ---------- 天文台警告 banner（打風／暴雨先顯示） ----------
     2026-12-09：加 ✕ 取消掣。撳一下收起，呢組警告唔再出，直至警告變咗（sig 唔同）先再出。
     收起狀態存 localStorage（hkia-hkowarn-dismissed），key 係警告名串起嚟嘅 sig。 */
  var HKOWARN_DISMISS_KEY = "hkia-hkowarn-dismissed";
  function checkHkoWarn(){
    var el = $("hkoWarn");
    var tx = $("hkoWarnText");
    if(!el) return;
    fetch("https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang=tc", {cache:"no-store"})
      .then(function(r){ return r.json(); })
      .then(function(d){
        var show = [];
        Object.keys(d || {}).forEach(function(k){
          var w = d[k] || {};
          /* 已取消嘅警告（actionCode CANCEL）唔顯示：天文台取消之後條記錄仲喺清單入面，淨睇 code 會誤報（2026-11-14 黃雨教訓） */
          if((w.actionCode || "").toUpperCase() === "CANCEL") return;
          var code = (w.code || "").toUpperCase();
          var name = w.name || "";
          /* 打風信號、暴雨警告、雷暴警告先顯示 */
          if(/^TC\d/.test(code) || code.indexOf("WTC") === 0 ||
             code === "WRAINA" || code === "WRAINR" || code === "WRAINB" ||
             code === "WTS"){
            var label = name;
            if(w.type) label += w.type;
            show.push(label);
          }
        });
        if(show.length){
          /* sig 帶日期跨日失效：唔係今日收起雷暴警告，幾星期後再出同名警告都俾舊標記擋住 */
          var sig = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10) + "|" + show.join("、");
          var dismissed = "";
          try{ dismissed = localStorage.getItem(HKOWARN_DISMISS_KEY) || ""; }catch(e){}
          if(dismissed === sig){ el.style.display = "none"; setBarH(); return; }
          if(tx) tx.innerHTML = "⚠️ " + show.map(esc).join("、") + " <span style='font-weight:400;opacity:.7'>（航班可能受影響）</span>";
          else el.innerHTML = "⚠️ " + show.map(esc).join("、") + " <span style='font-weight:400;opacity:.7'>（航班可能受影響）</span>";
          el._warnSig = sig;
          el.style.display = "flex";
          setBarH(); /* 橫額出現會撐高頂欄，表頭黐位（--barH）要即刻重計 */
        }else{
          el.style.display = "none";
          setBarH();
        }
      })
      .catch(function(){ el.style.display = "none"; setBarH(); });
  }
  /* ✕ 取消：收起橫額，記低而家呢組警告嘅 sig；警告變咗先再出。 */
  (function(){
    var bx = $("hkoWarnX");
    if(!bx) return;
    bx.addEventListener("click", function(){
      var el = $("hkoWarn");
      if(!el) return;
      el.style.display = "none";
      setBarH(); /* 頂欄矮咗，表頭黐位（--barH）要即刻重計，唔係表頭會黐低咗留條罅 */
      if(el._warnSig){
        try{ localStorage.setItem(HKOWARN_DISMISS_KEY, el._warnSig); }catch(e){}
      }
    });
  })();
  checkHkoWarn();
  setInterval(checkHkoWarn, 15 * 60 * 1000);

  /* ---------- 機場溫度（天文台 rhrread，赤鱲角） ---------- */
  var lastTempFetch = 0;
  function checkHkoTemp(){
    var el = $("hkoTempTx");
    if(!el) el = $("hkoTemp");
    if(!el) return;
    lastTempFetch = Date.now();
    fetch("https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc", {cache:"no-store"})
      .then(function(r){ return r.json(); })
      .then(function(d){
        var found = null;
        (d.temperature && d.temperature.data || []).forEach(function(t){
          if(t.place === "赤鱲角") found = t.value;
        });
        /* 加埋天文台更新時間，等用戶知個數係新鮮嘅 */
        var tm = "";
        try{
          var m = /T(\d{2}):(\d{2})/.exec(d.updateTime || "");
          if(m) tm = " " + m[1] + ":" + m[2];
        }catch(e){}
        el.textContent = "赤鱲角 " + (found !== null ? found + "°C" + tm : "—°C");
      })
      .catch(function(){ el.textContent = "赤鱲角 —°C"; });
  }
  /* 超過 12 分鐘冇攞過就補攞（對付 iOS 背景 throttle） */
  function maybeRefreshTemp(){
    if(Date.now() - lastTempFetch > 12 * 60 * 1000) checkHkoTemp();
  }
  checkHkoTemp();
  setInterval(checkHkoTemp, 15 * 60 * 1000);
  window.__hkiaCheckTemp = checkHkoTemp; /* 俾下拉更新手動觸發 */
  /* PWA 切返嚟（重開）都更新溫度 */
  document.addEventListener("visibilitychange", function(){
    if(!document.hidden) maybeRefreshTemp();
  });
  /* 用戶郁個頁（碌／撳）嗰陣，如果溫度舊都補攞 */
  document.addEventListener("touchstart", maybeRefreshTemp, {passive:true});
  document.addEventListener("scroll", maybeRefreshTemp, {passive:true});

  /* 密碼版本驗證：開頁嗰陣對一次 Worker auth API */
  if(window.__hkiaVerifyAuth) window.__hkiaVerifyAuth();

  loadWatch(); loadFlightWatch();

  /* Web Push 撳入嚟：?highlight=CX479，跳去嗰班機＋高亮（同撳 pill 一樣） */
  function handlePushHighlight(hl){
    hl = String(hl || "").toUpperCase();
    if(!hl) return;
    var tries = 0;
    var timer = setInterval(function(){
      tries++;
      if(window.lastItems && window.lastItems.length > 0){
        clearInterval(timer);
        if(/^([A-Z][A-Z0-9]|[0-9][A-Z])\d{2,}/.test(hl)){ /* Batch5：認 7C／3V／9G／C6 等數字開頭 code，唔淨係兩字母；純 bay W63 唔當航班 */
          gotoFlight(hl);
        }else{
          try{
            var sb = document.getElementById("q");
            if(sb){ sb.value = hl; sb.dispatchEvent(new Event("input")); }
          }catch(e){}
        }
        try{ history.replaceState(null, "", location.pathname); }catch(e){}
      }else if(tries > 50){
        clearInterval(timer);
      }
    }, 200);
  }
  (function(){
    try{
      var m = location.search.match(/[?&]highlight=([^&]+)/);
      if(m) handlePushHighlight(decodeURIComponent(m[1]));
    }catch(e){}
    try{
      if(navigator.serviceWorker){
        navigator.serviceWorker.addEventListener("message", function(e){
          var d = e && e.data;
          if(!d || d.type !== "hkia-push-open") return;
          /* 收鍵盤／失焦，清走 iOS visual viewport 殘留平移，頂欄先返嚟 */
          try{ if(document.activeElement && document.activeElement.blur) document.activeElement.blur(); }catch(err){}
          /* 等 iOS resume 動畫定落嚟先跳，唔同平移打架 */
          setTimeout(function(){
            if(typeof checkFlightUpdate === "function") checkFlightUpdate();
            flushAlerts();
            handlePushHighlight(d.highlight);
          }, 350);
        });
      }
    }catch(e){}
  })();
