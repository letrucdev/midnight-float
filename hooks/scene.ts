import { COLORS, MOTION } from './settings'

const WIDTH = 1600
const HEIGHT = 1000
const LAYERS = 10

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

// The same numbers every time, so the lights keep their places when the mod reloads.
function randomFrom(seed: number) {
  let state = seed

  return () => {
    state = (state * 16807) % 2147483647

    return state / 2147483647
  }
}

// The lights are split into a few layers, each moved by one animation. Every light
// has a copy exactly one height below it, so the loop has no visible seam.
function particleLayers(): string {
  const random = randomFrom(20261)
  const tints = ['#FFFFFF', COLORS.accent, COLORS.accent2]
  const count = Math.round(clamp(MOTION.particles, 0, 200))
  const layers: string[] = Array.from({ length: LAYERS }, () => '')

  for (let i = 0; i < count; i++) {
    const x = Math.round(random() * WIDTH)
    const y = Math.round(random() * HEIGHT)
    const r = (1.1 + random() * 1.6).toFixed(1)
    const opacity = (clamp(MOTION.particleOpacity, 0, 1) * (0.35 + random() * 0.65)).toFixed(3)
    const look = `r="${r}" fill="${tints[i % 3]}" fill-opacity="${opacity}"`
    layers[i % LAYERS] +=
      `<circle cx="${x}" cy="${y}" ${look}/><circle cx="${x}" cy="${y + HEIGHT}" ${look}/>`
  }

  return layers
    .map((dots, i) => {
      if (dots === '') return ''
      const seconds = MOTION.speed > 0 ? ((90 + i * 9) / MOTION.speed).toFixed(1) : '0'

      return `<g class="rise" style="animation-duration:${seconds}s">${dots}</g>`
    })
    .join('')
}

function buildScene(): string {
  const half = Math.max(0, MOTION.glowSeconds) / 2
  const glow = clamp(MOTION.glowOpacity, 0, 1)
  // Dark at rest: the app may draw it still for a moment before the shader starts, and lights
  // there would show, go and come again. Where no shader plays it lights up after a wait.
  const change = '.stage{opacity:0;animation:enter 1.6s cubic-bezier(.22,1,.36,1) 1.5s forwards}'
  const foot = clamp(MOTION.footGlow, 0, 1)
  const rise = MOTION.speed > 0 ? '.rise{animation:rise 90s linear infinite}' : ''
  const drift =
    half > 0
      ? `.blue{animation:blue ${half}s ease-in-out infinite alternate}.violet{animation:violet ${half}s ease-in-out infinite alternate}.foot{animation:foot ${half}s ease-in-out infinite alternate}`
      : ''
  const halo = (id: string, color: string) =>
    `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${glow}"/>` +
    `<stop offset="0.5" stop-color="${color}" stop-opacity="${(glow * 0.35).toFixed(3)}"/>` +
    `<stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${rise}${drift}${change}` +
    '@keyframes enter{to{opacity:1}}' +
    `@keyframes rise{to{transform:translateY(-${HEIGHT}px)}}` +
    '@keyframes blue{to{transform:translate(150px,90px)}}' +
    '@keyframes violet{to{transform:translate(-150px,-90px)}}' +
    '@keyframes foot{from{opacity:.7}to{opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.rise,.blue,.violet,.foot,.stage{animation:none}.stage{opacity:1}}</style>' +
    `<defs>${halo('a', COLORS.accent)}${halo('b', COLORS.accent2)}` +
    `<linearGradient id="h"><stop offset="0" stop-color="${COLORS.accent}"/><stop offset="1" stop-color="${COLORS.accent2}"/></linearGradient>` +
    `<radialGradient id="g"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${foot}"/><stop offset="0.5" stop-color="#FFFFFF" stop-opacity="${(foot * 0.35).toFixed(3)}"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>` +
    '<mask id="k" maskUnits="userSpaceOnUse" x="100" y="700" width="1400" height="460"><ellipse cx="800" cy="930" rx="700" ry="230" fill="url(#g)"/></mask>' +
    '<pattern id="p" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="1" fill="#FFFFFF"/></pattern>' +
    '<radialGradient id="f" gradientUnits="userSpaceOnUse" cx="800" cy="500" r="950"><stop offset="0.3" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="1"/></radialGradient>' +
    `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="url(#f)"/></mask></defs>` +
    `<g class="stage"><rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.page}"/>` +
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#p)" mask="url(#m)" opacity="${clamp(MOTION.dotOpacity, 0, 1)}"/>` +
    '<circle class="blue" cx="330" cy="260" r="560" fill="url(#a)"/>' +
    '<circle class="violet" cx="1270" cy="760" r="560" fill="url(#b)"/>' +
    // Behind the message box, which sits at the foot of the window.
    '<g class="foot"><rect x="100" y="700" width="1400" height="460" fill="url(#h)" mask="url(#k)"/></g>' +
    `${particleLayers()}</g></svg>`
  )
}

export const SCENE = buildScene()
