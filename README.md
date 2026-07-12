# ⚔️ Batallas del Imperio Agéntico

**RPG 3D low-poly educativo sobre agentes de IA.** Recorre un mundo abierto en tercera
persona, encuentra a los 10 jefes esqueleto del Imperio y derrótalos en **batallas de
preguntas**: cada acierto es un golpe, cada fallo te cuesta una vida — y cada respuesta
te enseña algo real sobre inteligencia artificial, desde "¿qué es la IA?" hasta agentes
con memoria, herramientas y RAG.

<p align="center">
  <img src="docs/screenshots/encuentro.png" width="49%" alt="Encuentro con un jefe en el mundo abierto" />
  <img src="docs/screenshots/batalla.png" width="49%" alt="Batalla contra El Guardián del Umbral" />
</p>

## El juego

- **10 jefes, un currículo**: tres niveles de dificultad — fundamentos (IA, chatbots,
  prompts), cómo funciona un LLM (tokens, contexto, alucinaciones) y el mundo agéntico
  (orquestación, memoria, herramientas, RAG). Cada jefe custodia un concepto y sus
  3 preguntas (fácil → media → aplicación) traen explicación educativa, aciertes o falles.
- **Modo Educativo** `[E]`: la batalla por preguntas. El jefe solo cae con los 3 aciertos;
  con vidas arcade (3 en total — al agotarse revives en el spawn, pero lo aprendido no se
  pierde). Derrota a los 10 y serás **Maestro del Imperio Agéntico**.
- **Modo Batalla Libre** `[F]`: duelo arcade de acción contra cualquier jefe — esquiva el
  círculo rojo, castiga la apertura y sobrevive al agro múltiple. Es entrenamiento: no
  toca tu progreso educativo (ni tus vidas).
- **Progreso local automático**: jefes derrotados, % de aciertos por jefe y KOs de
  entrenamiento se guardan en tu navegador (localStorage) — sin cuentas ni servidores.
- **Resumen de aprendizaje** `[M]` (o click en los contadores del HUD): qué aprendiste,
  qué te falta y tus estadísticas.

**Controles**: WASD/flechas para moverte · Shift para correr · ratón para la cámara ·
`E` aprender / `F` batalla libre frente a un jefe · `Espacio` atacar (batalla libre) ·
`M` resumen.

## Cómo correrlo

```sh
npm install
npm run dev        # http://localhost:5173
```

Otros comandos: `npm test` (suite Vitest), `npm run dev:debug` (stats de rendimiento),
`npm run build` (build de producción en `dist/`).

## Tecnologías

- **[Three.js](https://threejs.org/)** — render 3D, animaciones y cámara chase.
- **[Vite](https://vitejs.dev/)** — dev server y build. JavaScript vanilla, sin frameworks de UI.
- **[Vitest](https://vitest.dev/)** — 313 tests sobre la lógica pura (batalla, progreso,
  colocación, terreno…), escrita separada del renderizado y desarrollada con TDD.
- Base: [threejs-gamedev-template](https://github.com/SahilK-027/threejs-gamedev-template)
  de SahilK-027 (Apache-2.0 — ver [NOTICE](NOTICE)).

## Créditos de assets (todos CC0)

Modelos, texturas y audio son **dominio público (CC0)** — la atribución no es obligatoria,
pero se agradece a estos autores geniales:

- **[Kay Lousberg (KayKit)](https://kaylousberg.com)** — avatares, jefes esqueleto y la aldea medieval.
- **[Kenney](https://kenney.nl)** — naturaleza, props de pueblo y los 4 packs de audio.
- **[Quaternius](https://quaternius.com)** — los árboles del bosque mixto.

El detalle completo (pack por pack, con fuentes y usos) vive en
[`src/content/credits.json`](src/content/credits.json) — validado en código: solo se
admiten licencias CC0 y Apache-2.0 — y en los `LICENSE.md` de cada carpeta de
[`public/assets/`](public/assets/). También puedes verlo en el juego: botón
**📜 Créditos y licencias** en la pantalla de inicio o en ajustes.

## Licencia

[MIT](LICENSE) © 2026 Charly (Charly.marketing). El template base conserva su aviso
Apache-2.0 en [NOTICE](NOTICE) y [LICENSE-APACHE-2.0](LICENSE-APACHE-2.0).
