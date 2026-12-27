import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
const s = (k, r) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${r}" fill="#5137C4"/><g transform="translate(50 50) scale(${k}) translate(-50 -50)" fill="none"><path d="M68.5 31.5A18.5 18.5 0 1 0 50 50A18.5 18.5 0 1 1 31.5 68.5" stroke="#fff" stroke-width="16.5" stroke-linecap="round"/><path d="M55.5 38.5L44.5 61.5" stroke="#5137C4" stroke-width="5.5"/></g></svg>`
writeFileSync('public/icono.svg', s(.8, 23)); const p = (n, t, k, r) => sharp(Buffer.from(s(k, r)), { density: 600 }).resize(t).png().toFile(`public/${n}.png`)
await Promise.all([p('icono-192', 192, .8, 23), p('icono-512', 512, .8, 23), p('icono-180', 180, .8, 0), p('icono-maskable', 512, .66, 0)])
