// Service worker de retiro: NO es el de la app (ese es /app-sw.js, lo genera
// VitePWA). Reemplaza al que quedó instalado con este nombre en los navegadores
// que entraron a spitwise.lat antes de que redirigiera a la demo: ese worker
// sirve el login viejo desde su precache y la redirección nunca llega a correr.
//
// Tiene que responder 200 en el propio spitwise.lat: el navegador rechaza un
// script de service worker detrás de una redirección (ver vercel.json).
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Solo el precache del worker viejo; el de /app-sw.js usa el mismo nombre
      // y se vuelve a crear cuando la página recargada lo registra.
      const names = await caches.keys();
      await Promise.all(
        names.filter((n) => n.startsWith("workbox-")).map((n) => caches.delete(n)),
      );
      const pages = await self.clients.matchAll({ type: "window" });
      await self.registration.unregister();
      // Ya sin worker, recargar va a la red: en spitwise.lat eso es la
      // redirección a la demo.
      await Promise.all(pages.map((page) => page.navigate(page.url).catch(() => null)));
    })(),
  );
});
