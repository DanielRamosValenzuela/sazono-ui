import {
  secureKvGet,
  secureKvRemove,
  secureKvSet,
} from "@/shared/lib/native-secure-kv";

const PIN_CANDIDATE_KEY = "sazono-pin-login-candidate";

export type PinLoginCandidate = {
  staffUserId: string;
  restaurantSlug: string;
  firstName: string;
  hasPin: boolean;
};

export async function getPinLoginCandidate(): Promise<PinLoginCandidate | null> {
  const value = await secureKvGet(PIN_CANDIDATE_KEY);

  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as PinLoginCandidate;
  } catch {
    return null;
  }
}

export async function savePinLoginCandidate(
  candidate: PinLoginCandidate
): Promise<void> {
  await secureKvSet(PIN_CANDIDATE_KEY, JSON.stringify(candidate));
}

export async function clearPinLoginCandidate(): Promise<void> {
  await secureKvRemove(PIN_CANDIDATE_KEY);
}
