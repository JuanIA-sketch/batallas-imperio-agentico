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
npm run dev:env      # playground aislado para prototipar objetos 3D
npm run build        # build de producción (dist/)
npx vitest run       # correr tests una vez (npx vitest = modo watch)
```

Nota: Vitest se instala en Fase 1; hasta entonces `npx vitest` no existe en el proyecto.
