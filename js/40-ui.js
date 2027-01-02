/* HKIA flight board - 40-ui.js */
  /* 大字模式：開頁還原＋掣切換 */
  (function(){
    var KEY = "hkia-large-v1";
    function apply(v){
      document.documentElement.classList.toggle("large", !!v);
      try{ localStorage.setItem(KEY, v ? "1" : "0"); }catch(e){}
    }
    try{ if(localStorage.getItem(KEY) === "1") apply(true); }catch(e){}
    var b = document.getElementById("largeBtn");
    if(b) b.addEventListener("click", function(){
      var on = !document.documentElement.classList.contains("large");
      apply(on);
      render();
    });
    window.__hkiaLarge = function(){ return document.documentElement.classList.contains("large"); };
  })();
  /* 右下角浮動搜尋掣：撳=搜尋，長按拖動=搬位（位置存 localStorage） */
  (function(){
    var fab = $("fabSearch");
    if(!fab) return;
    var KEY = "hkia-fab-pos-v1";
    /* 還原上次位置 */
    try{
      var p = JSON.parse(localStorage.getItem(KEY));
      if(p && typeof p.x === "number" && typeof p.y === "number"){
        fab.style.right = "auto"; fab.style.bottom = "auto";
        fab.style.left = Math.min(Math.max(0, p.x), window.innerWidth - 52) + "px";
        fab.style.top = Math.min(Math.max(0, p.y), window.innerHeight - 52) + "px";
      }
    }catch(e){}
    var dragging = false, moved = false, sx, sy, ox, oy, pressTimer = null;
    function pos(e){
      var t = e.touches ? e.touches[0] : e;
      return {x: t.clientX, y: t.clientY};
    }
    fab.addEventListener("touchstart", function(e){
      var pt = pos(e); sx = pt.x; sy = pt.y; moved = false;
      var r = fab.getBoundingClientRect(); ox = r.left; oy = r.top;
      pressTimer = setTimeout(function(){
        dragging = true;
        fab.style.right = "auto"; fab.style.bottom = "auto";
        fab.style.left = ox + "px"; fab.style.top = oy + "px";
      }, 400);
    }, {passive: true});
    fab.addEventListener("touchmove", function(e){
      if(!dragging) return;
      var pt = pos(e);
      if(Math.abs(pt.x - sx) + Math.abs(pt.y - sy) > 8) moved = true;
      var nx = Math.min(Math.max(0, ox + pt.x - sx), window.innerWidth - 52);
      var ny = Math.min(Math.max(0, oy + pt.y - sy), window.innerHeight - 52);
      fab.style.left = nx + "px"; fab.style.top = ny + "px";
      if(e.cancelable) e.preventDefault();
    }, {passive: false});
    fab.addEventListener("touchend", function(){
      if(pressTimer){ clearTimeout(pressTimer); pressTimer = null; }
      if(dragging){
        dragging = false;
        if(moved){
          /* 存位置 */
          try{
            localStorage.setItem(KEY, JSON.stringify({
              x: parseInt(fab.style.left), y: parseInt(fab.style.top)
            }));
          }catch(e){}
        }
      }
    });
    fab.addEventListener("click", function(e){
      if(moved){ moved = false; e.preventDefault(); e.stopPropagation(); return; }
      q.focus();
      window.scrollTo({top: 0, behavior: "smooth"});
    });
  })();
  var _qclear = $("qclear");
  if(_qclear) _qclear.addEventListener("click", function(){
    q.value = ""; query = "";
    this.parentElement.classList.remove("hasq");
    expanded = false; render(); q.blur();
  });
  /* 星掣（2026-11-21）：撳一下淨顯示關注＋有備註航班，再撳返返全部 */
  function updateStarBtn(){
    var btn = $("starBtn"), badge = $("starBadge");
    if(!btn) return;
    var n = 0;
    try{ if(typeof starOnlyCount === "function") n = starOnlyCount(); }catch(e){}
    btn.classList.toggle("on", !!starOnly);
    if(badge){
      badge.textContent = n;
      badge.hidden = !(n > 0);
    }
  }
  /* 變動掣（T1M，2026-12-08，跟後備站）：主頁冇 chgBtn，呢個函數會即刻 return，零影響 */
  function updateChgBtn(){
    var btn = $("chgBtn"), badge = $("chgBadge");
    if(!btn) return;
    var n = 0;
    try{ if(typeof chgOnlyCount === "function") n = chgOnlyCount(); }catch(e){}
    btn.classList.toggle("on", !!chgOnly);
    if(badge){
      badge.textContent = n;
      badge.hidden = !(n > 0);
    }
  }
  var _starBtn = $("starBtn");
  if(_starBtn) _starBtn.addEventListener("click", function(){
    var _hdrEl = document.querySelector("header");
    var _hdrVisible = window.scrollY < (_hdrEl ? _hdrEl.offsetHeight : 60);
    starOnly = !starOnly;
    if(starOnly){ chgOnly = false; try{ if(typeof updateChgBtn === "function") updateChgBtn(); }catch(e){} }
    updateStarBtn();
    var mainEl = document.querySelector("main");
    var hdr = document.querySelector("header");
    if(starOnly){
      /* 開星掣：內容縮短，唔處理嗰陣捲動會即刻夾返頂、header 突然彈出。
         鎖住 main 最少一屏高（等捲動位置有效），即刻捲去 header 下面（header 啱啱收起，唔彈出，唔用平滑捲頂）。
         之後自己拉返去頂部嗰陣，header 照樣會出現。 */
      if(mainEl) mainEl.style.minHeight = window.innerHeight + "px";
      render();
      window.scrollTo(0, _hdrVisible ? 0 : (hdr ? hdr.offsetHeight + 4 : 64)); /* +4 理由見 20-render 日期切換 */
    }else{
      /* 閂星掣：放返高度，保留標題行顯示狀態（2026-12-20 跟後備站）；
         T1M 有搜尋字就保留鎖高（2026-12-24 搜尋捲走修復） */
      if(mainEl && !(T1M_LOCAL_WATCH && query)) mainEl.style.minHeight = "";
      render();
      scrollPreserveHdr({vis:_hdrVisible, h:(hdr?hdr.offsetHeight:60)});
    }
    if(typeof showToast === "function"){
      /* T1M 已開本地航班關注：星掣 toast 同主頁一樣講關注＋備註 */
      var isT1M = (typeof T1M_AIRLINES !== "undefined" && T1M_AIRLINES && !(typeof T1M_LOCAL_WATCH !== "undefined" && T1M_LOCAL_WATCH));
      if(starOnly){
        var n = 0;
        try{ if(typeof starOnlyCount === "function") n = starOnlyCount(); }catch(e){}
        showToast(n > 0 ? (isT1M ? "只顯示有備註（" + n + " 班）" : (T1M_LOCAL_WATCH ? "只顯示已關注及有備註的航班（" + n + " 班）" : "只顯示關注＋有備註（" + n + " 班）")) : (isT1M ? "暫時冇有備註嘅航班" : (T1M_LOCAL_WATCH ? "暫時沒有關注或有備註的航班" : "暫時冇關注或有備註嘅航班")));
      }else{
        showToast("已顯示全部航班");
      }
    }
  });
  /* 變動掣（T1M，2026-12-08，跟後備站）：主頁冇 chgBtn，呢段唔會觸發 */
  var _chgBtn = $("chgBtn");
  if(_chgBtn) _chgBtn.addEventListener("click", function(){
    var _hdrEl = document.querySelector("header");
    var _hdrVisible = window.scrollY < (_hdrEl ? _hdrEl.offsetHeight : 60);
    chgOnly = !chgOnly;
    if(chgOnly){
      starOnly = false;
      try{ if(typeof updateStarBtn === "function") updateStarBtn(); }catch(e){}
      /* 撳變動嗰陣清搜尋字，免得兩樣一齊篩到冇嘢睇 */
      if(typeof q !== "undefined" && q){ q.value = ""; q.blur(); try{ q.parentElement.classList.remove("hasq"); }catch(e){} }
      query = "";
    }
    updateChgBtn();
    var mainEl = document.querySelector("main");
    var hdr = document.querySelector("header");
    if(chgOnly){
      if(mainEl) mainEl.style.minHeight = window.innerHeight + "px";
      render();
      window.scrollTo(0, _hdrVisible ? 0 : (hdr ? hdr.offsetHeight + 4 : 64)); /* +4 理由見 20-render 日期切換 */
    }else{
      if(mainEl && !(T1M_LOCAL_WATCH && query)) mainEl.style.minHeight = "";
      render();
      scrollPreserveHdr({vis:_hdrVisible, h:(hdr?hdr.offsetHeight:60)});
    }
    if(typeof showToast === "function"){
      if(chgOnly){
        var n = 0;
        try{ if(typeof chgOnlyCount === "function") n = chgOnlyCount(); }catch(e){}
        showToast(n > 0 ? "只顯示變動航班（" + n + " 班）" : (T1M_LOCAL_WATCH ? "暫時沒有變動航班" : "暫時冇變動航班"));
      }else{
        showToast("已顯示全部航班");
      }
    }
  });
  /* T1M 批量清除（2026-12-19 跟後備站）：長按變動／星掣（只喺該模式開啟時）彈選項。
     主頁 T1M_LOCAL_WATCH 未定義，成段唔行，主頁長按行為不變。 */
  if(typeof T1M_LOCAL_WATCH !== "undefined" && T1M_LOCAL_WATCH){
    var _lpReset = function(){
      try{ if(typeof q!=="undefined"&&q){q.value="";q.parentElement.classList.remove("hasq");} query=""; dirMode="both"; document.querySelectorAll(".dirh").forEach(function(el){el.classList.remove("on");}); }catch(e){}
      var m=document.querySelector("main"); if(m) m.style.minHeight="";
    };
    var _longPress = function(btn, isOn, fn){
      if(!btn) return;
      var timer = null, fired = false;
      btn.style.webkitUserSelect="none"; btn.style.userSelect="none"; btn.style.webkitTouchCallout="none";
      btn.addEventListener("touchstart", function(){
        fired = false;
        if(!isOn()) return;
        timer = setTimeout(function(){ fired = true; fn(); }, 600);
      }, {passive:false});
      ["touchend","touchmove","touchcancel"].forEach(function(ev){
        btn.addEventListener(ev, function(){ if(timer){ clearTimeout(timer); timer = null; } }, {passive:true});
      });
      btn.addEventListener("click", function(e){
        if(fired){ e.preventDefault(); e.stopImmediatePropagation(); fired = false; }
      }, true);
    };
    var _choiceOverlay = function(title, options){
      var ov = document.createElement("div");
      ov.style.cssText = "-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:300;display:flex;align-items:flex-end;justify-content:center;";
      var box = document.createElement("div");
      box.style.cssText = "background:var(--card);border-radius:16px 16px 0 0;padding:16px;width:100%;max-width:480px;box-sizing:border-box;";
      var h = document.createElement("div");
      h.textContent = title;
      h.style.cssText = "font-size:16px;font-weight:700;text-align:center;margin-bottom:12px;color:var(--text);";
      box.appendChild(h);
      options.forEach(function(o){
        var b = document.createElement("button");
        b.textContent = o.label;
        b.style.cssText = "display:block;width:100%;padding:14px;margin-bottom:8px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:"+(o.danger?"var(--red)":"var(--text)")+";font-size:16px;cursor:pointer;";
        b.onclick = function(){ ov.remove(); o.fn(); };
        box.appendChild(b);
      });
      var c = document.createElement("button");
      c.textContent = "取消";
      c.style.cssText = "display:block;width:100%;padding:14px;border-radius:12px;border:0;background:transparent;color:var(--accent2);font-size:16px;font-weight:700;cursor:pointer;";
      c.onclick = function(){ ov.remove(); };
      box.appendChild(c);
      ov.appendChild(box);
      ov.onclick = function(e){ if(e.target === ov) ov.remove(); };
      document.body.appendChild(ov);
    };
    _longPress(_chgBtn, function(){ return !!chgOnly; }, function(){
      _choiceOverlay("批量清除", [
        {label:"清除變動標記", danger:true, fn:function(){
          var n = 0;
          if(DB && DB.days) Object.keys(DB.days).forEach(function(d){
            ["arrival","departure"].forEach(function(tk){
              ((DB.days[d] && DB.days[d][tk]) || []).forEach(function(f){
                f._sdate = d;
                if(isChangedFlight(tk, f)){ ackChange(tk, f); n++; }
              });
            });
          });
          _lpReset(); chgOnly = false; updateChgBtn(); render();
          if(typeof showToast === "function") showToast("已清除 " + n + " 班變動標記");
        }}
      ]);
    });
    _longPress(_starBtn, function(){ return !!starOnly; }, function(){
      var clearWatches = function(){ flightWatches = {}; saveFlightWatch(); };
      /* 批量清除四項（2026-12-24 跟後備站整理）：關注連備註／組數單獨／劃線標記／以上全部。
         每項只刪自己欄位，其餘（包括已讀 ack）不動；entry 空了才刪。 */
      var pruneWatch = function(k){
        var w = WATCH[k];
        if(w && !w.note && !w.stand && !w.team && !w.insp && !w.ackStand && !w.ackEst) delete WATCH[k];
      };
      var clearField = function(field){
        var n = 0;
        Object.keys(WATCH).forEach(function(k){ var w = WATCH[k]; if(w && w[field]){ n++; delete w[field]; pruneWatch(k); } });
        saveWatch();
        return n;
      };
      var done = function(msg){ _lpReset(); starOnly = false; updateStarBtn(); render(); if(typeof showToast === "function") showToast(msg); };
      _choiceOverlay("批量清除", [
        {label:"取消關注及清除備註", danger:true, fn:function(){ clearWatches(); clearField("note"); done("已取消關注及清除備註"); }},
        {label:"清除所有組數", danger:true, fn:function(){ var n = clearField("team"); done(n > 0 ? "已清除 " + n + " 班航班的組數" : "暫時沒有組數"); }},
        {label:"清除所有劃線標記", danger:true, fn:function(){ var n = clearField("insp"); done(n > 0 ? "已清除 " + n + " 班航班的劃線標記" : "暫時沒有劃線標記"); }},
        {label:"清除以上全部", danger:true, fn:function(){ clearWatches(); clearField("note"); clearField("team"); clearField("insp"); done("已清除關注、備註、組數及劃線標記"); }}
      ]);
    });
  }
  /* 關注中卡片：撳 chip 入面嘅 ✕ 即取消關注（主頁＋T1M 都有 #watchCard） */
  var _watchCard = $("watchCard");
  if(_watchCard) _watchCard.addEventListener("click", function(e){
    var t = e.target;
    if(!t || !t.closest) return;
    var bayEl = t.closest("[data-disarm-bay]");
    if(bayEl){
      var bay = bayEl.getAttribute("data-disarm-bay");
      try{ if(typeof disarmWatch === "function") disarmWatch(bay); }catch(err){}
      if(typeof showToast === "function") showToast("已取消關注 " + bay, true);
      render();
      return;
    }
    var flEl = t.closest("[data-disarm-flight]");
    if(flEl){
      var fkey = flEl.getAttribute("data-disarm-flight");
      try{ if(typeof disarmFlightWatch === "function") disarmFlightWatch(fkey); }catch(err){}
      var fidOnly = (fkey || "").split("|")[0];
      if(typeof showToast === "function") showToast("已取消關注 " + fidOnly, true);
      render();
    }
  });
  /* 客/貨兩段式切換（T1M 冇呢粒掣，留喺預設；nld 頁已刪，Batch5 清走強制貨運殘留） */
  (function(){
    var seg = $("modeSeg");
    if(!seg) return;
    function setMode(m){
      if(typeof T1M_AIRLINES !== "undefined" && T1M_AIRLINES) return; /* MED-23：T1M 切貨機無效，停留喺預設名單 */
      var isCargo = (m === "cargo");
      hideCargo = !isCargo; hidePax = isCargo;
      var btns = seg.querySelectorAll("button");
      for(var i=0;i<btns.length;i++){
        btns[i].classList.toggle("on", btns[i].getAttribute("data-mode") === m);
      }
      /* 轉完模式保留標題行顯示狀態（2026-12-20 跟後備站；規則同日期切換） */
      var _st = hdrState();
      expanded = false; render();
      scrollPreserveHdr(_st);
    }
    seg.addEventListener("click", function(e){
      var b = e.target.closest ? e.target.closest("button[data-mode]") : null;
      if(b) setMode(b.getAttribute("data-mode"));
    });
  })();
  var _showHas = $("showHas"); if(_showHas) _showHas.addEventListener("change", function(){ var _st=hdrState(); onlyHas = !!this.checked; expanded=false; render(); scrollPreserveHdr(_st); });
  var _hideCX = $("hideCX"); if(_hideCX) _hideCX.addEventListener("change", function(){ var _st=hdrState(); hideCX = !!this.checked; expanded=false; render(); scrollPreserveHdr(_st); });
  function toggleExpand(){
    if(!expanded){
      /* 展開前記住「而家」線喺畫面嘅位置，render 後放返同一位置，唔跳 */
      var nl = document.querySelector("tr.nowline");
      var top = nl ? nl.getBoundingClientRect().top : null;
      expanded = true; render();
      var nl2 = document.querySelector("tr.nowline");
      if(nl2 && top !== null) window.scrollTo(0, window.scrollY + nl2.getBoundingClientRect().top - top);
    }else{
      expanded = false; render();
      window.scrollTo({top:0, behavior:"smooth"});
    }
  }
  var _expandBtn = $("expandBtn"); if(_expandBtn) _expandBtn.addEventListener("click", toggleExpand);
  var _refreshBtn = $("refreshBtn");
  if(_refreshBtn) _refreshBtn.addEventListener("click", function(){
    /* 軟更新：拉 data.json + 溫度，唔 reload 成頁（PWA 下更可靠）；
       2026-10-21 起顯示結果（已更新 ✓／已是最新／更新失敗），唔再撳完唔知發生咩事 */
    var btn = this;
    btn.style.opacity = "0.5";
    doPullRefresh(function(status){
      btn.style.opacity = "";
      if(ptrLabel){
        ptrLabel.textContent = status === "updated" ? "已更新 ✓" : (status === "failed" ? "更新失敗" : "已是最新");
        ptrEl.classList.remove("refreshing");
        ptrEl.style.transition = "";
        ptrEl.style.transform = "translate(-50%,0px)";
        ptrEl.style.opacity = 1;
        setTimeout(function(){
          ptrHide();
          if(typeof jumpToTimeline === "function") jumpToTimeline(true);
        }, 800);
      }else if(typeof jumpToTimeline === "function") jumpToTimeline(true);
    });
  });

  /* 撳列展開（有備註先有反應） */
  var pressTimer = null, pressItem = null, suppressUntil = 0;
  /* 點開備註延遲（做法 1 修復雙擊，2026-11-17）：等 300ms 確認唔係雙擊先開編輯器；雙擊／跳轉／長按嗰陣取消（2026-11-20 由 400ms 縮到 300ms） */
  var noteOpenTimer = null, noteOpenKey = null;
  function cancelNoteOpen(){ if(noteOpenTimer){ clearTimeout(noteOpenTimer); noteOpenTimer = null; } noteOpenKey = null; }
  function rowFromEvent(e){
    var t = e.target;
    return (t && t.closest) ? t.closest("tr.rw") : null;
  }
  /* M22／L12：in-flight 鎖（純邏輯，可單元測試） */
  function makeBusyGuard(){
    var busy = false;
    return {
      isBusy: function(){ return busy; },
      acquire: function(){ if(busy) return false; busy = true; return true; },
      release: function(){ busy = false; }
    };
  }
  var followBusy = makeBusyGuard();
  /* 組數輸入（淨 T1M，跟後備站）：英文自動大寫＋前綴自動完成篩選膠囊；
     有內容嗰陣提示字換成保存＋刪除掣；點按組數框顯示選擇 */
  document.addEventListener("input", function(e){
    if(!TEAM_ON) return;
    if(e.target && e.target.id === "teamInput"){
      var up = e.target.value.toUpperCase();
      if(up !== e.target.value){
        var pos = e.target.selectionStart;
        e.target.value = up;
        try{ e.target.setSelectionRange(pos, pos); }catch(err){}
      }
      var tok = (e.target.value.split(/\s+/).pop() || "");
      var tc = $("teamChips");
      if(tc){
        if(tok){ tc.style.display = "block"; }
        tc.querySelectorAll(".teamchip[data-v]").forEach(function(c){
          c.style.display = (!tok || c.getAttribute("data-v").toUpperCase().indexOf(tok) === 0) ? "" : "none";
        });
        tc.querySelectorAll(".teamgroup").forEach(function(gr){
          if(!tok){ gr.style.display = "none"; return; }
          var any = false;
          gr.querySelectorAll(".teamchip[data-v]").forEach(function(c){ if(c.style.display !== "none") any = true; });
          gr.style.display = any ? "inline" : "none";
        });
      }
    }
    if(e.target && e.target.id === "teamInput" && e.target.value.trim()){
      var hint = $("teamHint");
      if(hint){
        var frag = document.createDocumentFragment();
        var sv = document.createElement("button");
        sv.className = "nbtn"; sv.setAttribute("data-act", "note-save");
        sv.setAttribute("style", "padding:6px 10px;font-size:13px;white-space:nowrap;border-color:var(--accent2);color:var(--accent2);");
        sv.textContent = "保存";
        var b = document.createElement("button");
        b.className = "nbtn"; b.id = "teamClearBtn";
        b.setAttribute("data-act", "team-clear");
        b.setAttribute("style", "padding:6px 10px;font-size:13px;white-space:nowrap;");
        b.textContent = "刪除";
        frag.appendChild(sv); frag.appendChild(b);
        hint.replaceWith(frag);
      }
    }
  });
  document.addEventListener("focusin", function(e){
    if(!TEAM_ON) return;
    if(e.target && e.target.id === "teamInput"){
      var tc = $("teamChips"); if(tc) tc.style.display = "block";
    }
  });
  /* 點開詳情原地展開（2026-12-23 用戶定案，取代捲到標題欄下第一行）：
     詳情完整喺可視區內就唔捲；俾畫面底／鍵盤遮住先捲最少距離露返出嚟，
     捲到盡都唔夠位（詳情高過可視區）就將航班行對齊標題欄底。 */
  function ensureDetailVisible(){
    if(!TEAM_ON) return; /* 淨 T1M，主頁零變動 */
    requestAnimationFrame(function(){
      var d = document.querySelector("#rows tr.drow");
      if(!d) return;
      var row = d.previousElementSibling;
      if(!row) return;
      var vv = window.visualViewport;
      /* getBoundingClientRect 係相對 visual viewport，唔好混 vv.offsetTop（layout 座標），
         混咗鍵盤彈出嗰陣會誤判行被遮、反方向捲，跳上跳落（2026-12-23） */
      var visTop = 0;
      var visBottom = vv ? vv.height : window.innerHeight;
      var th = document.querySelector("thead");
      var sb = document.querySelector(".stickybar");
      var obscuredTop = Math.max(visTop, th ? th.getBoundingClientRect().bottom : (sb ? sb.getBoundingClientRect().bottom : visTop));
      var rowRect = row.getBoundingClientRect();
      var dRect = d.getBoundingClientRect();
      /* 展開動畫未完嗰陣 drow 未到最終高度，用卡片 scrollHeight＋td 上下 padding 預計底邊 */
      var dd = d.querySelector(".ddetail");
      var finalH = dd ? dd.scrollHeight + 18 : d.offsetHeight; /* td 上下 padding 8+8＋卡邊框 2 */
      var predBottom = dRect.bottom + Math.max(0, finalH - d.offsetHeight);
      var delta = 0;
      if(rowRect.top < obscuredTop - 1){
        delta = rowRect.top - obscuredTop; /* 行俾標題欄遮住，捲返上去露出行 */
      }else if(predBottom > visBottom - 8){
        delta = Math.min(predBottom - (visBottom - 8), rowRect.top - obscuredTop);
      }
      if(Math.abs(delta) > 4) window.scrollTo({top: Math.max(0, window.scrollY + delta), behavior: "smooth"});
    });
  }
  /* 詳情輸入框聚焦彈鍵盤後，若詳情俾鍵盤遮住先捲（等鍵盤動畫完先量，
     iOS 自己已平移露到就唔再捲，避免雙重捲動） */
  /* 聚焦詳情輸入框：iOS 有時唔即刻平移，要打字先彈上嚟，下半屏輸入框俾鍵盤遮住（2026-12-23）。
     鍵盤彈出（visualViewport 縮細）嗰陣量輸入框實際位置：俾遮先一次過捲最少距離露出，
     iOS 已平移露到就唔捲，唔雙重捲動、唔跳上跳落。 */
  (function(){
    var target = null, timers = [];
    function reveal(){
      if(!target || document.activeElement !== target) return;
      var vv = window.visualViewport;
      var visBottom = vv ? vv.height : window.innerHeight;
      var r = target.getBoundingClientRect();
      var margin = 24;
      if(r.bottom > visBottom - margin){
        window.scrollTo(0, Math.max(0, window.scrollY + (r.bottom - (visBottom - margin))));
      }
    }
    function cleanup(){
      timers.forEach(clearTimeout); timers = [];
      if(window.visualViewport) visualViewport.removeEventListener("resize", reveal);
      target = null;
    }
    document.addEventListener("focusin", function(e){
      if(!TEAM_ON) return;
      var id = e.target && e.target.id;
      if(id !== "noteInput" && id !== "teamInput" && id !== "teamListInput") return;
      cleanup();
      target = e.target;
      try{ window.scrollTo(0, window.scrollY); }catch(err){}
      if(window.visualViewport) visualViewport.addEventListener("resize", reveal);
      [300, 550].forEach(function(ms){ timers.push(setTimeout(reveal, ms)); });
    });
    document.addEventListener("focusout", function(e){
      if(e.target === target) cleanup();
    });
  })();
  /* 詳情檢視收起動畫（2026-12-13 用戶要求統一）：同編輯器 commitNote 收起一樣，
     260ms 收起先 render；期間開新詳情就唔好俾延遲 render 抹走（renderIfIdle 擋）。 */
  function closeDetailAnimated(){
    detailKey = null;
    var drow = document.querySelector("tr.drow");
    var dd = drow ? drow.querySelector(".ddetail") : null;
    if(drow && dd){
      dd.style.maxHeight = dd.scrollHeight + "px";
      void dd.offsetHeight;
      drow.classList.add("closing");
      dd.style.maxHeight = "0px";
      setTimeout(function(){ renderIfIdle(); }, TEAM_ON ? 300 : 260);
    } else render();
  }
  var _rows = $("rows");
  if(_rows) _rows.addEventListener("click", function(e){
    if(Date.now() < suppressUntil) return;
    var t = e.target;
    if(!t || !t.closest) return;

    /* T1M 編輯中點詳情空白處：一次保存兼收起（跟後備站，唔使點兩次） */
    if(TEAM_ON && noteEditingKey && t.closest(".drow") && !t.closest("input,button,[data-act],a")){
      commitNote(t.closest(".drow"), true);
      return;
    }
    /* 先處理詳情區按鈕（保存／刪除）：佢哋喺 tr.drow 入面，唔係 tr.rw */
    var actEl = t.closest("[data-act]");
    if(actEl){
      var act = actEl.getAttribute("data-act");
      var it2 = null;
      for(var j=0;j<lastItems.length;j++){
        if(itemKey(lastItems[j]) === detailKey){ it2 = lastItems[j]; break; }
      }
      if(act === "note-save"){ commitNote(actEl); }
      else if(TEAM_ON && act === "team-clear"){
        var tInp2 = $("teamInput");
        if(tInp2) tInp2.value = "";
        commitNote(actEl);
      }
      else if(TEAM_ON && act === "team-group"){
        var gg = actEl.getAttribute("data-g");
        var grp = document.querySelector(".teamgroup[data-g='"+gg+"']");
        if(grp) grp.style.display = (grp.style.display === "none") ? "inline" : "none";
      }
      else if(TEAM_ON && act === "team-chip"){
        var tInp = $("teamInput");
        if(tInp){
          var cv = actEl.getAttribute("data-v") || "";
          var cur = tInp.value.split(/[\s,，、·]+/).filter(Boolean);
          if(cur.indexOf(cv) === -1 && cur.length < 2) cur.push(cv);
          tInp.value = cur.join(" ") + (cur.length < 2 ? " " : "");
          tInp.focus();
          /* 點選後重置篩選，全部膠囊重新顯示，第二組可直接點選 */
          var tc2 = $("teamChips");
          if(tc2){
            tc2.querySelectorAll(".teamchip[data-v]").forEach(function(c){ c.style.display = ""; });
            tc2.querySelectorAll(".teamgroup").forEach(function(gr){ gr.style.display = "none"; });
          }
          tInp.dispatchEvent(new Event("input", {bubbles:true}));
        }
      }
      else if(TEAM_ON && act === "team-edit-list"){
        var le = $("teamListEdit"); if(le) le.style.display = "block";
        var li = $("teamListInput"); if(li) li.focus();
      }
      else if(TEAM_ON && act === "team-save-list"){
        var li2 = $("teamListInput");
        var list = li2 ? li2.value.split(/[\s,，、]+/).map(function(x){ return x.trim().toUpperCase().slice(0,6); }).filter(function(x,i,a){ return x && a.indexOf(x) === i; }) : [];
        saveTeamPresets(list);
        if(typeof showToast === "function") showToast("今日組數清單已保存（" + list.length + " 個）");
        var keepNote = $("noteInput") ? $("noteInput").value : null;
        var keepTeam = $("teamInput") ? $("teamInput").value : null;
        render();
        if(keepNote !== null && $("noteInput")) $("noteInput").value = keepNote;
        if(keepTeam !== null && $("teamInput")) $("teamInput").value = keepTeam;
        var tc = $("teamChips"); if(tc) tc.style.display = "block";
      }
      else if(act === "note-edit" && it2){ var ek = itemKey(it2); if(!WATCH[ek]) WATCH[ek] = {}; detailKey = ek; if(TEAM_ON) detailAnimKey = ek; noteEditingKey = ek; noteFocus = false; render(); ensureDetailVisible(); }
      else if(act === "note-cancel" && it2){ deleteNote(it2.typ, it2.f); }
      else if(act === "copy-flight" && it2){ copyFlight(it2.typ, it2.f); }
      else if(act === "ack-change" && it2){ if(typeof ackChange === "function") ackChange(it2.typ, it2.f); render(); }
      else if(act === "flight-follow" && it2){
        var fid = opId(it2.f).toUpperCase();
        /* Batch2 A：disarm 只可以 disarm 顯示緊嗰個實例（sdate 對得上先）；
           另一日 watch 唔喺呢度取消，撳關注會俾覆寫保護拒絕＋toast 講明。 */
        var _miF = function(w){ return w && (!w.sdate || !it2.f._sdate || w.sdate === it2.f._sdate); };
        var fwKey = (typeof flightWatches !== "undefined" && _miF(flightWatches[fid]) && fid) || (typeof flightWatches !== "undefined" && _miF(flightWatches[fid + "|" + it2.typ]) && fid + "|" + it2.typ);
        if(fwKey){
          disarmFlightWatch(fwKey);
          if(noteEditingKey){
            /* 編輯備註中取消關注（主頁＋T1M，2026-12-24 同類一致性）：唔 render，免抹走未保存備註；淨更新掣／卡／星即時消失 */
            try{
              actEl.textContent = "關注";
              actEl.style.removeProperty("border-color");
              actEl.style.removeProperty("color");
            }catch(e){}
            try{ if(typeof updateWatchCard === "function") updateWatchCard(); }catch(e){}
            try{ if(typeof updateStarBtn === "function") updateStarBtn(); }catch(e){}
            try{
              var _drow2 = actEl.closest ? actEl.closest("tr.drow") : null;
              var _prow2 = _drow2 ? _drow2.previousElementSibling : null;
              var _fst2 = _prow2 ? _prow2.querySelector("td.fid .fst") : null;
              if(_fst2) _fst2.remove();
            }catch(e){}
          }else render();
        }
        else if(followBusy.isBusy()){
          /* M22：arm 緊嗰陣再撳唔做嘢，唔好重複 arm */
        } else {
          /* M22：armFlightWatch 係異步（先拉新數據）；arm 成功嗰陣佢內部 render 一次，外層唔再 render（免閃爍） */
          followBusy.acquire();
          try{ actEl.disabled = true; }catch(e){}
          /* Batch2 A：傳齊方向＋sdate 釘死顯示緊嗰個實例，唔掃三日估 */
          var ap = armFlightWatch(fid, false, {typ: it2.typ, sdate: it2.f._sdate || (DB && DB.dates ? DB.dates[dateIdx] : "")});
          if(ap && typeof ap.then === "function") ap.then(function(ok){
            followBusy.release();
            /* 2026-12-13：arm 成功後即刻更新個掣，唔等下一次 render——
               備註面板開住嗰陣（noteEditingKey 有值）armFlightWatchFromDB 會跳過 render 免抹走未保存備註，
               個掣就會停喺「關注」兼 disabled，用戶以為冇反應，要撳第二度先變「已關注」。
               淨改個掣本身，唔 render，唔會抹備註字；arm 失敗就解返鎖等用戶再試（失敗原因已有 toast 講明）。 */
            try{
              actEl.disabled = false;
              if(ok){ actEl.textContent = "已關注"; actEl.style.setProperty("border-color", "var(--accent2)"); actEl.style.setProperty("color", "var(--accent2)"); }
            }catch(e){}
          }, function(){ followBusy.release(); try{ actEl.disabled = false; }catch(e){} });
          else { followBusy.release(); render(); }
        }
      }
      else if(act === "hide-flight" && it2){ hideFlight(it2.typ, it2.f); render(); }
      else if(act === "pair-jump" && it2){
        /* 到開配對連結（2026-12-01，T1M 專頁）：跳去配對航班，開埋佢嘅備註頁 */
        var pr = null;
        try{ pr = findPairFlight(it2.typ, it2.f); }catch(e){ pr = null; }
        if(!pr) return;
        var pTyp = it2.typ === "arrival" ? "departure" : "arrival";
        /* 跳轉前先保存而家呢班嘅備註（如果編輯緊） */
        if(noteEditingKey){
          cancelNoteOpen();
          var drow0 = document.querySelector("tr.drow");
          commitNote(drow0 || null);
        }
        /* 配對航班喺邊日：用 getLists 嗰套 effClamped 邏輯（實際日期喺窗口內就用佢，否則用原定嗰日） */
        var pDay = pr.day, ed = null;
        try{ ed = effDate(pr.f); }catch(e){}
        var targetDate = (ed && DB.dates.indexOf(ed) !== -1) ? ed : pDay;
        var targetIdx = DB.dates.indexOf(targetDate);
        if(targetIdx === -1) targetIdx = dateIdx;
        /* 離開星掣模式＋清搜尋，確保配對航班喺列表入面見到 */
        if(starOnly){
          starOnly = false;
          try{ updateStarBtn(); }catch(e){}
          var mainEl = document.querySelector("main");
          if(mainEl) mainEl.style.minHeight = "";
        }
        if(chgOnly){
          chgOnly = false;
          try{ updateChgBtn(); }catch(e){}
          var mainEl2 = document.querySelector("main");
          if(mainEl2) mainEl2.style.minHeight = "";
        }
        if(query){
          query = "";
          try{ var qEl = $("q"); if(qEl){ qEl.value = ""; var sw = qEl.closest(".swrap"); if(sw) sw.classList.remove("hasq"); } }catch(e){}
        }
        /* 切日期 tab（如果配對航班喺另一日） */
        if(targetIdx !== dateIdx){
          dateIdx = targetIdx;
          var btns = document.querySelectorAll("#datePills button");
          for(var i=0;i<btns.length;i++) btns[i].classList.toggle("on", i===targetIdx);
        }
        expanded = false;
        /* key 用原定日期（pDay），同 getLists 掃嗰陣記低嘅 _sdate 一致 */
        detailKey = pDay + "|" + pTyp + "|" + opId(pr.f); if(TEAM_ON) detailAnimKey = detailKey;
        noteEditingKey = null;
        render();
        /* 跳去配對航班嗰行（置中，避開 sticky header） */
        var pKey = detailKey;
        setTimeout(function(){
          for(var j=0;j<lastItems.length;j++){
            if(itemKey(lastItems[j]) === pKey){
              var row = document.querySelector("tr.rw[data-k='"+j+"']");
              if(row) row.scrollIntoView({block:"center", behavior:"smooth"});
              break;
            }
          }
        }, 60);
      }
      return;
    }

    var row = rowFromEvent(e);
    if(!row) return;
    var it = lastItems[+row.getAttribute("data-k")];
    if(!it) return;
    /* 備註編輯緊：點航班 row 就保存兼關閉，唔使下下撳掣 */
    if(noteEditingKey){
      cancelNoteOpen();
      commitNote(row, true);
      return;
    }
    if(window.getSelection && window.getSelection().toString()) return;
    var k = itemKey(it);
    cancelNoteOpen();  /* 新一下 tap，之前排緊嘅開編輯器取消 */
    /* 2026-12-13 用戶要求（後備站同步 T1M）：詳情檢視開住撳另一班淨係收起，
       唔順手開埋撳嗰班。主頁唔郁，維持原本切換行為。 */
    if(window.__T1M_NO_WATCH && detailKey && detailKey !== k){ closeDetailAnimated(); return; }
    /* 撳冇備注嘅航班：等 300ms 確認唔係雙擊先開備註編輯器（做法 1，2026-11-17；唔自動彈鍵盤，點輸入框先彈；2026-11-20 由 400ms 縮到 300ms，單擊反應快啲，雙擊窗口同步縮到 300ms） */
    if(!hasNote(it.typ, it.f)){
      noteOpenKey = k;
      noteOpenTimer = setTimeout(function(){
        noteOpenTimer = null;
        var kk = noteOpenKey; noteOpenKey = null;
        if(!kk || noteEditingKey) return;
        if(!WATCH[kk]) WATCH[kk] = {};
        detailKey = kk; if(TEAM_ON) detailAnimKey = kk; noteEditingKey = kk; noteFocus = false;
        render(); ensureDetailVisible();
      }, TEAM_ON ? 200 : 300); /* T1M 單擊等待 200ms 跟後備站，主頁維持 300ms */
      return;
    }
    if(window.__T1M_NO_WATCH && detailKey === k){ closeDetailAnimated(); return; }
    detailKey = (detailKey === k) ? null : k;
    if(TEAM_ON && detailKey) detailAnimKey = detailKey;
    render(); ensureDetailVisible();
  });

  /* Web Push 訂閱 */
  (function(){
    var btn = $("pushSubBtn"), msg = $("pushSubMsg");
    if(!btn) return;
    var WORKER = "https://hkia-push.xiaojian-hk.workers.dev";
    function setMsg(t){ if(msg) msg.textContent = t; }
    function urlToUint8(b64){
      var pad = "=".repeat((4 - b64.length % 4) % 4);
      var b = (b64 + pad).replace(/-/g, "+").replace(/_/g, "/");
      var raw = atob(b);
      var out = new Uint8Array(raw.length);
      for(var i=0;i<raw.length;i++) out[i] = raw.charCodeAt(i);
      return out;
    }
    btn.addEventListener("click", async function(){
      if(!("serviceWorker" in navigator) || !("PushManager" in window)){ setMsg("唔支援"); return; }
      try{
        var reg = await navigator.serviceWorker.ready;
        var existing = await reg.pushManager.getSubscription();
        if(existing){
          // 已訂閱 → 取消訂閱
          setMsg("取消緊...");
          await existing.unsubscribe();
          setMsg("已取消"); btn.textContent = "🔔 啟用推送通知";
          return;
        }
        var perm = await Notification.requestPermission();
        if(perm !== "granted"){ setMsg("未允許"); return; }
        setMsg("訂閱緊...");
        var keyRes = await fetch(WORKER + "/push/vapid-public");
        var vapidPub = await keyRes.text();
        var sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlToUint8(vapidPub.trim()) });
        var _sj = sub.toJSON();
        try{ _sj.deviceId = localStorage.getItem("hkia-device-id") || ""; }catch(e){}
        /* M14：驗訂閱 POST 回應，伺服器拒收（非 2xx）就唔好顯示「已啟用」 */
        var subRes = await fetch(WORKER + "/push/subscribe", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(_sj)
        });
        if(!subRes.ok) throw new Error("伺服器拒絕訂閱（" + subRes.status + "）");
        setMsg("✅ 已啟用"); btn.textContent = "🔔 推送已啟用";
        /* Batch2 C：訂閱成功後補送現有本地 watches 去伺服器 */
        try{ if(window.__hkiaResyncWatches) window.__hkiaResyncWatches(); }catch(e){}
      }catch(e){ setMsg("失敗：" + (e.message || e)); }
    });
    (async function(){
      try{
        var reg = await navigator.serviceWorker.ready;
        var sub = await reg.pushManager.getSubscription();
        if(sub){ btn.textContent = "🔔 推送已啟用"; setMsg("已訂閱"); }
      }catch(e){}
    })();
  })();

  /* 長按：Bay 格=高亮同區泊位；航班編號=高亮相同 Bay（2026-11-29，B 金底）；其他位=加備註／手動泊位 */
  var pressOnBay = false, pressOnFid = false, pressOnTeam = false;
  function pressStart(e){
    if(pressTimer) clearTimeout(pressTimer);
    var row = rowFromEvent(e);
    if(!row) return;
    if(e.target.closest && (e.target.closest("[data-act]") || e.target.closest("a[href*='flightradar24']"))) return;
    var it = lastItems[+row.getAttribute("data-k")];
    if(!it) return;
    pressItem = it;
    pressOnBay = !!(e.target.closest && e.target.closest("td.bayc"));
    pressOnFid = !!(e.target.closest && e.target.closest("td.fid"));
    pressOnTeam = TEAM_ON && !!(e.target.closest && e.target.closest(".teamtxt"));
    /* 記低起始位，輕微郁唔當取消（Android 好易震） */
    var t0 = (e.touches && e.touches[0]) || e;
    pressSX = t0.clientX; pressSY = t0.clientY;
    pressTimer = setTimeout(function(){
      pressTimer = null;
      suppressUntil = Date.now() + 800;
      cancelNoteOpen();  /* 長按開編輯器：取消排緊嘅點開 */
      if(pressOnTeam){
        /* 長按組數膠囊：原地金底高亮同組航班，再長按切第二組／取消（淨 T1M，跟後備站） */
        var tlist = teamList(pressItem.typ, pressItem.f);
        var tv = tlist.filter(function(x){ return x !== hlTeam; })[0] || tlist[0] || "";
        if(tv){
          hlTeam = (hlTeam === tv) ? null : tv;
          render();
          if(typeof showToast === "function") showToast(hlTeam ? ("已高亮組數 " + tv + " 的航班，再長按取消") : "已取消組數高亮");
        }
      }else if(pressOnBay){
        var area = standArea(pressItem.typ, pressItem.f);
        if(area){ hlBay = null; hlArea = (hlArea === area) ? null : area; render(); }
      }else if(pressOnFid){
        /* T1M：長按航班編號乜都唔做（2026-12-01，跟後備站刪金底高亮）；主頁照舊金底高亮 */
        if(!window.__T1M_NO_WATCH){
          var bay = ((manualStand(pressItem.typ, pressItem.f) || pressItem.f.stand || "") + "").toUpperCase();
          if(bay && isRealBay(bay)){ hlArea = null; hlBay = (hlBay === bay) ? null : bay; render(); }
        }
      }else{
        var k = itemKey(pressItem);
        if(!WATCH[k]) WATCH[k] = {};
        detailKey = k; noteEditingKey = k; noteFocus = true;
        render();
      }
    }, 550);
  }
  function pressCancel(){ if(pressTimer){ clearTimeout(pressTimer); pressTimer = null; } pressItem = null; }
  /* 郁超過 12px 先當取消，輕微震唔理 */
  function pressMove(e){
    if(!pressTimer) return;
    var t0 = (e.touches && e.touches[0]) || e;
    if(Math.abs(t0.clientX - pressSX) > 12 || Math.abs(t0.clientY - pressSY) > 12) pressCancel();
  }
  var pressSX = 0, pressSY = 0;
  var rowsEl = $("rows");
  if(!rowsEl) rowsEl = { addEventListener: function(){} }; /* 防禦：冇 #rows 嗰陣下面啲 listener 唔好掟錯，bootLoad 照行 */
  rowsEl.addEventListener("touchstart", pressStart, {passive:true});
  rowsEl.addEventListener("touchend", pressCancel);
  rowsEl.addEventListener("touchcancel", pressCancel);
  rowsEl.addEventListener("touchmove", pressMove, {passive:true});
  rowsEl.addEventListener("mousedown", function(e){ if(e.button===0) pressStart(e); });
  rowsEl.addEventListener("mouseup", pressCancel);
  rowsEl.addEventListener("mousemove", pressMove);
  rowsEl.addEventListener("contextmenu", function(e){ if(rowFromEvent(e)) e.preventDefault(); });

  /* 左右滑：左滑加紅「/」（已巡視），右滑取消 */
  var swSX = 0, swSY = 0, swRow = null, swipedAt = 0;
  rowsEl.addEventListener("touchstart", function(e){
    var row = rowFromEvent(e);
    if(!row){ swRow = null; return; }
    var t = e.touches && e.touches[0];
    if(t){ swSX = t.clientX; swSY = t.clientY; swRow = row; }
  }, {passive:true});
  rowsEl.addEventListener("touchend", function(e){
    if(!swRow) return;
    var row = swRow; swRow = null;
    var t = e.changedTouches && e.changedTouches[0];
    if(!t) return;
    var dx = t.clientX - swSX, dy = t.clientY - swSY;
    if(Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
    swipedAt = Date.now();
    var it = lastItems[+row.getAttribute("data-k")];
    if(!it) return;
    var lvl = inspLevel(it.typ, it.f);
    var want = Math.max(0, Math.min(2, lvl + (dx < 0 ? 1 : -1)));
    if(want === lvl) return;
    setInspLevel(it.typ, it.f, want);
    suppressUntil = Date.now() + 800;
    tapTimes.length = 0;
    render();
  });
  rowsEl.addEventListener("touchcancel", function(){ swRow = null; });

  /* 橫向手勢由網頁接管：一起勢就 preventDefault，唔俾瀏覽器搶去做返回／前進 */
  var hSX = 0, hSY = 0, hId = null, hLock = null;
  document.addEventListener("touchstart", function(e){
    if(e.touches.length !== 1){ hId = null; return; }
    var t = e.touches[0];
    hId = t.identifier; hSX = t.clientX; hSY = t.clientY; hLock = null;
  }, {passive:true});
  document.addEventListener("touchmove", function(e){
    if(hId === null) return;
    if(e.touches.length > 1){ hId = null; return; }  /* 第二指加入：放棄橫向鎖定，唔好 preventDefault 阻住 pinch */
    var t = null;
    for(var i = 0; i < e.touches.length; i++) if(e.touches[i].identifier === hId) t = e.touches[i];
    if(!t) return;
    var dx = t.clientX - hSX, dy = t.clientY - hSY;
    if(hLock === null){
      if(Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      hLock = (Math.abs(dx) > Math.abs(dy) * 1.5) ? "h" : "v";
    }
    if(hLock === "h") e.preventDefault();
  }, {passive:false});
  document.addEventListener("touchend", function(){ hId = null; }, {passive:true});
  document.addEventListener("touchcancel", function(){ hId = null; }, {passive:true});

  /* 備註編輯器開住嗰陣，滑動屏幕即保存兼關閉（同點一下一樣）：淨 T1M（2026-12-01；後備站 2026-11-30 已有，主頁未加）
     淨係認垂直碌屏（|dy|>12 且 |dy|>|dx|），橫向滑動係巡視標記唔關；
     喺詳情行入面開始嘅觸摸唔計（打字／郁游標唔關）；鍵盤彈出嗰陣程式式捲動唔會觸發（冇 touchmove） */
  if(window.__T1M_NO_WATCH){
    var noteScrollId = null, noteScrollSX = 0, noteScrollSY = 0;
    document.addEventListener("touchstart", function(e){
      if(e.touches.length !== 1){ noteScrollId = null; return; }
      var t = e.touches[0];
      noteScrollId = t.identifier; noteScrollSX = t.clientX; noteScrollSY = t.clientY;
    }, {passive:true});
    document.addEventListener("touchmove", function(e){
      if(noteScrollId === null || (!noteEditingKey && !detailKey)) return; /* 2026-12-13：有備註詳情檢視都滑動收起，同編輯器一致 */
      if(e.touches.length > 1){ noteScrollId = null; return; }
      var t = null;
      for(var i = 0; i < e.touches.length; i++) if(e.touches[i].identifier === noteScrollId) t = e.touches[i];
      if(!t) return;
      /* 喺備註編輯器（詳情行）入面開始嘅觸摸唔計 */
      if(e.target && e.target.closest && e.target.closest(".drow")) return;
      var dx = t.clientX - noteScrollSX, dy = t.clientY - noteScrollSY;
      if(Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)){
        noteScrollId = null;
        cancelNoteOpen();
        var drow = document.querySelector("tr.drow");
        if(noteEditingKey){ commitNote(drow || null, true); }
        else{
          /* 詳情檢視（有備註未入編輯）：滑動收起，收起動畫同編輯器一樣 */
          detailKey = null;
          var dd = drow ? drow.querySelector(".ddetail") : null;
          if(drow && dd){
            dd.style.maxHeight = dd.scrollHeight + "px";
            void dd.offsetHeight;
            drow.classList.add("closing");
            dd.style.maxHeight = "0px";
            setTimeout(function(){ renderIfIdle(); }, 260);
          } else render();
        }
      }
    }, {passive:true});
    document.addEventListener("touchend", function(){ noteScrollId = null; }, {passive:true});
    document.addEventListener("touchcancel", function(){ noteScrollId = null; }, {passive:true});
  }

  /* 下拉更新：在頂部向下拉，鬆手更新數據＋跳返時間線 */
  var ptrEl = $("ptr"), ptrSpin = ptrEl && ptrEl.querySelector(".ptrspin"), ptrLabel = ptrEl && ptrEl.querySelector(".ptrlabel");
  var pId = null, pSX = 0, pSY = 0, pPull = 0, pActive = false, pRefreshing = false, ptrAteTap = false;
  function ptrShow(dy, refreshing){
    if(!ptrEl) return;
    if(refreshing){
      ptrEl.classList.add("refreshing");
      ptrEl.style.transition = "";
      ptrEl.style.transform = "translate(-50%,0px)";
      ptrEl.style.opacity = 1;
      ptrSpin.style.transform = "";
      ptrLabel.textContent = "更新中…";
      return;
    }
    ptrEl.classList.remove("refreshing");
    var show = Math.min(dy * 0.55, 58);
    ptrEl.style.transition = "none";
    ptrEl.style.transform = "translate(-50%," + (show - 80) + "px)";
    ptrEl.style.opacity = Math.min(1, dy / 48);
    ptrSpin.style.transform = "rotate(" + Math.min(dy * 4, 360) + "deg)";
    ptrLabel.textContent = dy > 70 ? "放開更新" : "下拉更新";
  }
  function ptrHide(){
    if(!ptrEl) return;
    ptrEl.classList.remove("refreshing");
    ptrEl.style.transition = "";
    ptrEl.style.transform = "translate(-50%,-80px)";
    ptrEl.style.opacity = 0;
  }
  document.addEventListener("touchstart", function(e){
    if(pRefreshing || pActive) return;
    if(e.touches.length !== 1) return;
    var t0 = e.touches[0];
    var inSticky = false;
    var sb = document.querySelector(".stickybar");
    if(sb){
      var r = sb.getBoundingClientRect();
      if(t0.clientY >= r.top && t0.clientY <= r.bottom) inSticky = true;
    }
    if(window.scrollY > 0 && !inSticky) return;
    if($("aboutOverlay").classList.contains("open")) return;
    if(document.activeElement === q) return;
    var t = e.touches[0];
    pId = t.identifier; pSX = t.clientX; pSY = t.clientY; pPull = 0; pActive = true;
  }, {passive:true});
  document.addEventListener("touchmove", function(e){
    if(!pActive || pRefreshing) return;
    if(e.touches.length > 1){ pActive = false; pPull = 0; ptrHide(); return; }  /* 第二指加入：放棄下拉，唔好 preventDefault 阻住 pinch */
    var t = null;
    for(var i=0;i<e.touches.length;i++) if(e.touches[i].identifier === pId) t = e.touches[i];
    if(!t){ pActive = false; return; }
    var dx = t.clientX - pSX, dy = t.clientY - pSY;
    if(dy <= 0 || Math.abs(dx) > dy * 1.2){ pActive = false; pPull = 0; ptrHide(); return; }
    e.preventDefault();
    pPull = Math.min(dy, 150);
    ptrShow(pPull, false);
  }, {passive:false});
  document.addEventListener("touchend", function(e){
    if(!pActive) return;
    pActive = false;
    var pulled = pPull; pPull = 0;
    if(pulled > 12){
      ptrAteTap = true;
      tapTimes.length = 0; lastTapT = 0;
      suppressUntil = Date.now() + 800;
    }
    if(pRefreshing){ ptrHide(); return; }
    if(pulled > 70){
      pRefreshing = true;
      ptrShow(0, true);
      doPullRefresh(function(status){
        pRefreshing = false;
        if(ptrEl){
          ptrEl.classList.remove("refreshing");
          ptrSpin.style.transform = "";
          ptrLabel.textContent = status === "updated" ? "已更新 ✓" : (status === "failed" ? "更新失敗" : "已是最新");
          ptrEl.style.transition = "";
          ptrEl.style.transform = "translate(-50%,0px)";
          ptrEl.style.opacity = 1;
        }
        setTimeout(function(){
          ptrHide();
          jumpToTimeline(true);
        }, 800);
      });
    }else{
      ptrHide();
    }
  }, {passive:true});
  /* H2：fetchDataJson() 本身冇 timeout，用 Promise.race 做逾時；
     逾時只係唔再等，底層 fetch 之後完成亦唔會寫 DB，唔會倒退數據 */
  var BOOT_LOAD_TIMEOUT_MS = 15000;
  function fetchDataJsonTimeout(ms){
    var timeoutMs = ms || BOOT_LOAD_TIMEOUT_MS;
    return Promise.race([
      fetchDataJson(),
      new Promise(function(_, reject){
        setTimeout(function(){ reject(new Error("載入逾時（" + Math.round(timeoutMs / 1000) + " 秒）")); }, timeoutMs);
      })
    ]);
  }
  function doPullRefresh(done){
    /* H2：唔好因 !DB 早退——DB 係 null 嗰陣呢度就係首次載入嘅救生路（下拉／撳掣重試） */
    if(window.__hkiaCheckTemp) window.__hkiaCheckTemp(); /* 順手更新機場溫度 */
    var hadDB = !!DB;
    fetchDataJsonTimeout()
      .then(function(d){
        /* M12：淨係新過現有 DB 嗰陣先覆蓋，舊回應唔好倒退數據；DB 係 null 嗰陣任何有效數據都接受 */
        if(d && d.generated_at && d.dates && d.days && (!DB || !DB.generated_at || d.generated_at > DB.generated_at)){
          if(typeof mergeOldEst === "function") mergeOldEst(d); /* M16：新數據覆寫前留返舊 est */
          DB = d;
          var hts = $("headTs"); if(hts) hts.textContent = headTsText(d.generated_at); checkStale(d.generated_at);
          if(typeof buildDates==="function") buildDates();
          if(!hadDB){
            /* 首次載入成功：畫出嚟＋停返時間線（同 bootLoad 成功嗰套一樣） */
            render();
            if(typeof scrollToEightAbove === "function") scrollToEightAbove();
            if(watchCount() || flightWatchCount()){
              checkBayWatch(); checkFlightWatch();
            }
            if(typeof checkT1MChangeAlerts==='function') checkT1MChangeAlerts(); if(typeof checkTeamGaps==='function') checkTeamGaps();
            flushAlerts();
          }else{
            checkBayWatch(); checkFlightWatch(); if(typeof checkT1MChangeAlerts==='function') checkT1MChangeAlerts(); if(typeof checkTeamGaps==='function') checkTeamGaps(); flushAlerts();
            /* 2026-12-07：手動更新後重畫個表——之前淨換 DB 唔畫，個表仲係舊數據（CX654／CX589 E 變唔到 L，撳第二下先變）；
               跟返 checkFlightUpdate 嗰套 guard：開緊詳情／打緊備註／搜尋緊／overlay 開緊嗰陣唔畫，唔打斷用戶；
               畫完留返原位，唔跳返時間線 */
            if(!detailKey && !noteEditingKey && document.activeElement !== q && !overlay.classList.contains("open")){
              var sy = window.scrollY;
              render();
              if(sy) window.scrollTo(0, sy);
            }
          }
          done("updated");
        }else{
          /* DB 仲係 null（數據無效／唔新）：依然未載入，唔好話「已是最新」 */
          done(!DB ? "failed" : "latest");
        }
      })
      .catch(function(){ done("failed"); });
  }

  /* 連點兩下跳返時間線 */
  var tapTimes = [];
  var lastTapT = 0, lastTapX = 0, lastTapY = 0;
  /* 放大狀態下嘅雙擊交返俾瀏覽器原生還原（H1）：縮放 >1 時唔 preventDefault、唔跳轉 */
  function isZoomed(){
    try{ return !!(window.visualViewport && window.visualViewport.scale > 1); }catch(e){ return false; }
  }
  document.addEventListener("touchend", function(e){
    if(ptrAteTap){ ptrAteTap = false; return; }
    if(e.touches && e.touches.length > 0) return;  /* 仲有手指未離開（例如 pinch 鬆一隻）：唔當係撳 */
    if(isZoomed()){ tapTimes.length = 0; lastTapT = 0; return; }
    var now = Date.now();
    if(now - swipedAt < 500) return;
    tapTimes.push(now);
    while(tapTimes.length && now - tapTimes[0] > 800) tapTimes.shift();
    var tc = e.changedTouches && e.changedTouches[0];
    var x = tc ? tc.clientX : -9999, y = tc ? tc.clientY : -9999;
    var isDbl = (tapTimes.length === 2) && (now - lastTapT < (TEAM_ON ? 200 : 300)) &&
                ((x-lastTapX)*(x-lastTapX) + (y-lastTapY)*(y-lastTapY) < 1600);
    lastTapT = now; lastTapX = x; lastTapY = y;
    if(isDbl){
      e.preventDefault();  /* 禁雙擊放大：所有雙擊都食咗，瀏覽器唔會再放大；已放大嗰陣上面 isZoomed 已放行還原 */
      cancelNoteOpen();  /* 雙擊：取消排緊嘅開編輯器（第一下 tap 排咗） */
      suppressUntil = Date.now() + 600;  /* 擋埋第二下嘅 click，唔好再排過 */
      if(!noteEditingKey &&
         !$("aboutOverlay").classList.contains("open") &&
         document.activeElement !== q &&
         !(e.target.closest && e.target.closest("input,button,thead"))){
        jumpToTimeline();
      }
    }
  }, {passive:false});
  /* dblclick 做後備：上面 touchend 漏咗（冇 preventDefault）嗰陣先會觸發 */
  document.addEventListener("dblclick", function(e){
    if(isZoomed()) return;
    e.preventDefault();  /* 禁雙擊放大：見上（dblclick 後備路徑） */
    if(noteEditingKey) return;
    if($("aboutOverlay").classList.contains("open")) return;
    if(document.activeElement === q) return;
    if(e.target.closest && e.target.closest("input,button,thead")) return;
    jumpToTimeline();
  });

  /* 雙擊跳返時間線：未展開就返頂；展開緊就唔收起，淨係將 nowline 捲返時間線位置附近；
     2026-11-20：雙擊同時更新數據（skipRefresh=1 嗰陣唔做，留返畀啱啱撳完更新掣／下拉嗰啲，唔好重複拉兩次） */
  function jumpToTimeline(skipRefresh){
    cancelNoteOpen();  /* 跳轉嗰陣取消排緊嘅開編輯器 */
    if($("aboutOverlay").classList.contains("open")) return;
    if(document.activeElement === q || noteEditingKey) return;
    if(!skipRefresh && typeof doPullRefresh === "function"){
      doPullRefresh(function(status){
        if(typeof showToast === "function") showToast(status === "updated" ? "已更新 ✓" : (status === "failed" ? "更新失敗" : "已是最新"));
      });
    }
    if(query){ window.scrollTo({top:0, behavior:"smooth"}); return; }
    if(dateIdx !== 1){
      dateIdx = 1;
      var btns = document.querySelectorAll("#datePills button");
      for(var i=0;i<btns.length;i++) btns[i].classList.toggle("on", i===1);
      expanded = false; detailKey = null; noteEditingKey = null;
      render();
      scrollToEightAbove();
      return;
    }
    render();
    if(!expanded){ scrollToEightAbove(); return; }
    var nl = document.querySelector("tr.nowline");
    if(!nl){ scrollToEightAbove(); return; }
    var rw = document.querySelector("tr.rw");
    var rowH = rw ? rw.getBoundingClientRect().height : 34;
    var xr = document.querySelector("tr.xrow");
    var xH = xr ? xr.getBoundingClientRect().height : 0;
    var thr = document.querySelector("thead th");
    if(!thr){ scrollToEightAbove(); return; }
    var thRect = thr.getBoundingClientRect();
    var wantTop = thRect.top + thRect.height + xH + 8 * rowH;
    window.scrollTo(0, window.scrollY + (nl.getBoundingClientRect().top - wantTop));
  }

  /* 2026-12-20 切換保留標題行顯示狀態（跟後備站 build 0619，規則同日期切換） */
  function hdrState(){ var h=document.querySelector("header"); return {vis: window.scrollY < (h?h.offsetHeight:60), h: h?h.offsetHeight:60}; }
  function scrollPreserveHdr(st){
    if(st.vis){ window.scrollTo(0,0); return; }
    if(typeof dateIdx!=="undefined" && dateIdx!==1){ window.scrollTo(0, st.h + 4); return; } /* +4 理由見 20-render 日期切換 */
    scrollToEightAbove();
  }
  /* 捲到「時間線上 8 班」嘅位置 */
  function scrollToEightAbove(){
    var nl = document.querySelector("tr.nowline");
    var thr = document.querySelector("thead th");
    if(nl && thr){
      /* 動態搵 nowline，上面留 8 班（唔 hardcode index） */
      var rw = document.querySelector("tr.rw");
      var rowH = rw ? rw.getBoundingClientRect().height : 34;
      var thRect = thr.getBoundingClientRect();
      var wantTop = thRect.top + thRect.height + 8 * rowH;
      window.scrollTo(0, window.scrollY + (nl.getBoundingClientRect().top - wantTop));
    }else{
      window.scrollTo(0, 0);
    }
  }


  /* 主題 */
  var icoSun = $("icoSun"), icoMoon = $("icoMoon");
  function syncThemeUI(){
    var t = document.documentElement.getAttribute("data-theme") || "dark";
    var isLight = (t === "light");
    if(icoSun) icoSun.style.display = isLight ? "none" : "";
    if(icoMoon) icoMoon.style.display = isLight ? "" : "none";
    var old = document.querySelector('meta[name="theme-color"]');
    if(old) old.parentNode.removeChild(old);
    var mc = document.createElement("meta");
    mc.setAttribute("name", "theme-color");
    mc.setAttribute("content", isLight ? "#ffffff" : ((typeof T1M_LOCAL_WATCH !== "undefined" && T1M_LOCAL_WATCH) ? "#1f1f1f" : "#0b1c2c"));
    document.head.appendChild(mc);
  }
  syncThemeUI();
  var _themeBtn = $("themeBtn");
  if(_themeBtn) _themeBtn.addEventListener("click", function(){
    var cur = document.documentElement.getAttribute("data-theme");
    var next = (cur === "light") ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try{ localStorage.setItem("hkia-theme", next); }catch(e){}
    syncThemeUI();
  });

  /* 關於 */
  /* T1M 變動通知開關（2026-12-19）：淨本機，唔同步伺服器、唔推送 */
  (function(){
    if(typeof T1M_LOCAL_WATCH === "undefined" || !T1M_LOCAL_WATCH) return;
    var KEY = "hkia-t1m-chgalert-v1";
    var cfg = { on:false, bay:true, delay:true };
    try{ var o = JSON.parse(localStorage.getItem(KEY)); if(o) cfg = o; }catch(e){}
    var els = { on: $("chgAlertOn"), bay: $("chgAlertBay"), delay: $("chgAlertDelay") };
    if(!els.on) return;
    els.on.checked = !!cfg.on; els.bay.checked = cfg.bay !== false; els.delay.checked = cfg.delay !== false;
    var _card = $("aboutPushCard");
    if(_card) _card.classList.toggle("push-off", !cfg.on); /* 設計 A：總開關關閉收起子開關 */
    function sync(){
      cfg = { on: els.on.checked, bay: els.bay.checked, delay: els.delay.checked };
      var _card2 = $("aboutPushCard");
      if(_card2) _card2.classList.toggle("push-off", !cfg.on);
      try{ localStorage.setItem(KEY, JSON.stringify(cfg)); }catch(e){}
      if(typeof showToast === "function") showToast(cfg.on ? "變動通知已開啟" : "變動通知已關閉");
      if(cfg.on && typeof checkT1MChangeAlerts === "function"){ checkT1MChangeAlerts(); if(typeof flushAlerts === "function") flushAlerts(); }
    }
    els.on.addEventListener("change", sync);
    els.bay.addEventListener("change", sync);
    els.delay.addEventListener("change", sync);
  })();
  /* T1M 推送（2026-12-25 隱藏開關）：長按關於標題 2 秒顯示推送卡，記住解鎖。
     獨立 Worker hkia-t1m-push 做檢查；訂閱共用主頁 VAPID（同域名共用 SW，
     新 VAPID 會頂走主頁訂閱），派送經主頁 Worker relay。主頁模式零變動。 */
  (function(){
    if(typeof T1M_LOCAL_WATCH === "undefined" || !T1M_LOCAL_WATCH) return;
    var KEY = "hkia-t1m-push-v1";
    var cfg = { unlocked:false, on:false, bay:true, delay:true, remind:true, change:false };
    try{ var o = JSON.parse(localStorage.getItem(KEY)); if(o) cfg = Object.assign(cfg, o); }catch(e){}
    var card = $("t1mPushCard"); if(!card) return;
    var els = { on:$("t1mPushOn"), bay:$("t1mPushBay"), delay:$("t1mPushDelay"), remind:$("t1mPushRemind"), change:$("t1mPushChange") };
    function save(){ try{ localStorage.setItem(KEY, JSON.stringify(cfg)); }catch(e){} }
    function paint(){
      card.hidden = !cfg.unlocked;
      els.on.checked = !!cfg.on; els.bay.checked = cfg.bay !== false; els.delay.checked = cfg.delay !== false;
      els.remind.checked = cfg.remind !== false; els.change.checked = !!cfg.change;
      card.classList.toggle("push-off", !cfg.on);
    }
    var title = $("aboutTitle"), pressT = null;
    if(title){
      var start = function(){ pressT = setTimeout(function(){ cfg.unlocked = true; save(); paint(); if(typeof showToast === "function") showToast("推送設定已顯示"); }, 2000); };
      var cancel = function(){ if(pressT){ clearTimeout(pressT); pressT = null; } };
      title.addEventListener("touchstart", start, {passive:true});
      title.addEventListener("touchend", cancel); title.addEventListener("touchmove", cancel);
      title.addEventListener("mousedown", start); title.addEventListener("mouseup", cancel); title.addEventListener("mouseleave", cancel);
    }
    function devId(){ try{ return localStorage.getItem("hkia-device-id") || ""; }catch(e){ return ""; } }
    function urlToUint8(b64){ var pad = "=".repeat((4 - b64.length % 4) % 4); var raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/")); var out = new Uint8Array(raw.length); for(var i=0;i<raw.length;i++) out[i] = raw.charCodeAt(i); return out; }
    var syncTimer = null;
    window.__t1mPushSync = function(){
      if(!cfg.on) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(async function(){
        try{
          var reg = await navigator.serviceWorker.ready;
          var sub = await reg.pushManager.getSubscription();
          if(!sub) return;
          var watches = [];
          try{
            var fw = JSON.parse(localStorage.getItem("hkia-t1m-flightwatch-v1") || "null");
            var flights = (fw && fw.flights) || {};
            Object.keys(flights).forEach(function(k){
              var parts = k.split("|"), w = flights[k] || {};
              watches.push({ id: parts[0], typ: parts[1] || "departure", date: w.date || "", sdate: w.sdate || "", seenBay: w.seenBay || "", rem: w.rem || 0, seenEst: (w.seenEst === undefined ? undefined : w.seenEst) });
            });
          }catch(e){}
          await fetch("https://hkia-t1m-push.xiaojian-hk.workers.dev/t1m/sync", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ deviceId: devId(), endpoint: sub.endpoint, keys: (sub.toJSON() || {}).keys || null, cfg: cfg, watches: watches })
          });
        }catch(e){}
      }, 800);
    };
    async function enable(){
      if(!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("不支援推送");
      var perm = await Notification.requestPermission();
      if(perm !== "granted") throw new Error("未允許通知");
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if(!sub){
        var keyRes = await fetch("https://hkia-push.xiaojian-hk.workers.dev/push/vapid-public");
        var vapidPub = (await keyRes.text()).trim();
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlToUint8(vapidPub) });
      }
      var sj = sub.toJSON(); sj.deviceId = devId();
      var r1 = await fetch("https://hkia-push.xiaojian-hk.workers.dev/push/subscribe", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(sj) });
      if(!r1.ok) throw new Error("訂閱失敗 " + r1.status);
      window.__t1mPushSync();
    }
    async function onChange(){
      cfg = { unlocked: cfg.unlocked, on: els.on.checked, bay: els.bay.checked, delay: els.delay.checked, remind: els.remind.checked, change: els.change.checked };
      save(); paint();
      if(cfg.on){
        try{ await enable(); if(typeof showToast === "function") showToast("T1M 推送已開啟"); }
        catch(e){ cfg.on = false; save(); paint(); if(typeof showToast === "function") showToast("開啟失敗：" + (e.message || e)); }
      }else{
        try{ await fetch("https://hkia-t1m-push.xiaojian-hk.workers.dev/t1m/off", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ deviceId: devId() }) }); }catch(e){}
        if(typeof showToast === "function") showToast("T1M 推送已關閉");
      }
      if(cfg.on) window.__t1mPushSync();
    }
    [els.on, els.bay, els.delay, els.remind, els.change].forEach(function(el){ el.addEventListener("change", onChange); });
    paint();
    if(cfg.on) window.__t1mPushSync(); /* 開頁同步訂閱／關注，防靜默失效 */
  })();
  var _rhBtn = $("restoreHiddenBtn");
  if(_rhBtn) _rhBtn.addEventListener("click", function(){
    var n = 0;
    try{ if(typeof unhideAllFlights === "function") n = unhideAllFlights(); }catch(e){}
    _rhBtn.textContent = T1M_LOCAL_WATCH ? "恢復顯示已隱藏航班" : "還原隱藏航班";
    try{ showToast(n > 0 ? (T1M_LOCAL_WATCH ? "已恢復顯示 " + n + " 班已隱藏航班" : "已還原 " + n + " 班已隱藏航班") : "沒有已隱藏的航班"); }catch(e){}
    try{ render(); }catch(e){}
  });
  var overlay = $("aboutOverlay");
  var abBtn = $("aboutBtn");
  if(abBtn && overlay) abBtn.addEventListener("click", function(){ overlay.classList.add("open"); });
  var abClose = $("aboutClose");
  if(abClose && overlay) abClose.addEventListener("click", function(){ overlay.classList.remove("open"); });
  if(overlay) overlay.addEventListener("click", function(e){ if(e.target===overlay) overlay.classList.remove("open"); });

  window.addEventListener("resize", function(){
    setBarH();
    /* 星掣開緊嗰陣，轉向／改窗口大細會令 innerHeight 變，main 嘅 minHeight 要跟住更新，唔係頁面可能矮過視窗、捲動夾返頂、header 彈出 */
    if(typeof starOnly !== "undefined" && starOnly){
      var m = document.querySelector("main");
      if(m) m.style.minHeight = window.innerHeight + "px";
    }
  });
  /* 瀏覽器唔好自動還原舊 scroll 位，定位由我哋控制 */
  try{ history.scrollRestoration = "manual"; }catch(e){}
  setBarH();
  /* 保險：遲啲再量多次（字體／內容載入後高度可能變） */
  setTimeout(setBarH, 500);
  setTimeout(setBarH, 2000);

  /* 載入（如果鎖住咗，等解鎖先行） */
  function bootLoad(){
    if(window.__hkiaLocked){
      window.addEventListener("hkia-unlocked", function h(){ window.removeEventListener("hkia-unlocked", h); bootLoad(); });
      return;
    }
  /* loading 狀態：落緊 data.json 嗰陣顯示 */
  $("rows").innerHTML = "<tr><td colspan='6' style='text-align:center;color:var(--muted);padding:32px;border-right:1px solid var(--row-line);'><div><img src='plane-icon.png' style='height:48px;width:auto;margin-bottom:10px;' alt=''></div>正在載入航班數據中…</td></tr>";
  fetchDataJsonTimeout()
    .then(function(d){
      DB = d;
      if(!DB.dates || !DB.days) throw new Error("bad data");
      dateIdx = 1;
      $("headTs").textContent = headTsText(d.generated_at);
      checkStale(d.generated_at);
      if(typeof buildDates==="function") buildDates();
      render();
      /* 開頁停喺時間線上 8 班（上面仲有 10 班，要碌上去先見） */
      scrollToEightAbove();
      /* 還原提醒：同上次見過嘅比較，有新航班入 bay 就彈 banner */
      if(watchCount() || flightWatchCount()){
        checkBayWatch(); checkFlightWatch(); if(typeof checkT1MChangeAlerts==='function') checkT1MChangeAlerts(); if(typeof checkTeamGaps==='function') checkTeamGaps();
      }
      flushAlerts();
    })
    .catch(function(e){
      // 數據載入失敗就留喺本站，唔跳去後備站：跳過去係另一個 origin，登入記錄（t1m-auth／hkia-auth-v3）唔見咗會彈密碼；而且後備站嗰邊用同一條數據鏈，跳過去都攞唔到
      /* H2：加「撳一下重試」掣，撳一下再跑 bootLoad，唔使 reload 成頁 */
      $("rows").innerHTML = "<tr><td colspan='6' style='text-align:center;color:var(--red);padding:24px;'>載入失敗："+esc(e.message)+"<br><button id='retryLoadBtn' class='nbtn' style='margin-top:12px;padding:8px 16px;font-size:14px;'>撳一下重試</button></td></tr>";
      var rb = $("retryLoadBtn");
      if(rb) rb.addEventListener("click", function(){ bootLoad(); });
    });
  }
  bootLoad();

  /* .ts 行而家時間（大鐘）：每秒跳一次；數據更新時間由 headTs（updHM）顯示，唔係呢度 */
  /* M24：用 HKT（同 10-core.js nowHHMM() 一樣：getTimezoneOffset()+480），唔用裝置本地時區 */
  function hktNowParts(d){
    var hkt = new Date(d.getTime() + (d.getTimezoneOffset() + 480) * 60000);
    return { h: hkt.getHours(), m: hkt.getMinutes(), s: hkt.getSeconds(), wd: hkt.getDay() };
  }
  /* LED 七段管時鐘（2026-11-28）：#tsNow 係 6 個七段管數字＋2 個冒號，青綠（跟網站 accent2）。 */
  var LED_MAP = {"0":"abcdef","1":"bc","2":"abged","3":"abgcd","4":"fgbc","5":"afgcd","6":"afgedc","7":"abc","8":"abcdefg","9":"abcdfg"};
  var ledDigits = [], ledColons = [];
  function buildLedClock(){
    var tn = $("tsNow");
    if(!tn) return;
    tn.innerHTML = "";
    ledDigits = []; ledColons = [];
    var layout = ["d","d",":","d","d",":","d","d"];
    for (var i = 0; i < layout.length; i++) {
      if (layout[i] === ":") {
        var c = document.createElement("span");
        c.className = "lcolon";
        c.innerHTML = "<i></i><i></i>";
        tn.appendChild(c);
        ledColons.push(c);
      } else {
        var d = document.createElement("span");
        d.className = "seg";
        d.innerHTML = '<i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><i class="e"></i><i class="f"></i><i class="g"></i>';
        tn.appendChild(d);
        ledDigits.push(d);
      }
    }
  }
  function ledSet(el, val){
    var on = LED_MAP[val] || "";
    var segs = ["a","b","c","d","e","f","g"];
    for (var k = 0; k < segs.length; k++) {
      el.querySelector("." + segs[k]).classList.toggle("on", on.indexOf(segs[k]) >= 0);
    }
  }
  function tickTsNow(){
    var tn = $("tsNow");
    if(!tn) return;
    var p = hktNowParts(new Date());
    var pad = function(n){ return (n < 10 ? "0" : "") + n; };
    var str = pad(p.h) + pad(p.m) + pad(p.s);
    for (var i = 0; i < 6 && i < ledDigits.length; i++) {
      ledSet(ledDigits[i], str[i]);
    }
    for (var j = 0; j < ledColons.length; j++) {
      ledColons[j].classList.toggle("blink", p.s % 2 === 0);
    }
    /* 星期幾單字（2026-11-28）：跟 HKT 日期，每秒更新一次（跨午夜自動轉）。 */
    var wdEl = $("tsWday");
    if (wdEl) wdEl.textContent = ["週日","週一","週二","週三","週四","週五","週六"][p.wd];
    /* 2026-12-07：每分鐘重檢數據新鮮度一次（淨 T1M，主頁唔郁） */
    if (p.s === 0 && typeof T1M_AIRLINES !== "undefined" && T1M_AIRLINES && typeof checkStale === "function" && typeof DB !== "undefined" && DB && DB.generated_at) {
      checkStale(DB.generated_at);
    }
  }
  buildLedClock();
  tickTsNow();
  /* 2026-11-29：對齊牆鐘秒邊界，唔好用 setInterval(1000)——setInterval 唔跟秒邊界，
     頁面時鐘會成日比手機慢一截（手機喺 12:00:06.000 跳秒，頁面要到 12:00:06.700 先跳，
     睇落就係慢一秒）。每次由而家時間計返下一個秒邊界，唔會累積漂移。 */
  (function scheduleTick(){
    var delay = 1000 - (Date.now() % 1000);
    setTimeout(function(){
      if(!document.hidden) tickTsNow();
      scheduleTick();
    }, delay);
  })();

  /* 靜默更新 */
  var lastActive = Date.now();
  ["touchstart","touchmove","mousedown","keydown","wheel","scroll"].forEach(function(ev){
    window.addEventListener(ev, function(){ lastActive = Date.now(); }, {passive:true});
  });
  function checkFlightUpdate(){
    if(document.visibilityState !== "visible") return;
    if(!DB){
      /* H2：DB 未載入（開頁失敗），靜默試一次首次載入；detail／note guard 唔擋首次載入，
         但 render 嗰陣要尊重用戶正在打備註／開緊詳情／搜尋緊嘅狀態，唔好打斷佢哋 */
      fetchDataJsonTimeout()
        .then(function(d){
          if(d && d.generated_at && d.dates && d.days){
            DB = d;
            var hts = $("headTs"); if(hts) hts.textContent = headTsText(d.generated_at);
            checkStale(d.generated_at);
            if(typeof buildDates==="function") buildDates();
            if(!detailKey && !noteEditingKey && document.activeElement !== q && !overlay.classList.contains("open")){
              render();
              if(typeof scrollToEightAbove === "function") scrollToEightAbove();
            }
            checkBayWatch(); checkFlightWatch(); if(typeof checkT1MChangeAlerts==='function') checkT1MChangeAlerts(); if(typeof checkTeamGaps==='function') checkTeamGaps(); flushAlerts();
          }
        })
        .catch(function(){});
      return;
    }
    /* 2026-12-13：面板開住／搜尋緊／overlay 開住都照攞數據照檢查彈 banner，
       淨係唔重畫（下面 _busy 守衛）——之前成個停低，撳完關注面板仲開住，
       泊位變咗都唔彈，要閂面板等下一轉。跟後備站一致。 */
    fetchDataJsonTimeout()
      .then(function(d){
        /* M12：淨係新過現有 DB 嗰陣先覆蓋，舊回應唔好倒退數據 */
        if(d && d.generated_at && d.dates && d.days && (!DB.generated_at || d.generated_at > DB.generated_at)){
          var sy = window.scrollY, keepEx = expanded;
          if(typeof mergeOldEst === "function") mergeOldEst(d); /* M16：新數據覆寫前留返舊 est */
          DB = d;
          $("headTs").textContent = headTsText(d.generated_at);
          checkStale(d.generated_at);
          if(typeof buildDates==="function") buildDates();
          /* Batch4 第17項：fetch 之前 check 過 guard 唔夠——等數據期間用戶
             可能啱啱開咗詳情／打緊備註／搜尋緊，render 前要再 check 一次，
             唔係會重畫抹走未存備註。DB 照更新，畫面等用戶閂咗先跟。 */
          var _busy = !!(detailKey || noteEditingKey || document.activeElement === q || overlay.classList.contains("open"));
          if(!_busy){
            render();
            if(keepEx){ expanded = true; render(); }
          }
          checkBayWatch(); checkFlightWatch(); if(typeof checkT1MChangeAlerts==='function') checkT1MChangeAlerts(); if(typeof checkTeamGaps==='function') checkTeamGaps(); flushAlerts();
          /* 2026-12-05：T1M 更新嗰陣留喺原位，唔拉返時間線（後備站同步）；主頁維持原樣 */
          if(!_busy){
            if(window.__T1M_NO_WATCH){ if(sy) window.scrollTo(0, sy); }
            else if(keepEx || query){ if(sy) window.scrollTo(0, sy); }
            else scrollToEightAbove();
          }
        }
      })
      /* 2026-12-10：切 app 返嚟嗰陣網絡可能未 ready，fetch 失敗唔好靜默放棄——2 秒後再試一次。
         只試一次；T1M 閘住，主頁唔郁。 */
      .catch(function(){ if(typeof T1M_AIRLINES !== "undefined" && T1M_AIRLINES){ setTimeout(function(){ if(!document.hidden) checkFlightUpdate(); }, 2000); } });
  }
  setInterval(function(){
    if(Date.now() - lastActive < 60000 && !watchCount() && !flightWatchCount()) return;
    checkFlightUpdate();
  }, 3*60*1000);
  document.addEventListener("visibilitychange", function(){
    /* H2：唔好因 !DB 擋住——切返嚟都要試一次首次載入，唔係 DB 係 null 就永遠死 */
    if(document.visibilityState === "visible"){
      checkFlightUpdate();
      if(window.__hkiaCheckTemp) window.__hkiaCheckTemp();
    }
  });
  /* 2026-12-10：切去別的 app 再返嚟唔自動更新（後備站同病，T1M 同步修）——iOS PWA 恢復嗰陣
     visibilitychange 有時唔出，或者出嗰陣網絡未 ready，fetch 靜默失敗就永遠唔更新。
     加多兩個觸發點補底：focus（切 app 返嚟實出）＋pageshow（bfcache 還原都出）。
     T1M 閘住，主頁唔郁。 */
  if(typeof T1M_AIRLINES !== "undefined" && T1M_AIRLINES){
    window.addEventListener("focus", function(){ checkFlightUpdate(); });
    window.addEventListener("pageshow", function(){ checkFlightUpdate(); });
  }
  /* 標題欄長按隱藏方向（主頁 hkiaflight.html＋T1M t1m.html）——雙擊跳關注頁已取消（2026-11-30，改用星掣） */
  (function(){
    var thead = document.querySelector("thead");
    if(!thead) return;
    /* 長按到港=淨到港，長按離港=淨離港，再長按返正常；門檻 600ms */
    if(/(^\/$|^\/hkiaflight$|index\.html$|hkiaflight\.html$|t1m\.html$)/.test(location.pathname)){
      var ths = thead.querySelectorAll("th");
      function toggleDirMode(side){
        dirMode = (dirMode === side) ? "both" : side;
        var all = thead.querySelectorAll("th");
        if(all[0]) all[0].classList.toggle("on", dirMode === "arr");
        if(all[1]) all[1].classList.toggle("on", dirMode === "dep");
        var _st = hdrState();
        expanded = false; render();
        scrollPreserveHdr(_st);
        if(typeof showToast === "function") showToast(dirMode === "arr" ? "只顯示到港航班" : dirMode === "dep" ? "只顯示離港航班" : "已恢復全部顯示");
      }
      function bindDirPress(th, side){
        var timer = null;
        function start(){
          if(timer) clearTimeout(timer);
          timer = setTimeout(function(){
            timer = null;
            toggleDirMode(side);
          }, 600);
        }
        function cancel(){ if(timer){ clearTimeout(timer); timer = null; } }
        th.addEventListener("touchstart", start, {passive:true});
        th.addEventListener("touchend", cancel);
        th.addEventListener("touchmove", cancel);
        th.addEventListener("touchcancel", cancel);
        th.addEventListener("mousedown", start);
        th.addEventListener("mouseup", cancel);
        th.addEventListener("mouseleave", cancel);
      }
      if(ths[0]) bindDirPress(ths[0], "arr");
      if(ths[1]) bindDirPress(ths[1], "dep");
      thead.addEventListener("contextmenu", function(e){ e.preventDefault(); });
    }
  })();

/* iOS 鍵盤工具欄（^ v ✓）留底修復（2027-01-02 用戶截圖：鍵盤已收、淨返工具欄，撳 ✓ 無反應）：
   iOS 撳 ✓／向下滑收鍵盤只收鍵盤，輸入框仲係 focus，工具欄就留低變孤兒。
   偵測鍵盤由開變收（visualViewport 高度返返接近 innerHeight）就令輸入框失焦，
   工具欄跟住消失；另外鍵盤已收但輸入框仲 focus 嗰陣，點按輸入框以外任何位置都即刻失焦。
   打字期間（鍵盤開住）完全唔郁，唔影響搜尋／備註／組數輸入。 */
(function(){
  var IDS = { q:1, noteInput:1, teamInput:1, teamListInput:1, gatePw:1 };
  function focusedInput(){
    var ae = document.activeElement;
    return (ae && IDS[ae.id]) ? ae : null;
  }
  function kbGap(){
    var vv = window.visualViewport;
    return vv ? (window.innerHeight - vv.height) : 0;
  }
  var kbWasOpen = false, closeTimer = null;
  function checkKb(){
    var gap = kbGap();
    if(gap > 140){ kbWasOpen = true; if(closeTimer){ clearTimeout(closeTimer); closeTimer = null; } return; }
    if(kbWasOpen && gap < 90){
      kbWasOpen = false;
      if(closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function(){
        closeTimer = null;
        var ae = focusedInput();
        if(ae && kbGap() < 90) ae.blur();
      }, 120);
    }
  }
  if(window.visualViewport){
    visualViewport.addEventListener("resize", checkKb);
    visualViewport.addEventListener("scroll", checkKb);
  }
  document.addEventListener("focusin", function(e){
    if(e.target && IDS[e.target.id]){ kbWasOpen = kbGap() > 140; setTimeout(checkKb, 400); setTimeout(checkKb, 800); }
  });
  document.addEventListener("touchstart", function(e){
    var ae = focusedInput();
    if(!ae) return;
    if(kbGap() > 90) return; /* 鍵盤開住：唔搶焦點，照舊流程 */
    var t = e.target;
    if(t === ae) return;
    if(t && t.closest && t.closest(".drow")) return; /* 詳情內按鈕／膠囊照舊行 commit 流程 */
    ae.blur();
  }, {passive:true, capture:true});
})();
