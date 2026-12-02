import type { CartLine } from "@/shared/lib/cart";

export interface OrderDraft {
  cart: CartLine[];
  notes: string;
}

const DRAFT_PREFIX = "sazono.orderDraft.";

export function readOrderDraft(tableSessionId: string): OrderDraft | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_PREFIX + tableSessionId);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<OrderDraft>;
    if (!Array.isArray(parsed.cart)) {
      return null;
    }
    return {
      cart: parsed.cart,
      notes: typeof parsed.notes === "string" ? parsed.notes : "",
    };
  } catch {
    return null;
  }
}

export function writeOrderDraft(tableSessionId: string, draft: OrderDraft) {
  try {
    if (draft.cart.length === 0 && !draft.notes.trim()) {
      window.sessionStorage.removeItem(DRAFT_PREFIX + tableSessionId);
      return;
    }
    window.sessionStorage.setItem(DRAFT_PREFIX + tableSessionId, JSON.stringify(draft));
  } catch {}
}

export function clearOrderDraft(tableSessionId: string) {
  try {
    window.sessionStorage.removeItem(DRAFT_PREFIX + tableSessionId);
  } catch {}
}
