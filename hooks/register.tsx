import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'
import { COLORS, MOTION, TYPE } from './settings'

const NAME = 'midnight-float'

// Chữ và nút dùng đúng mã màu đã chọn; các sắc độ còn lại suy ra từ đó.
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
  // Không làm nhòe nền sau các khung: làm nhòe một cảnh đang chuyển động tốn GPU.
  backdrop: { scene: NAME, glass: { blur: 0, tint: COLORS.raised, opacity: MOTION.panelOpacity } },
  style: {
    Text: { fontFamily: [TYPE.font], fontSize: TYPE.size, lineHeight: TYPE.lineHeight },
    Heading: { fontWeight: 'semibold' },
    UserMessage: {
      color: COLORS.text,
      backgroundColor: COLORS.userBubble,
      radius: TYPE.bubbleRadius,
      paddingX: 16,
      paddingY: 12,
    },
    // AssistantMessage không có luật nào, nên tin nhắn của Claude không có nền.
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
    await $.command.register({ name: NAME, description: 'Bật hoặc tắt giao diện Midnight Float: on, off' })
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

      return { text: 'Đã tắt Midnight Float. Gõ /midnight-float on để bật lại.' }
    }
    await $.theme.set(LOOK)

    return { text: 'Đã bật Midnight Float. Gõ /midnight-float off để tắt.' }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if (e.props.plugin !== NAME || e.props.scene !== NAME) return next(e)
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="Hạt sáng trôi chậm trên nền đen" isInteractive />
  })
}
