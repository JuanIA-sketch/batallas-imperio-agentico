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

## Estado del proyecto (actualizado: Fase 3 CERRADA, 9-jul-2026)

**✅ Fase 3 COMPLETA — sistema de batalla (bucle jugable completo):**

- **Mecánica**: pulsar **E** sobre el aviso de proximidad inicia la batalla.
  3 preguntas fijas por jefe (fácil→media→aplicación): acierto = jefe −1 HP,
  fallo = jugador −1 vida. Solo cae con los 3 aciertos; con un fallo sobrevive
  (retreat, reintentable con **HP completo** — batallas autocontenidas, sin
  memoria de daño). Cada respuesta muestra su `explicacion`.
- **Vidas y respawn** (decisión de Charly): 3 vidas arcade globales; al
  agotarse NO se recarga la página — pantalla "Has caído" → respawn en el
  spawn con vidas restauradas y **los jefes derrotados siguen derrotados**.
  Persistencia en sessionStorage (`sessionState.js`: avatar + derrotados,
  sobrevive a F5). Los 10 derrotados → "Maestro del Imperio Agéntico".
- **Lógica pura TDD**: `battleMachine.js` (reducer intro→question⇄resolving→
  victory/retreat/defeat, con invariante de las 8 combinaciones de respuestas)
  y `gameProgress.js` (vidas, derrotados, respawn, game over/complete).
- **Contenido**: `question-bank.json` con las 30 preguntas (10×3) +
  `validateQuestionBank` cruzada contra bosses.json (cobertura, orden de
  niveles, correcta en rango, explicaciones). Fase 4 revisa calidad/curva.
- **Animaciones de combate**: `animator.js` (one-shots por nombre + fallback,
  onFinish por evento `finished`); Player/BossNPC ganan `playBattleClip`,
  `faceTowards`; jefe muere con `Death_C_Skeletons` y queda en el suelo.
  `game.battleActive` congela movimiento/encuentros SIN pausar el render.
- **Orquestación**: `Battle/BattleSystem.class.js` conecta máquina pura + UI
  (`BattleUI`, `Hud` con vidas persistentes y pantalla final) + progreso.
  Jefes derrotados no se instancian al cargar ni disparan encuentros.
- **123 tests Vitest**. Commits: `3b1daf0` gameProgress · `62c28f1`
  battleMachine · `eaa7fa1` respawn · `8ca6723` banco preguntas · `e1d35f2`
  animaciones combate · `42452fa` battle UI/HUD · `286dde8` BattleSystem.

**✅ Remate de Fase 3 — los 4 ajustes pedidos por Charly (sesión 9-jul-2026),
todos HECHOS. Fase 3 CERRADA con 205 tests verdes:**

1. ✅ Barajar opciones de respuesta por batalla (`7ab2f05`):
   `Logic/shuffle.js` (Fisher-Yates puro, TDD 8 tests), cableado en
   `BattleSystem.questionsFor`. battleMachine intacta.
2. ✅ Golpes épicos + fatality (`e577dfc`): `Camera.shake()` y
   `punchZoom()` (offset revertido por frame, sin drift de OrbitControls);
   `Time.timeScale` para slow-motion. Acierto = zoom+sacudida (fuerte si HP
   del jefe llega a 0); fallo = sacudida violenta; victoria = cámara sigue la
   caída del jefe en slow-mo ~0.9s y vuelve al jugador.
3. ✅ Resumen de aprendizaje (`8869ccc`): `UI/SummaryUI.class.js`,
   tecla **M** fuera de batalla (hint en HUD) y botón secundario en la
   pantalla "Maestro del Imperio". Lee `progress.defeated` al abrirse.
4. ✅ **Modo Batalla Libre** — duelo arcade contra cualquier jefe,
   TOTALMENTE aislado del progreso educativo. Historia: v1 QTE de
   tecla/ventana (`6fbff6a`+`6e037cc`) → Charly lo descartó por falta de
   agencia → **v2 movimiento + esquiva + contraataque** (`9d6a306`
   reducer · `500d17e` cableado), diseño vigente:
   - `Logic/freeBattle.js`: reducer puro TDD (28 tests, reescritos —
     no parchados — sobre la v1). Ataque libre con **Espacio** en rango
     (`ATTACK_RANGE = 2.5`, cooldown `ATTACK_COOLDOWN_MS = 450`);
     ciclo del jefe recover (aleatorio 900–1800 ms) → telegraph: círculo
     de peligro en el suelo (`DANGER_RADIUS = 2.5`; todo escala por el
     scaleFactor del jefe en el orquestador) → tras
     `TELEGRAPH_DELAY_MS = 650` se resuelve
     **por posición**: dentro = golpe, fuera = esquiva que abre al jefe
     `OPENING_MS = 600` para castigo con daño x2 (`OPENING_DAMAGE`).
     Todas las constantes ajustables para playtest. Tiempo y posición
     entran como DATOS (nowMs/distance/inDanger): el reducer no lee
     reloj ni escena. HP arcade **escala por nivel** (tabla propia
     `ARCADE_HP_BY_LEVEL = {0:3, 1:5, 2:7}`, independiente del hp
     educativo y de SCALE_BY_LEVEL); el jugador aguanta 3 golpes
     arcade, JAMÁS las vidas globales.
   - **Ajustes de playtest (sesión 2, 9-jul-2026)**: (a) `a3d19e7`
     **persecución activa** — el jefe camina hacia el jugador durante
     recover (`chaseStep` puro: `BOSS_CHASE_SPEED = 3.2`, entre andar
     2.5 y correr 5 del jugador; frena en `CHASE_STOP_RANGE = 1.5`) y
     el telegraph ya no es solo por timer: el timer arma
     `readyToStrike` y update() lo enciende cuando la presa está a
     `TELEGRAPH_RANGE = 2.0` (< DANGER_RADIUS: arrancas dentro del
     círculo). `BossNPC.setMoving` alterna Idle/`Walking_D_Skeletons`;
     el círculo viaja con el jefe y al terminar VUELVE a su puesto
     (coherencia con bossPlacement/sensor). (b) `4ef10ec` **knockback**
     — `pushBack` puro (`KNOCKBACK_DISTANCE = 0.5`·escala) + flinch
     Hit_A + shake/punchZoom: pegar → retrocede → la persecución lo
     trae de vuelta. (c) Playtest headless en
     `tests/freeBattleLifecycle.test.js` (9 tests: frames simulados con
     timers falsos + UI inyectable — persecución, encendido a rango,
     feedback, retorno al puesto, y flags liberados en victoria Y
     derrota).
   - **Ajustes de playtest (sesión 3, 9-jul-2026)**: (a)
     `TELEGRAPH_DELAY_MS` 1000 → **650** — con 1000 se escapaba andando
     del círculo sin castigo posible una vez atrapado. (b) **REVERSIÓN
     de diseño consciente** (no un descuido — reemplaza la decisión
     "pegar exige exponerse" de la sesión 2): `ATTACK_RANGE` 2.5 →
     **3.5**, ahora MAYOR que `DANGER_RADIUS` (2.5), para habilitar
     hit-and-run — golpear desde el borde y retroceder; el riesgo lo
     repone la persecución activa + el telegraph más corto.
   - **v3 — AGRO MÚLTIPLE (sesión 3, mini-plan aprobado por Charly;
     `d9ec2ec` reducer · `3d19952` orquestador · `c8a44ef` UI)**: varios
     jefes pueden cazarte a la vez, sin tope — el caos es la mecánica.
     - Reducer partido en **SESIÓN** (aguante del jugador + cooldown del
       único brazo: `createFreeSession`/`sessionTakeHit`/`registerAttack`,
       no-op por identidad) y **DUELOS** independientes por jefe
       (`createDuel` + ciclo `duelStartTelegraph`/`duelResolveTelegraph`/
       `duelCloseOpening`/`duelReceiveAttack`, KO individual en
       `bossPhase 'down'`).
     - **Agro automático** por proximidad (`AGGRO_RANGE = 3.5`, sin F
       extra) mientras la sesión está activa; **leash individual**
       (`LEASH_RANGE = 9.0`): alejarte de ESE jefe lo libera (vuelve a
       su puesto, HP descartado — autocontenido). KO arcade de uno
       (Death → Awaken → puesto) no interrumpe a los demás; la sesión
       acaba al vaciarse (cleared) o al caer tú (los 3 golpes pueden
       venir de cualquier combinación).
     - **Prioridad de objetivo (regla de Charly)**: `pickAttackTarget`
       — un duelo en 'opening' dentro de `ATTACK_RANGE` gana SIEMPRE
       sobre la distancia (entre varios abiertos, el más cercano de
       ellos); sin aperturas, el más cercano en rango.
     - Orquestador con `Map` de duelos (círculo, timers y persecución
       por jefe); UI de **lista apilada** (fila por jefe: nombre +
       corazones, roja telegrafiando / verde abierto). Playtest
       headless con 3 jefes stub en `freeBattleLifecycle.test.js`
       (agro, persecución múltiple, KO parcial, leash, prioridad
       opening, playerDown/cleared, re-inicio).
     - Rendimiento (dato honesto): el "sin tope" real son los 10 jefes
       del juego; su coste por frame (chaseStep + círculo + mixers que
       ya corrían) es trivial — sin límite técnico práctico.
     - **Correcciones de playtest v3 (sesión 4, 9-jul-2026)**: (a)
       `93d344b` panel COMPACTO en la esquina superior derecha (240px
       bajo el botón de ajustes, una línea por jefe) — el central
       inferior tapaba al personaje. (b) `f06138e` **calma post-KO**
       (`POST_KO_COOLDOWN_MS = 3000` + `canReaggro` puro, TDD): el
       recién tumbado se re-enganchaba al instante al levantarse porque
       el jugador seguía al lado; ahora no es elegible para agro hasta
       expirar la calma (F directo sí funciona: es deliberado). (c)
       `3a8ab38` ritmo agresivo: `BOSS_RECOVERY` 900–1800 → **500–1000
       ms** — el cuello del ritmo era la recuperación, no el telegraph.
       El agro automático por proximidad quedó CONFIRMADO en playtest.
     - **Pantalla de derrota (`710be11` + `2c69911`)**: el playerDown
       cerraba la sesión en silencio. La pantalla final del modo
       educativo se extrajo a `UI/EndScreenUI.class.js` (sin imports;
       Hud la delega con su API intacta y World crea UNA instancia
       compartida, INYECTADA en FreeBattleSystem — importar Hud
       arrastraría gameProgress). Al caer: knockdown clavado → pantalla
       "💫 Te han tumbado" con botón "Levantarte y seguir" que espera
       (sin cierre mudo), levanta al jugador donde cayó, libera los
       duelos y restaura control y aguante (3) para la siguiente.
   - **PENDIENTE (iteración futura)**: un solo patrón de ataque
     (círculo centrado en el jefe). Conos, embestidas y patrones
     múltiples quedan documentados como siguiente paso del modo.
   - `Battle/FreeBattleSystem.class.js` + `UI/FreeBattleUI.class.js`:
     orquestador paralelo a BattleSystem; timers y círculo
     (CircleGeometry roja 0.35, verde en apertura) aquí, semántica en
     el reducer. Reutiliza solo animator (vía playBattleClip) y
     shake/punchZoom. Recibe `game` INYECTADO desde World (no importa
     Game.class, que carga sessionState). `game.freeBattleActive`:
     congela encuentros pero Player conserva WASD para esquivar (los
     one-shots de combate terminan solos quieto y el movimiento los
     cancela). El jefe encara al jugador móvil cada frame, y al "caer"
     se levanta con `Skeletons_Awaken_Standing` (fallback `_Floor`,
     verificados en los 4 GLB); nunca defeatBoss/saveDefeated/loseLife.
   - Prompt dual en el aviso de proximidad: **[E] Aprender / [F]
     Batalla libre** (decisión pura en `Logic/encounterInput.js`).
   - `tests/freeModeIsolation.test.js` (12 tests de ARQUITECTURA):
     los ficheros del modo libre no importan gameProgress/battleMachine/
     sessionState ni directo NI en sus imports de primer nivel (refuerzo
     pedido por Charly), y sentido inverso. Sobrevivió a la reescritura
     v1→v2 sin tocar una línea. Ficheros nuevos del modo se registran
     en `FREE_MODE_FILES`. Limitación conocida: la vigilancia
     transitiva llega a primer nivel, no es recursiva completa.
   - Lógica pura verificada con la suite; la demo visual (`npm run
     dev` → acercarse a un jefe → F → esquivar el círculo y pegar con
     Espacio) queda pendiente del ojo de Charly, como todo el render.

**🐛 Fix post-cierre (`6bb5ff3`)**: el cableado dual E/F (`6e037cc`) mató
el banner de encuentro — `challenge()` corría cada frame y llamaba a
`encounterBanner.hide()` con solo tener un jefe en rango, antes de mirar
los flancos de tecla; el show() del evento se deshacía al frame
siguiente. La decisión de teclas vive ahora en `Logic/encounterInput.js`
(`challengeAction` pura, TDD 6 tests con el caso de regresión: sin
flanco → null → NO tocar el banner) y World solo actúa cuando hay acción.

**🐛 Fix banner №2 (`a68b6cf`)**: tras una Batalla Libre el banner no
reaparecía. NO eran los flags (el test de ciclo de vida demuestra que
battleActive/freeBattleActive se liberan en victoria y derrota): durante
la batalla el sensor de encuentros está suspendido y nunca emite 'exit';
al terminar, si el jugador sigue a < rearmRadius (4×escala) el
`currentBossId` sigue armado y no existe transición 'enter' posible.
Afectaba también al retreat educativo. Fix: `EncounterSensor.rearm()`
(TDD 3 tests) + World lo invoca en el flanco de bajada de battleActive.

**⏭️ Después: Fase 4 — contenido completo.** Revisión pedagógica de las 30
preguntas (curva fácil→media→aplicación validada con ojos humanos, no solo
con el validador), explicaciones afinadas, y jugar los 10 jefes de punta a
punta. Demo: recorrer y derrotar varios jefes seguidos. Luego Fase 5: pulido
(audio CC0, pantallas, NOTICE final) y publicación (deploy Vercel + repo,
**push manual solo con confirmación de Charly**).

---

### Historial: Fase 2 (cerrada)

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
  `game.events.trigger('encounter', boss)` y `trigger('encounterEnd')` →
  aviso de proximidad que aparece/desaparece solo (en F3 pasó a ser el prompt
  "Pulsa E para desafiar"). OJO: el EventEmitter del template pasa los
  argumentos SIN envolver en array — `trigger('encounter', boss)`, nunca `[boss]`.
- BossNPC: SkeletonUtils.clone, materiales clonados + tint por jefe, Idle
  desfasada, etiqueta flotante con altura dinámica (Box3) compensada por escala.
- **75 tests Vitest** (movimiento, colocación, proximidad, validación de
  contenido). Commits de la fase: `7382b9d` avatares CC0 · `2bd5a73` placement ·
  `16bbff5` proximidad · `63683b2` contenido · `f76e8c6` jefes en mundo ·
  `f40fca5` fix etiquetas · `0b8eeda` jefes esqueleto · `ec487ed` escala por
  nivel · `8ca6634` selección avatar · `5c9aac8` trigger encuentro.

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

