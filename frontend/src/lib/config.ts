/**
 * Backend origins. In production these come from build-time env vars (render.yaml).
 * In development we default to the same host on port 8000, so a phone on the LAN
 * that opened http://<laptop-ip>:5173 also reaches the backend.
 */
function devDefault(protocol: 'http' | 'ws'): string {
  const host = typeof window === 'undefined' ? '127.0.0.1' : window.location.hostname;
  return `${protocol}://${host}:8000`;
}

function trimSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export const API_BASE_URL = trimSlash(import.meta.env.VITE_API_BASE_URL ?? devDefault('http'));
export const WS_BASE_URL = trimSlash(
  import.meta.env.VITE_WS_BASE_URL ?? API_BASE_URL.replace(/^http/, 'ws'),
);

export function inviteUrl(roomCode: string): string {
  return `${window.location.origin}/join?room=${roomCode}`;
}
