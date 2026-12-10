"use client";

// Helpers puros de criptografia AES-GCM, códigos curtos, ICE/STUN e leitura/geração
// de QR Code usados por LibrarySyncDialog.

const SHORT_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomHex(bytesLen: number): string {
  const arr = crypto.getRandomValues(new Uint8Array(bytesLen));
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomShortCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => SHORT_CHARS[b % SHORT_CHARS.length]).join("");
}

export function formatCode(c: string): string {
  return c.length === 6 ? `${c.slice(0, 3)}-${c.slice(3)}` : c;
}

async function deriveAesKey(secret: string): Promise<CryptoKey | null> {
  if (!secret || !crypto?.subtle) return null;
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`p2p-share-v2:${secret}`),
  );
  return crypto.subtle.importKey(
    "raw",
    hash,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptPayload(
  secret: string,
  obj: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const key = await deriveAesKey(secret);
  if (!key) return obj;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(obj));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain),
  );
  const toB64 = (arr: Uint8Array) => {
    let s = "";
    arr.forEach((b) => {
      s += String.fromCharCode(b);
    });
    return btoa(s);
  };
  return { _e2e: 1, iv: toB64(iv), ct: toB64(cipher) };
}

export async function decryptPayload(
  secret: string,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  if (payload._e2e !== 1) return payload;
  const key = await deriveAesKey(secret);
  if (!key) throw new Error("WebCrypto indisponível neste navegador.");
  const fromB64 = (b64: string) =>
    Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const buf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(String(payload.iv ?? "")) },
    key,
    fromB64(String(payload.ct ?? "")),
  );
  return JSON.parse(new TextDecoder().decode(buf)) as Record<string, unknown>;
}

export function loadScriptOnce(
  srcs: string[],
  check: () => boolean,
): Promise<boolean> {
  if (check()) return Promise.resolve(true);
  return new Promise((resolve) => {
    let idx = 0;
    const tryNext = () => {
      if (check()) {
        resolve(true);
        return;
      }
      if (idx >= srcs.length) {
        resolve(false);
        return;
      }
      const s = document.createElement("script");
      s.src = srcs[idx++];
      s.async = true;
      s.onload = () => resolve(check());
      s.onerror = tryNext;
      document.head.appendChild(s);
    };
    tryNext();
  });
}

export function parseSyncInput(
  raw: string,
):
  | { kind: "room"; roomId: string; secret: string }
  | { kind: "code"; code: string }
  | null {
  const txt = raw.trim();
  if (!txt) return null;
  if (txt.includes("sync=")) {
    try {
      const url = new URL(txt, window.location.origin);
      const param = url.searchParams.get("sync");
      if (param) return parseSyncInput(param);
    } catch {
      const m = txt.match(/[?&]sync=([^&#\s]+)/i);
      if (m) return parseSyncInput(decodeURIComponent(m[1]));
    }
  }
  const mToken = txt.match(/^([a-zA-Z0-9_-]{6,48})\.([A-Za-z0-9_-]{16,64})$/);
  if (mToken) {
    return { kind: "room", roomId: mToken[1], secret: mToken[2] };
  }
  const cleanCode = txt.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^[A-Z0-9]{6}$/.test(cleanCode)) {
    return { kind: "code", code: cleanCode };
  }
  return null;
}

export async function fetchIceServers(): Promise<RTCIceServer[]> {
  try {
    const r = await fetch("/api/ghostchat/ice", { cache: "no-store" });
    const json = (await r.json()) as { iceServers?: RTCIceServer[] };
    if (json.iceServers?.length) return json.iceServers;
  } catch {
    /* fallback STUN padrão */
  }
  return [{ urls: "stun:stun.l.google.com:19302" }];
}

export async function loadQrCodeLib(): Promise<boolean> {
  return loadScriptOnce(
    [
      "/arcade/vendor/qrcode.min.js",
      "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
    ],
    () => typeof (window as unknown as { QRCode?: unknown }).QRCode === "function",
  );
}

export async function loadJsQrLib(): Promise<boolean> {
  return loadScriptOnce(
    [
      "/arcade/vendor/jsQR.min.js",
      "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js",
    ],
    () => typeof (window as unknown as { jsQR?: unknown }).jsQR === "function",
  );
}
