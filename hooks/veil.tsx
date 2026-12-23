import type { ClientModule } from 'claude-code'

import { levelAfter } from './pace'

// Hides the lines of the conversation while the theme changes, and uncovers them as
// the ring of light passes. It only paints over the words: nothing in them changes.
type Props = { isTurningOn: boolean; from: number; seconds: number }

// About the size of one character cell, in points.
const CELL = { width: 7.8, height: 20 }
// The ring starts this far below the region, in the middle of the message box.
const BELOW = 45
// The words open this far ahead of the ring, so its light is not cut.
const LEAD = 70
// How wide a band the ring hides behind it on the way back.
const BAND = 280
const FRAME_MS = 33
// The scene takes a moment to start.
const WAIT_MS = 250
const MOST_BOXES = 240
// Short numbers keep the drawing well within its size limit.
const short = (x: number) => Math.round(x * 100) / 100

// The same curve and reach as in lights.ts.
const REACH = 1400
const travel = (level: number) => {
  const s = level * Math.sqrt(level)
  return 1 - (1 - s) ** 2.5
}

// The page's own color at this moment, as the scene paints it.
function pageAt(level: number): string {
  const part = Math.round(11 * (1 - level * level * (3 - 2 * level)))
    .toString(16)
    .padStart(2, '0')

  return `#${part}${part}${part}`
}

const Veil: ClientModule<Props, number> = ({ isTurningOn, from, seconds }, surface) => {
  const { Box } = surface.elements
  const { columns, rows } = surface
  const empty = <Box width={columns} height={rows} />

  if (surface.state === undefined) {
    const start = Date.now()
    surface.setState(0)
    const stop = surface.every(FRAME_MS, () => {
      const spent = Date.now() - start
      surface.setState(spent)
      if (spent > seconds * 1000 + WAIT_MS) stop()
    })
  }
  const spent = Math.max(0, (surface.state ?? 0) - (isTurningOn ? WAIT_MS : 0)) / 1000
  const level = levelAfter(from, spent, seconds, isTurningOn)
  if (surface.isMotionReduced || level === (isTurningOn ? 1 : 0)) return empty

  const inner = travel(level) * REACH + LEAD + (isTurningOn ? 1200 * level ** 4 : 0)
  // On the way back the band closes as it nears the box, so no words pop up at the end.
  const outer = isTurningOn ? Infinity : inner + BAND * Math.min(1, level * 4)
  const middle = columns / 2
  const reachAt = (radius: number, y: number) => {
    const up = ((rows - y) * CELL.height + BELOW) * 1.35
    return radius <= up ? 0 : Math.sqrt(radius * radius - up * up) / CELL.width
  }

  const lines = surface.beneath.filter(shape => shape.kind === 'conversation')
  const total = lines.reduce((sum, line) => sum + line.rows, 0)
  const slice = Math.max(0.5, (total * 2) / MOST_BOXES)
  const covers: { x: number; y: number; columns: number; rows: number }[] = []

  for (const line of lines) {
    const count = Math.max(1, Math.round(line.rows / slice))
    const height = line.rows / count
    for (let i = 0; i < count && covers.length < MOST_BOXES * 2; i++) {
      const y = line.y + i * height
      const near = reachAt(inner, y + height / 2)
      const far = reachAt(outer, y + height / 2)
      const add = (a: number, b: number) => {
        const x = Math.max(line.x, a)
        const end = Math.min(line.x + line.columns, b)
        if (end > x) covers.push({ x, y, columns: end - x, rows: height })
      }
      add(middle - far, middle - near)
      add(middle + near, middle + far)
    }
  }
  const color = pageAt(level)

  return (
    <Box width={columns} height={rows}>
      {covers.map(cover => (
        <Box
          position="absolute"
          left={short(cover.x)}
          top={short(cover.y)}
          width={short(cover.columns)}
          height={short(cover.rows)}
          backgroundColor={color}
        />
      ))}
    </Box>
  )
}

export default Veil
