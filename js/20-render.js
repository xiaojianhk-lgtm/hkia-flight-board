/* HKIA flight board - 20-render.js */

  function render(){
    if(TEAM_ON) clearTeamsIfNewDay(); /* 組數 05:00 日界線清空（淨 T1M） */
    if(!$("rows") || !$("expandBar") || !$("expandBtn")) return;  /* L2：必要元素缺失就早退，免 crash */
    var items = merged();
    /* 而家位置（sk 時間軸，同排序一致；時間線同 50 班 window 都用佢） */
    var now2 = nowHHMM(), nowMin = toMin(now2);
    var divPos = items.length;
    for(var j=0;j<items.length;j++){
      var tj = eff(items[j].f);
      if(tj && tj !== "—" && items[j].sk >= nowMin){ divPos = j; break; }
    }
    /* 今日：時間線之前 18 班開始顯示 60 班（上面18班，下面42班）；開頁／雙擊停喺上8班位置 */
    var largeMode = window.__hkiaLarge && window.__hkiaLarge();
    var pageN = largeMode ? 30 : 60;
    var aboveN = largeMode ? 12 : 18;
    var start = 0, showN = pageN;
    if(!expanded && !query && dateIdx === 1 && items.length){
      showN = Math.min(pageN, items.length);
      start = Math.max(0, Math.min(divPos - aboveN, items.length - showN));
    }
    /* Batch4 第17項：開緊詳情／打緊備註嗰班跌出 60 班 window（時間線碌動／
       刷新後位置變）唔好即刻閂詳情抹走未存備註——班機仲喺 items 入面就
       挪 window 包返佢；真係唔喺列表（篩選走咗／數據冇咗）先閂。 */
    if(detailKey && !expanded && !query && dateIdx === 1 && items.length > showN){
      var _dIdx = items.map(itemKey).indexOf(detailKey);
      if(_dIdx >= 0 && (_dIdx < start || _dIdx >= start + showN)){
        start = _dIdx < start ? _dIdx : _dIdx - showN + 1;
        start = Math.max(0, Math.min(start, items.length - showN));
      }
    }
    var list = expanded ? items : items.slice(start, start + showN);
    lastItems = list;
    if(detailKey && list.map(itemKey).indexOf(detailKey) === -1){ detailKey = null; noteEditingKey = null; }

    /* 而家分隔線（只限今天） */
    var showNow = (dateIdx === 1 && items.length > 0);
    var teamLast = TEAM_ON ? teamLastMap() : {}; /* 同組最後一班膠囊轉國泰綠（淨 T1M） */
    var nowLabel = showNow ? now2 : "";
    divPos = Math.max(0, divPos - start);

    var html = (items.length > showN)
      ? "<tr class='xrow'><td colspan='6'><button class='xrowbtn'>"+(expanded?"收起":"展開全部 "+items.length+" 班航班")+"</button></td></tr>"
      : "";
    for(var i=0;i<list.length;i++){
      if(showNow && i === divPos){
        html += "<tr class='nowline'><td colspan='6'><div class='nl'><span>"+esc(nowLabel)+"</span></div></td></tr>";
      }
      var it = list[i], f = it.f, typ = it.typ;
      var hn = hasNote(typ, f);
      /* 關注星：有備註就淨出備註圖示（備註會自動關注，唔重複出）；冇備註但有航班關注先出 ★ */
      var fwId = ""; try{ fwId = opId(f).toUpperCase(); }catch(e){}
      var isFw = false;
      try{ if(typeof flightWatches !== "undefined" && (flightWatches[fwId] || flightWatches[fwId + "|" + typ])) isFw = true; }catch(e){}
      /* 隔行底色按航班次序定 alt、唔計詳情行，開合唔閃（淨 T1M，跟後備站；主頁維持 nth-child） */
      var _altPos = (items.length > showN ? 1 : 0) + i + ((showNow && i >= divPos) ? 1 : 0) + 1;
      var cls = "rw"+((TEAM_ON && _altPos % 2 === 0) ? " alt" : "")+(typ==="arrival"?" arr":" dep")+(hn?" noted":"")+(f.cancelled?" cancelled":"")+((TEAM_ON && hlTeam && teamList(typ,f).indexOf(hlTeam)!==-1)?" teamhl":"");
      var key = itemKey(it);
      var ilv = inspLevel(typ, f);
      var adir = "<span class='adir'>"+(typ==="arrival"?"↓":"↑")+"</span>";
      var fidCell = "<td class='fid'>"+(typ==="arrival"?adir:"")+"<span class='fidtxt"+(ilv>=1?" insp-ell":"")+"'>"+esc(opId(f))+"</span>"+dateTag(f)+badge(f)+(hn?"<span class='nst'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/><path d='M14 2v6h6'/><path d='M16 13H8'/><path d='M16 17H8'/></svg></span>":"")+(!hn && isFw?"<span class='nst fst'><svg viewBox='0 0 24 24' fill='currentColor' stroke='currentColor' stroke-width='1' stroke-linejoin='round'><polygon points='12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2'/></svg></span>":"")+"</td>";
      /* v225：有本地機尾號先畫兩行細字，冇／出錯一律畫返航點（50-reg.js 載入失敗都唔會死頁） */
      var apcHtml = "<td class='apc'>"+esc(apCode(typ,f))+"</td>";
      try{ if(typeof regApcCell === "function") apcHtml = regApcCell(typ,f); }catch(e){}
      /* 組數顯示（淨 T1M，2026-12-21 跟後備站改版）：淺灰色條＋淺灰膠囊（淺色 #bbb、深色 #666）、長按才亮同組、Bay 不圈；主頁 teamOf 回空，輸出同舊版一樣 */
      var teamCell = "<td class='tcol'>"+(teamOf(typ,f)?"<span class='teamtxt' style='border-color:"+(teamLast[key] ? "var(--cxgreen);color:var(--cxgreen)" : "var(--teamgrey,#bbb)")+(teamList(typ,f).length>1?";font-size:10px;padding:1px 5px":"")+"'>"+esc(teamDisplay(typ,f))+"</span>":"")+"</td>";
      var bayCell = "<td class='bayc'>"+standHtml(typ,f)+"</td>";
      var teamBar = teamOf(typ,f) ? " style='border-left:4px solid var(--teamgrey,#bbb)'" : "";
      var rowKeyAttr = TEAM_ON ? " data-key='"+esc(key)+"'" : "";
      if(typ === 'arrival'){
        html += "<tr class='"+cls+"'"+teamBar+" data-k='"+i+"'"+rowKeyAttr+">"+fidCell+"<td></td>"+
                apcHtml+
                "<td class='time tcol'><span class='twrap"+(ilv>=2?" insp-ell":"")+"'>"+arrTimeHtml(f)+"</span></td>"+teamCell+
                bayCell+"</tr>";
      }else{
        html += "<tr class='"+cls+"'"+teamBar+" data-k='"+i+"'"+rowKeyAttr+"><td>"+adir+"</td>"+fidCell+
                apcHtml+
                teamCell+"<td class='time tcol'><span class='twrap"+(ilv>=2?" insp-ell":"")+"'>"+depTimeHtml(f)+"</span></td>"+
                bayCell+"</tr>";
      }
      if(detailKey === key){
        html += "<tr class='drow'><td colspan='6'><div class='ddetail'>"+detailInner(typ,f)+"</div></td></tr>";
      }
    }
    if(showNow && divPos >= list.length){
      html += "<tr class='nowline'><td colspan='6'><div class='nl'><span>"+esc(nowLabel)+"</span></div></td></tr>";
    }
    /* M1：搜尋零結果時，睇下其他日期 tab 有冇（提示＋一撳跳轉；搜尋本身維持只限當前 tab） */
    if(!list.length && query && DB && DB.dates){
      var curDi = dateIdx, hintDates = [];
      for(var hd=0; hd<DB.dates.length; hd++){
        if(hd === curDi) continue;
        dateIdx = hd;
        var hg = getLists();
        if(hg.arr.length || hg.dep.length) hintDates.push(hd);
      }
      dateIdx = curDi;
      if(hintDates.length){
        var htxt = "「" + esc(query) + "」唔喺" + (DATE_NAMES[curDi] || "今日");
        var hbtns = hintDates.map(function(hd){
          return "<button class='xrowbtn' data-hintdate='" + hd + "'>去" + (DATE_NAMES[hd] || DB.dates[hd]) + "睇</button>";
        }).join(" ");
        html += "<tr class='xrow'><td colspan='6'><span style='color:var(--muted)'>" + htxt + "</span> " + hbtns + "</td></tr>";
      }
    }
    /* Batch5：有已隱藏已取消航班嗰陣，列表底出低調細掣還原（冇隱藏就乜都唔出） */
    var _hiddenN = 0;
    try{ _hiddenN = Object.keys(HIDDEN).length; }catch(e){}
    if(_hiddenN){
      html += "<tr class='xrow'><td colspan='6'><button data-unhideall='1' style='background:none;border:none;color:var(--muted);font-size:12px;text-decoration:underline;text-underline-offset:2px;padding:10px;cursor:pointer;'>還原已隱藏取消航班（" + _hiddenN + "）</button></td></tr>";
    }
    /* 重畫會移除詳情輸入框：先失焦，免 iOS 鍵盤工具欄（^ v ✓）變孤兒留喺底部撳唔走（2027-01-02） */
    try{ var _fae = document.activeElement; if(_fae && (_fae.id === "noteInput" || _fae.id === "teamInput" || _fae.id === "teamListInput")) _fae.blur(); }catch(e){}
    $("rows").innerHTML = html;
    var _ub = document.querySelector("#rows [data-unhideall]");
    if(_ub) _ub.addEventListener("click", function(){
      var n = (typeof unhideAllFlights === "function") ? unhideAllFlights() : 0;
      render();
      if(n && typeof showToast === "function") showToast("已還原 " + n + " 班已隱藏航班");
    });

    /* 同一班機有兩行（延誤跨日）嗰陣會有兩個輸入框：逐個掛 Enter 監聽，撳 Enter 嗰陣傳返嗰個輸入框，等 commitNote 讀啱格 */
    var nis = document.querySelectorAll("#rows input.noteinput");
    for(var ni2 = 0; ni2 < nis.length; ni2++){
      nis[ni2].addEventListener("keydown", function(ev){
        if(ev.key !== "Enter") return;
        ev.preventDefault();
        if(ev.target.id === "teamListInput"){
          var b = document.querySelector("[data-act='team-save-list']");
          if(b) b.click();
        } else commitNote(ev.target);
      });
    }
    var ni = $("noteInput") || $("standInput");
    if(noteFocus){ noteFocus = false; try{ if(ni) ni.focus(); }catch(e){} }

    var total = items.length;
    if(total > showN){
      $("expandBar").style.display = "";
      $("expandBtn").textContent = expanded ? "收起" : "展開全部 "+total+" 班航班";
    }else{
      $("expandBar").style.display = "none";
    }
    setBarH();
    var xb = document.querySelector("#rows .xrowbtn:not([data-hintdate])");
    if(xb) xb.addEventListener("click", toggleExpand);
    var hb = document.querySelectorAll("#rows [data-hintdate]");
    for(var hi=0; hi<hb.length; hi++){
      (function(btn){
        btn.addEventListener("click", function(){
          var di = parseInt(btn.getAttribute("data-hintdate"), 10);
          if(isNaN(di) || !DB || !DB.dates || di < 0 || di >= DB.dates.length) return;
          dateIdx = di; expanded = false; detailKey = null;
          try{ buildDates(); }catch(e){}
          render();
        });
      })(hb[hi]);
    }
    /* 星掣（2026-11-21）：每次 render 更新星掣狀態＋數字章 */
    try{ if(typeof updateStarBtn === "function") updateStarBtn(); }catch(e){}
    /* 詳情平滑滑下展開（2026-12-22）：淨用戶點開嗰次（detailAnimKey 對得上）先動畫，
       由 0 高＋透明滑到實際高度；動畫完清走 inline max-height，之後內容變高（組數膠囊等）唔受限 */
    if(TEAM_ON && detailAnimKey && detailAnimKey === detailKey){
      var _dd = document.querySelector("#rows tr.drow .ddetail");
      if(_dd){
        detailAnimKey = null;
        var _h = _dd.scrollHeight;
        var _td = _dd.parentElement;
        /* 起點要真 0 高：卡片 padding／邊框同 td padding 一齊由 0 展開，唔係一出就跳約34px再停一停 */
        _dd.style.maxHeight = "0px"; _dd.style.opacity = "0";
        _dd.style.paddingTop = "0px"; _dd.style.paddingBottom = "0px"; _dd.style.borderWidth = "0px";
        if(_td){ _td.style.paddingTop = "0px"; _td.style.paddingBottom = "0px"; }
        void _dd.offsetHeight;
        _dd.style.maxHeight = _h + "px"; _dd.style.opacity = "1";
        _dd.style.paddingTop = ""; _dd.style.paddingBottom = ""; _dd.style.borderWidth = "";
        if(_td){ _td.style.paddingTop = ""; _td.style.paddingBottom = ""; }
        setTimeout(function(){ _dd.style.maxHeight = ""; _dd.style.opacity = ""; }, 320);
      }
      /* drow 未入 DOM（配對跳轉要展開全部再 render）就留住旗，下次 render 先播 */
    }else if(detailAnimKey && detailAnimKey !== detailKey){
      detailAnimKey = null;
    }

    /* 變動掣（2026-12-08，T1M）：每次 render 更新 ! 掣狀態＋數字章；主頁冇 #chgBtn，函數會即刻 return，唔影響主頁 */
    try{ if(typeof updateChgBtn === "function") updateChgBtn(); }catch(e){}
    /* 關注中卡片：每次 render 更新卡片（主頁＋T1M 都有 #watchCard） */
    try{ if(typeof updateWatchCard === "function") updateWatchCard(); }catch(e){}
    /* 搜尋框班數（2026-11-23）：獨立元素顯示而家呢日到港／離港班數（跟返現行篩選＋搜尋字串；唔係 placeholder，所以打字嗰陣都唔會隱藏） */
    try{
      if(DB && DB.dates && DB.days){
        var _g = getLists();
        var _qc = $("qcounts");
        if(_qc){
          if(TEAM_ON){
            _qc.textContent = "(Arr:" + _g.arr.length + "/Dep:" + _g.dep.length + ")";
            var _qi = $("q");
            if(_qi){
              var _hasq = _qi.parentElement && _qi.parentElement.classList.contains("hasq");
              _qi.style.paddingRight = ((_hasq ? 42 : 10) + _qc.offsetWidth + 10) + "px";
            }
          }else _qc.textContent = "（到港" + _g.arr.length + "班/離港" + _g.dep.length + "班）";
        }
        /* 主頁頭頂計數：T1M 冇 #adCount 會 skip；唔加返呢行主頁會永遠顯示「—」 */
        var _ac = $("adCount");
        if(_ac) _ac.textContent = "到港 " + _g.arr.length + " / 離港 " + _g.dep.length;
      }
    }catch(e){}
  }

  /* 保存備註／手動泊位。srcEl（可選）：觸發保存嗰個元素（保存掣／輸入框／航班行）。
     同一班機有兩行（延誤跨日）嗰陣會有兩個輸入框（id 重複），唔可以直接用
     getElementById 攞第一個——要讀返觸發嗰行詳情入面嗰個，否則打咗嘅字會唔見。 */
  function commitNote(srcEl, animate){
    var ni = null, si = null, k = noteEditingKey;
    var gapTeams = null, gapUndo = null; /* 組數有改先喺保存後檢查時間差；gapUndo 供提示「取消」撤銷（淨 T1M） */
    noteEditingKey = null;
    var wrap = null;
    if(srcEl && srcEl.closest){
      wrap = srcEl.closest(".drow");
      if(!wrap && srcEl.classList && srcEl.classList.contains("rw")){
        var nx = srcEl.nextElementSibling;
        if(nx && nx.classList && nx.classList.contains("drow")) wrap = nx;
      }
    }
    var ti = null;
    if(wrap){
      var inp = wrap.querySelector("input.noteinput");
      if(inp){ if(inp.id === "standInput") si = inp; else ni = inp; }
      if(TEAM_ON) ti = wrap.querySelector("#teamInput");
    }
    if(!ni) ni = $("noteInput");
    if(!si) si = $("standInput");
    if(TEAM_ON && !ti) ti = $("teamInput");
    if(k){
      WATCH[k] = WATCH[k] || {};
      var hadNote = !!(WATCH[k] && WATCH[k].note);
      var oldTeam = (WATCH[k] && WATCH[k].team) || "";
      if(ni){ var v = ni.value.trim(); if(v) WATCH[k].note = v; else delete WATCH[k].note; }
      if(si){ var s = si.value.trim().toUpperCase(); if(s) WATCH[k].stand = s; else delete WATCH[k].stand; }
      if(TEAM_ON && ti){
        /* 組數保存（跟後備站）：空格／逗號分隔、自動大寫、每組限 6 字、最多兩組 */
        var parts = ti.value.split(/[\s,，、·]+/).map(function(x){ return x.trim().toUpperCase().slice(0,6); }).filter(function(x,i,a){ return x && a.indexOf(x) === i; }).slice(0,2); /* 去重 */
        if(parts.length){ WATCH[k].team = parts.join(" "); parts.forEach(pushTeamRecent); }
        else delete WATCH[k].team;
        var newTeam = (WATCH[k] && WATCH[k].team) || "";
        if(newTeam !== oldTeam){
          gapTeams = (oldTeam + " " + newTeam).split(/\s+/).filter(function(x,i,a){ return x && a.indexOf(x) === i; });
          gapUndo = {key: k, oldTeam: oldTeam, newTeam: newTeam};
        }
      }
      var hasNoteNow = !!(WATCH[k] && WATCH[k].note);
      if(!WATCH[k].note && !WATCH[k].stand && !(TEAM_ON && WATCH[k].team) && !WATCH[k].insp && !WATCH[k].ackStand && !WATCH[k].ackEst) delete WATCH[k]; /* Batch2 E：有 ack 唔刪 entry；T1M 有組數都唔刪 */
      saveWatch();
      if(TEAM_ON){ detailKey = null; try{ var _ae=document.activeElement; if(_ae && (_ae.id==="noteInput"||_ae.id==="teamInput"||_ae.id==="teamListInput")) _ae.blur(); }catch(e){} } /* T1M：保存收起、收鍵盤唔捲位（2026-12-23） */
      else if(!(WATCH[k] && WATCH[k].note)) detailKey = null;
      /* 備註 ↔ 關注聯動：新加備註自動關注；刪備註嗰陣若果關注係自動加嘅就一齊取消 */
      if(hasNoteNow && !hadNote && typeof syncNoteWatch === "function") syncNoteWatch(k, true);
      else if(!hasNoteNow && hadNote && typeof syncNoteWatch === "function") syncNoteWatch(k, false);
    }
    /* 收起畫（B 方案，2026-12-01）：面板會關閉嗰陣先做 250ms 收起，否則即刻 render */
    if(animate && detailKey === null){
      var drow = document.querySelector("tr.drow");
      if(drow){
        var dd = drow.querySelector(".ddetail");
        if(dd){
          dd.style.maxHeight = dd.scrollHeight + "px";
          void dd.offsetHeight;
          drow.classList.add("closing");
          dd.style.maxHeight = "0px";
        } else {
          drow.classList.add("closing");
        }
        setTimeout(function(){ if(TEAM_ON){ renderIfIdle(); if(gapTeams && typeof checkTeamGaps === "function") checkTeamGaps(gapTeams, gapUndo); } else render(); }, 300);
        return;
      }
    }
    render();
    if(TEAM_ON && gapTeams && typeof checkTeamGaps === "function") checkTeamGaps(gapTeams, gapUndo);
  }
  /* 保存收起後，該航班捲到標題欄下第一行（淨 T1M，跟後備站 2026-12-16 用戶要求） */
  function scrollRowToTop(k){
    if(!TEAM_ON || !k) return;
    if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
    setTimeout(function(){ requestAnimationFrame(function(){
      var row = document.querySelector("#rows tr.rw[data-key='"+k.replace(/'/g,"")+"']");
      if(!row) return;
      var sb = document.querySelector(".stickybar");
      var th = document.querySelector("thead");
      var offset = (sb ? sb.getBoundingClientRect().bottom : 0) + (th ? th.offsetHeight : 0);
      var top = window.scrollY + row.getBoundingClientRect().top - offset;
      window.scrollTo({top: Math.max(0, top), behavior: "auto"});
    }); }, 380);
  }
  function deleteNote(typ, f){
    var k = noteEditingKey;
    noteEditingKey = null;
    if(k && WATCH[k]){
      var hadNote = !!(WATCH[k] && WATCH[k].note);
      if(f && f.cargo) delete WATCH[k].stand; else delete WATCH[k].note; /* 刪備註保留組數（跟後備站） */
      if(!WATCH[k].note && !WATCH[k].stand && !(TEAM_ON && WATCH[k].team) && !WATCH[k].insp && !WATCH[k].ackStand && !WATCH[k].ackEst) delete WATCH[k]; /* Batch2 E：有 ack 唔刪 entry；T1M 有組數都唔刪 */
      saveWatch();
      /* 備註 ↔ 關注聯動：刪備註嗰陣，若果關注係備註自動加嘅就一齊取消（貨機手動泊位唔係備註，唔觸發） */
      if(hadNote && !(f && f.cargo) && typeof syncNoteWatch === "function") syncNoteWatch(k, false);
    }
    detailKey = null;
    render();
  }

  function buildDates(){
    var wrap = $("datePills");
    wrap.innerHTML = "";
    DB.dates.slice(0,3).forEach(function(d, i){
      var b = document.createElement("button");
      b.innerHTML = esc(DATE_NAMES[i]||d) + "<br><small>" + esc(md(d)) + "</small>";
      if(i===dateIdx) b.classList.add("on");
      b.addEventListener("click", function(){
        var _hdr = document.querySelector("header");
        var _hdrVisible = window.scrollY < (_hdr ? _hdr.offsetHeight : 60);
        dateIdx = i;
        var btns = wrap.querySelectorAll("button");
        for(var k=0;k<btns.length;k++) btns[k].classList.toggle("on", k===i);
        expanded = false; detailKey = null;
        render();
        /* 2026-12-19 日期顯示規則（主頁＋T1M 用戶分別下令）：今天停喺時間線上 8 班，
           昨天／明天由第一班開始，唔停喺之前嘅捲動位置；客機貨機同一規則 */
        /* 2026-12-20 切換日期保留標題行顯示狀態（主頁＋T1M 用戶分別下令，跟後備站）：
           標題隱藏時切昨天／明天由第一班開始但標題不彈出，切回今天不突然隱藏；
           標題顯示時維持顯示（今天停頂部，唔跳時間線）。 */
        if(i === 1){ if(_hdrVisible) window.scrollTo(0, 0); else if(typeof scrollToEightAbove === "function") scrollToEightAbove(); }
        /* +4：捲到啱啱等於 header 高度嗰陣，iOS 會露返 header 底邊線喺時鐘行上面，
           固定欄低今天 2px，切換日期上下跳（2027-01-02 後備站實機圈出，主頁＋T1M 同修）。
           多捲 4px 固定欄完全貼頂，同今天深捲位置一致；列表只差幾 px，睇唔出。 */
        else window.scrollTo(0, _hdrVisible ? 0 : (_hdr ? _hdr.offsetHeight + 4 : 64));
      });
      wrap.appendChild(b);
    });
  }
