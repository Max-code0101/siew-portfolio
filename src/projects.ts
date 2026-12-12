import { chime } from './sound'

const cases = [
  {
    question: 'How can editors publish two kinds of articles and still have a way back?',
    contribution: 'For an AI education website, I worked on connecting the CMS to the public site. Editors could upload structured articles or custom React pages. I worked on validation, previews and release rollback, and tested automatic publishing locally and in a simulated production environment.',
    methods: 'Next.js, React, TypeScript, GSAP and browser testing',
    sample: 'Walk through a sample release. Preview a revised article, publish it in this demo, then roll it back.',
    labels: ['Preview revision', 'Publish in demo', 'Roll back'],
    states: ['Version 1 · “An introduction to AI”', 'Preview · “A field guide to AI”', 'Version 2 · “A field guide to AI”'],
  },
  {
    question: 'What should change when two people open the same team page?',
    contribution: 'I worked on the role and permission foundation of a customer management system. My part included the member and team interfaces and checks on what each person could read through the API. This work was at the development stage.',
    methods: 'Role-based access control, API development and interface design',
    sample: 'Switch roles on a fictional team. This simplified example shows how the available actions change.',
    labels: ['Viewer', 'Manager', 'Admin'],
    states: ['Can view the team list.', 'Can view the team list and manage members.', 'Can manage members and assign roles.'],
  },
  {
    question: 'How do you track a donation that arrives in a box?',
    contribution: 'Our team built GiveHub for donations of money and goods. I worked on how donors choose items, review quantities and schedule a delivery. I also worked on the tools admins use to search donation records, update delivery status and review past donations.',
    methods: 'C#, ASP.NET Core MVC, Entity Framework Core and SQL Server',
    sample: 'Review a sample donation to combine duplicate items, then record whether the centre received them.',
    repository: 'https://github.com/xiaer6289/Givehub',
    render: donationDemo,
  },
  {
    question: 'Who should see a restaurant’s admin accounts?',
    contribution: 'Our team built a web app for taking orders and managing menus, stock and staff. I worked on login validation, password recovery and staff accounts. I restricted admin pages by role and filtered the admin list by restaurant.',
    methods: 'C#, ASP.NET Core MVC, Entity Framework Core and SQL Server',
    sample: 'Switch between two fictional restaurants and roles to see how the admin list changes.',
    repository: 'https://github.com/xiaer6289/Food-Ordering-System',
    render: restaurantDemo,
  },
]

function demoButton(label: string, onClick: () => void) {
  const button = document.createElement('button')
  button.className = 'pill'
  button.textContent = label
  button.addEventListener('click', onClick)
  return button
}

function donationDemo(demo: HTMLElement, output: HTMLOutputElement) {
  const steps = [
    ['Basket · 2 notebooks, 1 pencil, 3 notebooks', 'Review items'],
    ['Review · 5 notebooks, 1 pencil · Delivery on 12 June', 'Confirm in demo'],
    ['Pending · Did the centre receive the supplies?', 'Mark received'],
    ['Completed · 5 notebooks and 1 pencil received', 'Start again'],
    ['Not received · The delivery is recorded as missing', 'Start again'],
  ]
  const progress = document.createElement('div')
  progress.className = 'donation-progress'
  progress.setAttribute('aria-hidden', 'true')
  let step = -1
  const advance = demoButton('', () => show(step >= 3 ? 0 : step + 1))
  advance.classList.add('primary')
  const missing = demoButton('Not received', () => {
    show(4)
    advance.focus({ preventScroll: true })
  })
  function show(next: number) {
    if (step !== -1) chime(next)
    step = next
    output.textContent = steps[step][0]
    advance.textContent = steps[step][1]
    missing.hidden = step !== 2
    progress.style.setProperty('--filled', String(Math.min(step + 1, 4) / 4))
  }
  demo.prepend(progress)
  demo.append(advance, missing)
  show(0)
}

function restaurantDemo(demo: HTMLElement, output: HTMLOutputElement) {
  const restaurants = ['Red Bowl', 'Moon Café']
  const admins = ['Mei and Jun', 'Asha and Amir']
  let restaurant = 0
  let admin = false

  function update() {
    const name = restaurants[restaurant]
    output.textContent = admin
      ? name + ' · Admin accounts visible to you — ' + admins[restaurant]
      : name + ' · Staff can take orders. The admin list is hidden.'
  }
  function choices(label: string, names: string[], select: (index: number) => void) {
    const group = document.createElement('div')
    group.className = 'restaurant-choices'
    group.setAttribute('role', 'group')
    group.setAttribute('aria-label', label)
    names.forEach((name, i) => {
      const option = demoButton(name, () => {
        group.querySelector('[aria-pressed="true"]')!.setAttribute('aria-pressed', 'false')
        option.setAttribute('aria-pressed', 'true')
        select(i)
        update()
        chime(restaurant * 2 + Number(admin))
      })
      option.setAttribute('aria-pressed', String(i === 0))
      group.append(option)
    })
    demo.append(group)
  }
  choices('Restaurant', restaurants, i => { restaurant = i })
  choices('Role', ['Staff', 'Admin'], i => { admin = i === 1 })
  update()
}

export function setupProjects() {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.project')]
  const images = document.querySelectorAll('.art')
  const dialog = document.querySelector('dialog')!
  const next = dialog.querySelector<HTMLButtonElement>('.next-project')!
  const close = dialog.querySelector<HTMLButtonElement>('#dismiss')!
  const repository = dialog.querySelector<HTMLAnchorElement>('#repository')!
  const demo = dialog.querySelector<HTMLElement>('#example')!
  const output = document.createElement('output')
  let current = 0

  function select(index: number) {
    buttons.forEach((button, i) => {
      button.classList.toggle('present', index === i)
      images[i].classList.toggle('present', index === i)
    })
  }
  function open(index: number) {
    select(index)
    current = index
    const project = cases[index]
    const row = buttons[index]
    dialog.querySelector('#project-title')!.textContent = row.querySelector('span + span')!.firstChild!.textContent
    dialog.querySelector('#project-type')!.textContent = row.querySelector('small')!.textContent
    for (const key of ['question', 'contribution', 'sample', 'methods'] as const) {
      dialog.querySelector('#' + key)!.textContent = project[key]
    }
    repository.hidden = !project.repository
    if (project.repository) repository.href = project.repository
    else repository.removeAttribute('href')
    demo.replaceChildren(output)
    if (project.render) {
      project.render(demo, output)
    } else if (index === 0) {
      output.textContent = project.states[0]
      let step = 0
      const action = document.createElement('button')
      action.className = 'pill primary'
      action.textContent = project.labels[0]
      action.addEventListener('click', () => {
        step = (step + 1) % project.states.length
        output.textContent = project.states[step]
        action.textContent = project.labels[step]
        chime(step)
      })
      demo.append(action)
    } else {
      output.textContent = project.states[0]
      project.labels.forEach((label, i) => {
        const option = document.createElement('button')
        option.className = 'pill'
        option.textContent = label
        option.setAttribute('aria-pressed', String(i === 0))
        option.addEventListener('click', () => {
          demo.querySelector('[aria-pressed="true"]')!.setAttribute('aria-pressed', 'false')
          option.setAttribute('aria-pressed', 'true')
          output.textContent = project.states[i]
          chime(i)
        })
        demo.append(option)
      })
    }
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    close.focus({ preventScroll: true })
    chime(index)
  }

  select(0)
  buttons.forEach((button, i) => {
    button.addEventListener('pointerenter', () => select(i))
    button.addEventListener('pointerleave', () => {
      const focused = buttons.findIndex(item => item.matches(':focus-visible'))
      if (focused !== -1 && !dialog.open) select(focused)
    })
    button.addEventListener('focus', () => select(i))
    button.addEventListener('click', () => open(i))
  })
  next.addEventListener('click', () => open((current + 1) % cases.length))
  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target === dialog && event.clientX < dialog.getBoundingClientRect().left) dialog.close()
  })
}
