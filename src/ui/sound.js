// Small sounds made in code (3.1.0, the Family page's coin): no sound files. They play only after a tap, which browsers require,
// and only while the display's Sounds switch is on (Settings → Family). Quiet on purpose.
let audio = null;

function audioNow() {
  try {
    const A = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!A) return null;
    audio ||= new A();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  } catch { return null; }
}

/** One short tone: frequency, start (seconds from now), length, loudness, wave. */
function tone(ac, hz, at, len, vol, type = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(hz, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}

/** The flip: soft ticks that slow down as the coin rises and falls, then (after `land` seconds) a two-part metal clink. */
export function coinSound(land = 1.05) {
  const ac = audioNow();
  if (!ac) return;
  let at = 0;
  for (let i = 0; i < 9; i++) { tone(ac, 2300 - i * 60, at, 0.025, 0.018, 'triangle'); at += 0.05 + i * 0.012; }
  for (const [hz, v] of [[2637, 0.05], [3951, 0.025], [5274, 0.012]]) tone(ac, hz, land, 0.32, v);
  for (const [hz, v] of [[2637, 0.02], [3951, 0.01]]) tone(ac, hz, land + 0.13, 0.2, v);
}
