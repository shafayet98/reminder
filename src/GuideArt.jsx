import React, { useEffect, useRef } from 'react'
import { clamp, columns, rows, smooth, stipple } from './stipple'
import { bookDots, drawBook, drawBookHandoff } from './intro-book'

const mix = (a, b, t) => a + (b - a) * t

// Source images stay hidden. Only read their pixels on a detached canvas.
function sample(image) {
  const buffer = document.createElement('canvas')
  buffer.width = columns
  buffer.height = rows
  const ctx = buffer.getContext('2d')
  ctx.drawImage(image, 0, 0, columns, rows)
  return ctx.getImageData(0, 0, columns, rows).data
}

function circle(ctx, color, x, y, r) {
  if (r <= 0.08) return
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

// Cache a high-resolution stipple print. Scrolling only redraws the moving particles.
function printScene(scene) {
  const { image, canvas, chapter } = scene
  scene.points = stipple(sample(image), chapter.id)
  canvas.width = columns * 8
  canvas.height = Math.round((canvas.width * image.naturalHeight) / image.naturalWidth)
  const ctx = canvas.getContext('2d')
  for (const p of scene.points) {
    circle(ctx, p.color, p.u * canvas.width, p.v * canvas.height, p.radius * 8)
  }
}

function scatter(ctx, from, to, progress, amount) {
  const a = from.canvas.getBoundingClientRect()
  const b = to.canvas.getBoundingClientRect()
  const scale = Math.min(a.width, b.width)
  const drift = Math.sin(progress * Math.PI)
  ctx.globalAlpha = amount * (1 - 0.58 * drift)
  // A sparse subset of the print carries its exact colours across the page.
  for (let i = 0; i < from.points.length; i += 3) {
    const p = from.points[i],
      q = to.points[i]
    const t = smooth(clamp(progress * 1.5 - p.delay * 0.5))
    const wave = Math.sin(t * Math.PI)
    const x = mix(a.left + a.width * p.u, b.left + b.width * q.u, t) + wave * scale * p.dx
    const y =
      mix(a.top + a.height * p.v, b.top + b.height * q.v, t) +
      wave * scale * (p.dy + 0.2 * Math.sin(p.u * 7))
    const radius = mix(p.radius * a.width, q.radius * b.width, t) / columns
    circle(ctx, progress > p.delay ? q.color : p.color, x, y, radius * (1 + 0.42 * drift))
  }
}

function illustrationTarget(scene) {
  scene.destination ??= scene.points
    .filter((p) => p.radius > 0.11)
    .map((p) => {
      const rgb = p.color.match(/\d+/g).map((channel) => Math.round(Number(channel) / 16) * 16)
      return { ...p, ink: 'rgb(' + rgb.map((channel) => Math.min(channel, 255)).join(',') + ')' }
    })
  const rect = scene.canvas.getBoundingClientRect()
  const scale = Math.min(rect.width / scene.canvas.width, rect.height / scene.canvas.height)
  const width = scene.canvas.width * scale
  const height = scene.canvas.height * scale
  return {
    left: rect.left + (rect.width - width) / 2,
    top: rect.top + (rect.height - height) / 2,
    width,
    height,
    columns,
    points: scene.destination,
  }
}

export function GuideArt({ guide, intro }) {
  const canvas = useRef(null)
  useEffect(() => {
    const el = canvas.current
    const root = guide.current
    if (!window.CanvasRenderingContext2D) return
    const ctx = el.getContext('2d')
    if (!ctx) return
    const scenes = Array.from(root.querySelectorAll('.chapter'), (chapter) => ({
      chapter,
      image: chapter.querySelector('.art-slot img'),
      canvas: chapter.querySelector('.art-slot canvas'),
    }))
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const narrow = window.matchMedia('(max-width: 840px)')
    const opening = intro.current
    const stage = opening.querySelector('.dua-intro-stage')
    const openingEnabled = Boolean(window.Path2D)
    if (openingEnabled) opening.classList.add('has-intro-motion')
    let dots
    let frame = 0
    function loaded({ target }) {
      const scene = scenes.find((s) => s.image === target)
      printScene(scene)
      schedule()
    }
    function renderOpening(opacity) {
      const rect = stage.getBoundingClientRect()
      const bounds = opening.getBoundingClientRect()
      const header = parseFloat(getComputedStyle(stage).top)
      const lead = rect.height * 0.25
      const scroll = header - bounds.top
      const travel = opening.offsetHeight - stage.offsetHeight
      const progress = clamp(scroll / Math.max(1, travel - lead - rect.height * 0.17))
      const handoff = clamp((scroll - travel + lead) / (lead + rect.height * 0.73))
      const pullBack = smooth(clamp(progress / 0.33))
      const reveal = smooth(clamp((progress - 0.09) / 0.19))
      const dissolve = smooth(clamp((progress - 0.32) / 0.19))
      stage.style.setProperty('--verse-opacity', 1 - smooth(clamp((progress - 0.24) / 0.17)))
      stage.style.setProperty('--verse-scale', 1 - pullBack * 0.8)
      stage.style.setProperty('--field-opacity', reveal * (1 - dissolve))
      stage.style.setProperty('--field-scale', 1.8 - pullBack * 0.8 - dissolve * 0.21)
      stage.style.setProperty(
        '--book-label-opacity',
        smooth(clamp((progress - 0.69) / 0.12)) * (1 - smooth(clamp(handoff / 0.24))),
      )
      if (progress <= 0.36 || handoff >= 1 || rect.width <= 0 || rect.height <= 0) return
      dots ??= bookDots()
      const first = scenes[0]
      // Keep the source position pinned while the dots follow the next illustration into view.
      if (first.points && handoff > 0) {
        const entry = smooth(clamp((handoff - 0.75) / 0.25))
        const target = illustrationTarget(first)
        if (target.points.length && target.width > 0) {
          opacity[0] = Math.min(opacity[0], entry)
          const source = { left: rect.left, top: header, width: rect.width, height: rect.height }
          drawBookHandoff(ctx, dots, source, target, handoff, 1 - entry)
          return
        }
      }
      drawBook(ctx, dots, rect, progress)
    }

    function render() {
      frame = 0
      // Clear in backing-store pixels even when the last frame used a fractional zoom scale.
      ctx.resetTransform()
      ctx.clearRect(0, 0, el.width, el.height)
      const opacity = scenes.map(() => 1)
      if (!motion.matches) {
        const w = el.clientWidth,
          h = el.clientHeight
        const ratio = Math.min(window.devicePixelRatio || 1, 2)
        const width = Math.round(w * ratio),
          height = Math.round(h * ratio)
        if (width && height && (el.width !== width || el.height !== height)) {
          el.width = width
          el.height = height
        }
        if (width && height) ctx.setTransform(width / w, 0, 0, height / h, 0, 0)
        if (narrow.matches) {
          scenes.forEach((scene, i) => {
            if (!scene.points) return
            const rect = scene.canvas.getBoundingClientRect()
            if (rect.bottom < 0 || rect.top > h) return
            const entering = openingEnabled && i === 0 ? 0 : rect.top - h * 0.7
            const edge = clamp(Math.max(entering, h * 0.3 - rect.bottom) / (h * 0.3))
            if (edge > 0) {
              opacity[i] = 1 - smooth(edge)
              scatter(ctx, scene, scene, edge * 0.5, 1 - opacity[i])
            }
          })
        } else {
          for (let i = 1; i < scenes.length; i++) {
            const from = scenes[i - 1],
              to = scenes[i]
            const p = (h * 0.86 - to.chapter.getBoundingClientRect().top) / (h * 0.68)
            if (p <= 0 || p >= 1 || !from.points || !to.points) continue
            opacity[i - 1] = 1 - smooth(clamp(p * 4))
            opacity[i] = 1 - smooth(clamp((1 - p) * 4))
            scatter(ctx, from, to, p, 1 - opacity[i - 1] - opacity[i])
          }
        }
        if (openingEnabled) renderOpening(opacity)
      }
      scenes.forEach(({ canvas }, i) => {
        canvas.style.opacity = String(opacity[i])
      })
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render)
    }
    scenes.forEach(({ image }) => {
      if (image.complete && image.naturalWidth) loaded({ target: image })
      else image.addEventListener('load', loaded)
    })
    const resize = new ResizeObserver(schedule)
    resize.observe(root)
    resize.observe(opening)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener('change', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      scenes.forEach(({ image }) => image.removeEventListener('load', loaded))
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motion.removeEventListener('change', schedule)
      opening.classList.remove('has-intro-motion')
    }
  }, [guide, intro])
  return <canvas ref={canvas} className="guide-art" aria-hidden="true" />
}
