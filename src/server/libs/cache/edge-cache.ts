function getDefaultCache(): Cache | undefined {
  if (typeof caches === 'undefined') {
    return undefined;
  }
  const cacheStorage = caches as unknown as { default?: Cache };
  return cacheStorage.default;
}

export async function matchEdgeCache(request: Request): Promise<Response | undefined> {
  const cache = getDefaultCache();
  if (!cache) {
    return undefined;
  }

  const cacheKey = new Request(request.url, { method: 'GET' });
  const matched = await cache.match(cacheKey);
  return matched ?? undefined;
}

export async function putEdgeCache(request: Request, response: Response): Promise<void> {
  const cache = getDefaultCache();
  if (!cache) {
    return;
  }

  const cacheKey = new Request(request.url, { method: 'GET' });
  await cache.put(cacheKey, response.clone());
}

export async function purgePublicPaths(siteUrl: string, paths: readonly string[]): Promise<void> {
  const cache = getDefaultCache();
  if (!cache) {
    return;
  }

  await Promise.allSettled(
    paths.map((relativePath) => {
      const url = new URL(relativePath, siteUrl).toString();
      return cache.delete(new Request(url, { method: 'GET' }));
    }),
  );
}
