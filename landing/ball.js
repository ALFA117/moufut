// Balón 3D decorativo del hero. Three.js vía CDN (sin build step): genera la
// textura de pentágonos por código (sin depender de ninguna imagen externa),
// respeta prefers-reduced-motion, y cae a un fallback CSS si WebGL o la CDN
// no están disponibles (sin conexión, navegador viejo, etc). Three.js se carga
// con import() dinámico: un import estático que falla tumbaría el módulo
// entero y el hero se quedaría con el canvas vacío, sin fallback.
const THREE_SOURCES = [
  'https://unpkg.com/three@0.160.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
]
let THREE

async function loadThree() {
  for (const url of THREE_SOURCES) {
    try { return await import(url) } catch { /* probar la siguiente CDN */ }
  }
  throw new Error('Three.js no disponible')
}

const GREEN = 0x00b368
const RED = 0xf01e3c

function buildBallTexture() {
  const W = 1024
  const H = 512
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Base de los "hexágonos" (blanco cálido, no puro para que no queme con las luces)
  ctx.fillStyle = '#F3F1EA'
  ctx.fillRect(0, 0, W, H)

  // Los 12 vértices de un icosaedro regular = los 12 centros de pentágono de
  // su dual (el balón clásico de fútbol / truncated icosahedron).
  const PHI = (1 + Math.sqrt(5)) / 2
  const raw = [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
  ]
  const centers = raw.map(([x, y, z]) => {
    const l = Math.hypot(x, y, z)
    return [x / l, y / l, z / l]
  })

  function toUV([x, y, z]) {
    const u = 0.5 + Math.atan2(z, x) / (2 * Math.PI)
    const v = 0.5 - Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI
    return [u * W, v * H]
  }

  function drawPentagon(cx, cy, r, rot) {
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const a = rot + (i / 5) * Math.PI * 2 - Math.PI / 2
      const px = cx + Math.cos(a) * r
      const py = cy + Math.sin(a) * r
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  }

  ctx.fillStyle = '#141815'
  const radius = W * 0.055
  for (const c of centers) {
    const [u, v] = toUV(c)
    // Dibuja copias desplazadas para que el patrón no se corte en la costura u=0/1
    for (const dx of [-W, 0, W]) drawPentagon(u + dx, v, radius, c[0] + c[1])
  }

  // Sombreado sutil de "costuras" para dar volumen extra a la textura plana
  const vign = ctx.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, H * 0.75)
  vign.addColorStop(0, 'rgba(0,0,0,0)')
  vign.addColorStop(1, 'rgba(0,0,0,0.18)')
  ctx.fillStyle = vign
  ctx.fillRect(0, 0, W, H)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function initBall(canvas) {
  const container = canvas.parentElement
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
  camera.position.set(0, 0, 4.4)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

  // Radio 1.05: a z=4.4 con fov=32° el frustum solo deja ~1.26 de semi-altura
  // visible en el plano del balón — con 1.3 se salía del encuadre (se veía
  // cortado arriba/abajo). 1.05 deja margen real para el tilt del mouse.
  const geometry = new THREE.SphereGeometry(1.05, 64, 64)
  const material = new THREE.MeshStandardMaterial({
    map: buildBallTexture(),
    roughness: 0.55,
    metalness: 0.06,
  })
  const ball = new THREE.Mesh(geometry, material)

  const rig = new THREE.Group()
  rig.add(ball)
  scene.add(rig)

  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const key = new THREE.DirectionalLight(0xffffff, 1.15)
  key.position.set(3, 4, 5)
  scene.add(key)
  const rimGreen = new THREE.PointLight(GREEN, 2.2, 14)
  rimGreen.position.set(-3.2, -1, -2)
  scene.add(rimGreen)
  const rimRed = new THREE.PointLight(RED, 1.4, 14)
  rimRed.position.set(2.4, -2.2, -2.6)
  scene.add(rimRed)

  let rafId = 0
  let lastW = 0
  let lastH = 0
  function resize() {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h || (w === lastW && h === lastH)) return
    lastW = w
    lastH = h
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // setSize borra el canvas: si el loop está detenido (fuera de pantalla o
    // movimiento reducido), redibujar un cuadro para que no quede vacío.
    if (!rafId) renderer.render(scene, camera)
  }
  resize()
  // Sigue el tamaño real del contenedor, no solo el de la ventana.
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(container)
  else window.addEventListener('resize', resize)

  let targetTiltX = 0
  let targetTiltZ = 0
  window.addEventListener('pointermove', (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1
    const ny = (e.clientY / window.innerHeight) * 2 - 1
    targetTiltZ = nx * 0.18
    targetTiltX = ny * 0.12
    // Con movimiento reducido el loop está parado: se reanuda solo para
    // seguir el mouse y se vuelve a parar cuando la inclinación se asienta.
    if (reduceMotion) updateLoop()
  })

  // El render loop solo corre con la pestaña visible y el balón en pantalla:
  // al bajar a la demo o al FAQ (o cambiar de pestaña) se detiene del todo en
  // vez de seguir dibujando WebGL a 60 fps sin que nadie lo vea.
  // Con prefers-reduced-motion el balón no gira y el loop solo corre
  // mientras la inclinación del mouse se asienta: un cuadro fijo el resto
  // del tiempo, en vez de redibujar la misma escena 60 veces por segundo.
  let tabVisible = document.visibilityState !== 'hidden'
  let onScreen = true

  function animate() {
    rafId = 0
    if (!reduceMotion) ball.rotation.y += 0.0022
    const dx = targetTiltX - rig.rotation.x
    const dz = targetTiltZ - rig.rotation.z
    rig.rotation.x += dx * 0.05
    rig.rotation.z += dz * 0.05
    renderer.render(scene, camera)
    const settling = Math.abs(dx) > 1e-4 || Math.abs(dz) > 1e-4
    if (tabVisible && onScreen && (!reduceMotion || settling)) {
      rafId = requestAnimationFrame(animate)
    }
  }

  function updateLoop() {
    const shouldRun = tabVisible && onScreen
    if (shouldRun && !rafId) rafId = requestAnimationFrame(animate)
    else if (!shouldRun && rafId) { cancelAnimationFrame(rafId); rafId = 0 }
  }

  document.addEventListener('visibilitychange', () => {
    tabVisible = document.visibilityState !== 'hidden'
    updateLoop()
  })

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting
      updateLoop()
    }).observe(container)
  }

  // Primer cuadro siempre, aunque la página abra con el balón fuera de pantalla.
  renderer.render(scene, camera)
  updateLoop()

  requestAnimationFrame(() => container.classList.add('ball-ready'))
}

const canvas = document.getElementById('ballCanvas')
const showFallback = () => canvas?.parentElement?.classList.add('ball-fallback')

if (canvas && window.WebGLRenderingContext) {
  // Si la CDN tarda, el balón CSS aparece mientras tanto; si luego carga, se reemplaza.
  const slow = setTimeout(showFallback, 6000)
  loadThree()
    .then((mod) => {
      THREE = mod
      initBall(canvas)
      clearTimeout(slow)
      canvas.parentElement.classList.remove('ball-fallback')
    })
    .catch(() => { clearTimeout(slow); showFallback() })
} else {
  showFallback()
}
