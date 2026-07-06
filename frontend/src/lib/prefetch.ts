import api from "./api";

const prefetchCache = new Map<string, Promise<any>>();

export function prefetch(endpoint: string): Promise<any> {
  if (prefetchCache.has(endpoint)) {
    return prefetchCache.get(endpoint)!;
  }
  const promise = api.get(endpoint, { params: { page_size: 50 } });
  prefetchCache.set(endpoint, promise);
  return promise;
}

export function prefetchOnHover(endpoint: string): (e: React.MouseEvent) => void {
  return (e) => {
    if (e.type === "mouseenter") {
      prefetch(endpoint);
    }
  };
}

export function clearPrefetchCache() {
  prefetchCache.clear();
}
