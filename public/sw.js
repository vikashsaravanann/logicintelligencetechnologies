/* Logic Super Intelligence — Service Worker Web Push & Deep Link Handler */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { title: "Logic Super Intelligence", body: event.data.text() };
  }

  const masked = Boolean(payload.masked);
  const title = payload.title || "Logic Super Intelligence";
  const body = masked
    ? "You have a new update — tap to view securely inside Logic SI."
    : payload.body || "New update waiting in your workspace.";
  const href = typeof payload.href === "string" ? payload.href : "/logic/new";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/logic-app/icon-192.png",
      badge: "/icon-48.png",
      tag: payload.tag || "lit-notif",
      renotify: true,
      data: { href },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = (event.notification.data && event.notification.data.href) || "/logic/new";
  const targetUrl = new URL(href, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client && client.url.startsWith(self.location.origin)) {
          client.postMessage({ type: "lit-notif-navigate", href });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
