"use client";

let audioContext: AudioContext | null = null;
let hornAudio: HTMLAudioElement | null = null;
let unlocked = false;

function getHornAudio(): HTMLAudioElement {
  if (!hornAudio) {
    hornAudio = new Audio("/sounds/motorcycle-horn.wav");
    hornAudio.preload = "auto";
    hornAudio.volume = 1;
  }
  return hornAudio;
}

export function isNotificationSoundUnlocked(): boolean {
  return unlocked;
}

export async function unlockNotificationSound(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  try {
    if (!audioContext) {
      audioContext = new AudioContext();
    }

    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }

    const audio = getHornAudio();
    audio.muted = true;
    await audio.play();
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;

    unlocked = audioContext.state === "running";
    return unlocked;
  } catch {
    return false;
  }
}

function playSynthHorn(ctx: AudioContext, baseTime: number) {
  const playBeep = (start: number, duration: number, volume: number) => {
    const master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);

    [320, 410, 490].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.35 - index * 0.05, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    });
  };

  // Padrão de motoqueiro: bip-bip-BUUUM (duas vezes)
  playBeep(baseTime, 0.14, 1);
  playBeep(baseTime + 0.2, 0.14, 1);
  playBeep(baseTime + 0.42, 0.65, 1);
  playBeep(baseTime + 1.2, 0.14, 1);
  playBeep(baseTime + 1.4, 0.14, 1);
  playBeep(baseTime + 1.62, 0.85, 1);
}

async function playAudioFile(times = 2): Promise<boolean> {
  const audio = getHornAudio();

  for (let i = 0; i < times; i++) {
    audio.currentTime = 0;
    audio.volume = 1;
    await audio.play();

    const durationMs = Number.isFinite(audio.duration)
      ? audio.duration * 1000
      : 1800;
    await new Promise((resolve) => setTimeout(resolve, durationMs + 120));
  }

  return true;
}

export async function playNewOrderAlert(): Promise<void> {
  if (typeof window === "undefined") return;

  const ready = await unlockNotificationSound();
  if (!ready) return;

  try {
    await playAudioFile(2);
    return;
  } catch {
    // Fallback sintetizado se o arquivo não carregar
  }

  if (!audioContext) return;

  playSynthHorn(audioContext, audioContext.currentTime);
  setTimeout(() => {
    if (audioContext) {
      playSynthHorn(audioContext, audioContext.currentTime);
    }
  }, 2200);
}

// Compatibilidade com import antigo
export const playNotificationSound = playNewOrderAlert;
