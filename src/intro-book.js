import { clamp, smooth } from './stipple'

const colors = ['#344e41', '#67836a', '#9ca986', '#c0b185', '#96784c', '#5a6750']
const stagger = 0.019

function pageHeight(u) {
  return 0.17 * Math.sin(Math.PI * u) + 0.105 * u
}

export function bookDots() {
  let seed = 1381
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dots = []
  function add(x, y, z, color, weight) {
    dots.push({
      x,
      y,
      z,
      color,
      weight,
      delay: random(),
      phase: random() * 2 * Math.PI,
      drift: random() - 0.5,
    })
  }
  for (const side of [-1, 1]) {
    for (let row = 0; row <= 85; row++) {
      const y = (row - 42.5) * stagger
      for (let col = 0; col <= 62; col++) {
        const u = (col + (row % 2) * 0.5) / 62.5
        const x = side * u * 1.18
        const z = pageHeight(u)
        const edge = col <= 1 || col >= 61 || row === 0 || row === 85
        const border1 =
          col >= 6 &&
          col <= 57 &&
          row >= 5 &&
          row <= 80 &&
          (col === 6 || col === 57 || row === 5 || row === 80)
        const border2 =
          col >= 9 &&
          col <= 54 &&
          row >= 8 &&
          row <= 77 &&
          (col === 9 || col === 54 || row === 8 || row === 77)
        const ornament =
          row >= 13 &&
          row <= 25 &&
          Math.abs(col - 31) + Math.abs(row - 19) * 2 < 17 &&
          (col + row) % 2 === 0
        const rule =
          row >= 31 &&
          row <= 71 &&
          row % 4 === 3 &&
          col >= 14 + (row % 3) &&
          col <= 51 - (row % 5) &&
          (col + 2 * row) % 13 > 1
        const color = edge ? 5 : ornament || border2 ? 4 : border1 || rule ? 1 : 3
        const weight = edge || rule ? 0.59 : ornament || border1 || border2 ? 0.48 : 0.24
        add(x, y, z, color, weight + 0.13 * random())

        // Front edges expose the thickness, fore-edge lines and dark cloth cover.
        if (row === 85 || col === 62) {
          for (let layer = 1; layer <= 6; layer++) {
            add(
              x + side * layer * 0.004,
              y + layer * 0.004,
              z - layer * 0.022,
              layer === 6 ? 0 : layer % 2 ? 4 : 3,
              0.47 + 0.16 * random(),
            )
          }
        }
      }
    }
  }
  for (let row = 0; row <= 85; row++) {
    add(0, (row - 42.5) * stagger, -0.009, 0, 0.75)
  }
  return dots
}

function bookProjection(width, height, turn) {
  const angle = -0.32 + 0.49 * turn
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const scale = Math.min(width * 0.31, height * 0.44) * (0.89 + turn * 0.11)
  const small = width < 620
  return (dot) => {
    const x = dot.x * cos + dot.y * sin
    const y = dot.y * cos - dot.x * sin
    const perspective = 1 + 0.16 * y
    return {
      x: width * 0.5 + x * perspective * scale,
      y: height * 0.43 + (y * 0.69 - dot.z * 0.71) * perspective * scale,
      radius: Math.max(0.25, scale * stagger * dot.weight * (small ? 1.24 : 1)),
    }
  }
}

function circle(path, x, y, r) {
  path.moveTo(x + r, y)
  path.arc(x, y, r, 0, 2 * Math.PI)
}

export function drawBook(ctx, dots, { left, top, width, height }, progress) {
  const gather = smooth(clamp((progress - 0.39) / 0.36))
  const turn = smooth(clamp((progress - 0.68) / 0.28))
  const project = bookProjection(width, height, turn)
  const spread = Math.sin(gather * Math.PI)
  ctx.globalAlpha = smooth(clamp((progress - 0.36) / 0.11))
  const paths = colors.map(() => new Path2D())
  for (let i = 0; i < dots.length; i += width < 620 ? 2 : 1) {
    const dot = dots[i]
    const t = smooth(clamp(gather * 1.32 - dot.delay * 0.32))
    const target = project(dot)
    // Start in loose rows where the miniature duas were just visible.
    const cell = i % 63
    const sourceX = width * (0.5 + (((cell % 7) - 3) / 7 + dot.drift * 0.12) * 0.84)
    const sourceY =
      height * (0.5 + ((Math.floor(cell / 7) - 4) / 9 + Math.sin(dot.phase) * 0.025) * 0.84)
    const x = sourceX + (target.x - sourceX) * t + Math.cos(dot.phase) * spread * width * 0.07
    const y = sourceY + (target.y - sourceY) * t + Math.sin(dot.phase) * spread * height * 0.13
    const path = paths[t > dot.delay ? dot.color : 2]
    circle(path, left + x, top + y, target.radius)
  }
  paths.forEach((path, i) => {
    ctx.fillStyle = colors[i]
    ctx.fill(path)
  })
}

export function drawBookHandoff(ctx, dots, stage, target, progress, opacity) {
  const project = bookProjection(stage.width, stage.height, 1)
  const paths = new Map()
  const stride = stage.width < 620 ? 2 : 1
  ctx.globalAlpha = opacity

  for (let i = 0; i < dots.length; i += stride) {
    const dot = dots[i]
    const from = project(dot)
    const to = target.points[(i * 1777) % target.points.length]
    const t = smooth(clamp(progress * 1.4 - dot.delay * 0.4))
    const wave = Math.sin(Math.PI * t)
    const startX = stage.left + from.x
    const startY = stage.top + from.y
    const endX = target.left + to.u * target.width
    const endY = target.top + to.v * target.height
    const x = startX + (endX - startX) * t + wave * stage.width * 0.12 * dot.drift
    const lift = 0.19 + 0.14 * Math.sin(dot.phase)
    const y = startY + (endY - startY) * t - wave * stage.height * lift
    const endRadius = (to.radius * target.width) / target.columns
    const radius = from.radius + (endRadius - from.radius) * t
    const color = t > dot.delay ? to.ink : colors[dot.color]
    if (!paths.has(color)) paths.set(color, new Path2D())
    circle(paths.get(color), x, y, radius)
  }
  for (const [color, path] of paths) {
    ctx.fillStyle = color
    ctx.fill(path)
  }
}
