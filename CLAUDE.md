# Batallas del Imperio Agéntico

RPG 3D low-poly educativo sobre agentes de IA. Mundo abierto en tercera persona (chase cam):
el jugador elige un avatar, camina por el mapa y enfrenta 10 jefes en **batallas de preguntas**
(3 preguntas por jefe: acierto = golpeas, fallo = te golpean). Vidas arcade: 3 vidas totales,
al agotarse reinicia el juego completo. Cada respuesta muestra una `explicacion` educativa.

El detalle completo (currículo de jefes, formato del banco de preguntas, fases) vive en
`brief-batallas-del-imperio-agentico.md` — leerlo antes de diseñar features nuevas.

## Stack

- **Three.js + Vite + JavaScript vanilla** — base: `SahilK-027/threejs-gamedev-template` (Apache-2.0).
  NO introducir React ni frameworks UI; el template ya resuelve motor, input, cámara, assets y audio.
- Arquitectura del template: singleton `Game.class.js`, entidades en `src/Game/Entities/`,
  escena en `src/Game/World/World.scene.js`, assets declarados en `src/Config/assets.js`,
  modelos GLB en `public/assets/models/`.
- Separar SIEMPRE lógica pura (batalla, daño, vidas, preguntas) del renderizado — la lógica pura
  se testea con Vitest sin tocar Three.js.

## Flujo de trabajo: TDD estricto

- **Red → Green con Vitest.** Para toda lógica pura (cálculo de daño/HP, máquina de estados de
  batalla, sistema de vidas/game over, validación del banco de preguntas, disponibilidad de jefes):
  escribir el test primero, verlo fallar, recién entonces implementar.
- No se considera "hecho" nada sin sus tests pasando. Código de renderizado/Three.js se valida
  con demo visual (`npm run dev`), no requiere test unitario.

## Licencias de assets (innegociable)

- Modelos, texturas y audio: **solo CC0** (Kenney.nl, Kay Lousberg, Quaternius, Poly Haven).
- **NUNCA CC-BY** ni licencias con atribución obligatoria. Los modelos de ejemplo del template
  (Jade/Nix) son CC-BY y deben eliminarse, no reutilizarse.
- Conservar el aviso Apache-2.0 del template en `NOTICE`.

## 🚨 REGLA DE ORO (innegociable)

**NUNCA ejecutar `git push` ni `gh repo create` (ni ningún comando que publique a un remoto)
sin confirmación manual explícita de Charly en ese momento.** Commits locales sí están permitidos.

## Comandos

```sh
npm run dev          # servidor de desarrollo (http://localhost:5173)
npm run dev:debug    # con stats de rendimiento y GUI de debug
npm run dev:env      # playground aislado (muestra el Knight ciclando animaciones)
npm run build        # build de producción (dist/)
npm test             # correr tests una vez (npm run test:watch = modo watch)
```

## Estado del proyecto (actualizado: cierre de Fase 2, jul 2026)

**✅ Fase 2 COMPLETA — selección de personaje + jefes en el mundo:**

- **Selección de avatar**: overlay al iniciar con 4 cards (Caballero, Bárbaro,
  Maga, Pícara — pack KayKit Adventurers CC0, miniaturas del propio pack);
  el click desbloquea el AudioContext y el Player carga el modelo elegido.
- **10 jefes esqueleto** (pack KayKit Skeletons CC0 verificado, 95 animaciones
  por nombre — incluye ataques/Hit/Death_C_Skeletons/Awaken para Fase 3) en
  `src/content/bosses.json`, colocados por `bossPlacement.js`: anillos por
  nivel calibrados contra la niebla (r=10 nítidos / 25 siluetas / 40 emergen)
  y escala visual `SCALE_BY_LEVEL = {0: 1.0, 1: 1.35, 2: 1.8}`.
- **Trigger de encuentro**: `EncounterSensor` con histéresis (2.5/4, distancias
  normalizadas por escala del jefe) emite `'enter'`/`'exit'`; World dispara
  `game.events.trigger('encounter', boss)` y `trigger('encounterEnd')` → hoy
  un aviso de proximidad que aparece/desaparece solo. **Fase 3 se suscribe a
  esos dos eventos.** OJO: el EventEmitter del template pasa los argumentos
  SIN envolver en array — `trigger('encounter', boss)`, nunca `[boss]`.
- BossNPC: SkeletonUtils.clone, materiales clonados + tint por jefe, Idle
  desfasada, etiqueta flotante con altura dinámica (Box3) compensada por escala.
- **75 tests Vitest** (movimiento, colocación, proximidad, validación de
  contenido). Commits de la fase: `7382b9d` avatares CC0 · `2bd5a73` placement ·
  `16bbff5` proximidad · `63683b2` contenido · `f76e8c6` jefes en mundo ·
  `f40fca5` fix etiquetas · `0b8eeda` jefes esqueleto · `ec487ed` escala por
  nivel · `8ca6634` selección avatar · `5c9aac8` trigger encuentro.

**⏭️ Siguiente: Fase 3 — sistema de batalla (TDD).** Máquina de estados de
combate (turno jugador / turno jefe / victoria / derrota), UI de vidas y HP,
lógica de golpes, carga del banco de preguntas desde JSON. Tests de
daño/vidas/estados PRIMERO (red→green). El BattleSystem se suscribe al evento
`'encounter'` de `game.events` (hoy lo consume el banner en World.scene.js).
Los modelos esqueleto ya traen las animaciones de combate. Demo: batalla
completa contra 1 jefe. Ver formato del banco de preguntas en el brief §4.

---

### Historial: Fase 1 (cerrada)

**✅ Fase 1 COMPLETA — setup + motor base.** Aprobada por Charly con demo visual:

- Template limpio de CC-BY (players Jade/Nix, Stage, texturas, música, overlay
  de créditos en index.html) + `NOTICE` Apache-2.0.
- Personaje **Knight** (KayKit Adventurers, CC0, 76 animaciones por nombre) en
  `public/assets/models/knight.glb` con su `LICENSE.md`.
- Camina (WASD/flechas), corre con **Shift** (`SPEEDS` en `Player.class.js`),
  rota hacia donde se mueve, crossfades idle↔walk↔run suaves.
- Lógica de movimiento pura en `src/Game/Logic/movement.js` — **31 tests
  Vitest** (TDD estricto red→green).
- Chase cam en tercera persona (orbit + zoom del mouse conservados, resize
  relativo al player).
- Ajustes con causa raíz investigada: correr usa `Running_B` (Running_A es el
  único clip que anima el hueso root y botaba) y **niebla lineal**
  `Fog(0x000000, 15, 60)` — cero fog dentro del rango de zoom (max 10), el
  personaje nunca se oscurece; el horizonte sigue fundiéndose a negro.

Commits locales de la fase (base `20f3c4f` "Punto inicial"; rama `master`, sin remoto):
`2ba17ab` Vitest · `7dc3090` Start Fresh · `e838a42` NOTICE · `3f92c46` overlay
CC-BY · `64b9738` CLAUDE.md · `7910439` Knight CC0 · `2ec63c7` lógica movimiento
TDD · `8957d25` entidad Player · `a5eac3a` chase cam · `b2dbdbc` sprint Shift ·
`08b96ac` fix Running_B · `a2dfa33` fix fog lineal.

