const scale = [146.83, 220, 293.66, 329.63, 369.99, 440, 493.88, 587.33]
const melody = [2, 5, 4, 3, 1, 2, 0, 4, 5, 7, 6, 5, 3, 2] as const

function createLandscape() {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)

  // The same stereo noise supplies both wind and a fading impulse for the valley echo.
  const noise = context.createBuffer(2, context.sampleRate * 3, context.sampleRate)
  const impulse = context.createBuffer(2, noise.length, noise.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const air = noise.getChannelData(channel)
    const tail = impulse.getChannelData(channel)
    for (let i = 0; i < air.length; i++) {
      const sample = Math.random() * 2 - 1
      air[i] = sample
      tail[i] = sample * (1 - i / air.length) ** 5
    }
  }
  const echo = context.createConvolver()
  echo.buffer = impulse
  echo.connect(master)

  const wind = context.createBufferSource()
  wind.buffer = noise
  wind.loop = true
  const breeze = context.createBiquadFilter()
  breeze.type = 'bandpass'
  breeze.frequency.value = 470
  const depth = context.createGain()
  depth.gain.value = 190
  const gust = context.createOscillator()
  gust.frequency.value = 0.055
  gust.connect(depth).connect(breeze.frequency)
  const level = context.createGain()
  level.gain.value = 0.045
  wind.connect(breeze).connect(level).connect(master)
  gust.start()
  wind.start()

  function play(frequency: number, bell: boolean) {
    const now = context.currentTime
    const voice = context.createGain()
    voice.gain.value = bell ? 0.042 : 0.065
    voice.connect(master)
    voice.connect(echo)
    // The higher partials decay first, leaving a soft, clear fundamental.
    const partials = bell ? [1, 2.01, 2.74] : [1, 2, 3.005, 4]
    partials.forEach((ratio, i) => {
      const tone = context.createOscillator()
      const envelope = context.createGain()
      const end = now + (bell ? 4 : 3) / (i + 1)
      envelope.gain.setValueAtTime(0, now)
      envelope.gain.linearRampToValueAtTime(0.24 ** i, now + (bell ? 0.035 : 0.009))
      envelope.gain.exponentialRampToValueAtTime(0.0001, end)
      tone.frequency.value = frequency * ratio
      tone.connect(envelope).connect(voice)
      tone.start(now)
      tone.stop(end)
    })
  }

  return { context, master, play }
}

let landscape: ReturnType<typeof createLandscape> | undefined
let enabled = false
let lastBell = -1

export function chime(index: number): void {
  if (!enabled || document.hidden || !landscape) return
  const now = landscape.context.currentTime
  if (now - lastBell < 0.15) return
  lastBell = now
  landscape.play(scale[4 + Math.abs(index) % 4]!, true)
}

export function setupSound(button: HTMLButtonElement): void {
  const label = button.querySelector('span')!
  let timer: number | undefined
  let step = 0

  function unavailable() {
    enabled = false
    window.clearTimeout(timer)
    button.disabled = true
    button.setAttribute('aria-pressed', 'false')
    label.textContent = 'Sound unavailable'
    void landscape?.context.close()
  }

  function phrase() {
    const note = melody[step % melody.length]!
    landscape?.play(scale[note]!, step % 7 === 2)
    step++
    const pause = step % 3 === 0 ? 4800 : 1050 + Math.random() * 1450
    timer = window.setTimeout(phrase, pause)
  }

  function sync() {
    if (button.disabled) return
    button.setAttribute('aria-pressed', String(enabled))
    label.textContent = enabled ? 'Sound on' : 'Sound off'
    if (!landscape) return
    const { context, master } = landscape
    window.clearTimeout(timer)
    const audible = enabled && !document.hidden
    master.gain.setTargetAtTime(audible ? 1 : 0, context.currentTime, audible ? 0.12 : 0.045)
    if (audible) {
      void context.resume().catch(unavailable)
      timer = window.setTimeout(phrase, 160)
    } else {
      timer = window.setTimeout(() => void context.suspend(), 300)
    }
  }

  if (typeof AudioContext === 'undefined') return unavailable()
  sync()
  button.addEventListener('click', () => {
    try {
      landscape ??= createLandscape()
      enabled = !enabled
      sync()
    } catch {
      unavailable()
    }
  })
  document.addEventListener('visibilitychange', sync)
}
