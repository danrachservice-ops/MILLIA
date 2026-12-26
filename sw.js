/* MILLIA Service Worker - notifications appels & messages */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || msg.type !== "MILLIA_SET_BADGE") return;
  const count = Number(msg.count) || 0;
  if ("setAppBadge" in self.registration) {
    event.waitUntil(
      (count > 0
        ? self.registration.setAppBadge(count)
        : self.registration.clearAppBadge()
      ).catch(() => {})
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = {
      title: "MILLIA",
      body: event.data ? event.data.text() : "Nouvelle activité",
    };
  }

  const isCall = data.type === "call" || data.type === "incoming_call";
  const isCallEnd =
    data.type === "call_end" ||
    data.type === "call_ended" ||
    data.type === "call_rejected" ||
    data.type === "call_missed";

  const callId = data.call_id || data.callId || null;
  const tag =
    data.tag ||
    (isCall || isCallEnd
      ? `millia-call-${callId || "x"}`
      : `millia-msg-${Date.now()}`);

  if (isCallEnd) {
    event.waitUntil(
      self.registration
        .getNotifications({ tag })
        .then((list) => {
          list.forEach((n) => n.close());
        })
        .catch(() => {})
    );
    return;
  }

  const title =
    data.title || (isCall ? "Appel entrant MILLIA" : "Nouveau message MILLIA");
  const body = data.body || (isCall ? "Appuyez pour ouvrir" : "");

  const options = {
    body,
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    tag,
    renotify: true,
    timestamp: Date.now(),
    vibrate: isCall ? [300, 150, 300] : [180, 80, 180],
    requireInteraction: isCall,
    data: {
      url: data.url || "./",
      type: data.type || (isCall ? "call" : "message"),
      call_id: callId,
    },
  };

  const badgePromise =
    typeof data.badge_count === "number" && "setAppBadge" in self.registration
      ? (data.badge_count > 0
          ? self.registration.setAppBadge(data.badge_count)
          : self.registration.clearAppBadge()
        ).catch(() => {})
      : Promise.resolve();

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      badgePromise,
    ])
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  const targetUrl = data.url || "./";

  event.waitUntil(
    (async () => {
      const clientList = await clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      const message = {
        type: "MILLIA_PUSH_CLICK",
        payload: {
          type: data.type || "message",
          call_id: data.call_id || null,
          url: targetUrl,
        },
      };

      for (const client of clientList) {
        try {
          client.postMessage(message);
        } catch (e) {}
      }

      for (const client of clientList) {
        if ("focus" in client) {
          try {
            if ("navigate" in client && client.url !== targetUrl) {
              await client.navigate(targetUrl);
            }
          } catch (e) {}
          return client.focus();
        }
      }

      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })()
  );
});
