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
  const callId = data.call_id ? String(data.call_id) : "";
  const title =
    data.title || (isCall ? "Appel entrant MILLIA" : "Nouveau message MILLIA");

  const computedTag =
    data.tag ||
    (isCall && callId
      ? `millia-call-${callId}`
      : isCall
        ? "millia-call-incoming"
        : `millia-msg-${Date.now()}`);

  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || (isCall ? "Appuyez pour répondre" : ""),
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: computedTag,
      renotify: true,
      silent: false,
      timestamp: Date.now(),
      vibrate: isCall ? [400, 250, 400, 250, 600] : [200, 100, 200],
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
  const payload = event.notification.data || {};
  const targetUrl = payload.url || "./";

  event.waitUntil(
    (async () => {
      const clientList = await clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of clientList) {
        try {
          if ("navigate" in client && client.url !== targetUrl) {
            await client.navigate(targetUrl);
          }
        } catch {}
        if ("focus" in client) {
          await client.focus();
        }
        try {
          client.postMessage({ type: "MILLIA_PUSH_CLICK", payload });
        } catch {}
        return;
      }

      if (clients.openWindow) {
        const win = await clients.openWindow(targetUrl);
        if (win && "postMessage" in win) {
          try {
            win.postMessage({ type: "MILLIA_PUSH_CLICK", payload });
          } catch {}
        }
      }
    })()
  );
});
