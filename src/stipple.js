// A shared staggered lattice gives every dot a partner in the next illustration.
export const columns = 128
export const rows = 216
export const clamp = (n) => Math.max(0, Math.min(n, 1))
export const smooth = (n) => n * n * (3 - 2 * n)

export function stipple(pixels, scene) {
  let seed = 2520
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const luminance = (i) => 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]
  const channel = (value) => Math.max(0, Math.min(255, Math.round(value)))
  return Array.from({ length: columns * rows }, (_, index) => {
    const i = index * 4
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2]
    const x = index % columns,
      y = Math.floor(index / columns)
    const u = (x + 0.25 + (y % 2) * 0.5) / columns
    const v = (y + 0.5) / rows
    const light = luminance(i)
    const neighbors = [
      x ? i - 4 : i,
      x < columns - 1 ? i + 4 : i,
      y ? i - columns * 4 : i,
      y < rows - 1 ? i + columns * 4 : i,
    ]
    const contrast = light - neighbors.reduce((sum, n) => sum + luminance(n), 0) / 4
    const edge = clamp(Math.abs(contrast) / 26)
    // Fade the flat painted backgrounds into paper, retaining the architecture
    // and carpet edges. The night scene needs a denser field behind its light.
    const night = scene === 'practice'
    const background = scene === 'reading' ? [99, 104, 70] : [67, 75, 84]
    const relief = night
      ? clamp(light / 65)
      : clamp(Math.hypot(r - background[0], g - background[1], b - background[2]) / 47)
    const detail = Math.max(relief, edge)
    const border = Math.min(u, 1 - u, v * 1.5, (1 - v) * 1.5)
    const fade =
      smooth(clamp((border - 0.018 + random() * 0.023) / (0.24 - 0.195 * detail))) *
      smooth(clamp((border - 0.009) / 0.02))
    const texture = night ? 0.305 + 0.125 * detail : 0.085 + 0.285 * detail
    const weight = 1 - light / 255
    const radius = fade * (texture + 0.08 * weight + 0.055 * edge + 0.035 * (random() - 0.5))
    const shade = contrast * 0.85 - 12
    const ink = (c) => channel(light + (c - light) * 1.32 + shade)
    return {
      u: u + ((random() - 0.5) * 0.19) / columns,
      v: v + ((random() - 0.5) * 0.19) / rows,
      radius,
      color: 'rgb(' + ink(r) + ',' + ink(g) + ',' + ink(b) + ')',
      dx: random() - 0.5,
      dy: random() - 0.5,
      delay: random(),
    }
  })
}
