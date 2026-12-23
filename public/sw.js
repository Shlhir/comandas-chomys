/* Service worker de Comandas Chomy's: recibe las notificaciones aunque la app esté cerrada. */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
// Chrome antiguo solo deja instalar la app si el service worker escucha "fetch".
self.addEventListener("fetch", () => {});

const esIOS = /iPad|iPhone|iPod/.test(self.navigator.userAgent);

self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { title: "Comandas", body: e.data ? e.data.text() : "" };
  }
  e.waitUntil(
    (async () => {
      // Si esa pantalla está abierta y a la vista, la app ya suena sola: no se repite el aviso.
      // (En iPhone siempre se muestra: si no, el sistema deja de mandar avisos.)
      const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const visible = ventanas.some((v) => v.visibilityState === "visible" && new URL(v.url).pathname === d.url);
      // Los mensajes de cocina (d.siempre) se muestran aunque la pantalla esté abierta.
      if (visible && !esIOS && !d.siempre) return;
      await self.registration.showNotification(d.title || "Comandas", {
        body: d.body || "",
        tag: d.tag,
        renotify: true,
        icon: "/icono.png",
        badge: "/icono.png",
        vibrate: [300, 100, 300, 100, 500],
        data: { url: d.url || "/" },
      });
    })()
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    (async () => {
      const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const misma = ventanas.find((v) => new URL(v.url).pathname === url);
      if (misma) return misma.focus();
      if (ventanas[0]) {
        await ventanas[0].navigate(url);
        return ventanas[0].focus();
      }
      return self.clients.openWindow(url);
    })()
  );
});
