// Lightweight high-FPS Canvas confetti burst for round wins and New Year podium celebrations.

interface ConfettiParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rotation: number
  vRot: number
  life: number
  maxLife: number
  shape: 'rect' | 'circle'
}

const COLORS = ['#F5C451', '#FDE68A', '#FFFFFF', '#22D3EE', '#10E89A', '#FF5C8A', '#FB923C']

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let particles: ConfettiParticle[] = []
let rafId: number | null = null

function ensureCanvas(): CanvasRenderingContext2D | null {
  if (typeof window === 'undefined') return null
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null

  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.style.position = 'fixed'
    canvas.style.inset = '0'
    canvas.style.width = '100vw'
    canvas.style.height = '100vh'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = '9999'
    canvas.setAttribute('aria-hidden', 'true')
    document.body.appendChild(canvas)
    ctx = canvas.getContext('2d')
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = window.innerWidth
  const h = window.innerHeight
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
  }
  return ctx
}

function animate() {
  if (!ctx || !canvas) return
  const w = window.innerWidth
  const h = window.innerHeight
  ctx.clearRect(0, 0, w, h)

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.life += 1
    if (p.life >= p.maxLife || p.y > h + 40) {
      particles.splice(i, 1)
      continue
    }
    p.vy += 0.24 // gravity
    p.vx *= 0.99
    p.x += p.vx
    p.y += p.vy
    p.rotation += p.vRot

    const alpha = Math.max(0, 1 - Math.max(0, (p.life - p.maxLife * 0.65) / (p.maxLife * 0.35)))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rotation)
    ctx.fillStyle = p.color

    if (p.shape === 'rect') {
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62)
    } else {
      ctx.beginPath()
      ctx.arc(0, 0, p.size * 0.4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  if (particles.length > 0) {
    rafId = requestAnimationFrame(animate)
  } else {
    rafId = null
    if (canvas && canvas.parentNode) {
      canvas.parentNode.removeChild(canvas)
    }
    canvas = null
    ctx = null
  }
}

export function launchConfetti(intensity: 'normal' | 'grand' = 'normal') {
  const context = ensureCanvas()
  if (!context) return

  const w = window.innerWidth
  const h = window.innerHeight
  const count = intensity === 'grand' ? 170 : 85
  const origins =
    intensity === 'grand'
      ? [
          { x: w * 0.2, y: h * 0.35 },
          { x: w * 0.5, y: h * 0.25 },
          { x: w * 0.8, y: h * 0.35 },
        ]
      : [
          { x: w * 0.35, y: h * 0.4 },
          { x: w * 0.65, y: h * 0.4 },
        ]

  for (let i = 0; i < count; i++) {
    const origin = origins[i % origins.length]
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9
    const speed = 6 + Math.random() * (intensity === 'grand' ? 12 : 9)
    particles.push({
      x: origin.x + (Math.random() - 0.5) * 80,
      y: origin.y + (Math.random() - 0.5) * 30,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3,
      size: 7 + Math.random() * 7,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.24,
      life: 0,
      maxLife: 105 + Math.floor(Math.random() * 65),
      shape: Math.random() > 0.25 ? 'rect' : 'circle',
    })
  }

  if (rafId === null) {
    rafId = requestAnimationFrame(animate)
  }
}
