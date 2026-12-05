// Service worker de la tienda: solo muestra las notificaciones de respuestas a pedidos.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Tienes un mensaje", {
    body: d.body || "", tag: d.tag, renotify: true, icon: d.icon || "/favicon.ico", data: { url: d.url || "/" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ws) => {
    for (const w of ws) if (w.url.split("#")[0] === url.split("#")[0] && "focus" in w) return w.focus();
    return self.clients.openWindow(url);
  }));
});
