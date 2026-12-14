// Eight bars in D minor. Each voicing starts with the bass note.
const chords = [
  [38, 53, 57, 64], [34, 53, 57, 62], [41, 52, 57, 60], [36, 50, 55, 64],
  [38, 53, 57, 60], [34, 50, 57, 65], [43, 53, 58, 62], [36, 52, 55, 62]
]
const melody = [
  [69, 0, 64, 65], [0, 62, 0, 60], [64, 0, 0, 69], [67, 0, 64, 0],
  [65, 69, 0, 72], [0, 69, 65, 0], [62, 0, 0, 65], [64, 0, 62, 0]
]
const beat = 60 / 72

let context
export function audioContext() {
  context ??= new AudioContext()
  return context
}

function score(ctx, volume) {
  const level = ctx.createGain()
  level.gain.value = volume
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 256
  const samples = new Float32Array(analyser.fftSize)
  level.connect(analyser).connect(ctx.destination)

  // Soft attack on the sustained chords, quick attack on the keys.
  function note(pitch, time, attack, duration, gain, type = 'sine') {
    const osc = ctx.createOscillator()
    const envelope = ctx.createGain()
    osc.type = type
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
    envelope.gain.setValueAtTime(0, time)
    envelope.gain.linearRampToValueAtTime(gain, time + attack)
    envelope.gain.exponentialRampToValueAtTime(.00005, time + duration)
    osc.connect(envelope).connect(level)
    osc.start(time)
    osc.stop(time + duration)
  }

  let step = 0, next = ctx.currentTime + .03, timer
  function schedule() {
    clearTimeout(timer)
    if (ctx.state !== 'running') return
    // Use the audio clock for timing. Skip missed time after an interruption.
    next = Math.max(next, ctx.currentTime)
    while (next < ctx.currentTime + .18) {
      const bar = Math.floor(step / 4) % chords.length
      const count = step % 4
      const chord = chords[bar]
      if (count === 0) {
        note(chord[0], next, .19, 5, .12, 'triangle')
        chord.slice(1).forEach((pitch, i) => note(pitch, next + i * .07, 1.15, 6, .055))
      }
      const key = melody[bar][count]
      if (key) {
        note(key, next, .028, 2.9, .105)
        note(key + 12, next, .015, .95, .022)
        note(key, next + beat * .75, .04, 1.9, .026)
      }
      if (location.hash === '#gaming') {
        note(chord[0] + 12, next, .02, .55, .08, 'triangle')
        note(chord[1 + count % 3], next + beat / 2, .014, .38, .045)
      }
      next += beat
      step++
    }
    timer = setTimeout(schedule, Math.max(40, (next - ctx.currentTime - .14) * 1000))
  }
  ctx.addEventListener('statechange', schedule)
  schedule()
  let energy = 0
  return {
    energy() {
      analyser.getFloatTimeDomainData(samples)
      let sum = 0
      for (const sample of samples) sum += sample * sample
      energy += (Math.min(1, Math.sqrt(sum / samples.length) * 18) - energy) * .25
      return energy
    },
    volume(value) {
      level.gain.setTargetAtTime(value, ctx.currentTime, .03)
    },
    stop() {
      ctx.removeEventListener('statechange', schedule)
      clearTimeout(timer)
      level.gain.setTargetAtTime(0, ctx.currentTime, .025)
      setTimeout(() => analyser.disconnect(), 200)
    }
  }
}

export function setupMusic() {
  const buttons = document.querySelectorAll('.music')
  const volume = document.querySelector('#volume')
  let track
  function update() {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', Boolean(track))
      button.title = track ? 'Stop background music' : 'Play background music'
      button.querySelector('span').textContent = track ? 'Music on' : 'Music off'
    }
  }
  function stop() {
    track?.stop()
    track = null
    update()
  }
  for (const button of buttons) {
    button.onclick = async () => {
      if (track) return stop()
      const ctx = audioContext()
      await ctx.resume()
      if (!track && !document.hidden) track = score(ctx, volume.valueAsNumber / 100)
      update()
    }
  }
  volume.oninput = () => track?.volume(volume.valueAsNumber / 100)
  document.addEventListener('visibilitychange', () => {
    if (!track) return
    if (document.hidden) context.suspend()
    else context.resume().catch(stop)
  })
  return () => track?.energy() ?? 0
}
