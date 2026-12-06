// Device-only audio: never upload a learner's voice or grade pronunciation.
let recording, sample, playback, stream, completion, context, tones = new Set(), epoch = 0;
const mic = () => globalThis.navigator?.mediaDevices;
function silence() {
  globalThis.speechSynthesis?.cancel();
  globalThis.Nacht?.stop?.();
  if (playback) { playback.pause(); playback = null; }
  for (const tone of tones) { try { tone.stop(); } catch {} }
  tones.clear();
}
export function stopAudio() {
  epoch++;
  silence();
  if (recording?.state === 'recording') recording.stop();
  stream?.getTracks().forEach(t => t.stop());
}
export function say(de, voice = 0) {
  stopAudio();
  if (!de) return false;
  if (globalThis.Nacht?.speak && (Nacht.available?.() ?? true)) { Nacht.speak(String(de), Number(voice) || 0); return true; }
  const clip = { 'Hallo!':'hello', 'Tschüss!':'bye', 'Wie heißt du?':'ask', 'Ich heiße Leo.':'leo', ich:'ich', du:'du', 'heißen':'heissen' }[de];
  const bundled = () => {
    if (!clip || !globalThis.Audio) return false;
    playback = new Audio('./sounds/'+clip+(Number(voice)===1?'1':'0')+'.wav'); playback.play().catch(()=>{}); return true;
  };
  if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return bundled();
  const u = new SpeechSynthesisUtterance(de); u.lang = 'de-DE'; u.rate = .88;
  const voices = speechSynthesis.getVoices().filter(v => /^de\b/i.test(v.lang) && v.localService);
  if (!voices.length) return bundled(); // Do not send a learner's name to an external voice.
  u.voice = voices[(Number(voice) || 0) % voices.length];
  speechSynthesis.speak(u); return true;
}
export async function startRec() {
  stopAudio();
  if (completion) await completion;
  if (!mic()?.getUserMedia || !globalThis.MediaRecorder) return false;
  const request = ++epoch;
  if (sample) { URL.revokeObjectURL(sample); sample = null; }
  let local;
  try {
    local = await mic().getUserMedia({ audio: true, video: false });
    if (request !== epoch) { local.getTracks().forEach(t=>t.stop()); return false; }
    stream = local;
    const r = new MediaRecorder(local), chunks = [];
    recording = r;
    completion = new Promise(resolve => {
      const finalize = success => {
        if (recording !== r) return;
        clearTimeout(timer);
        if (success && chunks.length) sample = URL.createObjectURL(new Blob(chunks, {type:r.mimeType || chunks[0].type}));
        local.getTracks().forEach(t => t.stop());
        stream = recording = completion = null; resolve(Boolean(success && sample));
      };
      const timer = setTimeout(() => { if(r.state === 'recording') r.stop(); }, 30000);
      r.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      r.onstop = () => finalize(true);
      r.onerror = () => finalize(false);
      try { r.start(); } catch { finalize(false); }
    });
    if (r.state !== 'recording') { completion=null; return false; }
    return true;
  } catch { local?.getTracks().forEach(t => t.stop()); return false; }
}
export async function stopRec() {
  if (recording?.state === 'recording') recording.stop();
  return completion ? await completion : Boolean(sample);
}
export function playRec() {
  if (!sample) return false;
  stopAudio(); playback = new Audio(sample);
  playback.play().catch(() => {}); return true;
}
export function cue(type = 'tap') {
  if (recording?.state === 'recording') return;
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx) return;
  try {
    context ||= new Ctx(); if(context.state === 'suspended') context.resume().catch(()=>{});
    const o=context.createOscillator(), gain=context.createGain(), now=context.currentTime;
    const [a,b,d] = type === 'battle' ? [150,52,.16] : type === 'correct' ? [620,830,.09] : [530,650,.045];
    o.type=type === 'battle' ? 'triangle':'sine'; o.frequency.setValueAtTime(a,now);
    o.frequency.exponentialRampToValueAtTime(b,now+d);
    gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(.075,now+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,now+d);
    o.connect(gain); gain.connect(context.destination); tones.add(o);
    o.onended=()=>{ tones.delete(o); o.disconnect(); gain.disconnect(); };
    o.start(now); o.stop(now+d+.005);
  } catch {}
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if(document.hidden) stopAudio(); });
