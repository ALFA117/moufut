<div align="center">

<img src="landing/favicon.svg" alt="Logo de MouFut: estrella verde dentro de un círculo" width="96" />

# MouFut

### El compañero de partido que funciona sin servidor central.

*El partido pasa, no la conexión.*

[![Página del proyecto](https://img.shields.io/badge/Página-moufut.vercel.app-00B368?style=for-the-badge&logo=vercel&logoColor=white)](https://moufut.vercel.app)
[![Release v1.0](https://img.shields.io/badge/Release-v1.0-1f2937?style=for-the-badge&logo=github&logoColor=white)](https://github.com/ALFA117/moufut/releases/tag/v1.0)
[![Tether Developers Cup](https://img.shields.io/badge/Tether_Developers_Cup-2026-009393?style=for-the-badge)](#-hackathon)
[![Licencia Apache 2.0](https://img.shields.io/badge/Licencia-Apache_2.0-555?style=for-the-badge)](LICENSE)

![Pears](https://img.shields.io/badge/Pears-Holepunch-111111)
![Hyperswarm](https://img.shields.io/badge/Hyperswarm-P2P-00B368)
![QVAC](https://img.shields.io/badge/QVAC_SDK-IA_on--device-009393)
![WDK](https://img.shields.io/badge/Tether_WDK-cartera-009393)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Ethers](https://img.shields.io/badge/ethers.js-2535a0)

<br/>

<img src="docs/img/hero.jpg" alt="La página de MouFut en una laptop y en un celular: el compañero de partido que funciona sin servidor central" width="100%" />

**[Página del proyecto](https://moufut.vercel.app)** · **[Cómo funciona](#-cómo-funciona)** · **[Instalarlo](#-correrlo-en-tu-compu)** · **[Guía paso a paso](docs/INSTALACION.md)**

</div>

> [!NOTE]
> **MouFut es una app de escritorio P2P (Pear), no un sitio web.** [moufut.vercel.app](https://moufut.vercel.app) es solo la página de presentación; las capturas de esta página son de ahí, y la demo que muestra es una simulación con datos de ejemplo. Para usar la app real sigue [Correrlo en tu compu](#-correrlo-en-tu-compu).

---

## 🎯 El problema

En un estadio lleno o un bar a reventar durante el Mundial, la red celular se satura y casi todas las apps de fútbol dejan de funcionar porque **dependen de un backend que se vuelve inalcanzable**.

## 💡 La solución

MouFut no tiene ese punto único de falla:

- **Sin servidor central.** La hinchada de alrededor se conecta por una **malla peer-to-peer** (Pears / Hyperswarm). Por defecto el descubrimiento usa la DHT pública de Hyperswarm, que sí necesita algo de conexión; para un estadio sin señal hay un **modo LAN 100 % sin internet**: un dispositivo levanta su propio nodo bootstrap en la red local y los demás lo encuentran por mDNS.
- **IA privada.** El comentarista táctico (MouBot) y la traducción de texto corren **en tu propio equipo** con QVAC, o en el de un peer de la sala que se ofrezca como worker. Nunca en una nube.
- **Quiniela entre amigos.** Apuestas firmadas con Ed25519 y marcador final por consenso entre peers, con cartera autocustodial WDK.

Así se ve una sala en la simulación de la página (mensajes de ejemplo):

```
 Peer:   ¿Vieron esa jugada?
 Tú:     ¡Casi gol!
         ⚽ GOL
 Peer:   ¡GOOOOL! Qué jugada
```

<table>
<tr>
<td width="50%"><img src="docs/img/demo.jpg" alt="Sección de demo de la página: chat P2P, MouBot IA y quiniela, simulados en el navegador" /><p align="center"><sub>Chat P2P, MouBot IA y quiniela (simulación en la página).</sub></p></td>
<td width="50%"><img src="docs/img/capas.jpg" alt="Las tres capas: Pears para P2P, QVAC para IA y WDK para el dinero" /><p align="center"><sub>Tres capas, todas en el dispositivo.</sub></p></td>
</tr>
<tr>
<td width="50%"><img src="docs/img/porque.jpg" alt="Por qué MouFut: sin servidor central, privado por diseño y dinero entre amigos" /><p align="center"><sub>Lo importante sobrevive sin un servidor.</sub></p></td>
<td width="50%"><img src="docs/img/correr.jpg" alt="Sección para empezar de la página: descargar el ZIP o clonar el repo y correrlo con Pear" /><p align="center"><sub>Descárgalo o clónalo y córrelo con Pear.</sub></p></td>
</tr>
</table>

## 🧱 Las tres capas

| Capa | Stack de Tether | Qué hace |
|------|-----------------|----------|
| **P2P** | Pears (Holepunch) | Descubrimiento de peers, chat de hinchada, reacciones a las jugadas, tablón de predicciones. Sin servidor. |
| **IA** | QVAC SDK | Comentarista/analista táctico y traducción de texto, todo **on-device**. La traducción de voz (`src/ai/translator.js`, Whisper + NMT) está escrita pero aún no se conecta a la UI. |
| **Dinero** | WDK | Cartera autocustodial (modo demo por defecto) y quiniela con apuestas firmadas. La app calcula a los ganadores; el pago en USDt no se envía automáticamente. |

> **Regla de la pista QVAC:** toda la IA (inferencia y traducción) corre en el
> dispositivo mediante el SDK de QVAC. **Cero APIs de IA en la nube.**

## 🧠 Cómo funciona

```mermaid
flowchart LR
    A["Peer A: app Pear"] <-->|Hyperswarm| B["Peer B: app Pear"]
    A <-->|Hyperswarm| C["Peer C: worker de IA"]
    D["DHT publica o bootstrap LAN por mDNS"] -.->|descubrimiento| A
    D -.-> B
    D -.-> C
    A --> E["QVAC: comentarista y traduccion locales"]
    C --> E
    A --> F["WDK: cartera de sesion"]
    F --> G["Quiniela: apuestas Ed25519 y consenso"]
```

Todo corre en el equipo, sobre el runtime Bare/Pear (Windows, macOS y Linux). No hay backend propio.

<details>
<summary><b>Estructura del repo</b></summary>

```
moufut/
├── app.js                 # entry point legacy (CLI/Bare, no lo usa la UI desktop)
├── package.json
├── qvac.config.json        # plugins nativos de QVAC (completion, whisper, NMT)
├── README.md
├── LICENSE                # Apache 2.0
├── scripts/                # pruebas de P2P/quiniela/IA (ver "Pruebas")
├── src/
│   ├── p2p/               # capa Pears: swarm, chat, board, schema, identity
│   ├── ai/                # capa QVAC: commentator, translator (on-device)
│   ├── wallet/            # capa WDK: wallet, pool (quiniela USDt)
│   └── ui/                # interfaz desktop (index.html + app.js) — esto es lo que abre `pear run --dev .`
└── demo/                  # guion del video de 3 min
```

</details>

## ⚠️ Lo que todavía no hace

- **El pago de la quiniela no se envía solo:** la app calcula a los ganadores, pero la transferencia en USDt todavía no está automatizada.
- **La cartera arranca en modo demo** sobre Sepolia (testnet): dirección real derivada de la semilla, balance y envíos simulados. El modo real es opcional ([Paso 5](docs/INSTALACION.md#paso-5--tu-cartera-de-sesión)).
- **La traducción de voz** (`src/ai/translator.js`, Whisper + NMT) está escrita pero aún no se conecta a la interfaz.
- Falta probar en 2+ dispositivos físicos con la red congestionada o sin internet, y grabar el video final.

## 🚀 Correrlo en tu compu

Necesitas Node.js 18+ y salida UDP sin bloquear (Hyperswarm la usa para la DHT). La primera vez se descargan los modelos de QVAC (~1–2 GB).

```bash
npm install -g pear            # runtime Pear, una sola vez
git clone https://github.com/ALFA117/moufut.git
cd moufut
npm install
npm start                      # = pear run --dev .
```

Para entrar a una sala con tus amigos, arranca con el mismo código de sala: `pear run --dev . #mundial-mx-2026`. Sin internet, un equipo corre `npm run lan-bootstrap` y los demás `pear run --dev . ?bootstrap=auto#mundial-mx-2026`.

La guía completa (cartera de sesión, modo real, modo LAN, segundo peer, quiniela, distribución por `pear://` y solución de problemas) está en **[docs/INSTALACION.md](docs/INSTALACION.md)**.

<details>
<summary><b>Pruebas</b></summary>

No hace falta tener dos dispositivos físicos para validar la capa P2P — `scripts/`
levanta varias instancias locales dentro del mismo proceso:

```bash
node scripts/test-p2p-local.js        # 2 peers, chat P2P
node scripts/test-pool-sync.js        # un peer que se une tarde sincroniza la quiniela
node scripts/test-stress-peers.js 12  # N peers en la misma sala (default 12)
node scripts/test-ai-commentator.js   # comentarista QVAC (requiere runtime Bare/Pear, ver abajo)
```

</details>

## 📋 Estado (por rondas del hackathon)

- [x] **Ronda X** — andamiaje del repo, estructura y stubs comentados.
- [x] **Octavos** — P2P real (Hyperswarm) + comentarista QVAC on-device, verificado con `scripts/test-p2p-local.js`.
- [x] **Cuartos** — reacciones a jugadas, tablón de predicciones, módulo de traducción de voz on-device (escrito, aún sin conectar a la UI), UI desktop completa.
- [x] **Semis** — WDK integrado: quiniela de USDt con firmas Ed25519, consenso por mayoría, sync de estado para peers que se unen tarde.
- [ ] **Final** — demo en vivo sobre un partido real del Mundial. Ya resuelto: mensaje "sin internet" corregido para no contradecir la DHT, cartera en modo demo por defecto, imagen de preview (OG) a 1200×630, placeholder de video en la landing. Falta: probar en 2+ dispositivos físicos, probar con red congestionada/sin internet y grabar el video final (<3 min, ver `demo/guion.md`). El release `v1.0` ya está publicado. Ver `TAREAS.md` para el detalle completo.

## 🔌 Servicios de terceros

- **QVAC SDK** (`@qvac/sdk`) — IA on-device. Sin APIs de IA en la nube.
- **WDK** (`@tetherto/wdk`) — cartera autocustodial y **efímera de sesión**: la frase semilla se genera en memoria al arrancar y nunca se guarda (ni `localStorage`, ni disco); las llaves nunca salen del dispositivo. Por defecto corre en **modo demo** (dirección real, balance/envíos simulados) sobre **Sepolia (testnet)**; el modo real (opt-in, ver Paso 5) opera de verdad contra el contrato de USDt de prueba en Sepolia por defecto — Ethereum mainnet real solo si además se arranca con `TESTNET=false`.
- **Pears / Holepunch** (`hyperswarm`, `hypercore`, `autobase`) — transporte P2P.
- No se usan backends propios ni servicios de IA en la nube.

Documentación oficial:

- Pears (P2P): https://docs.pears.com/
- QVAC (IA local): https://docs.qvac.tether.io/
- WDK (carteras): https://docs.wdk.tether.io/

## 🏆 Hackathon

Construido para la **Tether Developers Cup 2026**, pista **QVAC (IA local)**, apoyada en **Pears (P2P)** y **WDK (carteras)**.

## 📄 Licencia

Apache 2.0, ver [LICENSE](LICENSE).

---

<div align="center">

<img src="landing/favicon.svg" alt="" width="48" />

**El partido pasa, no la conexión.**

MouFut · Tether Developers Cup 2026

</div>
