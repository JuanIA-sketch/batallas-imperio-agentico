# Brief: Batallas del Imperio Agéntico
### Juego educativo 3D low-poly sobre agentes de IA — Juegos Imperiales
### v2 — con base técnica investigada

---

## 1. Concepto

Un RPG 3D low-poly en mundo abierto donde el jugador elige un personaje, camina libremente
por un mapa, y se enfrenta en **batallas de preguntas** contra NPCs que representan conceptos
de IA — desde lo más básico (qué es la IA, qué es un chatbot) hasta agentes avanzados
(orquestador, RAG, memoria). Responder bien = golpeas al jefe. Responder mal = te golpea a ti.
Vidas tipo arcade: si se acaban, reinicia el juego.

**Referencia visual:** low-poly estilizado (tipo *A Short Hike* / Zelda 3D clásico) — formas
geométricas simples, colores planos, iluminación real, cámara en tercera persona (chase cam).
NO primera persona: más simple de controlar, colisionar y programar, y encaja mejor con el estilo.

---

## 2. Mecánicas confirmadas

| Decisión | Elegido |
|---|---|
| Estilo visual | 3D low-poly estilizado |
| Estructura del mundo | Mundo abierto — el jugador elige qué jefe enfrentar primero |
| Selección de personaje | Sí, 3–4 avatares low-poly al iniciar |
| Sistema de combate | 3 preguntas por jefe. Correcta = tú golpeas. Incorrecta = te golpea |
| Sistema de vidas | Arcade: 3 vidas totales; al agotarse, reinicia el juego completo |
| HP por jefe | 3 puntos (una por pregunta — 3 aciertos y cae) |

---

## 3. Base técnica encontrada (ESTO NOS AHORRA SEMANAS)

Se investigó GitHub y la comunidad Three.js antes de escribir código. Hallazgos clave:

### 3.1 Template base de juego — `SahilK-027/threejs-gamedev-template`
Repo público, licencia Apache-2.0 (uso comercial libre). Ya trae RESUELTO gran parte
de lo que íbamos a construir desde cero:
- Arquitectura modular por entidades (Player / NPCs) — justo lo que necesitamos para los jefes
- **Sistema de input de teclado** ya hecho (movimiento con flechas/WASD)
- **Carga de modelos 3D (GLTF/GLB)** con barra de progreso y compresión Draco/KTX2
- **Cámara con controles suaves** (orbit/chase)
- **Sistema de audio espacial** (música + efectos de sonido, con control de volumen)
- **PhysicsSystem** listo como punto de integración para colisiones
- Game loop centralizado a 60fps, patrón singleton, modo debug con stats de rendimiento
- Build con Vite (rápido), estructura de carpetas limpia, guía de "empezar de cero"
- Demo en vivo: threejs-gamedev-template.vercel.app

**Plan de uso:** Clonar como punto de partida → borrar los personajes de ejemplo (Jade/Nix,
que son CC-BY y requieren atribución) siguiendo la guía "Option 2: Start Fresh" del propio
README → meter nuestros propios modelos low-poly CC0 → construir el sistema de batalla encima.

> Nota de licencia: el template es Apache-2.0 (perfecto). Los modelos de ejemplo que trae son
> CC-BY (requieren crédito). Los QUITAMOS y usamos assets CC0 (sin atribución obligatoria) para
> mantener el proyecto limpio bajo tu MIT + Charly.marketing habitual. Apache-2.0 es compatible
> con redistribuir bajo tu propio proyecto; solo hay que conservar el aviso de licencia original
> del template en un archivo NOTICE/THIRD-PARTY.

### 3.2 Assets 3D gratuitos — Kenney.nl (CC0, sin atribución)
- **"Mini Characters"** de Kenney — pack de personajes low-poly modulares, CC0 (dominio público,
  cero atribución obligatoria, uso comercial libre). Ideal para los 3–4 avatares seleccionables.
- **Kay Lousberg / Kenney Character pack** — 4 modelos de personaje low-poly + 75 skins +
  40 accesorios + 17 animaciones (caminar, atacar, etc.) que funcionan con cada modelo. Con esto
  cubrimos avatares del jugador Y los 10 jefes (distintos skins/accesorios por jefe) + animación
  de "golpe" para el combate. Todo CC0.
- Terreno, árboles, props: hay packs low-poly CC0 de Kenney para armar el mundo.
- Alternativas CC0 respaldo: Quaternius, Poly Haven (texturas/HDRI).

**Esto elimina por completo la necesidad de un modelador 3D** — que era el único riesgo real
que podía convertir esto en un proyecto de meses.

---

## 4. Currículo educativo (10 jefes, de cero a avanzado)

Como puede jugar alguien que **NO sabe nada de IA**, el mundo abierto no asume orden. Solución:
los jefes básicos aparecen visualmente más cerca del punto de inicio y con menos HP; los
avanzados están más lejos. Se puede intentar cualquiera, pero fallar en uno avanzado sin bases
empuja naturalmente a ir primero por los básicos (aprendizaje por descubrimiento).

**Nivel 0 — Fundamentos absolutos**
1. **El Guardián del Umbral** — ¿Qué es la Inteligencia Artificial?
2. **El Centinela del Chat** — ¿Qué es un chatbot / asistente de IA?
3. **El Escriba** — ¿Qué es un prompt (una instrucción)?

**Nivel 1 — Conceptos intermedios**
4. **El Oráculo** — ¿Qué es un LLM (modelo de lenguaje)?
5. **El Contador** — ¿Qué es un token? ¿Qué es la "ventana de contexto"?
6. **El Alucinador** — ¿Qué es una "alucinación" de la IA y por qué pasa?

**Nivel 2 — Agentes (lo que ya construyes tú, Charly)**
7. **El Orquestador** — coordina y reparte tareas entre agentes
8. **El Guardián de la Memoria** — recuerda contexto entre conversaciones
9. **El Herrero de Herramientas** — usa herramientas externas (buscar, ejecutar código, APIs)
10. **El Bibliotecario (RAG)** — busca información en fuentes externas antes de responder

> (Se subió a 10 jefes reales y se agregó "El Alucinador" en nivel 1 porque entender las
> alucinaciones es fundamental para alguien que arranca de cero — y encaja perfecto como jefe
> temático. "Prompt Engineering" avanzado se fusiona dentro de "El Escriba" + "El Orquestador"
> para no repetir concepto.)

### Formato del banco de preguntas (30 preguntas: 3 por jefe)
Cada pregunta arranca por lo simple y sube dificultad dentro del mismo jefe (pregunta 1 fácil,
2 media, 3 de aplicación). Ejemplo:

```json
{
  "jefe": "El Orquestador",
  "concepto": "Un agente orquestador coordina otros agentes especializados.",
  "preguntas": [
    {
      "nivel": "facil",
      "pregunta": "¿Qué hace principalmente un Agente Orquestador?",
      "opciones": ["Genera imágenes", "Coordina tareas entre otros agentes", "Guarda archivos"],
      "correcta": 1,
      "explicacion": "Como un director de orquesta: no toca todos los instrumentos, dirige a los que sí."
    }
  ]
}
```

> Cada pregunta lleva un campo `explicacion` que se muestra tras responder (bien o mal). Esto
> convierte cada golpe en un micro-momento de aprendizaje real, no solo acierto/error.

---

## 5. Arquitectura técnica

- **Motor:** Three.js (última versión estable — sin restricciones; las que aplican al sandbox
  de este chat NO aplican a tu repo real)
- **Base:** fork/clon de `threejs-gamedev-template` (ver 3.1)
- **Assets:** Kenney Mini Characters + Kay Lousberg character pack (CC0)
- **Cámara:** tercera persona / chase cam (ya viene en el template)
- **Lenguaje:** JavaScript vanilla (el template es JS; NO metas React, es innecesario aquí)
- **Build:** Vite (ya configurado en el template)
- **Testing:** Vitest para la lógica pura — se separa lógica de renderizado para poder testear:
  - cálculo de daño y HP
  - carga y validación del banco de preguntas
  - máquina de estados de batalla (turno jugador / turno jefe / victoria / derrota)
  - sistema de vidas y condición de game over
  - lógica de "qué jefes están disponibles" en el mundo abierto

**Estructura sugerida (encima del template):**
```
/src
  /Game            → (del template) Core, Entities, Input, Managers, Systems
    /Entities
      Player.class.js       → personaje del jugador (seleccionable)
      BossNPC.class.js       → clase base de jefe, parametrizada por data
    /Battle          → NUEVO: máquina de estados de combate
      BattleSystem.class.js
      DamageCalculator.js    → lógica pura, testeable
    /World
      BossPlacement.js       → dónde aparece cada jefe (cerca=básico, lejos=avanzado)
  /content
    question-bank.json       → los 10 jefes, 30 preguntas + explicaciones
    bosses.json              → HP, skin/accesorio, posición de cada jefe
  /characters
    avatars.json             → los 3–4 avatares seleccionables
/tests                       → Vitest (lógica pura de battle/vidas/preguntas)
/NOTICE                      → aviso de licencia Apache-2.0 del template base
```

---

## 6. ¿Dónde desarrollarlo? — Terminal (Fable 5) vs abrir VS Code

**Recomendación: abre VS Code y usa Claude Code DENTRO de VS Code para este proyecto.**

Razón: para El Doctor o El Instalador (CLIs, lógica pura, un archivo que corre en consola), la
terminal pura con Fable 5 va perfecto. Pero este proyecto es distinto porque:
- Vas a estar mirando el juego en el navegador Y el código al mismo tiempo (loop visual)
- Hay muchos archivos (entidades, escenas, assets, JSON de contenido) — navegarlos en terminal
  pura es incómodo
- Vas a querer ver el resultado, ajustar, ver de nuevo — VS Code + navegador lado a lado es el
  flujo natural para gamedev
- El servidor de desarrollo de Vite (`npm run dev`) corre en vivo y refresca solo

**Sobre el modelo:** Fable 5 SÍ puede desarrollar esto — no es "nivel Minecraft" (eso sería 3D
realista con física compleja y mundo procedural; otra liga). Es un RPG 3D low-poly con batalla
por turnos, un género muy documentado y modular. Fable 5 para el grueso del build; Opus 4.8 para
decisiones de arquitectura (como la máquina de estados de batalla o la estructura del mundo
abierto). Igual que ya trabajas.

---

## 7. Fases de desarrollo (tu flujo: brief → plan mode → TDD → demo → publicar)

1. **Setup + motor base** — clonar template, limpiar ejemplos, meter un personaje CC0 caminando
   en un mundo vacío con cámara. *Demo: caminar por el mundo.*
2. **Selección de personaje + jefes en el mundo** — pantalla de elegir avatar; los 10 jefes
   colocados (básicos cerca, avanzados lejos); trigger de encuentro al acercarse.
   *Demo: caminar y "chocar" con un jefe dispara algo.*
3. **Sistema de batalla (TDD)** — máquina de estados, UI de vidas y HP, lógica de golpes, carga
   del banco de preguntas desde JSON. Tests de daño/vidas/estados primero (red→green).
   *Demo: batalla completa contra 1 jefe.*
4. **Contenido completo** — las 30 preguntas + explicaciones revisadas, curva de dificultad
   validada, los 10 jefes jugables. *Demo: recorrer y derrotar varios jefes.*
5. **Pulido y publicación** — vidas arcade, pantalla de game over/victoria ("Maestro del Imperio
   Agéntico"), sonido (audio del template + SFX CC0), NOTICE de licencias, deploy a Vercel,
   repo en JuanIA-sketch (MIT + Charly.marketing), **push manual con confirmación tuya**.

---

## 8. Estimado honesto (revisado a la baja)

En v1 dije "el proyecto más grande de los Juegos Imperiales". **Con la base técnica encontrada,
baja de riesgo considerablemente**: el template ya resuelve motor, input, cámara, carga de
modelos y audio; los assets CC0 eliminan la necesidad de modelador 3D. Lo que queda de construir
de verdad es: el sistema de batalla, la colocación de jefes en mundo abierto, y el banco de
contenido educativo — que es lo que le da alma al proyecto y donde vale la pena invertir el
tiempo y los tokens.

Sigue siendo un arco de varios días (no un sprint de un día como El Doctor), más parecido en
esfuerzo a Trazo. Pero es claramente **viable con Fable 5/Opus** y no requiere nada que no
tengamos ya. Con demo funcional al final de cada fase.

---

## 9. Checklist antes de escribir la primera línea de código

- [ ] Confirmar nombre del juego ("Batallas del Imperio Agéntico" es propuesta)
- [ ] Descargar Kenney "Mini Characters" + Kay Lousberg character pack (CC0)
- [ ] Clonar `SahilK-027/threejs-gamedev-template` como base
- [ ] Abrir en VS Code + Claude Code
- [ ] Fase 1 en plan mode con Opus 4.8 (arquitectura), luego Fable 5 (build)
