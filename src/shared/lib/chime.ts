type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (!context) {
    const Ctor =
      window.AudioContext ?? (window as AudioWindow).webkitAudioContext;

    if (!Ctor) {
      return null;
    }

    context = new Ctor();
  }

  return context;
}

export function isChimeReady(): boolean {
  return context?.state === "running";
}

export async function unlockChime(): Promise<boolean> {
  const ctx = getContext();

  if (!ctx) {
    return false;
  }

  try {
    await ctx.resume();
  } catch {
    return false;
  }

  return ctx.state === "running";
}

export function playChime(): boolean {
  const ctx = getContext();

  if (!ctx || ctx.state !== "running") {
    return false;
  }

  const start = ctx.currentTime;

  [880, 1175].forEach((frequency, index) => {
    const at = start + index * 0.18;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.4, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.4);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.45);
  });

  return true;
}
