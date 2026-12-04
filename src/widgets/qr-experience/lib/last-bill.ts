const keyFor = (qrToken: string) => `sazono-qr-last-bill:${qrToken}`;

export function rememberLastBillId(qrToken: string, billId: string) {
  try {
    window.localStorage.setItem(keyFor(qrToken), billId);
  } catch {
    return;
  }
}

export function forgetLastBillId(qrToken: string) {
  try {
    window.localStorage.removeItem(keyFor(qrToken));
  } catch {
    return;
  }
}

export function readLastBillId(qrToken: string): string | null {
  try {
    return window.localStorage.getItem(keyFor(qrToken));
  } catch {
    return null;
  }
}
