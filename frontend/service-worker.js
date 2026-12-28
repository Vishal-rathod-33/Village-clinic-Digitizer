
const CACHE_NAME = "vcd-app-shell-v8";
const APP_FILES = [
    "./",
    "./index.html",
    "./login.html",
    "./patient-details.html",
    "./forgot-password.html",
    "./css/style.css",
    "./js/app.js",
    "./js/login.js",
    "./js/patient-details.js",
    "./js/offline-db.js",
    "./js/theme-toggle.js",
    "./ocr.html",
"./js/ocr.js",
"./js/offline-sync.js",
    "./js/forgot-password.js"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            for (const file of APP_FILES) {
                try {
                    await cache.add(file);
                } catch (error) {
                    console.error(
                        "Failed to cache application file:",
                        file,
                        error
                    );
                }
            }
        })
    );

    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) =>
            Promise.all(
                cacheNames
                    .filter((name) =>
                        name.startsWith("vcd-app-shell-") &&
                        name !== CACHE_NAME
                    )
                    .map((name) => caches.delete(name))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== "GET") return;
    if (url.origin !== self.location.origin) return;
    if (url.pathname.includes("/api/")) return;

    // For page navigation, use the requested cached page first.
   
    // For page navigation, load the requested page from cache when offline.
    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request).catch(async () => {
                const cache = await caches.open(CACHE_NAME);

                // Remove query parameters to identify the correct HTML page.
                const pageUrl = new URL(request.url);
                const pagePath = pageUrl.pathname;

                const pageName = pagePath.substring(
                    pagePath.lastIndexOf("/") + 1
                );

                const cachedPage = await cache.match(
                    pageName ? `./${pageName}` : "./index.html"
                );

                if (cachedPage) {
                    return cachedPage;
                }

                return new Response(
                    "This page is not available offline. Please open it online first.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain; charset=utf-8"
                        }
                    }
                );
            })
        );

        return;
    }

    // For CSS and JavaScript, prefer the cached application files.
    event.respondWith(
        caches.open(CACHE_NAME).then(async (cache) => {
            const cachedResponse = await cache.match(request);

            if (cachedResponse) return cachedResponse;

            return fetch(request);
        })
    );
});
