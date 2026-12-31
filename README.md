# Ruleta de Año Nuevo — Multijugador Local (TV + 11 Celulares por QR)

Juego party multijugador en tiempo real diseñado para correr en una **Mac conectada a una TV** dentro de la misma red Wi-Fi local (100% sin internet), usando los **11 celulares como mandos** escaneando un código QR.

## Cómo ejecutar en macOS (en 2 pasos)

```bash
npm install
npm start
```

- Abrí **`http://localhost:3000`** en la Mac conectada a la TV.
- Escaneen con los celulares el **código QR** que aparece en pantalla (apunta automáticamente a `http://<IP-LOCAL>:3000/mando`, detectando la interfaz Wi-Fi `en0` de macOS y evitando el puerto `5000` de AirPlay).
- Si tenés una VPN activa o querés cambiar la IP, tocá **“Editar IP manualmente”** en la TV para regenerar el QR al instante.

### Modo desarrollo (opcional)
En una terminal levantá el servidor local (`npm run server`) y en otra el dev server con proxy WebSocket (`npm run dev`).

## Características

- **Un solo puerto (`3000`) en `0.0.0.0`:** Express sirve el build de React (`dist/`) y maneja Socket.io + `/api/network-info` en el mismo origen, evitando errores de CORS en la red local.
- **Respaldo automático local (`estado-partida.json`):** guarda jugadores, íconos, equipos, puntajes, turnos y preguntas/palabras ya usadas para no perder la partida si se recarga la TV.
- **11 participantes fijos con íconos únicos sincronizados:** `Carli, Silvina, Fran, Nico, Fabi, Ampi, Maxi, Cande, Elvi, Meli, Mati`, con 40 emojis festivos aleatorios sin repetición, botón **🎲** en cada celular y **“Re-sortear todos los íconos”** en la TV.
- **Dos vistas dedicadas:**
  - `/` (**TV / Host**): estética festiva, sonidos Web Audio API, confeti, botón **“Mostrar QR”** en cualquier momento y controles de respaldo si a alguien se le apaga el celular.
  - `/mando` (**Celular**): mobile-first (`touch-action: manipulation`), reconexión automática por `localStorage`, barra superior fija con ícono, nombre, equipo y puntaje.
- **Ruleta (5 porciones de 72°) y 5 juegos sincronizados en vivo:**
  1. **100 Argentinos Dicen** ([`src/data/cienArgentinos.json`](src/data/cienArgentinos.json)): elección de 4 preguntas desde el celu, **Cara a Cara** con pulsador rojo **“¡YO SÉ!”** al milisegundo y mando secreto del conductor.
  2. **Ahorcado** ([`src/data/ahorcado.json`](src/data/ahorcado.json)): elección de 3 palabras o **palabra personalizada secreta** en el celu + teclado A–Z con **Ñ** sincronizado en todos los celulares.
  3. **Pictionary** ([`src/data/pictionary.json`](src/data/pictionary.json)): elección secreta (10/20/30 pts), pizarra táctil en el celular con coordenadas normalizadas (`0..1`) dibujando en vivo en la TV y **reacciones flotantes** desde los demás celulares.
  4. **Dígalo con Mímica** ([`src/data/mimica.json`](src/data/mimica.json)): tarjeta secreta visible solo en el celular del actor, categoría y reloj en la TV, modo 1 tarjeta o Modo ráfaga.
  5. **El Impostor** ([`src/data/impostor.json`](src/data/impostor.json) — 96 palabras argentinas en 6 categorías): 1 o 2 impostores, pista de categoría opcional, tarjeta secreta *mantener presionado* en cada celular, orden aleatorio de pistas, cronómetro de debate, votación secreta, revelación dramática con **Última bala** y puntajes integrados a equipos o individual.
- **Podio y Revancha sin desconectar celulares:** reinicia puntajes y mazos manteniendo a los 11 celulares vinculados con sus mismos íconos.
