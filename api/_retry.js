export async function fetchWithRetry(url, options, config = {}) {
  const {
    maxRetries = 2,
    baseDelayMs = 1000,
    maxDelayMs = 10000,
    retryStatuses = [429, 500, 502, 503, 504],
    fetch: customFetch = fetch,
  } = config;

  let lastError;
  let lastResponse;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await customFetch(url, options);
      lastResponse = response;

      const shouldRetry = retryStatuses.includes(response.status);
      if (!shouldRetry || attempt === maxRetries) {
        return response;
      }

      lastError = new Error(`HTTP ${response.status}`);
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) break;
    }

    const delay = Math.min(
      baseDelayMs * 2 ** attempt + Math.random() * 500,
      maxDelayMs
    );
    await new Promise((r) => setTimeout(r, delay));
  }

  if (lastResponse) return lastResponse;
  throw lastError;
}