import { profile } from './geometry.js';
const { sqrt } = Math,
  ease = (x) => x * x * (3 - 2 * x);
const mix = (a, b, x) => a + (b - a) * x,
  clamp = (x) => Math.min(1, Math.max(0, x));
export function radius(d) {
  let j = 1;
  while (profile[j][0] < d) j++;
  const [h, r] = profile[j - 1];
  return 318 * mix(r, profile[j][1], (d - h) / (profile[j][0] - h));
}

// 以碗口為基準，水面愈高，深度數值愈小。碗身上寬下窄，每滴等量的水逐漸升得少一點。
export const low = 0.293,
  highWater = 0.047;
export const impactTimes = [1.14, 3.15, 5.29, 7.2, 9.36, 11.54, 13.65, 16.02, 18.62];
const volume = [0];
for (let i = 1; i <= 320; i++) {
  const d = mix(low, highWater, (i - 0.5) / 320);
  volume.push(volume[i - 1] + radius(d) ** 2);
}
const levels = [low];
for (let i = 1; i <= impactTimes.length; i++) {
  const q = (volume[320] * i) / impactTimes.length;
  const j = volume.findIndex((v) => v >= q);
  levels.push(mix(low, highWater, (j - 1 + (q - volume[j - 1]) / (volume[j] - volume[j - 1])) / 320));
}
export const end = impactTimes.at(-1) + 3.34;

export function stateAt(t) {
  const i = impactTimes.filter((x) => x <= t).length;
  const previous = i ? impactTimes[i - 1] : 0;
  const age = t - previous;
  const hits = impactTimes.filter((x) => x <= t && t - x < 3.3);

  const incipient = 1 - ease(clamp(t / impactTimes[0]));
  const depth = i ? mix(levels[i - 1], levels[i], 1 - (1 - clamp(age / 1.2)) ** 4) : low;

  const drop = i < impactTimes.length ? nextDrop(i, age, t) : null;
  return { depth, hits, resting: !i, incipient, drop };
}
function nextDrop(i, age, t) {
  const bottom = 335 + 293.1 * levels[i];
  const duration = 0.545 * sqrt((bottom - 159) / 241);
  const k = clamp(1 - (impactTimes[i] - t) / duration);
  const form = i ? ease(clamp((age - 0.54) / 0.79)) : 1;
  const y = mix(123 + 36 * form, bottom + 3, k * k);

  return {
    y,
    sx: form * (1 - 0.178 * k),
    sy: form * (1 - 0.469 * k),
    alpha: form * (1 - ease(clamp((k - 0.974) / 0.026))),
  };
}
