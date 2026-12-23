// Everything you are likely to change is here. Colors are written as #RRGGBB.

export const COLORS = {
  page: '#000000', // page background
  raised: '#0A0A0A', // raised surfaces
  line: '#262626', // thin borders
  text: '#EDEDED', // main text
  textSoft: '#A1A1A1', // secondary text
  accent: '#5B9DFF', // accent
  accent2: '#A78BFA', // second accent
  edge: '#C8D2E6', // tints the message box border, other thin borders and primary buttons
  glass: '#0B0D14', // tint of the message box and the other panels
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
  userBubble: '#171717', // your message bubble, where its gradient starts
  userBubbleEnd: '#141B2A', // where its gradient ends; same as userBubble for a flat color
  userBubbleLine: '#262626', // its thin border
} as const

export const TYPE = {
  font: 'sans', // sans | serif | mono | code | cursive
  size: 15, // 11 to 28
  lineHeight: 25, // 12 to 48, no less than size
  bubbleRadius: 18, // 0 to 64
  bubbleTail: 4, // the bottom right corner, 0 to 64
} as const

export const MOTION = {
  particles: 50, // number of lights, 0 to 200
  particleOpacity: 0.35, // maximum opacity of the lights, 0 to 1
  speed: 1, // drift speed: 0.5 is half, 2 is double, 0 is still
  glowOpacity: 0.12, // opacity of the glows, 0 to 1
  glowSeconds: 20, // one cycle of the glows, in seconds; 0 is still
  dotOpacity: 0.1, // opacity of the dot grid at the edges, 0 to 1
  footGlow: 0.3, // opacity of the glow behind the message box, 0 to 1
  introSeconds: 1.2, // how long the scene takes to light up, 0 for at once
  outroSeconds: 1.2, // how long it takes to go dark when turned off, 0 for at once
  panelOpacity: 0.5, // how solid the message box and other panels are, 0 to 1
  panelBlur: 18, // how soft the background looks through them, 0 to 64; 0 is lightest on the GPU
} as const

export const BUDDY = {
  isShown: true, // the small pixel companion on the message box
  right: 3, // its distance from the box's right edge, in characters
} as const
