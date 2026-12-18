// Shows a reminder notification when the server sends one
self.addEventListener("push", (event) => {
    let data = {};
    try {
        data = event.data ? event.data.json() : {};
    } catch {
        data = { body: event.data ? event.data.text() : "" };
    }

    event.waitUntil(
        self.registration.showNotification(data.title || "MediMinder", {
            body: data.body || "Time to take your medicine.",
            tag: data.tag,
            requireInteraction: true, // stays on screen until the user dismisses it
            data: { url: data.url || "/medicines" },
        })
    );
});

// Opens the app when the user clicks the notification
self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const url = event.notification.data?.url || "/medicines";

    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
            const open = windows.find((w) => w.url.includes(url));
            return open ? open.focus() : self.clients.openWindow(url);
        })
    );
});