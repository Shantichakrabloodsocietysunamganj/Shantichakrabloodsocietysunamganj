/* Shantichakra Blood Society — Web Push service worker (Phase 29).
   Handles push events from /api/push/dispatch and opens the linked
   in-app page when a notification is clicked. No caching/fetch
   interception — the app remains network-first by default. */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = data.title || "শান্তিচক্র ব্লাড সোসাইটি";
  const options = {
    body: data.body || "",
    icon: data.icon || "/icons/icon-192.png",
    badge: data.badge || "/icons/icon-192.png",
    tag: data.tag || undefined,
    data: { link: data.link || "/notifications" },
  };
  event.waitUntil(
    self.registration.showNotification(title, options).catch(() => {})
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link =
    (event.notification.data && event.notification.data.link) ||
    "/notifications";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const client of list) {
          if ("focus" in client) {
            client.focus();
            if ("navigate" in client) client.navigate(link);
            return;
          }
        }
        return self.clients.openWindow(link);
      })
      .catch(() => {})
  );
});
