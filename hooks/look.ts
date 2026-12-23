import type { ThemeSetArgs, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { COLORS, MOTION, TYPE } from './settings'

type Hex = `#${string}`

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

export const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

const ours = theme.inputs.dark ?? {}
// The app's own dark colors, where a change of theme starts and ends. makeColors
// wants at least one color, so it is given one the app already has.
const stock = makeColors({ label: 'Stock', only: 'dark', dark: { git: { draft: '#a6a6a6' } } }).theme.inputs.dark ?? {}

function blend(from: string, to: string, level: number): Hex {
  const [a, b] = [parseInt(from.slice(1), 16), parseInt(to.slice(1), 16)]
  let mixed = 0
  for (const shift of [16, 8, 0]) {
    const start = (a >> shift) & 255
    mixed |= Math.round(start + (((b >> shift) & 255) - start) * level) << shift
  }

  return `#${mixed.toString(16).padStart(6, '0')}`
}

// All that moves words: sizes, spacing and borders. It is the same on and off, so
// nothing in the conversation shifts when the theme is switched.
const TEXT: ThemeStyle = {
  Text: { fontFamily: [TYPE.font], fontSize: TYPE.size, lineHeight: TYPE.lineHeight },
  Heading: { fontWeight: 'semibold' },
}
const BUBBLE = { borderWidth: 1, paddingX: 16, paddingY: 12 } as const
const TOOL = { borderWidth: 1, radius: 10, paddingX: 12, paddingY: 6 } as const

/** The look with the app's own colors, for after the theme is switched off. */
export const PLAIN: ThemeSetArgs = {
  style: {
    ...TEXT,
    UserMessage: { ...BUBBLE, borderColor: 'transparent' },
    ToolUse: { ...TOOL, borderColor: 'transparent' },
  },
}

/** The look on its way from the app's own colors, at 0, to this theme's, at 1. */
export function lookAt(level: number): ThemeSetArgs {
  const inputs: Record<string, Hex> = {}
  for (const [name, color] of Object.entries(ours)) {
    // A fill and the words on it change together, halfway: between white words and
    // black ones lies a gray no one can read, and the app refuses such a palette.
    const isFill = /^role-\w+-(fill|fill-hover|on|bg|fg)$/.test(name)
    inputs[name] = blend(stock[name] ?? color, color, isFill ? Math.round(level) : level)
  }
  const from = (stop: number, color: string) => blend(stock[`gray-${stop}`] ?? color, color, level)

  return {
    colors: { ...theme, inputs: { dark: inputs } },
    overrideColorScheme: 'dark',
    // Frosted glass, so the glow at the foot shows softly through the message box.
    // One scene at every level, since another would load again and flash. The glass turns
    // solid on the way out, so nothing is left to change when the scene is taken away.
    backdrop: {
      scene: 'midnight-float',
      glass: {
        blur: MOTION.panelBlur,
        tint: from(850, COLORS.glass),
        opacity: 1 - (1 - MOTION.panelOpacity) * level,
      },
    },
    style: {
      ...TEXT,
      UserMessage: {
        ...BUBBLE,
        color: from(50, COLORS.text),
        backgroundColor: from(830, COLORS.userBubble),
        fill: {
          gradient: { angle: 135, stops: [from(830, COLORS.userBubble), from(830, COLORS.userBubbleEnd)] },
        },
        radius: [TYPE.bubbleRadius, TYPE.bubbleRadius, TYPE.bubbleTail, TYPE.bubbleRadius],
        borderColor: from(830, COLORS.userBubbleLine),
      },
      // AssistantMessage has no rule, so Claude's messages have no background.
      ToolUse: {
        ...TOOL,
        color: from(200, COLORS.textSoft),
        backgroundColor: from(900, COLORS.raised),
        borderColor: from(900, COLORS.line),
      },
    },
  }
}
