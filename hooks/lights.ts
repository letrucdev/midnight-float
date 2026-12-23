// The moving scene, played on the GPU. A shader file can import nothing of the mod's,
// so the colors of the lights are here; the numbers come from settings.ts.
import {
  buffer, clamp, composer, dt, exp, floor, fract, length, max, min, mix, picture, px, shader,
  shapes, sin, size, smoothstep, sqrt, step, time, values, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Red, green and blue, 0 to 1.
const BLUE = { r: 0.357, g: 0.616, b: 1 }
const VIOLET = { r: 0.655, g: 0.545, b: 0.98 }
// The app's own dark page, which the scene fades from and to.
const PAGE = 0.043

const set = values({
  // Steps a second towards lit, or below 0 towards dark.
  rate: [-10, 10],
  count: [0, 200],
  speed: [0, 4],
  shine: [0, 1],
  glow: [0, 1],
  sway: [0, 1],
  grid: [0, 1],
  foot: [0, 1],
})

// On the way out the change gathers speed. The same line is in pace.ts.
const pace = (l: number) => mix(0.6 + 0.45 / sqrt(max(l, 0.04)), 1, step(0, set.rate))
// How lit the scene is, 0 to 1, kept from frame to frame, so a change of mind turns
// back from where it is. The second lane is its age: it waits a moment before it starts,
// and a slow first frame counts as a short one.
const level: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () =>
  vec4(
    clamp(level.at(vec2(0, 0)).x + set.rate * pace(level.at(vec2(0, 0)).x) * min(dt, 0.05) * step(0.1, level.at(vec2(0, 0)).y), 0, 1),
    min(level.at(vec2(0, 0)).y + dt, 1),
    0,
    1,
  ),
)
// How far the ring has come, in points: it sets off gently, runs, and settles slowly.
// veil.tsx opens the words along the same curve.
const REACH = 1400
const travel = (l: number) => {
  const left = 1 - l * sqrt(l)
  return (1 - left * left * sqrt(left)) * REACH
}
// 1 where the ring has passed, 0 where it has not come yet.
const passed = (away: number, l: number) =>
  mix(smoothstep(travel(l) + 40, travel(l) - 240, away), 1, smoothstep(0.6, 1, l))
// A glow keeps rising after the ring has gone by.
const bloom = (l: number) => smoothstep(0.08, 1, l)
const ease = (x: number) => x * x * (3 - 2 * x)
const hash = (n: number) => fract(sin(n * 12.9898 + 4.137) * 43758.5453)
const halo = (d: number) => {
  const near = clamp(1 - d, 0, 1)
  return near * near * (3 - 2 * near) * near
}

const sky = picture(p => {
  const lit = level.at(vec2(0, 0)).x
  const on = ease(lit)
  const x = p.point.x
  const y = p.point.y
  const wide = max(size.x, size.y)
  const turn = sin(time * set.sway * 6.2832)

  // Two halos that drift past each other.
  const blue = halo(length(vec2(x - size.x * (0.22 + 0.09 * turn), y - size.y * (0.74 - 0.09 * turn))) / (wide * 0.42)) * set.glow
  const violet = halo(length(vec2(x - size.x * (0.8 - 0.09 * turn), y - size.y * (0.26 + 0.09 * turn))) / (wide * 0.42)) * set.glow

  // A glow behind the message box, wherever the box is.
  const known = step(0.01, composer.z - composer.x)
  const boxX = mix(0.5, (composer.x + composer.z) * 0.5, known) * size.x
  const boxY = mix(0.07, (composer.y + composer.w) * 0.5, known) * size.y
  const half = max(mix(0.35, (composer.z - composer.x) * 0.5, known) * size.x, 200)
  const across = clamp((x - boxX) / (half * 2) + 0.5, 0, 1)
  const foot = halo(length(vec2((x - boxX) / (half * 1.35), (y - boxY) / 260))) * set.foot * (0.85 + 0.15 * turn) * (1 + 2.5 * lit * (1 - lit))

  // A soft ring that leaves the box as the lights come on, and returns as they go out.
  const away = length(vec2(x - boxX, (y - boxY) * 1.35))
  const gap = (away - travel(lit)) / (20 + travel(lit) * 0.04)
  const ring = exp(0 - gap * gap) * 2.1 * lit * (1 - lit) * (1 - lit)
  const here = passed(away, lit) * bloom(lit)

  // Dots that fade out towards the middle.
  const dotX = (fract(x / 28) - 0.5) * 28
  const dotY = (fract(y / 28) - 0.5) * 28
  const rim = smoothstep(0.35, 1.3, length(vec2(p.uv.x * 2 - 1, p.uv.y * 2 - 1)))
  const dots = clamp(1.4 - length(vec2(dotX, dotY)), 0, 1) * set.grid * rim

  // A grain too fine to see, so the dark blends show no bands.
  const grain = (hash(floor(p.pixel.x) + floor(p.pixel.y) * 57.31) - 0.5) / 255
  const base = PAGE * (1 - on) + grain
  // The ring is brightest halfway, so it is not dimmed with the rest.
  const cool = (blue + foot * (1 - across)) * here + ring * (1 - across)
  const warm = (violet + foot * across) * here + ring * across
  const white = dots * here
  return vec4(
    base + cool * BLUE.r + warm * VIOLET.r + white,
    base + cool * BLUE.g + warm * VIOLET.g + white,
    base + cool * BLUE.b + warm * VIOLET.b + white,
    1,
  )
})

// Small lights that rise and come round again from below.
const lights = shapes(
  { count: 1, instances: 200, cover: 0.1, draw: 'points' },
  (_vertex, i) => {
    if (i >= floor(set.count + 0.5)) return { hide: true }
    const pace = (0.7 + 0.6 * hash(i + 301)) / 110
    const up = fract(hash(i + 101) + time * set.speed * pace)
    const right = hash(i + 1) + 0.006 * sin(time * 0.25 + i)
    const kind = i % 3
    const strength = set.shine * (0.35 + 0.65 * hash(i + 201)) * smoothstep(0, 0.06, up) * smoothstep(1, 0.94, up)
    const white = kind < 0.5 ? 1 : 0
    const cool = kind > 0.5 && kind < 1.5 ? 1 : 0
    const warm = kind > 1.5 ? 1 : 0
    return {
      at: vec2(right * 2 - 1, up * 2 - 1),
      size: clamp((3 + 2.6 * hash(i + 401)) / px, 2, 24),
      a: vec4(
        white + cool * BLUE.r + warm * VIOLET.r,
        white + cool * BLUE.g + warm * VIOLET.g,
        white + cool * BLUE.b + warm * VIOLET.b,
        strength,
      ),
    }
  },
  spot => {
    const near = smoothstep(1, 0.35, length(vec2(spot.coord.x * 2 - 1, spot.coord.y * 2 - 1)))
    const lit = level.at(vec2(0, 0)).x
    const known = step(0.01, composer.z - composer.x)
    const boxX = mix(0.5, (composer.x + composer.z) * 0.5, known) * size.x
    const boxY = mix(0.07, (composer.y + composer.w) * 0.5, known) * size.y
    const away = length(vec2(spot.point.x - boxX, (spot.point.y - boxY) * 1.35))
    const alpha = near * spot.a.w * passed(away, lit) * bloom(lit)
    return vec4(spot.a.x * alpha, spot.a.y * alpha, spot.a.z * alpha, alpha)
  },
)

export default shader({ fps: 60, passes: [level, sky, lights] })
