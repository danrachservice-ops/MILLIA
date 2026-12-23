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
    data = {
      title: "MILLIA",
      body: event.data ? event.data.text() : "Nouvelle activité",
    };
  }

  const isCall = data.type === "call";
  const title =
    data.title || (isCall ? "Appel entrant MILLIA" : "Nouveau message MILLIA");

  const computedTag =
    data.tag ||
    (isCall ? `millia-call-${data.call_id || "incoming"}` : `millia-msg-${Date.now()}`);

  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || (isCall ? "Appuyez pour répondre" : ""),
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: computedTag,
      renotify: true,
      timestamp: Date.now(),
      vibrate: isCall ? [400, 250, 400, 250, 400] : [200, 100, 200],
      requireInteraction:
        data.requireInteraction !== undefined
          ? Boolean(data.requireInteraction)
          : isCall,
      data: {
        url: data.url || "./",
        type: data.type || "message",
        call_id: data.call_id || null,
      },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "./";

  event.waitUntil(
    (async () => {
      const clientList = await clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of clientList) {
        if ("focus" in client) {
          try {
            if ("navigate" in client && client.url !== targetUrl) {
              await client.navigate(targetUrl);
            }
          } catch {}
          return client.focus();
        }
      }

      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })()
  );
});
