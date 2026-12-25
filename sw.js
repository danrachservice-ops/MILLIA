/* MILLIA Service Worker — notifications d'appels + messages */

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

  const isCall =
    data.type === "call" ||
    data.type === "incoming_call";
  const isCallEnd =
    data.type === "call_end" ||
    data.type === "call_ended" ||
    data.type === "call_rejected" ||
    data.type === "call_missed";

  const callId = data.call_id || data.callId || null;
  const computedTag =
    data.tag ||
    (isCall || isCallEnd
      ? `millia-call-${callId || "incoming"}`
      : `millia-msg-${Date.now()}`);

  // Fermer la notification d'appel quand l'appel se termine / est refusé
  if (isCallEnd) {
    event.waitUntil(
      self.registration
        .getNotifications({ tag: computedTag })
        .then((list) => {
          list.forEach((n) => n.close());
        })
        .catch(() => {})
    );
    return;
  }

  const title =
    data.title ||
    (isCall ? "Appel entrant MILLIA" : "Nouveau message MILLIA");

  const options = {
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
      type: data.type || (isCall ? "call" : "message"),
      call_id: callId,
    },
  };

  // Actions visibles sur Android (si le navigateur les accepte)
  if (isCall) {
    options.actions = [
      { action: "answer", title: "Répondre" },
      { action: "decline", title: "Refuser" },
    ];
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  const notification = event.notification;
  const data = notification.data || {};
  const action = event.action || "open"; // "answer" | "decline" | "open"

  notification.close();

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
          url: data.url || "./",
          action, // answer | decline | open
        },
      };

      // Prévenir tous les clients ouverts
      for (const client of clientList) {
        try {
          client.postMessage(message);
        } catch (_) {}
      }

      // Focus / ouverture
      for (const client of clientList) {
        if ("focus" in client) {
          try {
            if ("navigate" in client && client.url !== (data.url || "./")) {
              await client.navigate(data.url || "./");
            }
          } catch (_) {}
          return client.focus();
        }
      }

      if (clients.openWindow) {
        return clients.openWindow(data.url || "./");
      }
    })()
  );
});
