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

  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || (isCall ? "Appuyez pour répondre" : ""),
      icon: "./icon-192.png",
      tag: data.tag || "millia",
      renotify: true,
      requireInteraction:
        data.requireInteraction !== undefined
          ? Boolean(data.requireInteraction)
          : isCall,
      data: { url: data.url || "./" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "./";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});
