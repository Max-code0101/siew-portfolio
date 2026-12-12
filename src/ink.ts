import { chime } from './sound'

type Point = { x: number; y: number }

// A crane in profile. The wrist leads the wing tips through each beat.
function crane(ctx: CanvasRenderingContext2D, phase: number) {
  const wrist = Math.sin(phase)
  const tip = Math.sin(phase - 0.65)
  for (const side of [-1, 1]) {
    const x = side * 13
    const end = 15 * tip - 5
    const y = 0.5 * end + 2.5 * wrist - 1
    ctx.beginPath()
    ctx.moveTo(4, 0)
    ctx.bezierCurveTo(3, y * 0.64, x * 0.64 + 3, y, x, end)
    ctx.lineTo(x * 0.86 - 1, end * 0.81)
    ctx.lineTo(x - 3, end * 1.06)
    ctx.lineTo(x * 0.86 - 3, end * 0.76)
    ctx.lineTo(x - 6, end * 0.94)
    ctx.bezierCurveTo(x * 0.7 - 6, y, -3, 0.5, -7, 1)
    ctx.closePath()
    ctx.fill()
  }
  ctx.beginPath()
  ctx.moveTo(-22, 4)
  ctx.lineTo(-10, 1)
  ctx.lineTo(-14, -1)
  ctx.bezierCurveTo(-6, 0, -5, -4, 4, -2)
  ctx.quadraticCurveTo(8, -1, 11, -3)
  ctx.quadraticCurveTo(14, -5, 16, -3)
  ctx.lineTo(22, -2)
  ctx.lineTo(14, -1.5)
  ctx.bezierCurveTo(7, -1, 5, 4, -6, 2)
  ctx.lineTo(-19, 5)
  ctx.lineTo(-12, 3)
  ctx.fill()
}

export function setupInk(canvas: HTMLCanvasElement, reset: HTMLButtonElement): void {
  const ctx = canvas.getContext('2d')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let brush = document.createElement('canvas').getContext('2d')!
  let width = 0
  let height = 0
  let pointer: number | null = null
  let path: Point[] = []
  let elapsed = 0
  let last = 0
  let frame = 0
  let visible = false
  let pressure = 1
  let angle = 0
  const bristles = Array.from({ length: 26 }, (_, i) => ({
    position: 2 * (i + Math.random()) / 26 - 1,
    strength: 0.4 + Math.random() * 0.6,
  }))

  // Keep a raster of the ink and a trail of evenly spaced points to fly along.
  function paint(x: number, y: number, weight: number) {
    x = Math.max(0, Math.min(width, x))
    y = Math.max(0, Math.min(height, y))
    const from = path.at(-1)
    if (!from) {
      path.push({ x, y })
      pressure = weight
      angle = 0
      return
    }
    const dx = x - from.x
    const dy = y - from.y
    const distance = Math.hypot(dx, dy)
    const heading = Math.atan2(dy, dx)
    for (let i = 3; i <= distance && path.length < 12000; i += 3) {
      const p = { x: from.x + dx * i / distance, y: from.y + dy * i / distance }
      const prev = path.at(-1)!
      const size = Math.min(19, width * 0.034)
      const next = pressure + (weight * (0.85 + Math.random() * 0.3) - pressure) * 0.2
      if (path.length === 1) angle = heading
      for (const bristle of bristles) {
        const offset = bristle.position * size
        const alpha = (1 - Math.abs(bristle.position)) * bristle.strength
        brush.globalAlpha = alpha * (0.45 + Math.random() * 0.55)
        brush.lineWidth = size * (0.036 + 0.18 * alpha) * next
        brush.beginPath()
        brush.moveTo(prev.x - offset * pressure * Math.sin(angle), prev.y + offset * pressure * Math.cos(angle))
        brush.lineTo(p.x - offset * next * Math.sin(heading), p.y + offset * next * Math.cos(heading))
        brush.stroke()
      }
      if (Math.random() < 0.19) {
        const spread = size * (Math.random() - 0.5) * 6
        brush.globalAlpha = 0.75
        brush.beginPath()
        brush.arc(p.x - spread * Math.sin(heading), p.y + spread * Math.cos(heading), Math.random() * 2, 0, Math.PI * 2)
        brush.fill()
      }
      angle = heading
      pressure = next
      path.push(p)
    }
  }

  function render(now: number) {
    frame = 0
    elapsed += Math.min(0.05, (now - last) / 1000)
    last = now
    ctx.clearRect(0, 0, width, height)
    if (!path.length) return
    const drawing = pointer !== null
    const time = motion.matches ? 2 : elapsed
    const lift = drawing ? 0 : Math.min(1, time / 1.15)
    ctx.globalAlpha = 1 - lift * 0.84
    ctx.drawImage(brush.canvas, 0, 0, width, height)
    if (drawing) return

    const count = Math.min(width < 480 ? 13 : 22, Math.max(4, Math.round(path.length / 10)))
    const scale = Math.min(1.4, width / 900 + 0.36)
    for (let i = count; i >= 0; i--) {
      const accent = i === 0
      const seed = i * 2.4
      const t = accent ? 0.51 + 0.05 * Math.sin(time * 0.56) : (i / count + time * 0.042) % 1
      const index = t * (path.length - 1)
      const p = path[Math.floor(index)]!
      const q = path[Math.ceil(index)]!
      const start = path[Math.max(0, Math.floor(index) - 5)]!
      const end = path[Math.min(path.length - 1, Math.ceil(index) + 5)]!
      const reveal = Math.min(1, Math.max(0, lift * 2 - t))
      const size = accent ? 1.25 : 0.58 + 0.32 * Math.cos(seed)
      const spread = accent ? -19 : Math.sin(seed) * 55
      const beat = seed + time * (4.1 - size)
      const x = p.x + (q.x - p.x) * (index % 1)
      const y = p.y + (q.y - p.y) * (index % 1)
      const heading = Math.atan2(end.y - start.y, end.x - start.x)
      const direction = end.x < start.x ? -1 : 1
      const tilt = Math.atan2(end.y - start.y, Math.abs(end.x - start.x)) * 0.44
      const radius = scale * size * reveal
      const offset = reveal * scale * (spread + 10 * Math.sin(seed + time))
      ctx.save()
      ctx.translate(x - offset * Math.sin(heading), y + offset * Math.cos(heading) - 3 * Math.cos(beat))
      ctx.scale(direction * radius, radius)
      ctx.rotate(tilt)
      ctx.globalAlpha = reveal * Math.min(1, t * 10, (1 - t) * 10, size + 0.38)
      ctx.fillStyle = accent ? '#cd3217' : '#1c1b19'
      crane(ctx, beat)
      ctx.restore()
    }
    if (visible && !motion.matches) frame = requestAnimationFrame(render)
  }

  function refresh() {
    cancelAnimationFrame(frame)
    last = performance.now()
    render(last)
  }

  function clear() {
    pointer = null
    brush.clearRect(0, 0, width, height)
    path = []
    elapsed = 0
    refresh()
  }

  function demo(phase: number) {
    clear()
    for (let i = 0; i <= 200; i++) {
      const t = i / 200
      const y = 0.76 - 0.54 * t - 0.13 * Math.sin(6.28 * t + phase)
      paint(width * (0.06 + 0.87 * t), height * y, 0.08 + (1 - t) ** 2)
    }
    refresh()
  }

  canvas.style.touchAction = 'none'
  canvas.tabIndex = 0
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return
    clear()
    pointer = event.pointerId
    canvas.setPointerCapture(pointer)
    paint(event.offsetX, event.offsetY, 1)
  })
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return
    const speed = Math.hypot(event.movementX, event.movementY)
    const weight = event.pointerType === 'pen' ? event.pressure : 16 / (16 + speed)
    paint(event.offsetX, event.offsetY, 0.12 + weight)
    if (!frame) frame = requestAnimationFrame(render)
  })
  canvas.addEventListener('lostpointercapture', event => {
    if (event.pointerId !== pointer) return
    pointer = null
    elapsed = 0
    chime(Math.floor(path.length / 30))
    if (path.length < 10) demo(Math.random() * 6.28)
    else refresh()
  })
  canvas.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (!event.repeat) {
      demo(Math.random() * 6.28)
      chime(Math.floor(path.length / 30))
    }
  })
  reset.addEventListener('click', clear)
  setupDeparture(canvas, reset, motion, () => path)
  motion.addEventListener('change', refresh)
  new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting
    refresh()
  }).observe(canvas)
  new ResizeObserver(([entry]) => {
    const bounds = entry!.contentRect
    if (!bounds.width || !bounds.height) return
    const original = brush.canvas
    const first = !width
    for (const point of path) {
      point.x *= bounds.width / width
      point.y *= bounds.height / height
    }
    width = bounds.width
    height = bounds.height
    brush = document.createElement('canvas').getContext('2d')!
    const ratio = Math.min(devicePixelRatio, 2)
    for (const context of [ctx, brush]) {
      context.canvas.width = Math.round(width * ratio)
      context.canvas.height = Math.round(height * ratio)
      context.scale(ratio, ratio)
    }
    brush.strokeStyle = brush.fillStyle = '#1c1b19'
    brush.lineCap = 'round'
    if (first) {
      demo(0)
      elapsed = 2
    } else brush.drawImage(original, 0, 0, width, height)
    refresh()
  }).observe(canvas)
}

// As the paper leaves the viewport, a few cranes take off from the visitor's
// actual brush line. Scrolling back rewinds the flight without altering the ink.
function setupDeparture(paper: HTMLCanvasElement, reset: HTMLButtonElement, motion: MediaQueryList, stroke: () => Point[]) {
  const sky = document.createElement('canvas')
  sky.setAttribute('aria-hidden', 'true')
  sky.className = 'flight'
  paper.closest('section')!.append(sky)
  const ctx = sky.getContext('2d')!
  let painted = false

  function fly() {
    if (painted) ctx.clearRect(0, 0, sky.clientWidth, sky.clientHeight)
    painted = false
    const points = stroke()
    if (motion.matches || !points.length) return
    const bounds = paper.getBoundingClientRect()
    const remaining = document.documentElement.scrollHeight - innerHeight - scrollY
    const start = innerHeight * .06 - bounds.top
    const distance = Math.min(bounds.height * .94, start + remaining)
    if (distance < 120) return
    const progress = start / distance
    if (progress <= 0 || progress >= 1) return

    const width = sky.clientWidth
    const height = sky.clientHeight
    const dpr = Math.min(1.5, devicePixelRatio)
    if (sky.width !== Math.round(width * dpr) || sky.height !== Math.round(height * dpr)) {
      sky.width = Math.round(width * dpr)
      sky.height = Math.round(height * dpr)
      ctx.scale(dpr, dpr)
    }
    const top = bounds.top - sky.getBoundingClientRect().top
    for (let i = 0; i < 11; i++) {
      const seed = i * 2.4
      const t = progress * 1.35 - .035 * i
      if (t <= 0 || t >= 1) continue
      const p = points[Math.floor(points.length * (.5 + .34 * Math.sin(seed)))]
      const x = (bounds.left + p.x) * (1 - t * t) - t * t * 80
      const y = top + p.y + (bounds.height - p.y) * Math.sin(t * Math.PI * .66) + t * (100 + 75 * Math.sin(t * 4 + .2) + 50 * Math.cos(seed))
      const size = (.8 + .3 * Math.cos(seed)) * Math.min(1.42, width / 940 + .25)
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(-size, size)
      ctx.rotate(.86 * Math.cos(t * Math.PI * .76))
      ctx.globalAlpha = Math.min(1, t * 7, (1 - t) * 6)
      ctx.fillStyle = i === 2 ? '#ce3519' : '#1c1b19'
      crane(ctx, t * 16 + seed)
      ctx.restore()
    }
    painted = true
  }
  motion.addEventListener('change', fly)
  window.addEventListener('scroll', fly, { passive: true })
  window.addEventListener('resize', fly)
  paper.addEventListener('pointerdown', fly)
  paper.addEventListener('lostpointercapture', fly)
  paper.addEventListener('keydown', fly)
  reset.addEventListener('click', fly)
}
