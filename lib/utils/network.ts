class NetworkTimeoutError extends Error {
  constructor(message = "Request timed out. Please check your connection and try again.") {
    super(message);
    this.name = "NetworkTimeoutError";
  }
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 20_000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const externalSignal = options.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new NetworkTimeoutError();
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}

export async function parseJsonSafe<T = unknown>(res: Response): Promise<T> {
  const contentType = res.headers.get("content-type") ?? "";
  const rawText = await res.text();

  if (!rawText) {
    throw new Error("Empty response from server.");
  }

  if (
    contentType.includes("text/html") ||
    rawText.trimStart().startsWith("<!DOCTYPE") ||
    rawText.trimStart().startsWith("<html")
  ) {
    throw new Error(
      "Network connection appears restricted (captive portal or blocked Wi-Fi). Switch networks and try again."
    );
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new Error("Received an invalid response from the server. Please try again.");
  }
}

export function isAuthExpiredError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: string; status?: number; message?: string };
  if (record.status === 401 || record.code === "PGRST301") return true;
  const msg = (record.message ?? "").toLowerCase();
  return (
    msg.includes("jwt expired") ||
    msg.includes("invalid jwt") ||
    msg.includes("token has expired") ||
    msg.includes("unauthorized")
  );
}

export function getUserFriendlyError(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (err instanceof NetworkTimeoutError) {
    return err.message;
  }

  if (isAuthExpiredError(err)) {
    return "Your session expired. Please sign in again.";
  }

  const message =
    err instanceof Error
      ? err.message
      : err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : "";

  const lower = message.toLowerCase();

  if (
    lower.includes("network request failed") ||
    lower.includes("failed to fetch") ||
    lower.includes("network error") ||
    lower.includes("offline")
  ) {
    return "You appear to be offline. Check your internet connection and try again.";
  }

  if (lower.includes("captive portal") || lower.includes("restricted")) {
    return message;
  }

  if (lower.includes("429") || lower.includes("rate limit") || lower.includes("quota")) {
    return "Too many requests right now. Please wait a moment and try again.";
  }

  if (
    lower.includes("500") ||
    lower.includes("502") ||
    lower.includes("503") ||
    lower.includes("504") ||
    lower.includes("service unavailable")
  ) {
    return "The service is temporarily unavailable. Please try again in a moment.";
  }

  return message || fallback;
}
