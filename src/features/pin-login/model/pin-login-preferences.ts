const PIN_CANDIDATE_KEY = "sazono-pin-login-candidate";

export type PinLoginCandidate = {
  staffUserId: string;
  restaurantSlug: string;
  firstName: string;
  hasPin: boolean;
};

export async function getPinLoginCandidate(): Promise<PinLoginCandidate | null> {
  const { Preferences } = await import("@capacitor/preferences");
  const { value } = await Preferences.get({ key: PIN_CANDIDATE_KEY });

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
  const { Preferences } = await import("@capacitor/preferences");
  await Preferences.set({
    key: PIN_CANDIDATE_KEY,
    value: JSON.stringify(candidate),
  });
}

export async function clearPinLoginCandidate(): Promise<void> {
  const { Preferences } = await import("@capacitor/preferences");
  await Preferences.remove({ key: PIN_CANDIDATE_KEY });
}
