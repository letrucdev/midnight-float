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
  await run('')
  expect(calls).toEqual(['clear', 'set', 'clear'])
})
