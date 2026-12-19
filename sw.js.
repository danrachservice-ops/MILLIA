self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : { title: "MILLIA", body: "" };
  event.waitUntil(
    self.registration.showNotification(data.title || "MILLIA", {
      body: data.body || "",
      tag: data.tag || "millia",
      requireInteraction: Boolean(data.requireInteraction),
      data: { url: data.url || "./" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "./";
  event.waitUntil(clients.openWindow(url));
});
