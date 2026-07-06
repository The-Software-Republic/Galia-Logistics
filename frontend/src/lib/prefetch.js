import api from "./api";
const prefetchCache = new Map();
export function prefetch(endpoint) {
    if (prefetchCache.has(endpoint)) {
        return prefetchCache.get(endpoint);
    }
    const promise = api.get(endpoint, { params: { page_size: 50 } });
    prefetchCache.set(endpoint, promise);
    return promise;
}
export function prefetchOnHover(endpoint) {
    return (e) => {
        if (e.type === "mouseenter") {
            prefetch(endpoint);
        }
    };
}
export function clearPrefetchCache() {
    prefetchCache.clear();
}
