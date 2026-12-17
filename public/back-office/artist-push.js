// No fetch handler, caching, guest information or third-party scripts.
self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("Profiles Downtown", {
      body: "Your appointment calendar changed. Open the back office to check your visits.",
      tag: "profiles-calendar",
      icon: "/icon.png",
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/back-office/?calendar=1"));
});
