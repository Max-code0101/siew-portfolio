import { chime } from './sound'

const descriptions = [
  'A traveler in a red scarf looks out over misty mountains at sunrise.',
  'The traveler crosses a quiet lake under vermilion sails.',
  'An ink dragon greets the traveler above a stone bridge.',
]

export function setupLandscape() {
  const hero = document.querySelector<HTMLElement>('#home')!
  const stage = hero.querySelector<HTMLElement>('.stage')!
  const scenes = hero.querySelector<HTMLElement>('.scenes')!
  const paintings = [...hero.querySelectorAll('.painting')]
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const wind = setupWind(hero, motion)
  let index = 0

  function change(delta: number) {
    index = (index + delta + paintings.length) % paintings.length
    paintings.forEach((painting, i) => painting.classList.toggle('current', index === i))
    hero.querySelector('#current')!.textContent = '0' + (index + 1)
    hero.querySelector('#description')!.textContent = `Scene ${index + 1} of 3. ${descriptions[index]}`
    scenes.classList.toggle('ink', index !== 0)
    wind.gust(delta)
    chime(index)
  }

  hero.querySelector('#previous')!.addEventListener('click', () => change(-1))
  hero.querySelector('#next')!.addEventListener('click', () => change(1))
  scenes.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') change(-1)
    if (event.key === 'ArrowRight') change(1)
  })
  let touch: Touch | undefined
  hero.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : undefined
  }, { passive: true })
  hero.addEventListener('touchend', e => {
    if (!touch) return
    const dx = e.changedTouches[0].clientX - touch.clientX
    const dy = e.changedTouches[0].clientY - touch.clientY
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) change(dx < 0 ? 1 : -1)
    touch = undefined
  })

  const intro = hero.querySelector<HTMLElement>('.intro')!
  const controls = hero.querySelector<HTMLElement>('.hero-foot')!
  const work = document.querySelector<HTMLElement>('#work')!
  const scroll = () => {
    const progress = motion.matches ? 0 : Math.min(1, Math.max(0, scrollY / hero.offsetHeight))
    controls.style.translate = '0 ' + -Math.min(1, progress * 4) * Math.min(innerWidth * .07, 150) + 'px'
    work.style.setProperty('--edge', (motion.matches ? 100 : Math.max(0, 100 - progress * 420)) + '%')
    work.style.setProperty('--art-zoom', String(.76 + .24 * progress))
    stage.style.transform = `translateY(${progress * 27}%) scale(${1 + progress * .12})`
    intro.style.translate = `0 ${progress * 14}%`
    intro.style.opacity = String(Math.max(0, 1 - progress * 2.1))
  }
  scroll()
  window.addEventListener('scroll', scroll, { passive: true })
  motion.addEventListener('change', scroll)
}

// Tapered leaves turn edge-on in flight. Pointer movement pushes the nearby ones.
function setupWind(hero: HTMLElement, motion: MediaQueryList) {
  const canvas = hero.querySelector('canvas')!
  const ctx = canvas.getContext('2d')!
  let width = 0
  let height = 0
  const pointer = { x: -300, y: -300 }
  const leaves = Array.from({ length: 18 }, (_, i) => ({
    x: Math.random(), y: Math.random(), phase: i * 17, dx: 0, dy: 0,
    size: 2.4 + Math.random() ** 2 * 9,
  }))
  let gust = 0
  let visible = false
  let frame = 0
  let time = 0
  let last = 0
  const shape = new Path2D('M-1 0Q-.32 -.65 1 .04Q0 .64 -1 0')

  function paint(now: number) {
    const dt = Math.min((now - last) / 1000, .05)
    last = now
    time += dt
    gust *= Math.exp(-dt * 2.5)
    ctx.clearRect(0, 0, width, height)
    for (const l of leaves) {
      const t = time + l.phase
      const px = l.x * width - pointer.x
      const py = l.y * height - pointer.y
      const push = Math.max(0, 1 - (px * px + py * py) / 26000)
      l.dx = (l.dx + px * push * dt * 12) * Math.exp(-dt * 3)
      l.dy = (l.dy + py * push * dt * 12) * Math.exp(-dt * 3)
      l.x += dt * ((l.dx + l.size * (2.4 + Math.sin(t))) / width + gust * .4)
      l.y += dt * (l.dy + 6 + l.size * .7 + 8 * Math.cos(t) + gust * Math.sin(t) * 125) / height
      if (l.x > 1.03 || l.x < -.03 || l.y > 1.02) {
        l.y = Math.random() * .82
        l.x = gust < 0 ? 1.02 : -.02
      }
      const light = width < 760 ? l.y > .5 : l.x > .47
      ctx.save()
      ctx.translate(l.x * width, l.y * height)
      ctx.rotate(Math.cos(t * 1.3) * .8 - .47)
      ctx.scale(l.size, l.size * Math.cos(t * 2))
      ctx.globalAlpha = (light ? .8 : .16) * Math.min(1, l.y * 6)
      ctx.fillStyle = l.phase % 4 ? '#da3616' : '#49271c'
      ctx.fill(shape)
      ctx.restore()
    }
    frame = requestAnimationFrame(paint)
  }
  function sync() {
    cancelAnimationFrame(frame)
    if (motion.matches || !visible) ctx.clearRect(0, 0, width, height)
    else frame = requestAnimationFrame(paint)
  }
  new ResizeObserver(() => {
    const dpr = Math.min(1.5, devicePixelRatio)
    width = hero.offsetWidth
    height = hero.offsetHeight
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)
  }).observe(hero)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(hero)
  motion.addEventListener('change', sync)
  hero.addEventListener('pointermove', event => {
    pointer.x = event.clientX
    pointer.y = event.clientY + scrollY
  })
  hero.addEventListener('pointerleave', () => { pointer.x = -300 })
  return { gust: (delta: number) => { gust = delta * 1.8 } }
}
