import { expect, mock, test } from 'claude-code/testing'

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

test('off and on set and clear the theme, and off is remembered', async ($, on) => {
  mock.store(on)
  const clock = mock.clock(on)
  const calls: string[] = []
  on('theme.set', () => {
    calls.push('set')

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('theme.clear', () => {
    calls.push('clear')

    return { value: { isDrawn: false, reason: 'cleared' } }
  })
  const run = (args: string) =>
    $.command.run({
      command: NAME,
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 80 },
    })

  expect((await run('off'))?.text).toContain('is off')
  expect((await run(''))?.text).toContain('is on')
  // Turned on again before the lights were out: the pending clear is dropped.
  await clock.advance(5000)
  expect(calls).toEqual(['set', 'set'])
  await run('')
  await clock.advance(5000)
  expect(calls).toEqual(['set', 'set', 'set', 'clear'])
})

test('the companion shows while the theme is on, with room for it', async ($, on) => {
  mock.store(on, { isOff: true })
  mock.clock(on)
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  await $.command.run({
    command: NAME,
    args: 'on',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })
  const beside = (floatRows: number) =>
    ({
      plugin: NAME,
      surface: 'desktop',
      component: 'BesidePrompt',
      props: { maxColumns: 0, floatRows, floatColumns: 80, isWorking: true, view: {} },
    }) as never
  const ui = await $.ui.mount(beside(20))
  expect(await ui.find({ key: 'buddy' })).toBeDefined()
  await ui.unmount()
  const tight = await $.ui.mount(beside(1))
  expect(await tight.find({ key: 'buddy' })).toBeUndefined()
  await tight.unmount()
})
