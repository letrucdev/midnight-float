import type { ClientModule } from 'claude-code'

import { COLORS } from './settings'

// One letter is one pixel: b body, e eye, c cheek, a antenna, l its light.
const SPRITE = [
  '.....l.....',
  '.....a.....',
  '..bbbbbbb..',
  '.bbbbbbbbb.',
  '.bbebbbebb.',
  '.bbebbbebb.',
  '.bcbbbbbcb.',
  '.bbbbbbbbb.',
  '..bb...bb..',
]
const PIXEL = { width: 0.5, height: 0.25 }
const TICK = 450

type Run = { x: number; y: number; length: number; color: string }

function runsOf(tick: number, isWorking: boolean): Run[] {
  const isBlinking = tick % 10 === 9
  const look = isWorking ? [0, 1, 0, -1][tick % 4]! : 0
  const light = isWorking && tick % 2 === 1 ? COLORS.text : COLORS.accent
  const colors: Record<string, string> = {
    b: COLORS.accent2,
    e: COLORS.page,
    c: COLORS.accent,
    a: COLORS.textSoft,
    l: light,
  }
  const runs: Run[] = []

  SPRITE.forEach((row, y) => {
    // Eyes are painted over a whole face, so they can move and close.
    const base = row.replaceAll('e', 'b')

    for (let x = 0; x < base.length; ) {
      const letter = base[x]!
      let end = x + 1
      while (base[end] === letter) end++
      if (letter !== '.') runs.push({ x, y, length: end - x, color: colors[letter]! })
      x = end
    }
    if (isBlinking && y === 4) return

    for (let x = 0; x < row.length; x++) {
      if (row[x] === 'e') runs.push({ x: x + look, y, length: 1, color: COLORS.page })
    }
  })

  return runs
}

const Buddy: ClientModule<{ isWorking: boolean }, number> = ({ isWorking }, surface) => {
  const { Box } = surface.elements
  const tick = surface.isMotionReduced ? 0 : (surface.state ?? 0)

  if (surface.state === undefined) {
    let next = 0
    surface.setState(0)
    surface.every(TICK, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) surface.setState(++next)
    })
  }

  // Steps aside while words are under it.
  if (surface.beneath.some(shape => shape.kind === 'conversation')) return <Box width={6} height={3} />
  const lift = tick % 4 < 2 ? 0 : 0.12

  return (
    <Box width={6} height={3}>
      {runsOf(tick, isWorking).map(run => (
        <Box
          position="absolute"
          left={run.x * PIXEL.width}
          top={0.75 + run.y * PIXEL.height - lift}
          width={run.length * PIXEL.width}
          height={PIXEL.height}
          backgroundColor={run.color}
        />
      ))}
    </Box>
  )
}

export default Buddy
