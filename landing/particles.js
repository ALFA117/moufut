// Partículas ambientales del hero — canvas 2D liviano, sin dependencias.
// Chispas flotando en los colores de marca (verde/rojo), detrás del balón 3D.
// Respeta prefers-reduced-motion (se retira del DOM en vez de animar).
const canvas = document.getElementById('particlesCanvas')

if (canvas) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (reduceMotion) {
    canvas.remove()
  } else {
    const ctx = canvas.getContext('2d')
    const COLORS = ['#00B368', '#F01E3C', '#F5F7F5']
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    let particles = []
    let width = 0
    let height = 0

    function countForArea(w, h) {
      return Math.round(Math.min(80, Math.max(28, (w * h) / 18000)))
    }

    function makeParticle() {
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2.2,
        speed: 6 + Math.random() * 16, // px/s hacia arriba
        drift: (Math.random() - 0.5) * 8, // px/s lateral
        color: COLORS[(Math.random() * COLORS.length) | 0],
        alpha: 0.15 + Math.random() * 0.35,
      }
    }

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect()
      // En el celular la barra de direcciones dispara "resize" al hacer
      // scroll sin cambiar el tamaño del hero: no tocar nada en ese caso.
      if (rect.width === width && rect.height === height) return
      const prevW = width
      const prevH = height
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!particles.length || !prevW || !prevH) {
        particles = Array.from({ length: countForArea(width, height) }, makeParticle)
        return
      }
      // El hero cambió de tamaño (fuentes web que terminan de cargar, giro del
      // celular): se reescalan las posiciones en vez de volver a sortearlas,
      // así no hay salto, y se ajusta la cantidad al área nueva.
      for (const p of particles) {
        p.x *= width / prevW
        p.y *= height / prevH
      }
      const n = countForArea(width, height)
      if (n < particles.length) particles.length = n
      while (particles.length < n) particles.push(makeParticle())
    }

    // Igual que el balón: el loop se detiene con la pestaña oculta o con el
    // hero fuera de pantalla, y retoma donde quedó al volver.
    let tabVisible = document.visibilityState !== 'hidden'
    let onScreen = true
    let rafId = 0

    let last = performance.now()
    function tick(now) {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!width || !height) return

      ctx.clearRect(0, 0, width, height)
      for (const p of particles) {
        p.y -= p.speed * dt
        p.x += p.drift * dt
        if (p.y < -4) { p.y = height + 4; p.x = Math.random() * width }
        if (p.x < -4) p.x = width + 4
        if (p.x > width + 4) p.x = -4

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = p.color
        ctx.globalAlpha = p.alpha
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    function updateLoop() {
      const shouldRun = tabVisible && onScreen
      if (shouldRun && !rafId) {
        last = performance.now()
        rafId = requestAnimationFrame(tick)
      } else if (!shouldRun && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    document.addEventListener('visibilitychange', () => {
      tabVisible = document.visibilityState !== 'hidden'
      updateLoop()
    })

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting
        updateLoop()
      }).observe(canvas.parentElement)
    }

    resize()
    // El buffer del canvas sigue al tamaño real del hero (no solo a la
    // ventana): si el hero se acorta al cargar las fuentes, las partículas
    // ya no se dibujan achatadas.
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas.parentElement)
    else window.addEventListener('resize', resize)
    updateLoop()
  }
}
