import type { EngineInterface, Register } from 'claude-code'

import { lookAt, PLAIN, unpainted } from './look'
import { LEAVING_SCENE, SCENE } from './scene'
import { BUDDY, MOTION } from './settings'

const NAME = 'midnight-float'
const LEAVING = 'midnight-float-leaving'
// Colors change in small steps, this far apart.
const STEP_MS = 70

const ease = (x: number) => x * x * (3 - 2 * x)

let isOn = false
// Where the colors are, from the app's own at 0 to this theme's at 1.
let progress = 0
let pending: { cancel: () => void } | undefined
let run = 0

// Moves the colors on or off from wherever they are, so a quick second press
// turns back smoothly.
async function change($: EngineInterface, isTurningOn: boolean) {
  pending?.cancel()
  const mine = ++run
  const seconds = isTurningOn ? MOTION.introSeconds : MOTION.outroSeconds
  const steps = Math.max(1, Math.round((seconds * 1000) / STEP_MS))
  const scene = isTurningOn ? NAME : LEAVING

  const step = async () => {
    if (mine !== run) return
    progress = Math.min(1, Math.max(0, progress + (isTurningOn ? 1 : -1) / steps))
    const isDone = progress === (isTurningOn ? 1 : 0)
    await $.theme.set(isDone && !isTurningOn ? PLAIN : lookAt(ease(progress), scene))
    if (!isDone && mine === run) pending = $.clock.after(STEP_MS, () => void step())
  }
  await step()
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: NAME, description: 'Turn the Midnight Float theme on or off: on, off' })

    if (unpainted !== undefined) $.ui.toast(unpainted)
    if ((await $.store.get('isOff')) !== true) {
      isOn = true
      progress = 1
      await $.theme.set(lookAt(1, NAME))
      $.ui.invalidate('ui.render')
    }

    return next(e)
  })

  on('command.run', { command: NAME }, async ($, e) => {
    const asked = e.args.trim().toLowerCase()
    const isOff = asked === 'off' || (asked !== 'on' && (await $.store.get('isOff')) !== true)
    await $.store.set('isOff', isOff)
    isOn = !isOff
    $.ui.invalidate('ui.render')

    await change($, !isOff)
    if (isOff) return { text: 'Midnight Float is off. Type /midnight-float on to turn it back on.' }

    return { text: 'Midnight Float is on. Type /midnight-float off to turn it off.' }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if (e.props.plugin !== NAME) return next(e)
    const { Svg } = $.ui.resolve(e)
    const source = e.props.scene === LEAVING ? LEAVING_SCENE : SCENE

    return <Svg source={source} alt="Small lights drifting slowly over a black background" isInteractive />
  })

  // Desktop only: a cell of no width takes no room, and the companion floats
  // from it onto the message box's top edge.
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    if (e.surface !== 'desktop' || e.plugin !== NAME) return next(e)
    if (!isOn || !BUDDY.isShown) return next(e)
    const { Box, Client } = $.ui.resolve(e)

    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" bottom={0} right={BUDDY.right} width={6} height={3}>
          <Client key="buddy" module="./buddy.tsx" props={{ isWorking: e.props.isWorking }} width={6} height={3} />
        </Box>
      </Box>
    )
  })
}
