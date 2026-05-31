const CACHE = "organizer-v1";
const ASSETS = ["/index.html", "/manifest.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).catch(() => caches.match("/index.html")))
  );
});

// ── ALARM SCHEDULING ───────────────────────────────────────────────────────
const alarmTimers = {};

self.addEventListener("message", e => {
  const { type, id, title, body, triggerTime } = e.data || {};

  if (type === "SCHEDULE_ALARM") {
    const delay = triggerTime - Date.now();
    if (delay <= 0) return;
    if (alarmTimers[id]) clearTimeout(alarmTimers[id]);
    alarmTimers[id] = setTimeout(() => {
      self.registration.showNotification(`⏰ ${title}`, {
        body: body || "Es hora de tu rutina.",
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: id,
        vibrate: [200, 100, 200],
        requireInteraction: true,
        actions: [{ action: "done", title: "✓ Hecho" }, { action: "snooze", title: "5 min más" }]
      });
    }, delay);
  }

  if (type === "CANCEL_ALARM") {
    if (alarmTimers[id]) { clearTimeout(alarmTimers[id]); delete alarmTimers[id]; }
  }
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  if (e.action === "snooze") {
    const { tag, title, body } = e.notification;
    setTimeout(() => {
      self.registration.showNotification(`⏰ ${title}`, { body, tag, vibrate: [200, 100, 200] });
    }, 5 * 60 * 1000);
  }
  e.waitUntil(clients.matchAll({ type: "window" }).then(cs => {
    if (cs.length > 0) { cs[0].focus(); return; }
    clients.openWindow("/");
  }));
});
