import type { EngineInterface, Register } from 'claude-code'

import { lookAt, PLAIN, unpainted } from './look'
import { SCENE } from './scene'
import { BUDDY, MOTION } from './settings'

const NAME = 'midnight-float'
// Colors change in small steps, this far apart. The scene fades by itself.
const STEP_MS = 150
// The scene stays this much longer than its fade, so it is fully dark when it goes.
const DARK_MS = 500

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
  const steps = Math.max(1, Math.round((MOTION.fadeSeconds * 1000) / STEP_MS))

  const step = async () => {
    if (mine !== run) return
    progress = Math.min(1, Math.max(0, progress + (isTurningOn ? 1 : -1) / steps))
    const isDone = progress === (isTurningOn ? 1 : 0)
    await $.theme.set(lookAt(ease(progress)))
    if (mine !== run) return
    if (!isDone) pending = $.clock.after(STEP_MS, () => void step())
    else if (!isTurningOn) pending = $.clock.after(DARK_MS, () => void $.theme.set(PLAIN))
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
      await $.theme.set(lookAt(1))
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
    const still = <Svg source={SCENE} alt="Small lights drifting slowly over a black background" isInteractive />
    if (e.surface !== 'desktop') return still
    const { Shader } = $.ui.resolve(e)
    const rate = Math.min(10, 1 / Math.max(0.1, MOTION.fadeSeconds))

    // Only the numbers change when the theme is switched, so the scene plays on.
    return (
      <Shader
        module="./lights.ts"
        values={{
          rate: isOn ? rate : -rate,
          count: MOTION.particles,
          speed: MOTION.speed,
          shine: MOTION.particleOpacity,
          glow: MOTION.glowOpacity,
          sway: MOTION.glowSeconds > 0 ? 1 / MOTION.glowSeconds : 0,
          grid: MOTION.dotOpacity,
          foot: MOTION.footGlow,
        }}
      >
        {still}
      </Shader>
    )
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
