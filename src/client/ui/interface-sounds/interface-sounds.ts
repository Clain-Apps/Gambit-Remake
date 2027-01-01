import { openAudioContext, openSoundOutput } from "@/client/ui/play-sound";

// The quiet sounds of using the interface. They are made on the spot instead of downloaded, because
// each is only a few hundredths of a second of a tone or of noise.

export type InterfaceSoundName =
  "press" | "open-page" | "close-page" | "accepted" | "refused" | "phone-buzz" | "clock-bip";

type Tone = {
  kind: "tone";
  shape: OscillatorType;
  // It glides from the first pitch to the last.
  pitches: [from: number, to: number];
  startsAfter: number;
  seconds: number;
  volume: number;
};

// Filtered noise: a click, or paper being moved.
type Rustle = Omit<Tone, "kind" | "shape"> & { kind: "rustle" };

const sounds: Record<InterfaceSoundName, (Tone | Rustle)[]> = {
  press: [
    { kind: "rustle", pitches: [2600, 1800], startsAfter: 0, seconds: 0.025, volume: 0.1 },
    {
      kind: "tone",
      shape: "sine",
      pitches: [210, 140],
      startsAfter: 0,
      seconds: 0.04,
      volume: 0.05,
    },
  ],
  "open-page": [
    { kind: "rustle", pitches: [700, 2600], startsAfter: 0, seconds: 0.16, volume: 0.07 },
  ],
  "close-page": [
    { kind: "rustle", pitches: [2200, 500], startsAfter: 0, seconds: 0.14, volume: 0.06 },
  ],
  accepted: [
    {
      kind: "tone",
      shape: "triangle",
      pitches: [523, 523],
      startsAfter: 0,
      seconds: 0.08,
      volume: 0.05,
    },
    {
      kind: "tone",
      shape: "triangle",
      pitches: [784, 784],
      startsAfter: 0.07,
      seconds: 0.16,
      volume: 0.05,
    },
  ],
  refused: [
    {
      kind: "tone",
      shape: "triangle",
      pitches: [190, 120],
      startsAfter: 0,
      seconds: 0.16,
      volume: 0.1,
    },
  ],
  // A phone on a wooden desk, three times.
  "phone-buzz": [0, 0.25, 0.5].map((startsAfter) => ({
    kind: "tone",
    shape: "sawtooth",
    pitches: [78, 74],
    startsAfter,
    seconds: 0.17,
    volume: 0.035,
  })),
  "clock-bip": [
    {
      kind: "tone",
      shape: "square",
      pitches: [1760, 1760],
      startsAfter: 0,
      seconds: 0.07,
      volume: 0.05,
    },
  ],
};

export function playInterfaceSound(name: InterfaceSoundName): void {
  const audioContext = openAudioContext();
  // Played while asleep, it would be heard much too late.
  if (audioContext.state !== "running") return;
  for (const part of sounds[name]) playPart(audioContext, part);
}

function playPart(audioContext: AudioContext, part: Tone | Rustle): void {
  const startsAt = audioContext.currentTime + part.startsAfter;
  const endsAt = startsAt + part.seconds;
  const output = new GainNode(audioContext, { gain: 0 });
  output.gain.setValueAtTime(0, startsAt);
  output.gain.linearRampToValueAtTime(part.volume, startsAt + Math.min(0.012, part.seconds / 4));
  output.gain.exponentialRampToValueAtTime(0.0001, endsAt);
  output.connect(openSoundOutput());

  const source = part.kind === "tone" ? createTone(part) : createNoise(part);
  source.start(startsAt);
  source.stop(endsAt);

  function createTone({ shape, pitches }: Tone): OscillatorNode {
    const oscillator = new OscillatorNode(audioContext, { type: shape });
    glide(oscillator.frequency, pitches);
    oscillator.connect(output);
    return oscillator;
  }

  function createNoise({ pitches, seconds }: Rustle): AudioBufferSourceNode {
    const { sampleRate } = audioContext;
    const buffer = audioContext.createBuffer(1, Math.ceil(seconds * sampleRate), sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
    const filter = new BiquadFilterNode(audioContext, { type: "bandpass", Q: 0.8 });
    glide(filter.frequency, pitches);
    filter.connect(output);
    const noise = new AudioBufferSourceNode(audioContext, { buffer });
    noise.connect(filter);
    return noise;
  }

  function glide(frequency: AudioParam, [from, to]: [number, number]): void {
    frequency.setValueAtTime(from, startsAt);
    frequency.exponentialRampToValueAtTime(to, endsAt);
  }
}
