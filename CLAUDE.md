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

## Estado del proyecto (actualizado: Fase 5 en curso, 9-jul-2026)

# ✅ Fase 3: Sistema de Batalla — COMPLETA

**Cerrada y confirmada con playtest visual de Charly. 205 tests Vitest
verdes.** Dos modos de combate sobre el mismo mundo abierto; el aviso de
proximidad ofrece **[E] Aprender / [F] Batalla libre** (decisión de
teclas pura en `Logic/encounterInput.js`, solo actúa en flanco de subida).

## Modo educativo — batalla por preguntas

- **Mecánica**: 3 preguntas fijas por jefe (fácil→media→aplicación):
  acierto = jefe −1 HP, fallo = jugador −1 vida. Solo cae con los 3
  aciertos; con un fallo sobrevive (retreat, reintentable con HP
  completo — batallas autocontenidas). Cada respuesta muestra su
  `explicacion`. Opciones **barajadas por batalla** (`Logic/shuffle.js`,
  Fisher-Yates puro): memorizar posiciones no sirve.
- **Vidas y respawn** (decisión de Charly): 3 vidas arcade globales; al
  agotarse NO se recarga la página — pantalla "Has caído" → respawn en
  el spawn con vidas restauradas y **los derrotados siguen derrotados**.
  Persistencia en sessionStorage (`sessionState.js`: avatar + derrotados,
  sobrevive a F5). Los 10 derrotados → "Maestro del Imperio Agéntico".
- **Lógica pura TDD**: `battleMachine.js` (reducer intro→question⇄
  resolving→victory/retreat/defeat, invariante de las 8 combinaciones)
  y `gameProgress.js` (vidas, derrotados, respawn, game over/complete).
- **Contenido**: `question-bank.json` (30 preguntas, 10×3) +
  `validateQuestionBank` cruzada contra bosses.json. Fase 4 revisa
  calidad/curva.
- **Presentación**: golpes con `Camera.shake()`/`punchZoom()` y fatality
  en slow-motion (`Time.timeScale`) siguiendo la caída del jefe;
  `animator.js` (one-shots por nombre + fallback); jefe muere con
  `Death_C_Skeletons`. Resumen de aprendizaje con tecla **M**
  (`SummaryUI`) y botón en la pantalla final. `game.battleActive`
  congela movimiento/encuentros SIN pausar el render.
- **Orquestación**: `Battle/BattleSystem.class.js` = máquina pura + UI
  (`BattleUI`, `Hud`) + progreso. Derrotados no se instancian ni
  disparan encuentros.

## Modo Batalla Libre — arcade de acción (arquitectura: sesión + duelos)

Duelo físico opcional contra cualquier jefe, **totalmente aislado del
progreso educativo**. Historia de diseño: v1 QTE de tecla/ventana →
descartado por falta de agencia → v2 movimiento + esquiva + contraataque
→ v3 agro múltiple (estado vigente):

- **Combate**: ataque libre con **Espacio** (`ATTACK_COOLDOWN_MS = 450`,
  `ATTACK_RANGE = 3.5` — REVERSIÓN consciente: mayor que el círculo para
  habilitar hit-and-run). El jefe telegrafía un **círculo rojo en el
  suelo** (`DANGER_RADIUS = 2.5`; todo escala por el scaleFactor del
  jefe) y tras `TELEGRAPH_DELAY_MS = 650` se resuelve **por posición**:
  dentro = golpe, fuera = esquiva que lo deja ABIERTO (`OPENING_MS =
  600`) para castigo x2. HP arcade por nivel (`ARCADE_HP_BY_LEVEL =
  {0:3, 1:5, 2:7}`); el jugador aguanta 3 golpes arcade — JAMÁS las
  vidas globales.
- **Persecución activa**: el jefe camina hacia el jugador durante
  recover (`chaseStep` puro, `BOSS_CHASE_SPEED = 3.2` — entre andar 2.5
  y correr 5; frena en `CHASE_STOP_RANGE = 1.5`) y solo telegrafía con
  la presa a `TELEGRAPH_RANGE = 2.0` (arrancas dentro del círculo).
  Recovery agresivo `BOSS_RECOVERY 500–1000 ms`. Anda con
  `Walking_D_Skeletons` (`BossNPC.setMoving`).
- **Feedback de impacto**: flinch `Hit_A` + **knockback** (`pushBack`
  puro, `KNOCKBACK_DISTANCE = 0.5`·escala) + shake/punchZoom — pegar →
  retrocede → la persecución lo trae de vuelta.
- **Agro múltiple** (sin tope — el caos es la mecánica): reducer partido
  en **SESIÓN** (aguante + cooldown del único brazo:
  `createFreeSession`/`sessionTakeHit`/`registerAttack`) y **DUELOS**
  independientes por jefe (`createDuel` + ciclo `duelStartTelegraph`/
  `duelResolveTelegraph`/`duelCloseOpening`/`duelReceiveAttack`, KO en
  `bossPhase 'down'`). Orquestador con `Map` de duelos: círculo, timers
  y persecución POR JEFE. **Agro automático** por proximidad
  (`AGGRO_RANGE = 3.5`, sin F extra — confirmado en playtest); **leash
  individual** (`LEASH_RANGE = 9.0`: alejarte de ESE jefe lo libera, HP
  descartado); **KO independiente** (Death → `Skeletons_Awaken_Standing`
  → vuelve a su puesto) sin interrumpir a los demás; **calma post-KO**
  (`POST_KO_COOLDOWN_MS = 3000` + `canReaggro` puro): el recién tumbado
  no se re-agroa aunque sigas al lado (F directo sí: es deliberado).
- **Prioridad de objetivo** (regla de Charly): `pickAttackTarget` — un
  duelo en 'opening' dentro de rango gana SIEMPRE sobre la distancia
  (entre varios abiertos, el más cercano de ellos); sin aperturas, el
  más cercano en rango. La ventana de castigo premia la esquiva.
- **UI compacta de perseguidores**: panel de 240px en la esquina
  superior derecha (bajo el botón de ajustes) — aguante arriba, una
  línea por jefe (nombre + corazones; fila roja telegrafiando / verde
  abierto / atenuada en KO) y hint pequeño. Crece hacia abajo sin tapar
  al personaje.
- **Pantalla de derrota compartida**: `UI/EndScreenUI.class.js`
  (extraída de Hud, sin imports; Hud la delega con API intacta y World
  crea UNA instancia inyectada en ambos modos). Al agotar el aguante:
  knockdown clavado → "💫 Te han tumbado" con botón **"Levantarte y
  seguir"** que ESPERA (sin cierre mudo), levanta al jugador donde
  cayó, libera los duelos (jefes a sus puestos) y restaura control y
  aguante (3). Confirmada en playtest.
- **Pureza y flags**: tiempo y posición entran como DATOS al reducer
  (nowMs/distance/inDanger); timers y escena en `FreeBattleSystem`.
  `game.freeBattleActive`: congela encuentros pero Player conserva WASD
  para esquivar (los one-shots terminan solos quieto; moverse los
  cancela). `game` y `endScreen` llegan INYECTADOS desde World (importar
  Game.class o Hud arrastraría sessionState/gameProgress).
- **AISLAMIENTO vigilado por la suite** (`tests/freeModeIsolation.test.js`,
  12 tests de arquitectura): los ficheros del modo libre (registrados en
  `FREE_MODE_FILES`) no importan gameProgress/battleMachine/sessionState
  ni directo NI en sus imports de primer nivel, y sentido inverso.
  Sobrevivió a las reescrituras v1→v2→v3 sin tocar una línea. Nunca se
  llama a defeatBoss/saveDefeated/loseLife, con 1 o con 10 jefes.
  Limitación conocida: la vigilancia transitiva llega a primer nivel.
- **Playtest headless**: `tests/freeBattleLifecycle.test.js` (10 tests,
  3 jefes stub, timers falsos + frames simulados): agro automático,
  persecución múltiple, KO parcial, leash individual, prioridad opening,
  pantalla de derrota que espera botón, cacería limpiada, feedback y
  re-inicio con aguante lleno.

## Fixes de la fase (banner de encuentro)

- `6bb5ff3`: el cableado dual E/F ejecutaba `hide()` del banner cada
  frame antes de mirar los flancos → extraído a `challengeAction` pura
  (sin flanco → null → NO tocar nada).
- `a68b6cf`: tras cualquier batalla el sensor quedaba armado (suspendido
  durante la pelea, nunca emitía 'exit') y el banner no reaparecía si
  seguías a < rearmRadius → `EncounterSensor.rearm()` en el flanco de
  bajada de `battleActive`. Afectaba también al retreat educativo.

## Pendientes explícitos del modo libre (iteración futura)

- Un solo patrón de ataque (círculo centrado en el jefe): conos,
  embestidas y patrones múltiples documentados como siguiente paso.

## Commits principales de la fase

`3b1daf0` gameProgress · `62c28f1` battleMachine · `eaa7fa1` respawn ·
`8ca6723` banco preguntas · `e1d35f2` animaciones · `42452fa` battle UI ·
`286dde8` BattleSystem · `7ab2f05` shuffle · `e577dfc` fatality ·
`8869ccc` resumen M · `9d6a306`/`500d17e` combate libre v2 · `6bb5ff3`/
`a68b6cf` fixes banner · `a3d19e7` persecución · `4ef10ec` knockback ·
`e331382`/`f322581`/`3a8ab38` tuning · `d9ec2ec`/`3d19952`/`c8a44ef`
agro múltiple · `f06138e` calma post-KO · `93d344b` UI compacta ·
`710be11`/`2c69911` pantalla de derrota.

---

# ✅ Fase 4: Contenido completo — COMPLETA

**Revisión pedagógica de las 30 preguntas** (playthrough simulado boss por
boss + verificación de independencia en mundo abierto), con 3 fixes
aplicados tras luz verde de Charly (`a0f0831`). `validateQuestionBank` solo
garantiza estructura (conteos, orden fácil→media→aplicación, `correcta` en
rango) — la revisión humana cubrió lo que el validador no puede: claridad,
redundancia y calidad de las `explicacion`.

1. **Memoria, pregunta media** — rompía la independencia de batallas: usaba
   "ventana de contexto" en el enunciado sin definirlo, asumiendo que el
   jugador ya había peleado contra Contador (nivel 1). Ahora se define
   inline en la misma pregunta; `correcta` y `explicacion` sin cambios.
2. **Distractores de nivel fácil demasiado obvios/repetidos**: "un virus
   informático" aparecía en Centinela Y Alucinador; "batería infinita" en
   Memoria. Sustituidos por opciones incorrectas más plausibles (app de
   fotos, error de conexión, voz más humana) — mismo nivel de dificultad,
   sin chistes fáciles que regalan la respuesta.
3. **Hueco conceptual en el currículo**: los jefes de nivel 2 (Orquestador,
   Memoria, Herrero, Bibliotecario) asumían el concepto de "agente" sin
   que ningún jefe anterior lo enseñara — nivel 0-1 solo cubre chatbot/LLM,
   nunca "qué distingue a un agente de un chatbot". Se evaluó si ameritaba
   un jefe puente nuevo (habría reabierto arquitectura de Fases 1-3: modelo,
   escala, placement, trigger) y Charly decidió que NO — se resuelve
   reformulando contenido existente. La pregunta fácil de Orquestador ahora
   enseña agente-vs-chatbot (con la explicación funcionando como mini-mapa
   de nivel 2: coordinar/recordar/usar herramientas/buscar); el contenido
   que antes era la pregunta fácil ("coordina tareas entre agentes
   especializados") se movió casi verbatim a la pregunta media. La idea de
   la vieja pregunta media ("especialista enfocado > todólogo") se fusionó
   en la `explicacion` de la aplicación en vez de perderse o forzar una 4ª
   pregunta — decisión tomada sin confirmar con Charly, señalada como tal.

**Curva de dificultad y currículo**: nivel 0 (IA→chatbot→prompt) y nivel 1
(LLM→tokens→alucinaciones) confirmados sólidos y autocontenidos; fuera de
los dos casos arriba, ningún jefe depende de haber jugado otro antes.
Ninguna pregunta redundante de verdad entre los 10 jefes — los solapes
temáticos detectados (ej. "no confíes ciegamente en la IA" repetido entre
Centinela/Alucinador/Bibliotecario) son repetición espaciada intencional
de una lección meta, no duplicación — se dejaron tal cual a pedido
explícito de Charly. Las 30 `explicacion` enseñan algo real (con metáfora
concreta en la mayoría), ninguna se queda en "correcto/incorrecto" — no
requirieron reescritura.

205 tests Vitest verdes tras los cambios (misma cuenta que al cierre de
Fase 3: el contenido cambió, no la estructura de tests).

---

# ✅ Fase 5: Pulido y publicación — COMPLETA (juego PUBLICADO)

## 📌 PUBLICADO (11-jul-2026, cada paso confirmado explícitamente por
## Charly según la regla de oro):
## - Repo público: https://github.com/JuanIA-sketch/batallas-imperio-agentico
##   (gh CLI como JuanIA-sketch; rama remota main ← master local con
##   upstream y push.default=upstream: `git push` a secas ya funciona).
## - Producción: https://batallas-imperio-agentico.vercel.app
##   (Vercel CLI como juancharlyia-6473, proyecto conectado al repo de
##   GitHub → CADA PUSH A main DISPARA DEPLOY AUTOMÁTICO — desde ahora,
##   pushear ES desplegar: la confirmación de push cubre ambas cosas).
## - README del juego con 2 capturas reales (docs/screenshots/, tomadas
##   en Chrome headless vía CDP) reemplazó al del template (`2d6c92b`).
## - `.vercel` ignorado (lo añadió la CLI).

**✅ COMPLETADO y confirmado en playtest:**

- **Ambiente visual**: paleta "Verano dorado" horneada (cielo
  `0x3f8ccc`/`0xffe9b3`, pradera oliva-lima, sol ámbar 6.5 + exposición
  corregida a 1.15), árboles "Bosque mixto" (Quaternius CommonTree 1/3 +
  Kenney tree_fat re-teñido), colisión de props.
- **Expansión del Mundo (los 6 pasos)**: terreno con colinas (meseta de
  combate EXACTA y=0 hasta r=50, colinas 60-95, risco perimetral, clamp
  radial r=97), aldea (taberna/2 hogares/pozo + cercas/faroles/clutter/
  caminos), molino y hogar sueltos, estanque con nenúfares, **niebla
  dinámica de dos radios** (60 en meseta — revelación de jefes intacta —
  / 150 en exploración), velocidades +30% (andar 3.2 / correr 6.5).
  Bugs del playtest resueltos con regresión TDD: jefes pisan el relieve
  (`e9a1e81`), pantalla de derrota garantizada en Batalla Libre
  (`843b4b8`), molino desenterrado por anclaje Box3 (`162ff06`).
- **Audio CC0 (arquitectura y cableado)**: 4 packs Kenney verificados,
  `SoundBoard` + `soundMap.js` (solo datos) + `pickVariant` (TDD),
  mapeo completo cableado en modo educativo Y Batalla Libre, jerarquía
  sonora y anti-pisado de jingles. Sin BGM ni ambiente continuo.

**✅ RESUELTO (era el PENDIENTE #1) — bug bloqueante del defeat educativo**
(`896e42e`, regresión TDD con mixer REAL de three.js en
`tests/educationalDefeatScreen.test.js`): era la MISMA primitiva de
`843b4b8` (three.js jamás dispara 'finished' en una acción desvanecida
por crossfade) pero con OTRO disparador — no WASD (congelado en el
educativo) sino el `onFinish` rancio del flinch: si "Continuar" se
pulsaba dentro del último fade (0.25s) del `Hit_A` del fallo fatal, el
flinch alcanzaba su final DURANTE el crossfade hacia `Death_A`, su
handler veía `current==='oneShot'` (¡ya era Death_A!) y hacía
`resetToIdle()` → Death_A desvanecido → sin pantalla, battleActive
clavado. Fix: el onFinish envuelto solo vuelve al Idle si la acción que
termina SIGUE siendo la activa (guard por identidad). Aplicado también a
`BossNPC` (misma carrera latente en el `die()` del fatality de la
victoria educativa). Ventana de ~0.25s dependiente del click humano:
casi imposible de reproducir a mano — la verificación fiable es el test;
en el playtest basta confirmar que la pantalla "Has caído" llega.
LECCIÓN ampliada de 843b4b8: un one-shot con onFinish crítico puede ser
asesinado no solo por movimiento, también por el handler de un one-shot
ANTERIOR — el guard por identidad de acción cubre ambos.

**✅ RESUELTO (era el PENDIENTE #2) — sonidos definitivos elegidos y
horneados (`711fe62` comparador · `cf2a530` horneado):** Charly comparó
en vivo (SoundComparePreview, mismo método que paletas/árboles) y
eligió **placa pesada** para el golpe del jugador (impactPlate_heavy
000-004, rotación, vol 1.0) y **campana de guerra** para el banner de
encuentro (impactBell_heavy_000, vol 0.6). Comparador borrado; fuera
del disco los 13 ogg muertos (metal pesado, STEEL00/13, question_001 y
el puño medio original). OJO: `impactPunch_heavy` SIGUE en uso — es el
golpe fatal (playerHitHeavy). Detalle a vigilar en futuros playtests:
el golpe normal (placa, vol 1.0) y el fatal (puño pesado) ahora
difieren en carácter; si el fatal deja de destacar, el ajuste es una
línea en soundMap.js.

**✅ HECHO (era el PENDIENTE #3, salvo el deploy):** identidad
(`f5c8b12`: título/lang/description/favicon ⚔️ propio en index.html,
panel de audio en español, vite.svg fuera) + créditos y licencias
(`c339bd9`: `src/content/credits.json` fuente única con los 11 packs,
`creditsValidation.js` TDD que revienta con cualquier licencia que no
sea CC0/Apache-2.0 y cruza los packs requeridos; NOTICE al día con el
cubemap; `CreditsUI` accesible desde la pantalla de inicio Y el panel de
ajustes). `npm run build` verde con la identidad verificada en dist.
**PENDIENTE solo: deploy — con confirmación explícita de Charly en CADA
paso que toque remoto** (regla de oro; el repo AÚN no tiene remoto).

**✅ Guardado de progreso local (pedido de Charly PREVIO al deploy,
11-jul-2026):** persistencia automática por navegador (localStorage, sin
login/backend/identidad — NO es el sistema de cuentas diferido).
`e84bfa0` lógica pura · `e64b340` adaptador · `353ac68` integración.

- **Arquitectura pensada para la migración futura**: el juego solo
  conoce `getProgress()`/`saveProgress()` (`Utils/progressStore.js`,
  clave `bia.progress.v1`); cuando exista el login real, esa MISMA
  interfaz apuntará a un backend sin rehacer nada. La lógica pura vive
  en `Logic/localProgress.js` (TDD, 16 tests): registro versionado con
  DOS espacios que jamás se mezclan — `educational` (derrotado +
  respondidas/aciertos acumulados por jefe, retreats incluidos; el % es
  derivado, no guardado) y `training` (KOs de Batalla Libre). Parse
  TOLERANTE: corrupto/versión desconocida/entrada inválida → en blanco
  o descartada, jamás rompe el arranque; migrar versiones será
  explícito.
- **Comportamiento**: al abrir el juego los derrotados se hidratan solos
  (Game.class → `defeatedBossIds`); primera vez = en blanco. Cada
  respuesta educativa acumula estadísticas; la victoria persiste el
  derrotado. El resumen (M) muestra el % acumulado por jefe cuando hay
  datos. sessionStorage queda SOLO para el avatar (los derrotados ya no
  viven ahí — superado).
- **Aislamiento intacto**: FreeBattleSystem recibe `onTrainingKO`
  INYECTADO desde World (ni siquiera importa el store);
  freeModeIsolation sigue verde sin tocarlo. El leash NO cuenta como
  KO (2 tests nuevos en el lifecycle headless).
- **Decisiones tomadas sin confirmar (señaladas):** (1) "Jugar de
  nuevo" tras el Maestro vacía TODO lo educativo (derrotados Y
  estadísticas) pero CONSERVA los KOs de entrenamiento; (2) el % de
  aciertos se muestra en el resumen M — si sobra, es una línea en
  SummaryUI.

**✅ Indicador de progreso en el HUD (pedido de Charly, 11-jul-2026):**
"3/10 🗡️" bajo los corazones (`035ac47` progressIndicatorText puro TDD ·
`6141130` HUD). Clickeable = segunda puerta al MISMO resumen de
aprendizaje (SummaryUI + guard fuera-de-batalla + sonido idénticos a la
tecla M, callback inyectado desde World — cero pantalla nueva). Se pinta
al nacer (hidratado de localStorage) y se refresca en cada victoria.
Convivencia con el panel de perseguidores de Batalla Libre: esquinas
opuestas (left:20 vs right:20), no pueden superponerse.

**✅ Indicador de ENTRENAMIENTO + sección en el resumen (pedido de
Charly, 11-jul-2026):** segundo indicador "6/10 🛡️" bajo el educativo
(`493a867` trainedBossIds/trainingKOs/trainingIndicatorText puros TDD ·
`57ade90` HUD+resumen) — jefes distintos con ≥1 KO en Batalla Libre
(espacio training de localProgress; el leash no cuenta). Diferenciación
deliberada: escudo 🛡️ (ni 🗡️ educativo ni 💜 aguante — elegido sobre el
⚔️ sugerido porque a tamaño HUD se confunde con 🗡️; cambiarlo es una
línea en trainingIndicatorText), tono cian y borde PUNTEADO = "práctica,
no progreso real". Columna izquierda: educativo top:54 → entrenamiento
top:88 → hint M top:122; perseguidores siguen en la derecha, sin choque.
Click = mismo resumen M (mismo callback/guard/sonido — la sección de
entrenamiento en SummaryUI resultó trivial gracias a los getters
inyectados): cabecera "· 🛡️ entrenamiento: N/10" y por jefe "🛡️ N KOs de
entrenamiento" en cian, solo cuando hay datos. El refresco del HUD vive
en el MISMO onTrainingKO de World que persiste el KO — el modo libre
sigue sin conocer nada (freeModeIsolation verde).

**✅ Diagnóstico pre-publicación (pedido de Charly, 11-jul-2026,
`c8d9c81`):** LICENSE corregido — era el Apache-2.0 heredado del
template; ahora MIT + Charly.marketing (brief) con el texto Apache
conservado en LICENSE-APACHE-2.0 y NOTICE apuntando a ambos.
package.json con identidad propia (batallas-imperio-agentico 1.0.0, MIT).
Verificado: validador de créditos verde (11 packs, todos los usados),
cero .env/secretos/rutas absolutas en tracked (los matches de "carlo"
eran "tocarlo/modificarlo"), .gitignore cubre dist/logs/.env(*.local)/
IDE. Autor de commits: Charly <juancharly.ia@gmail.com> (será público
al pushear). ~19.3 MiB de pack, 206 archivos tracked, el mayor 4.75 MB
(skeleton_warrior.glb). El brief fija el destino: repo público en
JuanIA-sketch. Deploy sigue BLOQUEADO a confirmación explícita.

**⛔ DIFERIDO EXPLÍCITAMENTE — NO tocar aún:** sistema de login +
progreso + ranking comunitario. Alcance ya definido (jefes derrotados
en modo educativo + % de preguntas correctas por jefe/tema + progreso
en Batalla Libre como entrenamiento), pero es un proyecto APARTE que se
diseñará en sesión dedicada DESPUÉS de terminar y publicar esta fase.

---

Mini-plan original aprobado por Charly (orden 1→5): ambiente visual →
audio CC0 (Kenney: Impact/Interface/RPG Audio/Music Jingles; **sin BGM
por ahora**, decisión de Charly) → pantallas/identidad →
NOTICE/licencias (con `credits.json` + validador TDD) → build final y
**deploy con checkpoint obligatorio**.

### Historial detallado de la fase (cronológico)

**Paso 1 — ambiente visual, arquitectura base**
(`359f4c5` scatter · `dc86469` ambiente):

Lo hecho técnicamente (esto NO se rehace, es la base sobre la que se
corrige la paleta):

- **Cielo procedural** (`Sky.class`): skydome con gradiente por shader
  propio, `fog:false`, radio 90 (< far 100 de la cámara), sigue a la
  cámara. Cero assets externos. Colores en `SKY_TOP_COLOR` /
  `SKY_HORIZON_COLOR` (exportados; la niebla usa el del horizonte).
- **Niebla recoloreada acorde al horizonte** — las DISTANCIAS (15/60)
  quedaron intactas: siguen calibradas contra los anillos de jefes de
  Fase 2. No tocarlas en la corrección de paleta.
- **Suelo** (`Floor.class`): textura procedural (CanvasTexture 256²,
  manchas, tile sin costuras, repeat 12) sobre el MISMO plano 100×100 en
  y=0 que asumen movimiento y batallas. Paleta en `BASE_COLOR` /
  `BLOTCH_COLORS`.
- **Dispersión de props** (`Scenery.class` + `Logic/scatter.js`, TDD 7
  tests): 36 árboles/rocas con rng SEMBRADO (layout determinista), spawn
  y áreas de batalla despejadas (radio × escala del jefe). Diales:
  `PROP_KINDS[].baseScale`, `PROP_COUNT`.
- **Auditoría de licencias del Kenney Nature Kit v2.1 documentada**:
  CC0 verificado contra su License.txt oficial, 6 GLB de 329,
  `public/assets/models/nature/LICENSE.md`. Nota para el Paso 4: el
  `environmentMap` cubemap viene del repo del template (Apache-2.0 →
  cubierto); documentarlo en créditos.

**✅ Corrección de paleta HECHA — "Verano dorado" elegida y horneada**
(`3f8f716` preview 3 paletas · `1e2730a` horneado): Charly comparó en
vivo 3 candidatas diurnas (toggle 1/2/3) y eligió la 2. Valores finales:
cielo `0x3f8ccc`/`0xffe9b3` (cénit/horizonte = niebla), pradera
oliva-lima (`#8cbb52` + manchas), sol ámbar `0xffe0a3` int 12 en
(3, 3.5, −2) + fill azulado `0xd9e8ff` 0.7 + rim dorado `0xffd28f` 1.2.
El preview temporal se borró tras hornear. Método validado: presentar
opciones conmutables ANTES de comprometerse — repetido con los árboles.

**✅ Árboles: "Bosque mixto" elegido y horneado** (`89f6bb1` comparador ·
`d82f461` horneado): con la paleta cálida los árboles seguían teal —
**la inspección directa de los GLB confirmó que el color está HORNEADO
en los materiales** (TODO el Kenney Nature Kit trae follaje `leafsGreen
#70e6d6` menta y tronco `woodBark #f2be9e` salmón; no era la luz).
Charly comparó 3 sets en vivo (mismo método del preview de paletas) y
eligió el mixto: **Quaternius CommonTree 1/3** (Stylized Nature MegaKit
Standard, CC0 verificado contra su License.txt; gltf→glb autocontenido
con gltf-pipeline, texturas 256²/normales 64², ~0.5 MB c/u, `baseScale
~0.5` porque miden 7-9 u) intercalados con **Kenney tree_fat re-teñido
lima** (re-tinte por nombre de material clonando — CC0 permite).
TreePreview borrado; assets.js y disco limpios de los 6 modelos
perdedores; LICENSE.md de nature/ (4 archivos) y quaternius/ (2) al día.

**✅ Colisión con props** (`444bc7d`, TDD 8 tests red→green):
`Logic/collision.js` puro — `pushOutOfObstacles` empuja fuera de
círculos `{x, z, radius}` conservando la dirección radial (el jugador
RESBALA por el contorno, no frena en seco). Scenery publica un círculo
por prop (`collisionRadius` por tipo × variación del spot — troncos
finos ~0.4-0.45, rocas 0.9); World los inyecta con
`player.setObstacles()` (el Player nace antes que Scenery). Solo el
jugador colisiona; los jefes en persecución atraviesan props (aceptado
por ahora).

**🔶 EN CURSO — "Expansión del mundo" (mini-plan de 6 pasos APROBADO por
Charly; pasos 1-2 hechos, CHECKPOINT estético pendiente).** Confirmado:
casas solo exteriores decorativas; cero caballos/monturas (idea futura
aparte); **meseta de combate hasta r=50** (cubre anillos 10/25/40 + el
arrastre del leash 40+9=49). TDD en toda lógica pura, un commit + verde
por paso.

- **✅ Paso 1** (`8881d89`): `Logic/terrain.js` puro, 7 tests red→green —
  `createTerrainHeight({seed, terraced, pads})`: meseta EXACTA y=0 r≤50,
  blend 50→60, colinas value-noise sembrado 60→95 (amplitud 7,
  caminable), risco perimetral 95→105 (RIM_HEIGHT 30, muro natural).
- **✅ Paso 2** (`2e07caf` + horneado en `91e2454`): `Terrain.class`
  (malla 210×210, ~1 vért/u, un draw call) desplazada por la MISMA
  función que muestrean Player (`position.y` cada frame, también
  quieto) y cámara (clamp `terrainClearance 0.35` tras OrbitControls).
  Sustituyó a `Floor.class`. **Checkpoint resuelto: Charly eligió
  COLINAS SUAVES** (el flag `terraced` queda por si el arte pivota);
  TerrainPreview borrado.
- **✅ Fix de exposición** (`91e2454`, pedido de Charly con captura): la
  escena se veía lavada/desaturada. Causa medida: `toneMappingExposure
  1.75` del template (escena nocturna) × sol 12 × envMap 2.0. Ajuste:
  exposure 1.15, sol 6.5, fill 0.5, rim 0.85, envMap 1.2, exponente del
  cielo 0.7→0.55 (el azul baja al encuadre de la chase cam), manchas
  del pasto alpha 0.35-0.7. Sin bloom/post-procesado (verificado).
  PENDIENTE de confirmación visual de Charly en el playtest.
- **✅ Paso 3** (`67be7f1`): `clampToRadius` puro (4 tests) — límite duro
  del mundo en `WORLD_LIMIT_RADIUS 97` (base del risco), aplicado en
  Player tras los obstáculos.
- **✅ Paso 4** (`6bef4d4`): 2º pase de `scatterProps` — 40 props en el
  anillo 55-92 pisando colinas vía terrainHeight (hundidos 0.15), mismo
  rng DESPUÉS de la meseta (layout interior intacto).
- **✅ Paso 5** (`4848179`): casas. El Kenney Fantasy Town Kit resultó
  100% modular (solo muros/techos) → **KayKit Medieval Hexagon FREE**
  (CC0 verificado, mismo autor que avatares/jefes, atlas cálido 15 KB —
  sin re-tinte). `housePlacement.js` puro (5 tests): aldea NE en ∠0.9
  (taberna r=76, hogares A/B r=68, pozo r=67) + molino ∠3.6 r=82 +
  hogar ∠5.2 r=74; invariantes: anillo 60-90, pads sin solape,
  determinismo. `terrain.js` ganó pads (3 tests): cimiento plano EXACTO
  con blend 4u. `Houses.class` (escala ×3.5-5, colisión de círculo
  menor que el pad = patio caminable); árboles del anillo esquivan
  pad+blend. Exteriores decorativos, SIN interior (alcance de Charly).
- **✅ Bugs del primer playtest de Charly (regresiones TDD, un commit
  por fix):**
  - `e9a1e81` — jefes atravesaban el relieve al perseguir: chaseStep es
    XZ puro y terrainHeight solo estaba conectado al jugador.
    FreeBattleSystem recibe terrainHeight INYECTADO desde World
    (aislamiento intacto): Y del jefe tras cada paso, círculo de
    peligro asentado en el terreno (no y=0.03 fijo), Y del puesto
    recalculada al liberarse. 3 tests `bossTerrainChase` sobre colina
    real r=75.
  - `843b4b8` — BLOQUEANTE: sin pantalla de derrota al caer en el
    anillo. Causa raíz (NO era la Y): three.js nunca dispara 'finished'
    en una acción desvanecida por crossfade (fadeOut → enabled=false);
    si caías moviéndote, Player.setAnimationState cancelaba Death_A y
    el onFinish que muestra EndScreenUI jamás llegaba. En Fase 3 el
    golpe fatal se recibía quieto y el test headless llamaba onFinish
    al instante — por eso no se vio. Fix: `onPlayerDown` apaga
    `freeBattleActive` (battleActive sigue true) → Player congelado, el
    clip no puede cancelarse; Espacio sin efecto en playerDown. 4 tests
    `knockdownInHills` (escenario exacto: aguante 0, r=75, terreno
    elevado, onFinish diferido 1500ms). LECCIÓN para futuros flujos: no
    colgar UI crítica de onFinish de animaciones cancelables — o se
    congela el movimiento antes, o se programa con timer.
- **✅ Verificación de la aldea + vestido (pedido de Charly tras no
  encontrarla):** la aldea SIEMPRE existió y está bien colocada
  (taberna 47,60 · hogares 48,48/36,58 · pozo 42,53 — cuadrante +X/+Z,
  a ~76u del spawn: la niebla funde a 60u y no se ve hasta acercarse).
  El bug real era el MOLINO: pivote del GLB en y=-0.5 × escala 5 =
  2.5u enterrado → `162ff06` ancla por Box3 (mínimo real del modelo
  escalado sobre el pad; vale para cualquier pivote). Vestido de aldea
  (`f490b97` assets CC0: 6 props hexagon + fence/lantern/cart del
  Kenney Fantasy Town Kit 2.0, LICENSE.md nuevo · `17978e6`
  villageDressing.js puro TDD 10 tests: anillo de cerca tangente
  PLAZA_RADIUS 14.5 con 2 entradas, caminos pozo→casas y pozo→meseta
  (termina r=51), faroles/clutter en marco puerta con invariante
  nada-dentro-del-círculo-de-casa — cazó 2 barriles incrustados ·
  `0445e95` render: anclaje Box3, colisión cerca/farol/bultos, caminos
  como cintas que siguen el relieve por vértice, placita vetada a los
  árboles del anillo). **NPCs estáticos: DESCARTADO** — ni el hexagon
  FREE ni el Fantasy Town traen personajes; reutilizar los avatares
  KayKit como aldeanos confundiría (son los jugables) y animarlos no es
  "barato" — anotado como idea futura si se compra el pack EXTRA.
- **✅ Ajustes post-vestido (pedido de Charly, 3 commits):**
  `a09f572` velocidades +30% (andar 3.2 / correr 6.5 — BOSS_CHASE_SPEED
  3.2 conserva la relación: te alcanza andando, lo pierdes corriendo;
  sin monturas). · `4d7b012` **niebla dinámica** (`Logic/fog.js`, 4
  tests): far EXACTO en 60 con r≤50 (revelación de jefes 10/25/40
  INTACTA) y blend 50→62 hasta **150** en el anillo — se ve
  aldea/molino/colinas de lejos; World refresca `scene.fog.far` por
  frame; far de cámara 100→230; near=15 inamovible. PENDIENTE de
  playtest de Charly (cerca de un jefe Y cerca de la aldea) antes de
  dar por cerrado. · `ae6fc5b` **estanque decorativo** (`Logic/pond.js`,
  5 tests): agua translúcida simple en ∠2.2 r=70 (entre aldea y molino)
  sobre pad propio, nenúfares flotando + juncos/rocas de orilla
  (waterlily/waterplant del hexagon, LICENSE.md al día), colisión que
  deja pisar la orilla pero no el agua.
- **🚦 Paso 6 = CHECKPOINT FINAL de Charly, PENDIENTE (re-playtest)**:
  `npm run dev:debug` — re-verificar los 2 bugs arreglados (perseguir
  cuesta arriba: jefe y círculo pisan el terreno; caer moviéndote en
  las colinas: pantalla + botón SIEMPRE), fix de exposición (verde vivo
  con contraste), agro múltiple en meseta, costura del blend 50→60,
  textura en pendientes y FPS con los Quaternius del anillo.
- Riesgos vivos: costura visual del blend (ajuste a ojo si molesta),
  textura estirada en laderas (triplanar solo si se nota), jefes en
  persecución atraviesan props/árboles (aceptado — la COLISIÓN de jefes
  con props no existe), oclusión cámara-colina (raycast solo si el
  playtest lo pide).

**✅ Paso 2 — Audio CC0 COMPLETO (mapeo aprobado por Charly, PENDIENTE
su escucha en npm run dev):** `830fde3` base · `42dd779` educativo/UI ·
`93a60e6` batalla libre. 36 ogg (405KB) de los 4 packs Kenney (Impact/
Interface/RPG Audio/Music Jingles), CC0 verificado contra los 4
License.txt → `public/assets/audio/LICENSE.md`. Sin BGM ni ambiente
continuo. Arquitectura: `Config/soundMap.js` (SOLO datos: evento →
{variants, category, volume} — **el ajuste post-escucha se hace ahí**,
especialmente los jingles PIZZI/SAX elegidos sin audición previa) +
`Utils/SoundBoard.class` (punto único `game.sounds.play('clave')`) +
`Logic/soundVariants.js` puro (pickVariant TDD 4 tests: rotación
anti-fatiga que jamás repite la variante anterior). Jerarquía sonora:
arcade < victoria educativa (PIZZI07) < Maestro (SAX16). Jingles por
categoría 'narration' (volumen independiente en AudioSettingsUI).
Anti-pisado (preocupación explícita de Charly): victoria suena tras el
fatality (~2s del último punch), cleared tras el Awaken (~3s del KO),
gameOver/playerDown CON su pantalla (~2s del golpe). En batalla libre
`game.sounds` llega por el game inyectado con `?.` (aislamiento y
stubs headless intactos). Detalle: RPG Audio no trae "swish" — el
swing rota knifeSlice/knifeSlice2. El avatar suena al nacer el juego
(su click es anterior al AudioManager).

**⏭️ Los tres pendientes de este bloque quedaron RESUELTOS (ver 📌
ESTADO ACTUAL al inicio de la Fase 5): #1 bug del educativo (`896e42e`),
#2 sonidos definitivos placa+campana (`cf2a530`), #3 identidad/créditos/
NOTICE (`c339bd9`/`f5c8b12`). Solo queda el deploy, con confirmación
explícita de Charly en cada paso.**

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
  dual E/F). OJO: el EventEmitter del template pasa los argumentos SIN
  envolver en array — `trigger('encounter', boss)`, nunca `[boss]`.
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
