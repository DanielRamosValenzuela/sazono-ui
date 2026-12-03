import { publicEnv } from "@/shared/config/public-env";

const NON_PUBLIC_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|.*\.local$)/i;

export function getQrBaseUrl() {
  if (publicEnv.appUrl) {
    return publicEnv.appUrl;
  }

  return typeof window === "undefined" ? "" : window.location.origin;
}

export function buildTableQrUrl(qrToken: string) {
  const base = getQrBaseUrl();

  return base ? `${base}/qr?table=${encodeURIComponent(qrToken)}` : "";
}

export function isQrBaseUrlUncertain() {
  const base = getQrBaseUrl();

  if (!base || !publicEnv.appUrl) {
    return true;
  }

  try {
    return NON_PUBLIC_HOST.test(new URL(base).hostname);
  } catch {
    return true;
  }
}

export async function renderTableQr(url: string, width: number) {
  const { default: QRCode } = await import("qrcode");
  return QRCode.toDataURL(url, {
    margin: 2,
    width,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
}

export function qrFileName(code: string) {
  return `qr-${code.replace(/[^a-zA-Z0-9_-]+/g, "-")}.png`;
}
