# Ruleta de Año Nuevo — Modo Fiesta

Aplicación web party 100% del lado del cliente (sin backend ni internet requerido) pensada para jugar en grupo de **11 personas** en Año Nuevo, optimizada para verse en una notebook conectada a la TV o en una tablet compartida.

## Características principales

- **Configuración para 11 personas (ajustable):**
  - **Por equipos (recomendado):** reparto automático aleatorio o manual en **2 equipos (6 vs 5)** o **3 equipos (4, 4 y 3)**, nombres/colores personalizables y **rotación pareja de integrantes** para que todos pasen por igual.
  - **Todos contra todos:** marcador individual para los 11 jugadores.
- **Ruleta interactiva con física real:** desaceleración realista en SVG, clics sintéticos sincronizados por cada porción y opción discreta de elegir juego manualmente.
- **4 juegos completos con bancos de datos argentinos sin repetición:**
  1. **100 Argentinos Dicen** ([`src/data/cienArgentinos.ts`](src/data/cienArgentinos.ts) — 28 rondas): tarjetas con flip 3D, pozo de la ronda, 3 strikes con X gigantes, fase de robo de puntos y modo conductor con buscador por palabra clave.
  2. **Ahorcado** ([`src/data/ahorcado.ts`](src/data/ahorcado.ts) — 60 palabras y frases): teclado A–Z con Ñ + teclado físico, dibujo progresivo en SVG y modo palabra secreta personalizada.
  3. **Pictionary** ([`src/data/pictionary.ts`](src/data/pictionary.ts) — 72 consignas): pizarra digital HTML5 Canvas (mouse y táctil), 8 colores, 3 grosores, goma, deshacer, limpiar todo, botón *mantener presionado para ver* y temporizador con alerta sonora.
  4. **Dígalo con Mímica** ([`src/data/mimica.ts`](src/data/mimica.ts) — 70 tarjetas): botón *mantener presionado para ver*, reloj de 60s o 90s, modo 1 tarjeta o Modo Ráfaga con pases limitados opcionales.
- **Audio sintético (Web Audio API)** con botón de silencio visible, **confeti animado** en Canvas, persistencia automática en `localStorage` y **Podio de Año Nuevo** al finalizar el torneo.

## Cómo ejecutar localmente

```bash
npm install
npm run dev
```

Para generar la versión de producción:

```bash
npm run build
```

## Estructura de bancos de datos (fácil de editar)

Todos los contenidos están separados en `src/data/`:
- `src/data/cienArgentinos.ts`
- `src/data/ahorcado.ts`
- `src/data/pictionary.ts`
- `src/data/mimica.ts`
