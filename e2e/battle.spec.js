import { test, expect } from '@playwright/test'
process.env.FRONTEND_URL = 'http://127.0.0.1:5199'
process.env.NODE_ENV = 'test'
let db
test.beforeAll(async () => {
  db = await import('../backend/tests/browser.js')
  await db.start()
})
test.afterAll(async () => {
  await db?.stop()
})
const errors = []
test.beforeEach(({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('ERR_INTERNET_DISCONNECTED'))
      errors.push(m.text().slice(0, 200))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
})
test.afterEach(() => expect(errors).toEqual([]))
test('public routes, responsive widths, assets and previews', async ({ page: p }) => {
  for (const path of [
    '/',
    '/competitions',
    '/competitions/hardware',
    '/competitions/networking',
    '/rules',
    '/how-to-play',
    '/leaderboard',
    '/winners',
    '/contact',
    '/about',
    '/terms',
    '/privacy',
    '/register',
    '/login',
    '/forgot-password',
    '/reset-password',
    '/verify-certificate',
    '/missing',
  ]) {
    await p.goto(path)
    await expect(p.locator('h1').first()).toBeVisible()
    await expect(p.locator('body')).not.toContainText('Something went wrong')
    await expect(p.locator('body')).not.toContainText('Unable to reach')
  }
  for (const width of [1440, 1366, 1920, 820, 390, 360]) {
    await p.setViewportSize({ width, height: 900 })
    await p.goto('/')
    await p.locator('.hero').waitFor()
    await p.evaluate(() => document.fonts.ready)
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  }
  await p.setViewportSize({ width: 1366, height: 768 })
  for (let i = 0; i < 6; i++) {
    await p.locator('.previews button').nth(i).click()
    await expect(p.locator('dialog .game')).toBeVisible()
    await expect(p.locator('dialog .game .skeleton')).toHaveCount(0)
    await p.getByLabel('Close', { exact: true }).click()
  }
})
test('admin sign in and every management route', async ({ page: p }) => {
  await p.goto('/admin/login')
  await p.locator('[name=identifier]').fill('ROOT')
  await p.locator('[name=password]').fill(db.payload(0).password)
  await p.locator('form button.btn').click()
  await expect(p.locator('.stats')).toBeVisible()
  const links = await p.locator('aside nav a').evaluateAll((list) => list.map((a) => a.href))
  for (const url of links.slice(1)) {
    await p.goto(url)
    await expect(p.locator('.workspace h1')).toBeVisible()
    await expect(p.locator('.skeleton')).toHaveCount(0)
    await expect(p.locator('body')).not.toContainText(/Something went wrong|Access denied|not found/i)
  }
  await p.goto('/admin/announcements')
  await p.getByText('Add', { exact: true }).click()
  await p.locator('[name=title]').fill('Lab')
  await p.locator('[name=message]').fill('Welcome')
  await p.locator('dialog button.btn').click()
  await expect(p.locator('table')).toContainText('Welcome')
})
async function register(p, person, track) {
  await p.goto('/register')
  for (const k of ['fullName', 'email', 'mobile', 'rollNumber', 'password', 'confirmPassword'])
    await p.locator('[name=' + k + ']').fill(person[k])
  for (const k of ['course', 'batch']) await p.locator('[name=' + k + ']').selectOption(person[k])
  await p.locator('[name=terms]').check()
  await p.locator('form button.btn').click()
  await expect(p).toHaveURL(/choose-competition/)
  await p.locator('.battle.' + track + ' .btn').click()
  await p.getByText('Confirm selection').click()
  await expect(p).toHaveURL(/dashboard/)
}
for (const track of ['networking', 'hardware'])
  test('browser playthrough • ' + track, async ({ page: p }) => {
    const person = db.payload(track === 'hardware' ? 3 : 4)
    await register(p, person, track)
    const admin = await p.context().browser().newPage({ baseURL: 'http://127.0.0.1:5199' })
    await admin.goto('/admin/login')
    await admin.locator('[name=identifier]').fill('ROOT')
    await admin.locator('[name=password]').fill(db.payload(0).password)
    await admin.locator('form button.btn').click()
    await expect(admin.locator('.stats')).toBeVisible()
    for (let i = 1; i <= 15; i++) {
      if (i === 6 || i === 11) {
        await expect(p.locator('.focusCard button.btn')).toBeDisabled()
        await admin.goto('/admin/merit')
        await admin.getByLabel('Competition', { exact: true }).selectOption(track)
        await admin.getByLabel('Grant access to').selectOption(i === 6 ? '2' : '3')
        const row = admin.locator('tbody tr').filter({ hasText: person.rollNumber })
        await row.getByRole('button', { name: 'Select', exact: true }).click()
        await expect(row).toContainText('Selected')
        await expect(p.locator('.focusCard button.btn')).toBeEnabled()
      }
      if ((i - 1) % 5 === 0) await p.locator('.focusCard button.btn').click()
      await expect(p.locator('.stage .game')).toBeVisible()
      await expect(p.locator('.stage .skeleton')).toHaveCount(0)
      const { view, solution, deadline } = await db.active(person.email)
      expect(view.id).toBe(track[0] + i)
      if (i === 1) {
        await p.context().setOffline(true)
        await p.locator('.pictures button').first().click()
        await p.context().setOffline(false)
        await expect(p.locator('.arenaBar')).toContainText('Saved')
        await p.reload()
        await expect(p.locator('.pictures button.tagged')).toHaveCount(1)
        expect(+(await db.active(person.email)).deadline).toBe(+deadline)
      }
      await play(p, view, solution)
      await p.locator('.arenaBar button.btn').click()
      await expect(p.locator('.celebration')).toContainText('marks')
      await expect(p.locator('.celebration p').first()).toHaveText(/• (\d+)\/\1 marks/)
      if (i < 15) await p.locator('.celebration .btn').click()
      else await expect(p.locator('.celebration h2')).toContainText('winner')
    }
    await admin.close()
    await p.goto('/student/results')
    await expect(p.locator('.workspace')).toContainText('300 marks')
    for (const path of [
      'competition',
      'profile',
      'settings',
      'certificates',
      'leaderboard',
      'progress',
    ]) {
      await p.goto('/student/' + path)
      await expect(p.locator('.workspace h1')).toBeVisible()
    }
  })
async function play(p, v, s) {
  const stage = p.locator('.stage'),
    click = (q, i = 0) => stage.locator(q).nth(i).click(),
    button = (name) => stage.getByRole('button', { name, exact: true }).click()
  const select = (q, i, val) => stage.locator(q).nth(i).selectOption({ label: val })
  async function fields(indices = v.fields.map((_, i) => i)) {
    for (const [j, i] of indices.entries()) {
      const el = stage.locator('.field').nth(j)
      if (v.fields[i][1]) await el.locator('select').selectOption({ label: s[i] })
      else await el.locator('input').fill(s[i])
    }
  }
  switch (v.id) {
    case 'n1':
    case 'h1':
    case 'n2':
      for (let i = 0; i < v.items.length; i++) {
        await click('.options button', i)
        await click('.pictures button', v.pictures.indexOf(s[i]))
      }
      break
    case 'h2':
    case 'h6':
      for (let i = 0; i < v.items.length; i++) {
        await click('.options button', i)
        await click('.spot button', s[i])
      }
      break
    case 'h3':
    case 'n3':
    case 'n4':
    case 'h4':
    case 'n9':
    case 'n10':
      for (let i = 0; i < v.items.length; i++) {
        await click('.piece', i)
        await click('.drop', v.choices.indexOf(s[i]))
      }
      if (s.medium) await button(s.medium)
      break
    case 'h5':
    case 'n5':
      for (let i = 0; i < v.fields.length; i++) await button(s[i])
      break
    case 'n6':
      for (let i = 0; i < 16; i++) {
        await click('.piece', v.choices.indexOf(s[i]))
        await click('.plug button', i)
      }
      await button('Crimp both ends')
      await button('Run tester')
      break
    case 'n7':
      for (let i = 0; i < 7; i++) {
        await button(s[i])
        await click('.osiBoard > div:nth-child(2) button', i)
      }
      for (let i = 0; i < 3; i++) await select('.osiMatch select', i, s[i + 7])
      break
    case 'n8':
      for (const word of v.words) {
        for (const [i, id] of word.cells.entries()) await stage.locator('.cwLetters input').nth(i).fill(s[id])
        await button('Next →')
      }
      break
    case 'h7':
      for (let i = 0; i < v.count; i++) {
        if (i && i % 5 === 0) await button('Next round')
        await click('.sc-tasks button', i % 5)
        await button(s[i])
      }
      await expect(stage.locator('.sc-count')).toContainText('15/15')
      break
    case 'h8':
      for (const [i, task] of v.cases.entries()) {
        await click('.ws-layout nav button', i)
        for (const [j, [, , type]] of task.fields.entries()) {
          const control = stage.locator('.ws-field').nth(j)
          const answer = s[task.offset + j]
          if (!type) await control.locator('select').selectOption({ label: answer })
          else if (type === 'range') {
            const range = control.locator('input')
            await range.press('Home')
            for (let n = 0; n < parseInt(answer); n += 10) await range.press('ArrowRight')
          } else await control.getByRole('button', { name: answer, exact: true }).click()
        }
      }
      await expect(stage.locator('.ws-head')).toContainText('15/15')
      break
    case 'h9':
      for (const [i, task] of v.cases.entries()) {
        await click('.disk-lab nav button', i)
        for (const cmd of s[i]) {
          await click('.dm-table button', cmd.target)
          const names = { create: 'New Simple Volume', shrink: 'Shrink Volume', extend: 'Extend Volume',
            format: 'Format', letter: 'Change Letter', delete: 'Delete Volume' }
          await button(names[cmd.op])
          if (cmd.size) await stage.locator('.dm-editor input').fill(String(cmd.size))
          for (const value of [cmd.letter, cmd.fs, cmd.mode].filter(Boolean))
            await stage.locator('.dm-editor select').filter({ has: p.locator('option[value="' + value + '"]') }).selectOption(value)
          await button('Apply')
          if (['delete', 'format'].includes(cmd.op)) await button('Confirm ' + cmd.op)
        }
        await expect(stage.locator('.dm-done')).toBeVisible()
      }
      break
    case 'n11':
    case 'n14':
      await fields()
      if (v.id === 'n14') await button('Apply & connect tablet')
      break
    case 'n12':
      for (const cmd of s.history) {
        await stage.locator('input').fill(cmd)
        await stage.locator('input').press('Enter')
        await expect(stage.locator('pre').last()).toContainText(cmd)
      }
      break
    case 'n13':
      for (let i = 0; i < 3; i++) {
        await click('.tabs button', i)
        await click('.diagnostic button')
        const len = v.fields.length / 3
        await fields(Array.from({ length: len }, (_, k) => i * len + k))
        await button('Apply fix & retest link')
        await expect(stage).toContainText('Service test passed')
      }
      break
    case 'n15':
      for (let i = 0; i < 8; i++) {
        await click('.labmap button', i)
        await stage.locator('select').selectOption(String(i + 1))
        for (const [j, k] of (i ? ['ip', 'mask', 'gateway'] : ['ip', 'mask']).entries())
          await stage.locator('input').nth(j).fill(s[i][k])
      }
      await button('Test connectivity')
      break
    case 'h10':
      for (const i of s.order) await button('Add ' + s[i])
      await button('Add ' + s.chassis)
      await button('Buy & assemble')
      for (const i of s.order) {
        await button('Pick ' + s[i])
        await button('Fit ' + v.build[i].title)
      }
      await button('Inspect build')
      await button('Start PC')
      await stage.locator('.pc-success').waitFor()
      break
    case 'h11':
      await select('.it-lab select',0,s[0].region)
      await select('.it-lab select',1,s[0].layout)
      await button('Next')
      await button(s[1].edition)
      await button('Next')
      await button(s[2].type)
      await button('Next')
      await button(s[3].disk)
      await stage.getByLabel('New partition size (GB)').fill(s[3].size)
      await button('Next')
      await stage.getByLabel('Device name').fill(s[4].name)
      await button('Install Windows')
      await stage.locator('.it-finish').waitFor()
      break
    case 'h12':
      for (const {cmd} of Object.values(s)) {
        await stage.getByLabel('Command',{exact:true}).fill(cmd)
        await button('Run')
      }
      break
    case 'h13':
      await stage.getByLabel('User name').fill(s[0].user)
      await select('.it-lab select',0,s[0].role)
      await button('Create user')
      await button(s[1].card)
      await stage.locator('.it-primary').click()
      await select('.it-lab select',0,s[2].training)
      await select('.it-lab select',1,s[2].finance)
      await button('Apply permissions')
      break
    case 'h14':
      for(const [i,job] of v.jobs.entries()) {
        await button(job.title)
        if(i===0) await stage.getByRole('switch',{name:'Media updater'}).click()
        if(i===1) {
          await select('.it-lab select',0,s[i].output)
          await stage.getByRole('switch',{name:'Mute'}).click()
          await stage.getByLabel('Volume',{exact:true}).press('Home')
          for(let n=0;n<5;n++) await stage.getByLabel('Volume',{exact:true}).press('ArrowRight')
        }
        if(i===2) await button(s[i].boot)
        if(i===3) await button('Restore Budget.xlsx')
        await button(i===2?'Restart & test':'Apply & test')
        await stage.locator('.it-good').waitFor()
      }
      break
    case 'h15':
      for (const [i,job] of v.jobs.entries()) {
        await button('Open '+job.title)
        const form=stage.locator('form.it-window')
        if(i===0) await form.getByLabel('Device name').fill(s[i].name)
        if(i===1) {
          await form.getByLabel('User name').fill(s[i].user)
          await select('.it-window select',0,s[i].role)
        }
        if(i===2) await button(s[i].app)
        if(i===3) await select('.it-window select',0,s[i].target)
        if(i===4) {
          await select('.it-window select',0,s[i].folder)
          await select('.it-window select',1,s[i].permission)
        }
        if(i===5) {
          await select('.it-window select',0,s[i].device)
          await form.getByRole('switch').click()
        }
        if(i===6) {
          await select('.it-window select',0,s[i].mode)
          for (const [n,k] of ['ip','mask','gateway'].entries()) await form.locator('input').nth(n).fill(s[i][k])
        }
        await form.locator('.it-primary').click()
      }
      await button('Verify workstation')
      await stage.locator('.it-good').waitFor()
      break
    default:
      throw Error(v.id)
  }
}
