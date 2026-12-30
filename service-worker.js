const CACHE_NAME = "novahive-shell-v1";
const APP_SHELL = [
    "/",
    "/index.html",
    "/about.html",
    "/dashboard.html",
    "/style.css",
    "/script.js",
    "/shop-logo-transparent.png",
    "/backpack-new.jpg",
    "/shoes-cutout.png",
    "/collection-new-arrivals.png",
    "/collection-best-sellers.jpg",
    "/collection-essentials.webp",
    "/scroll-products-1.jpg",
    "/scroll-products-2.avif",
    "/scroll-products-3.webp",
    "/about-studio.png",
    "/product-images/product-01.jpg",
    "/product-images/product-02.jpg",
    "/product-images/product-03.webp",
    "/product-images/product-04.jpg",
    "/product-images/product-05.jpg",
    "/product-images/product-06.webp",
    "/product-images/product-07.jpg",
    "/product-images/product-08.png",
    "/product-images/product-09.png",
    "/product-images/product-10.webp",
    "/product-images/product-11.jpg",
    "/product-images/product-12.png",
    "/product-images/product-13.png",
    "/product-images/product-14.png",
    "/product-images/product-15.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
    );
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => Promise.all(
            cacheNames
                .filter((cacheName) => cacheName.startsWith("novahive-shell-") && cacheName !== CACHE_NAME)
                .map((cacheName) => caches.delete(cacheName))
        )).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);
    if (
        url.origin !== self.location.origin
        || url.pathname === "/api"
        || url.pathname.startsWith("/api/")
        || url.pathname === "/data"
        || url.pathname.startsWith("/data/")
    ) {
        return;
    }

    if (request.mode === "navigate" && (url.pathname === "/" || url.pathname.endsWith(".html"))) {
        const cacheKey = new URL(url.pathname, self.location.origin).href;
        event.respondWith((async () => {
            const cache = await caches.open(CACHE_NAME);
            try {
                const response = await fetch(request);
                if (response.ok) {
                    try {
                        await cache.put(cacheKey, response.clone());
                    } catch (error) {
                        console.warn("Nova Hive could not refresh a cached page:", error);
                    }
                }
                return response;
            } catch (error) {
                const cachedPage = await cache.match(cacheKey);
                if (cachedPage) {
                    return cachedPage;
                }
                throw error;
            }
        })());
        return;
    }

    if (["script", "style", "image", "font"].includes(request.destination)) {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE_NAME);
            const cachedAsset = await cache.match(request);
            if (cachedAsset) {
                return cachedAsset;
            }

            const response = await fetch(request);
            if (response.ok && response.type === "basic") {
                try {
                    await cache.put(request, response.clone());
                } catch (error) {
                    console.warn("Nova Hive could not cache a static asset:", error);
                }
            }
            return response;
        })());
    }
});
