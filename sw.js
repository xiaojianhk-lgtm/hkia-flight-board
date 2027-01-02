/* HKIA Flight Board PWA service worker */
var CACHE = "hkia-v393";
var ASSETS = [
  "./hkiaflight.html",
  "./t1m.html",
  "./t1m-egg.png",
  "./t1m-egg-mate.png",
  "./manifest-t1m.json",
  "./manifest.json",
  "./plane-icon.png",
  "./apple-touch-icon.png",
  "./icon-512.png",
  "./js/10-core.js",
  "./js/20-render.js",
  "./js/30-watch.js",
  "./js/40-ui.js",
  "./js/50-reg.js"
];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(ASSETS.map(function(u){
      return fetch(u, {cache: "reload"}).then(function(r){
        if(r.ok) return c.put(u, r);
      }).catch(function(){});
    }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE && k.indexOf("hkia-v") === 0; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  if(e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  // data.json 行 network 要新鮮；成功就存一份入 cache（key 去 query，唔理 ?_= cache-buster），
  // 離線／網絡失敗先跌返呢份最後成功數據。Batch5 之前淨係 catch 嗰陣 caches.match，
  // 但 data.json 從來冇入過 cache（ASSETS 冇、generic 路徑又排除 ?_= 同跨域），
  // 離線後備係死路——而家修通。唔同來源（主 Worker／raw／T1M Worker）各自一個 key，唔互相冚。
  if(url.pathname.endsWith("data.json")){
    var dataKey = url.origin + url.pathname;
    e.respondWith(
      fetch(e.request).then(function(resp){
        if(resp.ok){
          var copy = resp.clone();
          e.waitUntil(caches.open(CACHE).then(function(c){ return c.put(dataKey, copy); }).catch(function(){}));
        }
        return resp;
      }).catch(function(){
        return caches.match(dataKey).then(function(hit){
          if(hit) return hit;
          throw new Error("data.json offline, no cache");
        });
      })
    );
    return;
  }
  /* 跨域 API（天文台 warnsum／rhrread 等）永遠行 network，唔入 cache：
     caches.match 唔理 fetch 嗰陣嘅 cache:"no-store"，舊寫法會將 CORS 200 回應
     長期快取，令警告 banner／溫度變成舊數據 */
  if(url.origin !== self.location.origin){
    e.respondWith(fetch(e.request));
    return;
  }
  e.respondWith(
    caches.match(e.request).then(function(hit){
      /* 有 redirect 嘅 cache（舊版留下）唔好 serve，直接去 network */
      if(hit && hit.redirected) hit = null;
      return hit || fetch(e.request).then(function(resp){
        /* 淨係 cache 200 OK，redirect 唔 cache；帶 cache-buster（?t= / ?_=）嘅請求唔入 cache */
        if(resp.ok && !resp.redirected && e.request.url.indexOf("?t=") < 0 && e.request.url.indexOf("?_=") < 0 && e.request.url.indexOf("&t=") < 0 && e.request.url.indexOf("&_=") < 0){
          var copy = resp.clone();
          caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
        }
        return resp;
      });
    }).catch(function(){ return caches.match("./hkiaflight.html"); })
  );
});

/* Web Push：收到 push，去 Worker 攞內容再顯示 */
self.addEventListener("push", function(e){
  e.waitUntil((async function(){
    var title = "航班資訊", body = "有更新", url = "./hkiaflight.html";
    try{
      var ep = "";
      try{ var _s = await self.registration.pushManager.getSubscription(); if(_s && _s.endpoint) ep = _s.endpoint; }catch(err){}
      var _u = "https://hkia-push.xiaojian-hk.workers.dev/push/pending/get" + (ep ? "?endpoint=" + encodeURIComponent(ep) : "");
      var r = await fetch(_u);
      var d = await r.json();
      if(d.title) title = d.title;
      if(d.body) body = d.body;
      if(d.url) url = d.url;
    }catch(err){}
    return self.registration.showNotification(title, {
      body: body,
      icon: "./plane-icon.png",
      badge: "./plane-icon.png",
      data: { url: url }
    });
  })());
});
self.addEventListener("notificationclick", function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "./hkiaflight.html";
  var target = new URL(url, self.location.href).href;
  var highlight = "";
  try{ highlight = new URL(target).searchParams.get("highlight") || ""; }catch(err){}
  var page = url.indexOf("t1m.html") !== -1 ? "t1m.html" : "hkiaflight.html";
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(list){
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        /* 已開嘅頁面：淨聚焦＋postMessage，唔 navigate 重載。
           2027-01-02 後備站實機：iOS PWA 推送點開強制 navigate，visual viewport
           俾推走，頂欄消失、提醒框裁頂。頁面收到訊息自己更新數據＋跳航班。 */
        if (c.url.indexOf(page) !== -1) {
          return c.focus().then(function(){
            try{ c.postMessage({ type: "hkia-push-open", highlight: highlight }); }catch(err){}
          }).catch(function(){
            try{ c.postMessage({ type: "hkia-push-open", highlight: highlight }); }catch(err){}
          });
        }
      }
      return clients.openWindow(url);
    })
  );
});
