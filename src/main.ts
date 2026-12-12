import { setupInk } from './ink'
import { setupSound } from './sound'
import { setupProjects } from './projects'
import { setupLandscape } from './landscape'

const header = document.querySelector('header')!
const menu = document.querySelector<HTMLButtonElement>('#menu')!
const links = [...document.querySelectorAll<HTMLAnchorElement>('nav a')]
const sections = links.map(link => document.querySelector<HTMLElement>(link.hash)!)
const mobile = matchMedia('(max-width: 760px)')

function menuState(open: boolean) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  header.classList.toggle('open', open)
  document.querySelector('main')!.inert = open
  document.querySelector('footer')!.inert = open
  document.documentElement.style.overflow = open ? 'hidden' : ''
}
menu.addEventListener('click', () => {
  const opening = !header.classList.contains('open')
  menuState(opening)
  if (opening) links[0].focus()
})
header.querySelectorAll('a').forEach(link => link.addEventListener('click', () => menuState(false)))
mobile.addEventListener('change', () => menuState(false))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    menuState(false)
    menu.focus()
  }
})

let lastScroll = 0
function trackPage() {
  const y = Math.max(scrollY, 0)
  const atEnd = y + innerHeight >= document.documentElement.scrollHeight - 5
  header.classList.toggle('compact', y > 60)
  if (Math.abs(y - lastScroll) >= 6 || y < 80) {
    header.classList.toggle('away', y > 140 && y > lastScroll && !header.classList.contains('open'))
    lastScroll = y
  }
  const active = atEnd ? links.length - 1 : sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .34)
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
trackPage()
window.addEventListener('scroll', trackPage, { passive: true })
window.addEventListener('resize', trackPage)

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    entry.target.classList.remove('waiting')
    reveal.unobserve(entry.target)
  }
}, { threshold: .1 })
document.querySelectorAll('.reveal').forEach(element => {
  if (element.getBoundingClientRect().top > innerHeight) element.classList.add('waiting')
  reveal.observe(element)
})

const clock = document.querySelector('time')!
const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', timeStyle: 'medium' })
function updateTime() { clock.textContent = localTime.format(new Date()) }
updateTime()
setInterval(updateTime, 1000)

setupSound(document.querySelector('#sound')!)
setupLandscape()
setupProjects()
setupInk(document.querySelector('#ink')!, document.querySelector('#clear')!)
