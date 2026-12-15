/* Sons gerados na hora pelo próprio aparelho (Web Audio). Não baixa nada,
   funciona offline e nunca acaba: ruídos, natureza, lo-fi, música ambiente
   e batidas binaurais (estas precisam de fone). */
let actx = null, cur = null, master = null, vol = 0.7
const audio = () => {
  if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = vol; master.connect(actx.destination) }
  return actx
}

export const SONS = [
  { id: 'off', nome: 'Silêncio', ic: 'mute', grupo: 'Básico' },
  { id: 'branco', nome: 'Ruído branco', ic: 'wave', grupo: 'Ruídos', desc: 'Abafa conversa e barulho de fundo' },
  { id: 'rosa', nome: 'Ruído rosa', ic: 'wave', grupo: 'Ruídos', desc: 'Mais macio que o branco' },
  { id: 'marrom', nome: 'Ruído marrom', ic: 'wave', grupo: 'Ruídos', desc: 'Grave e constante, bom para quem se distrai fácil' },
  { id: 'chuva', nome: 'Chuva', ic: 'rain', grupo: 'Natureza' },
  { id: 'tempestade', nome: 'Tempestade', ic: 'zap', grupo: 'Natureza', desc: 'Chuva forte com trovões ao longe' },
  { id: 'mar', nome: 'Ondas do mar', ic: 'waves', grupo: 'Natureza' },
  { id: 'lareira', nome: 'Lareira', ic: 'fire', grupo: 'Natureza', desc: 'Estalos de madeira' },
  { id: 'floresta', nome: 'Floresta', ic: 'tree', grupo: 'Natureza', desc: 'Vento e passarinhos' },
  { id: 'lofi', nome: 'Lo-fi', ic: 'headphones', grupo: 'Música', desc: 'Batida calma com acordes de jazz' },
  { id: 'ambiente', nome: 'Música ambiente', ic: 'music', grupo: 'Música', desc: 'Acordes longos e suaves' },
  { id: 'piano', nome: 'Piano calmo', ic: 'music', grupo: 'Música', desc: 'Notas soltas, sem pressa' },
  { id: 'synth', nome: 'Synthwave', ic: 'star', grupo: 'Música', desc: 'Anos 80, arpejo e batida retrô' },
  { id: 'chip', nome: '8-bit', ic: 'game', grupo: 'Música', desc: 'Trilha de videogame antigo' },
  { id: 'cafe', nome: 'Cafeteria', ic: 'coffee', grupo: 'Natureza', desc: 'Murmúrio de gente e xícaras' },
  { id: 'corrida', nome: 'Batida de corrida', ic: 'zap', grupo: 'Treino', desc: '165 BPM, ritmo de passada' },
  { id: 'treino', nome: 'Batida de treino', ic: 'flame', grupo: 'Treino', desc: '128 BPM, pesada e constante' },
  { id: 'meditar', nome: 'Meditação', ic: 'leaf', grupo: 'Relaxar', desc: 'Taças tibetanas e drone suave' },
  { id: 'sono', nome: 'Para dormir', ic: 'moon', grupo: 'Relaxar', desc: 'Grave, lento, vai sumindo' },
  // rádios online (música de verdade, gasta internet) — SomaFM, sem anúncios
  { id: 'r-fluid', nome: 'Lofi instrumental', ic: 'headphones', grupo: 'Rádios · estudo', radio: 'fluid', desc: 'Hip-hop instrumental, sem letra' },
  { id: 'r-groove', nome: 'Groove Salad', ic: 'music', grupo: 'Rádios · estudo', radio: 'groovesalad', desc: 'Downtempo e chill' },
  { id: 'r-defcon', nome: 'Modo hacker', ic: 'zap', grupo: 'Rádios · estudo', radio: 'defcon', desc: 'Eletrônica para programar' },
  { id: 'r-bossa', nome: 'Bossa e jazz', ic: 'coffee', grupo: 'Rádios · estudo', radio: 'bossa', desc: 'Bossa nova e jazz leve' },
  { id: 'r-beat', nome: 'Deep house', ic: 'flame', grupo: 'Rádios · treino', radio: 'beatblender', desc: 'Batida constante para correr' },
  { id: 'r-trip', nome: 'Trance e progressive', ic: 'zap', grupo: 'Rádios · treino', radio: 'thetrip', desc: 'Energia alta' },
  { id: 'r-dub', nome: 'Dubstep', ic: 'volume', grupo: 'Rádios · treino', radio: 'dubstep', desc: 'Pesado, para academia' },
  { id: 'r-metal', nome: 'Metal', ic: 'fire', grupo: 'Rádios · treino', radio: 'metal', desc: 'Para o último set' },
  { id: 'r-drone', nome: 'Drone Zone', ic: 'moon', grupo: 'Rádios · relaxar', radio: 'dronezone', desc: 'Ambiente espacial, sem batida' },
  { id: 'r-space', nome: 'Deep Space', ic: 'star', grupo: 'Rádios · relaxar', radio: 'deepspaceone', desc: 'Ambiente profundo' },
  { id: 'alfa', nome: 'Binaural alfa 10 Hz', ic: 'brain', grupo: 'Binaural', desc: 'Relaxado e atento. Use fone' },
  { id: 'beta', nome: 'Binaural beta 16 Hz', ic: 'brain', grupo: 'Binaural', desc: 'Foco ativo. Use fone' },
  { id: 'teta', nome: 'Binaural teta 6 Hz', ic: 'brain', grupo: 'Binaural', desc: 'Calma profunda. Use fone' },
  { id: 'gama', nome: 'Binaural gama 40 Hz', ic: 'brain', grupo: 'Binaural', desc: 'Concentração intensa. Use fone' },
]
export const somNome = id => (SONS.find(s => s.id === id) || SONS[0]).nome

function noiseBuffer(a, kind, sec = 4) {
  const len = a.sampleRate * sec, buf = a.createBuffer(2, len, a.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      if (kind === 'marrom') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 }
      else if (kind === 'rosa') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926
      } else d[i] = w * 0.5
    }
  }
  return buf
}
function loopNoise(a, kind, out, gain = 1) {
  const src = a.createBufferSource(); src.buffer = noiseBuffer(a, kind); src.loop = true
  const g = a.createGain(); g.gain.value = gain; src.connect(g).connect(out); src.start(); return { src, g }
}
const filt = (a, type, f, q = 0.7) => { const x = a.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x }

/* cada som devolve uma função que para tudo */
const ENGINES = {
  synth: (a, o) => synth(a, o),
  chip: (a, o) => chip(a, o),
  cafe: (a, o) => cafe(a, o),
  corrida: (a, o) => beat(a, o, 165, false),
  treino: (a, o) => beat(a, o, 128, true),
  meditar: (a, o) => bowls(a, o),
  sono: (a, o) => sono(a, o),
  branco: (a, o) => { const f = filt(a, 'lowpass', 9000); f.connect(o); const n = loopNoise(a, 'branco', f, 0.35); return () => n.src.stop() },
  rosa: (a, o) => { const n = loopNoise(a, 'rosa', o, 0.9); return () => n.src.stop() },
  marrom: (a, o) => { const f = filt(a, 'lowpass', 700); f.connect(o); const n = loopNoise(a, 'marrom', f, 0.8); return () => n.src.stop() },
  chuva: (a, o) => rain(a, o, false),
  tempestade: (a, o) => rain(a, o, true),
  mar: (a, o) => {
    const f = filt(a, 'lowpass', 600); const g = a.createGain(); g.gain.value = 0.2; f.connect(g).connect(o)
    const n = loopNoise(a, 'rosa', f, 1.2)
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 0.18; lfo.connect(lg).connect(g.gain); lfo.start()
    const lfo2 = a.createOscillator(), l2 = a.createGain(); lfo2.frequency.value = 0.09; l2.gain.value = 450; lfo2.connect(l2).connect(f.frequency); lfo2.start()
    return () => { n.src.stop(); lfo.stop(); lfo2.stop() }
  },
  lareira: (a, o) => {
    const f = filt(a, 'lowpass', 400); f.connect(o); const n = loopNoise(a, 'marrom', f, 0.5)
    const t = setInterval(() => { for (let k = 0; k < 1 + (Math.random() * 3 | 0); k++) setTimeout(() => crackle(a, o), Math.random() * 400) }, 260)
    return () => { n.src.stop(); clearInterval(t) }
  },
  floresta: (a, o) => {
    const f = filt(a, 'bandpass', 500, 0.4); const g = a.createGain(); g.gain.value = 0.25; f.connect(g).connect(o); const n = loopNoise(a, 'rosa', f, 1)
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.05; lg.gain.value = 0.15; lfo.connect(lg).connect(g.gain); lfo.start()
    const t = setInterval(() => { if (Math.random() < 0.45) chirp(a, o) }, 1400)
    return () => { n.src.stop(); lfo.stop(); clearInterval(t) }
  },
  lofi: (a, o) => lofi(a, o),
  ambiente: (a, o) => pads(a, o, false),
  piano: (a, o) => pads(a, o, true),
  alfa: (a, o) => binaural(a, o, 10),
  beta: (a, o) => binaural(a, o, 16),
  teta: (a, o) => binaural(a, o, 6),
  gama: (a, o) => binaural(a, o, 40),
}

function rain(a, o, storm) {
  const hp = filt(a, 'highpass', storm ? 300 : 500), lp = filt(a, 'lowpass', storm ? 5000 : 7000); hp.connect(lp).connect(o)
  const n = loopNoise(a, 'rosa', hp, storm ? 1.1 : 0.7)
  const t = setInterval(() => { for (let k = 0; k < (storm ? 6 : 3); k++) setTimeout(() => drop(a, o), Math.random() * 200) }, 200)
  const th = storm ? setInterval(() => { if (Math.random() < 0.35) thunder(a, o) }, 7000) : null
  return () => { n.src.stop(); clearInterval(t); th && clearInterval(th) }
}
function drop(a, o) {
  const t = a.currentTime, os = a.createOscillator(), g = a.createGain()
  os.frequency.setValueAtTime(1800 + Math.random() * 2500, t); os.frequency.exponentialRampToValueAtTime(400, t + 0.03)
  g.gain.setValueAtTime(0.012 + Math.random() * 0.02, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
  os.connect(g).connect(o); os.start(t); os.stop(t + 0.05)
}
function thunder(a, o) {
  const t = a.currentTime, src = a.createBufferSource(); src.buffer = noiseBuffer(a, 'marrom', 6)
  const f = filt(a, 'lowpass', 180), g = a.createGain()
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.4); g.gain.exponentialRampToValueAtTime(0.001, t + 5.5)
  src.connect(f).connect(g).connect(o); src.start(t); src.stop(t + 6)
}
function crackle(a, o) {
  const t = a.currentTime, src = a.createBufferSource(), len = a.sampleRate * 0.03, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6)
  src.buffer = buf; const f = filt(a, 'bandpass', 1500 + Math.random() * 3000, 1.5), g = a.createGain(); g.gain.value = 0.25 + Math.random() * 0.4
  src.connect(f).connect(g).connect(o); src.start(t)
}
function chirp(a, o) {
  const t = a.currentTime, base = 2600 + Math.random() * 2000, notes = 2 + (Math.random() * 4 | 0)
  for (let k = 0; k < notes; k++) {
    const s = t + k * 0.13, os = a.createOscillator(), g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null
    os.type = 'sine'; os.frequency.setValueAtTime(base, s); os.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.4), s + 0.08)
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.05, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.1)
    if (p) { p.pan.value = Math.random() * 1.6 - 0.8; os.connect(g).connect(p).connect(o) } else os.connect(g).connect(o)
    os.start(s); os.stop(s + 0.12)
  }
}
function binaural(a, o, beat) {
  const base = 200, mk = (f, pan) => { const os = a.createOscillator(), g = a.createGain(), p = a.createStereoPanner(); os.frequency.value = f; g.gain.value = 0.12; p.pan.value = pan; os.connect(g).connect(p).connect(o); os.start(); return os }
  const l = mk(base, -1), r = mk(base + beat, 1)
  const f = filt(a, 'lowpass', 500); f.connect(o); const n = loopNoise(a, 'marrom', f, 0.18)
  return () => { l.stop(); r.stop(); n.src.stop() }
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12)
function voice(a, o, midi, t, dur, type = 'triangle', peak = 0.06, attack = 0.02) {
  const os = a.createOscillator(), g = a.createGain(), f = filt(a, 'lowpass', 1800)
  os.type = type; os.frequency.value = mtof(midi); os.detune.value = (Math.random() - 0.5) * 12
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  os.connect(f).connect(g).connect(o); os.start(t); os.stop(t + dur + 0.05)
}
const CHORDS = [[57, 60, 64, 67, 71], [50, 53, 57, 60, 64], [55, 59, 62, 65, 69], [48, 52, 55, 59, 62]] // Am9 Dm9 G9 Cmaj9
function lofi(a, o) {
  const bpm = 72, beat = 60 / bpm
  const vinyl = loopNoise(a, 'rosa', (() => { const f = filt(a, 'bandpass', 3000, 0.5); f.connect(o); return f })(), 0.05)
  const crack = setInterval(() => { if (Math.random() < 0.6) crackle(a, o) }, 500)
  let bar = 0, next = a.currentTime + 0.1
  const kick = t => { const os = a.createOscillator(), g = a.createGain(); os.frequency.setValueAtTime(120, t); os.frequency.exponentialRampToValueAtTime(40, t + 0.15); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); os.connect(g).connect(o); os.start(t); os.stop(t + 0.32) }
  const snare = t => { const src = a.createBufferSource(); src.buffer = noiseBuffer(a, 'branco', 0.25); const f = filt(a, 'bandpass', 1800, 0.8), g = a.createGain(); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); src.connect(f).connect(g).connect(o); src.start(t); src.stop(t + 0.2) }
  const hat = t => { const src = a.createBufferSource(); src.buffer = noiseBuffer(a, 'branco', 0.06); const f = filt(a, 'highpass', 7000), g = a.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); src.connect(f).connect(g).connect(o); src.start(t); src.stop(t + 0.06) }
  const sched = () => {
    while (next < a.currentTime + 1.5) {
      const ch = CHORDS[bar % 4]
      ch.forEach((m, i) => voice(a, o, m, next + i * 0.015, beat * 4, 'triangle', 0.035, 0.05))
      voice(a, o, ch[0] - 12, next, beat * 2, 'sine', 0.12)
      voice(a, o, ch[0] - 12, next + beat * 2.5, beat * 1.5, 'sine', 0.1)
      for (let b = 0; b < 4; b++) {
        const t = next + b * beat, sw = beat / 2 * 1.15
        if (b === 0 || b === 2.5) kick(t)
        if (b === 2) kick(t + sw)
        if (b === 1 || b === 3) snare(t)
        hat(t); hat(t + sw)
      }
      if (Math.random() < 0.7) { const m = ch[2 + (Math.random() * 3 | 0)] + 12; voice(a, o, m, next + beat * (1 + (Math.random() * 2 | 0)), beat * 1.5, 'sine', 0.03) }
      next += beat * 4; bar++
    }
  }
  sched(); const t = setInterval(sched, 400)
  return () => { clearInterval(t); clearInterval(crack); vinyl.src.stop() }
}
function pads(a, o, piano) {
  const rev = a.createConvolver(), len = a.sampleRate * 3, ir = a.createBuffer(2, len, a.sampleRate)
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5) }
  rev.buffer = ir; const wet = a.createGain(); wet.gain.value = 0.5; rev.connect(wet).connect(o)
  const bus = a.createGain(); bus.connect(o); bus.connect(rev)
  let k = 0, next = a.currentTime + 0.1
  const sched = () => {
    while (next < a.currentTime + 2) {
      const ch = CHORDS[k % 4]
      if (piano) {
        for (let i = 0; i < 4; i++) { const m = ch[(Math.random() * ch.length) | 0] + (Math.random() < 0.4 ? 12 : 0); voice(a, bus, m, next + i * 1.1 + Math.random() * 0.2, 3, 'triangle', 0.06, 0.005) }
        next += 4.4
      } else {
        ch.forEach(m => voice(a, bus, m, next, 9, 'sine', 0.035, 2.5))
        voice(a, bus, ch[0] - 12, next, 9, 'sine', 0.05, 2.5)
        next += 8
      }
      k++
    }
  }
  sched(); const t = setInterval(sched, 600)
  return () => clearInterval(t)
}

/* ---------- engines v3 ---------- */
const kickAt = (a, o, t, v = 0.7) => { const os = a.createOscillator(), g = a.createGain(); os.frequency.setValueAtTime(150, t); os.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); os.connect(g).connect(o); os.start(t); os.stop(t + 0.3) }
const noiseHit = (a, o, t, f, type, v, d) => { const src = a.createBufferSource(); src.buffer = noiseBuffer(a, 'branco', d + 0.02); const fl = filt(a, type, f, 0.8), g = a.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); src.connect(fl).connect(g).connect(o); src.start(t); src.stop(t + d + 0.02) }
function seq(a, stepDur, fn) { let next = a.currentTime + 0.1, n = 0; const tick = () => { while (next < a.currentTime + 0.6) { fn(next, n++); next += stepDur } }; tick(); const t = setInterval(tick, 150); return () => clearInterval(t) }
function beat(a, o, bpm, pesado) {
  const st = 60 / bpm / 4, bass = [45, 45, 52, 45, 48, 48, 43, 43]
  return seq(a, st, (t, n) => {
    const s16 = n % 16
    if (s16 % 4 === 0) kickAt(a, o, t, pesado ? 0.85 : 0.65)
    if (s16 % 4 === 2) noiseHit(a, o, t, 8000, 'highpass', 0.08, 0.05)
    if (pesado && (s16 === 4 || s16 === 12)) noiseHit(a, o, t, 1800, 'bandpass', 0.3, 0.16)
    if (!pesado && s16 % 2 === 1) noiseHit(a, o, t, 9000, 'highpass', 0.03, 0.03)
    if (s16 % 4 === 2) voice(a, o, bass[Math.floor(n / 16) % 8], t, st * 1.8, 'sawtooth', pesado ? 0.07 : 0.05, 0.005)
    if (s16 === 0 && Math.floor(n / 16) % 2 === 0) [0, 3, 7].forEach(i => voice(a, o, 69 + i, t, st * 14, 'triangle', 0.018, 0.2))
  })
}
function synth(a, o) {
  const st = 60 / 100 / 4, prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
  const pad = a.createGain(); pad.gain.value = 1; pad.connect(o)
  return seq(a, st, (t, n) => {
    const ch = prog[Math.floor(n / 32) % 4], s16 = n % 16
    voice(a, o, ch[n % 3] + 12 + (n % 6 > 2 ? 12 : 0), t, st * 1.6, 'square', 0.025, 0.005)
    if (n % 32 === 0) ch.forEach(m => voice(a, pad, m, t, st * 32, 'sawtooth', 0.014, 0.6))
    if (s16 % 8 === 0) kickAt(a, o, t, 0.6)
    if (s16 % 8 === 4) noiseHit(a, o, t, 1500, 'bandpass', 0.22, 0.25)
    if (s16 % 2 === 0) voice(a, o, ch[0] - 12, t, st * 1.5, 'sawtooth', 0.04, 0.005)
  })
}
function chip(a, o) {
  const st = 60 / 140 / 4, mel = [72, 76, 79, 76, 74, 77, 81, 77, 71, 74, 79, 74, 72, 76, 79, 84]
  return seq(a, st, (t, n) => {
    const s16 = n % 16, bar = Math.floor(n / 16)
    if (s16 % 2 === 0) voice(a, o, mel[(s16 + bar * 4) % 16] - (bar % 4 === 3 ? 2 : 0), t, st * 1.8, 'square', 0.03, 0.002)
    if (s16 % 4 === 0) voice(a, o, [48, 45, 41, 43][bar % 4], t, st * 3, 'triangle', 0.09, 0.002)
    if (s16 % 8 === 4) noiseHit(a, o, t, 3000, 'highpass', 0.12, 0.06)
  })
}
function cafe(a, o) {
  const f = filt(a, 'bandpass', 500, 0.6); const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.15; lg.gain.value = 180; lfo.connect(lg).connect(f.frequency); lfo.start(); f.connect(o)
  const n = loopNoise(a, 'rosa', f, 0.9), n2 = loopNoise(a, 'marrom', (() => { const x = filt(a, 'lowpass', 300); x.connect(o); return x })(), 0.4)
  const clink = setInterval(() => { if (Math.random() < 0.35) { const t = a.currentTime; [2400, 3600].forEach((fr, i) => { const os = a.createOscillator(), g = a.createGain(); os.frequency.value = fr + Math.random() * 400; g.gain.setValueAtTime(0.02, t + i * 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); os.connect(g).connect(o); os.start(t); os.stop(t + 0.55) }) } }, 1400)
  return () => { clearInterval(clink); n.src.stop(); n2.src.stop(); lfo.stop() }
}
function bowls(a, o) {
  const f = filt(a, 'lowpass', 400); f.connect(o); const n = loopNoise(a, 'marrom', f, 0.25)
  const drone = [43, 50].map(m => { const os = a.createOscillator(), g = a.createGain(); os.type = 'sine'; os.frequency.value = mtof(m); g.gain.value = 0.04; os.connect(g).connect(o); os.start(); return os })
  const hit = () => { const t = a.currentTime, base = mtof([67, 69, 72, 74][(Math.random() * 4) | 0]); [1, 2.76, 5.4].forEach((r, i) => { const os = a.createOscillator(), g = a.createGain(); os.frequency.value = base * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 / (i + 1), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 9); os.connect(g).connect(o); os.start(t); os.stop(t + 9.2) }) }
  hit(); const t = setInterval(hit, 7000)
  return () => { clearInterval(t); n.src.stop(); drone.forEach(x => x.stop()) }
}
function sono(a, o) {
  const f = filt(a, 'lowpass', 350); f.connect(o); const n = loopNoise(a, 'marrom', f, 0.9)
  const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 0.25; lfo.connect(lg).connect(n.g.gain); lfo.start()
  const stopPads = pads(a, (() => { const g = a.createGain(); g.gain.value = 0.5; g.connect(o); return g })(), false)
  return () => { n.src.stop(); lfo.stop(); stopPads() }
}

/* rádios online: tocam por <audio>, com servidor reserva se o primeiro falhar */
let radioEl = null
function tocarRadio(item) {
  const urls = ['https://ice1.somafm.com/', 'https://ice6.somafm.com/', 'https://ice2.somafm.com/'].map(h => h + item.radio + '-128-mp3')
  let k = 0
  const el = new Audio(); el.preload = 'none'; el.volume = vol
  const tentar = () => { el.src = urls[k]; el.play().catch(() => {}) }
  el.onerror = () => { if (++k < urls.length) tentar(); else if (cur?.el === el) { cur.erro = true } }
  tentar(); radioEl = el
  return el
}
export const radioStatus = () => cur?.el ? (cur.erro ? 'erro' : cur.el.readyState >= 2 && !cur.el.paused ? 'tocando' : 'carregando') : null

export function stopNoise() {
  if (cur?.el) { try { cur.el.pause(); cur.el.removeAttribute('src'); cur.el.load() } catch (e) {} cur = null; radioEl = null; return }
  if (cur) { try { cur.stop() } catch (e) {} try { cur.out.disconnect() } catch (e) {} cur = null }
}
export function playNoise(kind) {
  stopNoise(); if (!kind || kind === 'off') return
  const item = SONS.find(x => x.id === kind)
  if (item?.radio) { cur = { kind, el: tocarRadio(item), stop() {} }; return }
  if (!ENGINES[kind]) return
  try {
    const a = audio(); a.resume()
    const out = a.createGain(); out.gain.setValueAtTime(0, a.currentTime); out.gain.linearRampToValueAtTime(1, a.currentTime + 1.2); out.connect(master)
    cur = { kind, out, stop: ENGINES[kind](a, out) }
  } catch (e) { cur = null }
}
export const playing = () => cur?.kind || null
export function setVolume(v) { vol = v; if (master) master.gain.value = v; if (radioEl) radioEl.volume = v }
export function chime() {
  try {
    const a = audio(); a.resume()
    ;[0, 0.18].forEach((d, i) => {
      const o = a.createOscillator(), g = a.createGain()
      o.frequency.value = i ? 880 : 660; g.gain.setValueAtTime(0, a.currentTime + d)
      g.gain.linearRampToValueAtTime(0.18, a.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d + 0.9)
      o.connect(g).connect(master); o.start(a.currentTime + d); o.stop(a.currentTime + d + 1)
    })
  } catch (e) {}
}
