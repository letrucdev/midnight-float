import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { LEAVING_SCENE, SCENE } from './scene'
import { BUDDY, COLORS, MOTION, TYPE } from './settings'

const NAME = 'midnight-float'
const LEAVING = 'midnight-float-leaving'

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

// Borders are a see-through layer of the lightest gray, so a cool white softens them.
if (theme.inputs.dark !== undefined) theme.inputs.dark['gray-0'] = COLORS.edge

const GLASS = { blur: MOTION.panelBlur, tint: COLORS.glass, opacity: MOTION.panelOpacity }

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  // Frosted glass, so the glow at the foot shows softly through the message box.
  backdrop: { scene: NAME, glass: GLASS },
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
  let isOn = false
  let leaving: { cancel: () => void } | undefined

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: NAME, description: 'Turn the Midnight Float theme on or off: on, off' })
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) $.ui.toast(unpainted)
    if ((await $.store.get('isOff')) !== true) {
      isOn = true
      await $.theme.set(LOOK)
    }

    return next(e)
  })

  on('command.run', { command: NAME }, async ($, e) => {
    const asked = e.args.trim().toLowerCase()
    const isOff = asked === 'off' || (asked !== 'on' && (await $.store.get('isOff')) !== true)
    await $.store.set('isOff', isOff)
    leaving?.cancel()
    leaving = undefined
    isOn = !isOff
    $.ui.invalidate('ui.render')

    if (isOff) {
      if (MOTION.outroSeconds > 0) {
        // The lights go out first, and the app's own look comes back after.
        await $.theme.set({ ...LOOK, backdrop: { scene: LEAVING, glass: GLASS } })
        leaving = $.clock.after(MOTION.outroSeconds * 1000, () => void $.theme.clear())
      } else {
        await $.theme.clear()
      }

      return { text: 'Midnight Float is off. Type /midnight-float on to turn it back on.' }
    }
    await $.theme.set(LOOK)

    return { text: 'Midnight Float is on. Type /midnight-float off to turn it off.' }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if (e.props.plugin !== NAME) return next(e)
    const { Svg } = $.ui.resolve(e)
    const source = e.props.scene === LEAVING ? LEAVING_SCENE : SCENE

    return <Svg source={source} alt="Small lights drifting slowly over a black background" isInteractive />
  })

  // Desktop only: the companion stands on the message box's top edge.
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    if (e.surface !== 'desktop' || e.plugin !== NAME) return next(e)
    if (!isOn || !BUDDY.isShown || e.props.floatRows < 3) return next(e)
    const { Box, Client } = $.ui.resolve(e)

    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" bottom={0} right={BUDDY.right}>
          <Client key="buddy" module="./buddy.tsx" props={{ isWorking: e.props.isWorking }} width={6} height={3} />
        </Box>
      </Box>
    )
  })
}
