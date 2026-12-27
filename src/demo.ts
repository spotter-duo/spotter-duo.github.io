// Versión de prueba: todo vive en este navegador y se puede cambiar de perfil. Sirve para probar la app sin base de datos.
import type { Api } from './api'
import type { Datos, Entreno, Falta, Foto, Perfil, Plan, Reto, Rutina } from './tipos'
import { hoy, lunes, sumar } from './fechas'
interface Mundo { yo: string | null; perfiles: Perfil[]; reto: Reto | null; rutinas: (Rutina & { user_id: string })[]; planes: Plan[]; entrenos: Entreno[]; faltas: Falta[]; fotos: (Foto & { user_id: string })[] }
const K = 'spotter-demo-3', M = 'm', N = 'n'
let mundo: Mundo, oyentes = new Set<() => void>()
const guardar = () => { try { localStorage.setItem(K, JSON.stringify(mundo)) } catch { /* sin espacio: sigue en memoria */ } oyentes.forEach(f => f()) }
export const vacio = (): Mundo => ({ yo: null, perfiles: [], reto: null, rutinas: [], planes: [], entrenos: [], faltas: [], fotos: [] })
const av = (globalThis as any).__AVATARES__ as { m: string; n: string; nombres: [string, string] } | undefined
export const NOMBRES = av?.nombres ?? ['Leo', 'Ana']

function ejemplo(): Mundo {
  const h = hoy(), ini = sumar(lunes(h), -77), w = vacio()
  Object.assign(w, { yo: M, perfiles: [{ id: M, nombre: NOMBRES[0], avatar: av?.m ?? null, color: 'lima' }, { id: N, nombre: NOMBRES[1], avatar: av?.n ?? null, color: 'naranja' }],
    reto: { id: 'r', creador: M, propone: M, version: 1, rival: N, inicio: ini, fin: sumar(ini, 181), premio: 'El premio que elijan', minimo: 3, estado: 'activo' } })
  const R = (user_id: string, numero: number, foco: string, xs: [string, number, number][]) => w.rutinas.push({ user_id, numero, foco, ejercicios: xs.map(([n, s, r]) => ({ n, s, r })) })
  R(M, 1, 'Pecho y hombro', [['Press banca', 3, 8], ['Press inclinado', 3, 10], ['Press militar', 3, 10], ['Fondos', 3, 10]]); R(M, 2, 'Pierna', [['Sentadilla', 3, 8], ['Peso muerto rumano', 3, 10], ['Prensa', 3, 12]]); R(M, 3, 'Espalda y brazo', [['Remo con barra', 3, 10], ['Jalón al pecho', 3, 10], ['Curl con barra', 3, 10]])
  R(N, 1, 'Glúteo y pierna', [['Hip thrust', 3, 10], ['Sentadilla', 3, 10], ['Zancadas', 3, 12]]); R(N, 2, 'Torso', [['Jalón al pecho', 3, 12], ['Press con mancuernas', 3, 12]])
  const base: Record<string, number> = { 'Press banca': 40, 'Press inclinado': 27.5, 'Press militar': 20, Fondos: 0, Sentadilla: 55, 'Peso muerto rumano': 45, Prensa: 90, 'Remo con barra': 37.5, 'Jalón al pecho': 40, 'Curl con barra': 20, 'Hip thrust': 50, Zancadas: 10, 'Press con mancuernas': 8 }
  const D: Record<string, string[]> = { [M]: ['1', 'd', 'c', '2', 'd', '3', 'd'], [N]: ['1', 'd', '2', 'c', 'd', 'd', 'p'] }, fallos = new Set([M + '3-5', M + '7-2', N + '2-3', N + '6-6', N + '10-6'])
  for (const u of [M, N]) for (let s = 0; s <= 11; s++) {
    const sem = sumar(ini, s * 7), dias = D[u]; w.planes.push({ user_id: u, semana: sem, dias })
    dias.forEach((d, i) => { const f = sumar(sem, i); if (d === 'd' || f >= h || fallos.has(`${u}${s}-${i}`)) return
      const ru = w.rutinas.find(r => r.user_id === u && String(r.numero) === d)
      w.entrenos.push({ user_id: u, fecha: f, tipo: d === 'c' ? 'c' : d === 'p' ? 'p' : 'g', rutina: ru?.numero ?? null, minutos: ru ? 60 + (s * 7 + i) % 15 : null,
        datos: ru ? { ejercicios: ru.ejercicios.map(e => { const k = base[e.n] ? base[e.n] + Math.floor(s / 2.5) * 2.5 : 0; return { n: e.n, r: e.r, kg: [k, k, base[e.n] ? k + (s % 3 === 2 ? 2.5 : 0) : 0] } }) } : d === 'c' ? { segundos: 2100 - s * 18, km: 5 } : { pasos: 10400 + s * 130 } }) }) }
  w.faltas.push({ id: 'f1', user_id: M, fecha: sumar(ini, 26), estado: 'castigada', texto: 'Preparás la cena del viernes.', puntos: 20, visto: true }, { id: 'f2', user_id: M, fecha: sumar(ini, 51), estado: 'perdonada', texto: '', puntos: 0, visto: true }, { id: 'f3', user_id: N, fecha: sumar(ini, 17), estado: 'castigada', texto: 'Elijo yo la peli.', puntos: 10, visto: true }, { id: 'f4', user_id: N, fecha: sumar(ini, 48), estado: 'perdonada', texto: '', puntos: 0, visto: true })
  return w
}
try { mundo = JSON.parse(localStorage.getItem(K)!) ?? ejemplo() } catch { mundo = ejemplo() }
const nuevo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const url = (b: Blob) => new Promise<string>((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = mal; r.readAsDataURL(b) })
const yo = () => { if (!mundo.yo) throw new Error('Tenés que volver a entrar.'); return mundo.yo }

export const demo = {
  otro: () => { mundo.yo = mundo.yo === M ? N : M; guardar() }, quien: () => mundo.yo,
  ejemplo: () => { mundo = ejemplo(); guardar() }, cero: () => { mundo = { ...vacio(), yo: M }; guardar() },
}
export const apiDemo: Api = {
  demo: true,
  sesion: async () => !!mundo.yo, entrar: async () => { mundo.yo = M; guardar() }, registrarse: async () => { mundo.yo = M; guardar() }, salir: async () => { mundo.yo = null; guardar() },
  async cargar() {
    const y = yo(), p = mundo.perfiles.find(x => x.id === y); if (!p) return null
    const r = mundo.reto, o = mundo.perfiles.find(x => x.id !== y)?.id, deDos = <T extends { user_id: string }>(xs: T[]) => xs.filter(x => x.user_id === y || x.user_id === o)
    return structuredClone({ yo: p, otro: mundo.perfiles.find(x => x.id === o) ?? null, reto: r, rutinas: mundo.rutinas.filter(x => x.user_id === y).sort((a, b) => a.numero - b.numero), planes: deDos(mundo.planes), entrenos: deDos(mundo.entrenos), faltas: deDos(mundo.faltas).sort((a, b) => b.fecha.localeCompare(a.fecha)), fotos: mundo.fotos.filter(x => x.user_id === y) }) as Datos
  },
  async guardarPerfil(nombre, b) { const p = mundo.perfiles.find(x => x.id === yo()), avatar = b ? await url(b) : p?.avatar ?? null; if (p) Object.assign(p, { nombre, avatar }); else mundo.perfiles.push({ id: yo(), nombre, avatar, color: null }); guardar() },
  async personajes() { return ([['m', NOMBRES[0], av?.m, 'lima'], ['n', NOMBRES[1], av?.n, 'naranja']] as const).map(([id, nombre, a, color]) => ({ id, nombre, avatar: a ?? null, color, libre: !mundo.perfiles.some(p => p.color === color) })) },
  async elegirPersonaje(i) { const p = (await apiDemo.personajes()).find(x => x.id === i); if (!p?.libre) throw new Error('Ese personaje ya está elegido.'); mundo.perfiles.push({ id: yo(), nombre: p.nombre, avatar: p.avatar, color: p.color }); guardar() },
  async proponerReto(r) { const p = mundo.reto; if (p?.estado === 'pendiente') Object.assign(p, r, { propone: yo(), version: p.version + 1 }); else { mundo.reto = { ...r, id: nuevo(), creador: yo(), propone: yo(), version: 1, rival: null, estado: 'pendiente' }; mundo.planes = []; mundo.entrenos = []; mundo.faltas = [] } guardar() },
  async aceptarReto(_, v) { const p = mundo.reto!; if (p.version !== v) throw new Error('La propuesta cambió. Mirala de nuevo'); Object.assign(p, { estado: 'activo', rival: p.creador === yo() ? p.propone : yo(), inicio: p.inicio < hoy() ? hoy() : p.inicio }); guardar() },
  async guardarRutina(r) { mundo.rutinas = [...mundo.rutinas.filter(x => !(x.user_id === yo() && x.numero === r.numero)), { ...r, user_id: yo() }]; guardar() },
  async borrarRutina(n) { mundo.rutinas = mundo.rutinas.filter(x => !(x.user_id === yo() && x.numero === n)); guardar() },
  async guardarPlan(semana, dias) { mundo.planes = [...mundo.planes.filter(x => !(x.user_id === yo() && x.semana === semana)), { user_id: yo(), semana, dias }]; guardar() },
  async guardarEntreno(e) { mundo.entrenos = [...mundo.entrenos.filter(x => !(x.user_id === yo() && x.fecha === e.fecha && x.tipo === e.tipo)), { ...e, user_id: yo() }]; guardar() },
  async decidirFalta(f) { mundo.faltas.push({ ...f, id: nuevo(), visto: false }); guardar() },
  async verCastigo(i) { const f = mundo.faltas.find(x => x.id === i); if (f) f.visto = true; guardar() },
  async subirFoto(b, fecha) { mundo.fotos.push({ id: nuevo(), user_id: yo(), fecha, url: await url(b) }); guardar() },
  async borrarFoto(i) { mundo.fotos = mundo.fotos.filter(x => x.id !== i); guardar() },
  escuchar(cb) { oyentes.add(cb); return () => { oyentes.delete(cb) } },
}
