const LAST_BILL_TTL_MS = 24 * 60 * 60 * 1000;

const keyFor = (qrToken: string) => `sazono-qr-last-bill:${qrToken}`;

export function rememberLastBillId(qrToken: string, billId: string) {
  try {
    window.localStorage.setItem(
      keyFor(qrToken),
      JSON.stringify({ billId, savedAt: Date.now() })
    );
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

function parseStored(raw: string): { billId: string; savedAt: number } | null {
  try {
    const value: unknown = JSON.parse(raw);

    if (
      typeof value === "object" &&
      value !== null &&
      "billId" in value &&
      "savedAt" in value &&
      typeof value.billId === "string" &&
      typeof value.savedAt === "number"
    ) {
      return { billId: value.billId, savedAt: value.savedAt };
    }
  } catch {
    return null;
  }

  return null;
}

export function readLastBillId(qrToken: string): string | null {
  try {
    const raw = window.localStorage.getItem(keyFor(qrToken));

    if (raw === null) {
      return null;
    }

    const stored = parseStored(raw);
    const age = stored ? Date.now() - stored.savedAt : -1;

    if (!stored || age < 0 || age > LAST_BILL_TTL_MS) {
      window.localStorage.removeItem(keyFor(qrToken));

      return null;
    }

    return stored.billId;
  } catch {
    return null;
  }
}
