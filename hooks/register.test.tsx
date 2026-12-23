import type { ThemeMessageRule, ThemeSetArgs } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { lookAt } from './look'
import { checkColors } from './make-colors.js'

const NAME = 'midnight-float'
const backdrop = (plugin: string) =>
  ({
    plugin: NAME,
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: NAME, plugin, glass: false },
  }) as const

test('the backdrop draws', async $ => {
  const ui = await $.ui.mount(backdrop(NAME))
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  expect(await ui.find({ type: 'Shader' })).toBeDefined()
  await ui.unmount()
})

test("another mod's backdrop is left alone", async ($, on) => {
  let isPassedOn = false
  on('ui.render', { component: 'Backdrop' }, (_, e) => {
    isPassedOn = true
    const { Box } = _.ui.resolve(e)

    return <Box />
  })
  const ui = await $.ui.mount(backdrop('other'))
  expect(isPassedOn).toBe(true)
  await ui.unmount()
})

test('colors move in steps, words keep their place, and a quick second press turns back', async ($, on) => {
  mock.store(on)
  const clock = mock.clock(on)
  const looks: ThemeSetArgs[] = []
  on('theme.set', (_, e) => {
    looks.push(e)

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  const run = (args: string) =>
    $.command.run({
      command: NAME,
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 80 },
    })
  const spacing = (look: ThemeSetArgs) => {
    const bubble = look.style?.UserMessage as ThemeMessageRule
    const tool = look.style?.ToolUse
    return [look.style?.Text, bubble.paddingX, bubble.paddingY, bubble.borderWidth, tool?.paddingX, tool?.paddingY, tool?.borderWidth]
  }
  const settle = async () => {
    for (let i = 0; i < 60; i++) await clock.advance(100)
  }

  expect((await run('on'))?.text).toContain('is on')
  await settle()
  expect(looks.length).toBeGreaterThan(5)
  // One scene throughout: a new one would load again, and flash.
  for (const look of looks.filter(one => one.backdrop !== undefined)) expect((look.backdrop as { scene: string }).scene).toBe(NAME)
  expect(looks.at(-1)?.colors?.inputs.dark?.['gray-900']).toBe('#000000')
  expect((await run(''))?.text).toContain('is off')
  await settle()
  const off = looks.at(-1)!
  expect(off.colors).toBeUndefined()
  expect(off.backdrop).toBeUndefined()
  for (const look of looks) expect(spacing(look)).toEqual(spacing(off))

  await run('on')
  await clock.advance(200)
  await run('off')
  await settle()
  expect(looks.at(-1)?.colors).toBeUndefined()
})

test('the companion shows only while the theme is on', async ($, on) => {
  mock.store(on, { isOff: true })
  mock.clock(on)
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  await $.command.run({
    command: NAME,
    args: 'on',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })
  const beside = {
    plugin: NAME,
    surface: 'desktop',
    component: 'BesidePrompt',
    props: { maxColumns: 0, floatRows: 20, floatColumns: 80, isWorking: true, view: {} },
  } as never
  const ui = await $.ui.mount(beside)
  expect(await ui.find({ key: 'buddy' })).toBeDefined()
  await ui.unmount()
  await $.command.run({
    command: NAME,
    args: 'off',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })
  const off = await $.ui.mount(beside)
  expect(await off.find({ key: 'buddy' })).toBeUndefined()
  await off.unmount()
})

test('the app accepts the colors at every step of the change', async () => {
  for (let i = 0; i <= 20; i++) {
    const refused = checkColors(lookAt(i / 20).colors).filter(line => line.startsWith("Desktop won't paint"))
    expect(refused).toEqual([])
  }
})

test('the words are veiled during a change and free after it', async ($, on) => {
  mock.store(on, { isOff: true })
  const clock = mock.clock(on)
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  const veils = async () => {
    const ui = await $.ui.mount({
      plugin: NAME,
      surface: 'desktop',
      component: 'BesidePrompt',
      props: { maxColumns: 6, floatRows: 40, floatColumns: 120, isWorking: false, view: {} },
    } as never)
    const found = await ui.findAll({ type: 'Client' })
    await ui.unmount()
    return found.filter(one => String(one.key).startsWith('veil')).length
  }
  for (const args of ['on', 'off']) {
    await $.command.run({
      command: NAME,
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 80 },
    })
    expect(await veils()).toBe(1)
    for (let i = 0; i < 60; i++) await clock.advance(100)
    expect(await veils()).toBe(0)
  }
})
