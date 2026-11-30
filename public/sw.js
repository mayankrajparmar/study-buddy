/* Study Buddy service worker: push notifications, notification buttons, offline fallback. */

const CACHE = "study-buddy-v2";
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, "/icons/icon-192.png", "/icons/badge-96.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

// Page navigations go to the network; when offline, show the offline page.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data;
  try {
    data = event.data.json();
  } catch {
    data = { title: "Study Buddy", body: event.data.text() };
  }

  const options = {
    body: data.body,
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
    tag: data.tag,
    // A repeat replaces the previous notification for the task; make it buzz again.
    renotify: Boolean(data.tag),
    requireInteraction: true,
    vibrate: [120, 60, 120],
    actions: data.actions || [],
    data: {
      url: data.url || "/today",
      taskIds: data.taskIds || [],
      notificationId: data.notificationId,
      token: data.token,
    },
  };
  event.waitUntil(self.registration.showNotification(data.title || "Study Buddy", options));
});

/** Tell the server which button was pressed. Resolves to true when it worked. */
async function report(action, data) {
  try {
    const response = await fetch("/api/tasks/action", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        taskIds: data.taskIds || [],
        notificationId: data.notificationId,
        token: data.token,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Ask every open window of the app to reload its data. */
async function notifyWindows() {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of windows) client.postMessage({ type: "tasks-changed" });
}

async function handleAction(action, data) {
  const ok = await report(action, data);
  if (ok) {
    await notifyWindows();
    return;
  }
  // Never fail silently: say so, and let a tap open the app instead.
  await self.registration.showNotification("Couldn't update that task", {
    body: "Tap to open Study Buddy and try again there.",
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
    tag: "action-failed",
    data: { url: data.url || "/today", taskIds: [] },
  });
}

async function openApp(url) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of windows) {
    if ("focus" in client) {
      await client.focus();
      if ("navigate" in client) await client.navigate(url).catch(() => undefined);
      return;
    }
  }
  await self.clients.openWindow(url);
}

self.addEventListener("notificationclick", (event) => {
  const data = event.notification.data || {};
  event.notification.close();

  if (event.action === "done" || event.action === "snooze" || event.action === "skip") {
    event.waitUntil(handleAction(event.action, data));
    return;
  }
  event.waitUntil(Promise.all([report("opened", data), openApp(data.url || "/today")]));
});
