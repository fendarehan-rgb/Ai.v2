// A small original music-box piece. Only start audio during user interaction.
export function soundtrack(source, button) {
  let context,
    gain,
    loop,
    step = 0,
    enabled = false,
    quiet = false,
    touched = false,
    celebrating = false,
    fade
  const file = source && source !== 'original' ? new Audio(source) : null
  if (file) {
    file.loop = true
    file.volume = 0.38
    file.onerror = unavailable
  }
  function unavailable() {
    enabled = false
    button.hidden = true
  }
  function playNote(note, level) {
    const now = context.currentTime
    const osc = context.createOscillator(),
      env = context.createGain()
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12)
    env.gain.setValueAtTime(0, now)
    env.gain.linearRampToValueAtTime(level, now + 0.035)
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)
    osc.connect(env).connect(gain)
    osc.start()
    osc.stop(now + 2.5)
  }
  function tick() {
    const chords = [
      [50, 57, 64, 66],
      [47, 54, 62, 69],
      [43, 50, 59, 66],
      [45, 52, 59, 62],
    ]
    const notes = [
      74, 78, 76, 81, 78, 73, 71, 76, 74, 69, 71, 78, 76, 74, 73, 69,
    ]
    const chord = chords[Math.floor(step / 8) % 4]
    playNote(chord[[0, 2, 1, 3, 2, 1, 3, 1][step % 8]], 0.07)
    if (step % 2 === 0) playNote(notes[(step / 2) % 16], 0.045)
    if (celebrating) playNote(chord[step % 4] + 12, 0.035)
    step++
  }
  function sync() {
    const playing = enabled && !quiet && !document.hidden
    button.setAttribute('aria-pressed', String(playing))
    if (file) {
      clearInterval(fade)
      if (playing) {
        file.volume = 0.38
        file.play().catch(() => {
          if (file.error) unavailable()
          else if (!quiet && !document.hidden) set(false)
        })
      } else if (quiet && !document.hidden && !file.paused) {
        fade = setInterval(() => {
          file.volume = Math.max(0, file.volume - 0.02)
          if (file.volume <= 0) {
            clearInterval(fade)
            file.pause()
          }
        }, 65)
      } else file.pause()
      return
    }
    if (playing && !context) {
      context = new AudioContext()
      gain = context.createGain()
      gain.gain.value = 0
      gain.connect(context.destination)
    }
    if (!context) return
    gain.gain.setTargetAtTime(
      playing ? 1 : 0,
      context.currentTime,
      quiet ? 0.28 : 0.09,
    )
    if (playing && !loop) {
      context.resume()
      tick()
      loop = setInterval(tick, celebrating ? 300 : 420)
    }
    if (!playing) {
      clearInterval(loop)
      loop = null
    }
  }
  function set(value) {
    enabled = Boolean(value && source)
    try {
      sync()
    } catch {
      unavailable()
    }
  }
  button.hidden = !source
  document.addEventListener('visibilitychange', () => set(enabled))
  button.onclick = () => {
    touched = true
    set(!enabled)
  }
  return {
    start() {
      if (!touched && !enabled && !button.hidden) set(true)
    },
    // A short filtered noise envelope for paper, ribbon and breath.
    cue(page) {
      if (!context || !enabled || quiet || document.hidden) return
      const blowing = page === 'cake'
      const duration = blowing ? 0.48 : 0.28
      const buffer = context.createBuffer(
        1,
        Math.ceil(context.sampleRate * duration),
        context.sampleRate,
      )
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++)
        samples[i] =
          (Math.random() * 2 - 1) *
          Math.sin((Math.PI * i) / samples.length) ** 2
      const noise = context.createBufferSource()
      noise.buffer = buffer
      const filter = context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = blowing ? 500 : 1600
      filter.frequency.exponentialRampToValueAtTime(
        blowing ? 220 : 480,
        context.currentTime + duration,
      )
      const volume = context.createGain()
      volume.gain.value = 0.07
      noise.connect(filter).connect(volume).connect(gain)
      noise.start()
    },
    changePage(page) {
      const muted = page === 'error' || page === 'end'
      const party = page === 'party'
      if (muted === quiet && party === celebrating) return
      quiet = muted
      if (party !== celebrating) {
        celebrating = party
        clearInterval(loop)
        loop = null
      }
      try {
        sync()
      } catch {
        unavailable()
      }
    },
  }
}
