export const DEFAULT_API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).trim().replace(/\/+$/, "");

export const SETTINGS_KEY = "pneumonet-settings";

export function getApiUrl() {
  try {
    const settings = JSON.parse(
      localStorage.getItem(SETTINGS_KEY) || "{}"
    );

    const savedUrl = settings?.apiUrl?.trim();

    if (!savedUrl) {
      return DEFAULT_API_URL;
    }

    const url = new URL(savedUrl);

    if (!["http:", "https:"].includes(url.protocol)) {
      return DEFAULT_API_URL;
    }

    const isLocal = ["localhost", "127.0.0.1", "[::1]"]
      .includes(url.hostname);

    if (import.meta.env.PROD && isLocal) {
      return DEFAULT_API_URL;
    }

    return savedUrl.replace(/\/+$/, "");
  } catch {
    return DEFAULT_API_URL;
  }
}
