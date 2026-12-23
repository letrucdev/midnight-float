import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'
import { COLORS, MOTION, TYPE } from './settings'

const NAME = 'midnight-float'

// Text and buttons use the exact color given; the other shades are derived from it.
const textAt = (stop: number, color: string) => ({ seed: color, stops: { [stop]: color }, fillShade: stop })

const { theme, problems } = makeColors({
  label: 'Midnight Float',
  only: 'dark',
  roles: {
    accent: textAt(300, COLORS.accent),
    pro: textAt(300, COLORS.accent2),
    success: textAt(250, COLORS.success),
    warning: textAt(300, COLORS.warning),
    danger: textAt(250, COLORS.danger),
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': COLORS.page,
        'surface-1': COLORS.raised,
        'surface-2': COLORS.raised,
        'surface-3': COLORS.raised,
        'text-primary': COLORS.text,
        'text-secondary': COLORS.textSoft,
        'text-muted': COLORS.textSoft,
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  // No blur behind the panels: blurring a moving scene is costly for the GPU.
  backdrop: { scene: NAME, glass: { blur: 0, tint: COLORS.raised, opacity: MOTION.panelOpacity } },
  style: {
    Text: { fontFamily: [TYPE.font], fontSize: TYPE.size, lineHeight: TYPE.lineHeight },
    Heading: { fontWeight: 'semibold' },
    UserMessage: {
      color: COLORS.text,
      backgroundColor: COLORS.userBubble,
      fill: { gradient: { angle: 135, stops: [COLORS.userBubble, COLORS.userBubbleEnd] } },
      radius: [TYPE.bubbleRadius, TYPE.bubbleRadius, TYPE.bubbleTail, TYPE.bubbleRadius],
      borderColor: COLORS.userBubbleLine,
      borderWidth: 1,
      paddingX: 16,
      paddingY: 12,
    },
    // AssistantMessage has no rule, so Claude's messages have no background.
    ToolUse: {
      color: COLORS.textSoft,
      backgroundColor: COLORS.raised,
      borderColor: COLORS.line,
      borderWidth: 1,
      radius: 10,
      paddingX: 12,
      paddingY: 6,
    },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: NAME, description: 'Turn the Midnight Float theme on or off: on, off' })
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) $.ui.toast(unpainted)
    if ((await $.store.get('isOff')) !== true) await $.theme.set(LOOK)

    return next(e)
  })

  on('command.run', { command: NAME }, async ($, e) => {
    const asked = e.args.trim().toLowerCase()
    const isOff = asked === 'off' || (asked !== 'on' && (await $.store.get('isOff')) !== true)
    await $.store.set('isOff', isOff)

    if (isOff) {
      await $.theme.clear()

      return { text: 'Midnight Float is off. Type /midnight-float on to turn it back on.' }
    }
    await $.theme.set(LOOK)

    return { text: 'Midnight Float is on. Type /midnight-float off to turn it off.' }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if (e.props.plugin !== NAME || e.props.scene !== NAME) return next(e)
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="Small lights drifting slowly over a black background" isInteractive />
  })
}
