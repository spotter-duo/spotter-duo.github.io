# Spotter
App web instalable (PWA) para un reto de entreno entre dos: plan semanal, registro, puntos, rachas, castigos, progreso y recetas.

- `npm install`, `npm run dev` para trabajar; `npm run build` genera `dist/`.
- `npm test`: reglas de puntos y permisos de la base de datos. `tests/recorrido.mjs`: recorrido completo en navegador.
- `supabase/esquema.sql`: se ejecuta una vez en un proyecto nuevo de Supabase.
- `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY` (clave publicable) en `.env.local`. Sin ellas, la app funciona en modo de prueba en el propio navegador.
- `src/logica.ts`: reglas del juego. `src/app.css`: todo el diseño. `src/recetas.ts`: recetas (fotos de Pexels, uso libre).

Los nombres, avatares y datos de las personas no van en este repositorio.
