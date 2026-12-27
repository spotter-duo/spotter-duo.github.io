import type { Datos, Entreno, Falta, Plan, Reto } from './tipos.ts'
import { dif, diaSem, lunes, sumar } from './fechas.ts'

export const PASOS = 10000
export const MAX_CASTIGO = 50
export type Base = Pick<Datos, 'planes' | 'entrenos' | 'faltas'> & { reto: Reto | null }
export type EstadoDia = 'hecho' | 'falta' | 'pendiente' | 'descanso'

/** Un paseo solo cuenta desde los 10.000 pasos. */
export const cuenta = (e: Entreno) => e.tipo !== 'p' || (e.datos.pasos ?? 0) >= PASOS
export const planDe = (b: Base, u: string, sem: string) => b.planes.find(p => p.user_id === u && p.semana === sem)
export const hizo = (b: Base, u: string, f: string) => b.entrenos.some(e => e.user_id === u && e.fecha === f && cuenta(e))
export const enReto = (r: Reto | null, f: string) => !!r && r.estado === 'activo' && f >= r.inicio && f <= r.fin
export const toca = (b: Base, u: string, f: string) => { const d = planDe(b, u, lunes(f))?.dias[diaSem(f)] ?? 'd'; return enReto(b.reto, f) ? d : 'd' }

export function semanaDe(b: Base, u: string, sem: string, hoy: string) {
  const dias = Array.from({ length: 7 }, (_, i): EstadoDia => {
    const f = sumar(sem, i)
    if (toca(b, u, f) === 'd') return 'descanso'
    return hizo(b, u, f) ? 'hecho' : f < hoy ? 'falta' : 'pendiente'
  })
  const n = dias.filter(d => d !== 'descanso').length, hechos = dias.filter(d => d === 'hecho').length
  return { dias, n, hechos, pct: n ? Math.round(100 * hechos / n) : 0, perfecta: n > 0 && hechos === n }
}

/** Puntos: hasta 100 por semana. Cada tercera semana perfecta seguida vale el doble. Los castigos restan. */
export function marcador(b: Base, u: string, hoy: string) {
  const semanas: { sem: string; pct: number; puntos: number; doble: boolean; perfecta: boolean }[] = []
  let seguidas = 0, antes = 0
  if (b.reto?.estado === 'activo') {
    const ultima = lunes(hoy < b.reto.fin ? hoy : b.reto.fin)
    for (let s = lunes(b.reto.inicio); s <= ultima; s = sumar(s, 7)) {
      const x = semanaDe(b, u, s, hoy), actual = s === lunes(hoy) && hoy <= b.reto.fin
      if (actual) antes = seguidas
      if (x.perfecta) seguidas++
      else if (!actual) seguidas = 0
      const doble = x.perfecta && seguidas % 3 === 0
      semanas.push({ sem: s, pct: x.pct, perfecta: x.perfecta, doble, puntos: x.pct * (doble ? 2 : 1) })
    }
  }
  const bruto = semanas.reduce((a, s) => a + s.puntos, 0)
  const resta = b.faltas.filter(f => f.user_id === u && f.estado === 'castigada' && enReto(b.reto, f.fecha) && !hizo(b, u, f.fecha)).reduce((a, f) => a + f.puntos, 0)
  return { total: Math.max(0, bruto - resta), semanas, ciclo: antes % 3 }
}

/** Entrenos planificados seguidos sin fallar. Los descansos no la rompen. */
export function racha(b: Base, u: string, hoy: string) {
  let n = 0
  if (!b.reto) return 0
  for (let f = hoy < b.reto.fin ? hoy : b.reto.fin; f >= b.reto.inicio; f = sumar(f, -1)) {
    if (toca(b, u, f) === 'd') continue
    if (hizo(b, u, f)) n++
    else if (f < hoy) break
  }
  return n
}

/** Días planificados que quedaron vacíos y sobre los que el otro todavía no decidió. */
export function faltasPendientes(b: Base, u: string, hoy: string): string[] {
  const xs: string[] = []
  if (b.reto?.estado !== 'activo') return xs
  for (let f = b.reto.inicio; f < hoy && f <= b.reto.fin; f = sumar(f, 1))
    if (toca(b, u, f) !== 'd' && !hizo(b, u, f) && !b.faltas.some(x => x.user_id === u && x.fecha === f)) xs.push(f)
  return xs.reverse()
}
export const castigosNuevos = (b: Base, u: string): Falta[] => b.faltas.filter(f => f.user_id === u && !f.visto && !hizo(b, u, f.fecha))

export const valorDia = (b: Base, u: string, f: string) => { const n = semanaDe(b, u, lunes(f), f).n; return n && toca(b, u, f) !== 'd' ? Math.round(100 / n) : 0 }

/** Comprueba un plan antes de guardarlo. Devuelve el problema, o null si está bien. */
export function problemaPlan(nuevo: string[], viejo: Plan | undefined, sem: string, reto: Reto, hoy: string): string | null {
  const n = nuevo.filter(d => d !== 'd').length
  if (viejo) {
    const v = viejo.dias.filter(d => d !== 'd').length
    if (n < v) return `Te falta colocar ${v - n === 1 ? 'un entreno' : `${v - n} entrenos`}. Podés moverlos, no quitarlos.`
    if (n > v) return `Hay ${n - v === 1 ? 'un entreno' : `${n - v} entrenos`} de más. El plan cerrado tenía ${v}.`
    return null
  }
  const libres = Array.from({ length: 7 }, (_, i) => sumar(sem, i)).filter(f => f >= hoy && enReto(reto, f)).length
  const min = Math.min(reto.minimo, libres)
  return n < min ? `El mínimo común es ${min}. ${min - n === 1 ? 'Falta 1' : `Faltan ${min - n}`}.` : null
}

/** Una foto cada dos semanas desde el inicio. Si se salta una, no pasa nada. */
export function proximaFoto(reto: Reto | null, fechas: string[], hoy: string): string | null {
  if (!reto) return null
  if (hoy < reto.inicio) return reto.inicio
  const k = Math.floor(dif(hoy, reto.inicio) / 14), ini = sumar(reto.inicio, k * 14)
  const f = fechas.some(x => x >= ini) ? sumar(ini, 14) : ini
  return f > reto.fin ? null : f
}

export interface Marca { fecha: string; v: number }
/** Mejor marca por día de cada ejercicio (kg) y del ritmo al correr (segundos por km). */
export function progreso(entrenos: Entreno[]) {
  const m = new Map<string, { nombre: string; xs: Marca[] }>(), run: Marca[] = []
  for (const e of [...entrenos].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    if (e.tipo === 'c' && e.datos.km && e.datos.segundos) run.push({ fecha: e.fecha, v: Math.round(e.datos.segundos / e.datos.km) })
    for (const x of e.datos.ejercicios ?? []) {
      const kg = x.kg.filter((k): k is number => k != null), v = Math.max(...kg)
      if (!kg.length || v <= 0) continue
      const k = x.n.trim().toLowerCase(), y = m.get(k) ?? { nombre: x.n.trim(), xs: [] }
      y.xs.push({ fecha: e.fecha, v }); m.set(k, y)
    }
  }
  return { ejercicios: [...m.values()].sort((a, b) => b.xs.length - a.xs.length || a.nombre.localeCompare(b.nombre)), run }
}
export const ultimosPesos = (entrenos: Entreno[], u: string, ej: string) =>
  [...entrenos].filter(e => e.user_id === u && e.tipo === 'g').sort((a, b) => b.fecha.localeCompare(a.fecha))
    .flatMap(e => e.datos.ejercicios ?? []).find(x => x.n.trim().toLowerCase() === ej.trim().toLowerCase())?.kg

export const num = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' as any })
export const leerNum = (t: string) => { const v = parseFloat(t.replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : null }
/** "32", "32:10" o "1:05:00" en segundos */
export function leerTiempo(t: string) { const p = t.trim().split(':').map(Number); if (!t.trim() || p.some(x => !Number.isFinite(x) || x < 0) || p.length > 3) return null; return p.length === 1 ? p[0] * 60 : p.reduce((a, x) => a * 60 + x, 0) || null }
export const ritmo = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
