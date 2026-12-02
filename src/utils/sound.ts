export type Cue = "hammer" | "rare" | "level" | "skill" | "hit";
const chords: Record<Cue, number[]> = {
  hammer: [230, 84],
  rare: [392, 494, 587, 784],
  level: [330, 440, 660],
  skill: [700, 980],
  hit: [112],
};
let context: AudioContext | undefined;
export function unlockSound() {
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
  } catch {}
}
export function play(cue: Cue, muted: boolean, era = 0) {
  if (muted || context?.state !== "running") return;
  const ctx = context;
  chords[cue].forEach((frequency, i) => {
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain(),
      start = ctx.currentTime + i * 0.065;
    oscillator.type = cue === "hammer" || cue === "hit" ? "triangle" : "sine";
    if (cue === "hammer") frequency *= 1 + era * 0.18;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(
      frequency * (cue === "hit" ? 0.5 : 0.92),
      start + 0.1,
    );
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.075, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.17);
    oscillator.onended = () => {
      gain.disconnect();
      oscillator.disconnect();
    };
  });
}
