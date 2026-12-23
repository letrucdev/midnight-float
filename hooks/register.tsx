import type { EngineInterface, Register } from 'claude-code'

import { lookAt, PLAIN, unpainted } from './look'
import { paceAt } from './pace'
import { SCENE } from './scene'
import { BUDDY, MOTION } from './settings'

const NAME = 'midnight-float'
// Colors change in small steps, this far apart. The scene fades by itself.
const STEP_MS = 100
// The scene keeps its own time and may end later than the colors, so it is taken away
// this long after them, when it is dark. Sooner cuts off the ring on its way back.
const REST_MS = 1600

const ease = (x: number) => x * x * (3 - 2 * x)

let isOn = false
// Where the colors are, from the app's own at 0 to this theme's at 1.
let progress = 0
let pending: { cancel: () => void } | undefined
let run = 0
// The change on its way, while the words are hidden and uncovered.
let veil: { key: string; isTurningOn: boolean; from: number } | undefined

// Moves the colors on or off from wherever they are, so a quick second press
// turns back smoothly.
async function change($: EngineInterface, isTurningOn: boolean) {
  pending?.cancel()
  const mine = ++run
  veil = MOTION.fadeSeconds > 0 ? { key: `veil-${mine}`, isTurningOn, from: progress } : undefined
  $.ui.invalidate('ui.render')
  const steps = Math.max(1, Math.round((MOTION.fadeSeconds * 1000) / STEP_MS))

  const step = async () => {
    if (mine !== run) return
    progress = Math.min(1, Math.max(0, progress + ((isTurningOn ? 1 : -1) * paceAt(progress, isTurningOn)) / steps))
    const isDone = progress === (isTurningOn ? 1 : 0)
    await $.theme.set(lookAt(ease(progress)))
    if (mine !== run) return
    if (!isDone) {
      pending = $.clock.after(STEP_MS, () => void step())
      return
    }
    pending = $.clock.after(REST_MS, () => {
      veil = undefined
      $.ui.invalidate('ui.render')
      if (!isTurningOn) void $.theme.set(PLAIN)
    })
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
    const isBuddyShown = isOn && BUDDY.isShown
    if (!isBuddyShown && veil === undefined) return next(e)
    const { Box, Client } = $.ui.resolve(e)

    return (
      <Box width={0}>
        {veil !== undefined && (
          <Box
            position="absolute"
            anchor="above"
            bottom={0}
            right={-e.props.maxColumns}
            width={e.props.floatColumns}
            height={e.props.floatRows}
          >
            <Client
              key={veil.key}
              module="./veil.tsx"
              props={{ isTurningOn: veil.isTurningOn, from: veil.from, seconds: MOTION.fadeSeconds }}
              width={e.props.floatColumns}
              height={e.props.floatRows}
            />
          </Box>
        )}
        {isBuddyShown && (
          <Box position="absolute" anchor="above" bottom={0} right={BUDDY.right} width={6} height={3}>
            <Client key="buddy" module="./buddy.tsx" props={{ isWorking: e.props.isWorking }} width={6} height={3} />
          </Box>
        )}
      </Box>
    )
  })
}
