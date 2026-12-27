import { useEffect, useMemo, useState } from 'react'
import { memoria, useDatos } from '../estado'
import { DIAS, diaSem, sumar } from '../fechas'
import { cuenta, enReto, hizo, leerNum, leerTiempo, num, PASOS, racha, ritmo, toca, ultimosPesos, valorDia } from '../logica'
import type { Entreno, Tipo } from '../tipos'
import { Boton, Campo, cx, Enlace, Icono, ir, Segmentos, Volver } from '../ui'

interface Borrador { min: string; kg: Record<string, string[]>; t: string; km: string; pasos: string }
const kgT = (v: number | null | undefined) => v == null ? '' : String(v).replace('.', ',')

export function Registrar() {
  const { d, dia } = useDatos(), [ayer, setAyer] = useState(false), f = ayer ? sumar(dia, -1) : dia, plan = toca(d, d.yo.id, f), ya = d.entrenos.filter(e => e.user_id === d.yo.id && e.fecha === f)
  const deInicio = (): Tipo => ya[0]?.tipo ?? (plan === 'c' || plan === 'p' ? plan : 'g'), [tipo, setTipo] = useState<Tipo>(deInicio)
  const rutIni = () => ya.find(e => e.tipo === 'g')?.rutina ?? (/\d/.test(plan) ? +plan : d.rutinas[0]?.numero ?? 1), [rut, setRut] = useState<number>(rutIni)
  useEffect(() => { setTipo(deInicio()); setRut(rutIni()) }, [f])
  return <main className="pantalla sola"><Volver /><div className="cabeza"><h1>{ayer ? '¿Qué hiciste ayer?' : '¿Qué hiciste hoy?'}</h1></div>
    <Segmentos nombre="Tipo de entreno" v={tipo} poner={setTipo} xs={[['g', 'Gimnasio'], ['c', 'Correr'], ['p', 'Paseo']]} />
    {tipo === 'g' && (d.rutinas.length ? <div className="chips" role="group" aria-label="Rutina">{d.rutinas.map(r => <button key={r.numero} aria-pressed={r.numero === rut} onClick={() => setRut(r.numero)}>Entreno {r.numero}</button>)}</div>
      : <section className="bloque vacio"><b>Primero armá tu rutina</b><p>Se hace una sola vez. Después solo cambiás los pesos.</p><Enlace a="rutinas/1">Armar mi Entreno 1</Enlace></section>)}
    {(tipo !== 'g' || d.rutinas.some(r => r.numero === rut)) && <Formulario key={`${f}${tipo}${tipo === 'g' ? rut : ''}`} f={f} tipo={tipo} rut={rut} />}
    <button className="otro-dia" onClick={() => setAyer(!ayer)}>{ayer ? 'Registrar el de hoy' : 'Me olvidé de registrar ayer'}</button></main>
}

function Formulario({ f, tipo, rut }: { f: string; tipo: Tipo; rut: number }) {
  const { d, api, dia, hacer, aviso } = useDatos(), yo = d.yo.id, r = d.rutinas.find(x => x.numero === rut), ya = d.entrenos.find(e => e.user_id === yo && e.fecha === f && e.tipo === tipo && (tipo !== 'g' || e.rutina === rut)), K = `spotter-borrador-${yo}-${f}-${tipo}${tipo === 'g' ? rut : ''}`
  const [b, setB] = useState<Borrador>(() => memoria.leer<Borrador>(K) ?? { min: ya?.minutos ? String(ya.minutos) : '', t: ya?.datos.segundos ? ritmo(ya.datos.segundos) : '', km: kgT(ya?.datos.km), pasos: ya?.datos.pasos ? String(ya.datos.pasos) : '',
    kg: Object.fromEntries((r?.ejercicios ?? []).map(e => { const u = ya?.datos.ejercicios?.find(x => x.n === e.n)?.kg ?? ultimosPesos(d.entrenos, yo, e.n) ?? []; return [e.n, Array.from({ length: e.s }, (_, i) => kgT(u[i] ?? (ya ? null : u.at(-1))))] })) })
  const [o, setO] = useState(false), pon = (x: Partial<Borrador>) => setB(a => { const n = { ...a, ...x }; memoria.poner(K, n); return n })
  const seg = leerTiempo(b.t), km = leerNum(b.km), pasos = parseInt(b.pasos.replace(/\D/g, '')) || 0
  const e: Entreno = useMemo(() => ({ user_id: yo, fecha: f, tipo, rutina: tipo === 'g' ? rut : null, minutos: tipo === 'g' ? Math.min(1440, parseInt(b.min) || 0) || null : tipo === 'c' && seg ? Math.round(seg / 60) : null,
    datos: tipo === 'g' ? { ejercicios: r?.ejercicios.map(x => ({ n: x.n, r: x.r, kg: Array.from({ length: x.s }, (_, i) => leerNum(b.kg[x.n]?.[i] ?? '')) })) } : tipo === 'c' ? { segundos: seg ?? undefined, km: km || undefined } : { pasos } }), [b, r])
  const planificado = toca(d, yo, f) !== 'd', sumado = hizo(d, yo, f), vale = cuenta(e) && planificado && !sumado ? valorDia(d, yo, f) : 0
  const guardar = async () => {
    if (tipo === 'c' && !seg) return aviso('Escribí el tiempo, por ejemplo 32:00.')
    if (tipo === 'p' && !pasos) return aviso('Escribí cuántos pasos diste.')
    if (tipo === 'g' && !e.minutos) return aviso('Falta la duración del entreno.')
    setO(true); const otro = [...d.entrenos.filter(x => !(x.user_id === yo && x.fecha === f && x.tipo === tipo)), e], n = racha({ ...d, entrenos: otro }, yo, dia)
    if (await hacer(() => api.guardarEntreno(e), vale ? `+${vale} puntos. Racha de ${n}.` : 'Guardado.')) { memoria.poner(K, null); if (vale) navigator.vibrate?.([14, 40, 22]); ir() }
    setO(false)
  }
  return <>
    {tipo === 'g' && <section className="bloque pesos">{r!.ejercicios.map(x => <div key={x.n}><div className="fila"><b>{x.n}</b><span className="suave">{x.s} {x.s === 1 ? 'serie' : 'series'} de {x.r}</span></div>
      <div className="series">{Array.from({ length: x.s }, (_, i) => <label key={i}><input inputMode="decimal" maxLength={6} aria-label={`${x.n}, serie ${i + 1}, kilos`} value={b.kg[x.n]?.[i] ?? ''} onFocus={ev => ev.target.select()} onChange={ev => { const v = ev.target.value; pon({ kg: { ...b.kg, [x.n]: Array.from({ length: x.s }, (_, j) => j === i ? v : b.kg[x.n]?.[j] ?? '') } }) }} /><i>kg</i></label>)}</div></div>)}</section>}
    {tipo === 'c' && <section className="bloque columna"><Campo t="Tiempo corriendo"><input className="enorme" inputMode="text" placeholder="32:00" value={b.t} onChange={x => pon({ t: x.target.value })} /></Campo><Campo t="Distancia en km (opcional)"><input className="enorme" inputMode="decimal" placeholder="5" value={b.km} onChange={x => pon({ km: x.target.value })} /></Campo>
      {!!seg && !!km && <div className="ritmo"><span>Ritmo</span><b>{ritmo(seg / km)} min/km</b></div>}</section>}
    {tipo === 'p' && <section className="bloque columna"><Campo t="Pasos"><input className="enorme" inputMode="numeric" placeholder="10000" value={b.pasos} onChange={x => pon({ pasos: x.target.value })} /></Campo><div className="tramo violeta"><i style={{ width: `${Math.min(100, 100 * pasos / PASOS)}%` }} /></div><b>{pasos >= PASOS ? 'Cuenta como entreno.' : `Faltan ${num(PASOS - pasos)} pasos para que cuente.`}</b></section>}
    {!planificado && enReto(d.reto, f) && <p className="nota">{DIAS[diaSem(f)]} era descanso, así que no suma puntos. Para que cuente, <a href="#/plan">mové un entreno a este día</a> antes de guardarlo.</p>}
    <div className="pie">{tipo === 'g' && <div className="fila duracion"><label htmlFor="dur">Duración total (min)</label><input id="dur" inputMode="numeric" maxLength={4} value={b.min} onChange={x => pon({ min: x.target.value })} /></div>}
      <Boton className={cx('guardar')} disabled={o} onClick={guardar}>{o ? 'Guardando…' : ya ? 'Guardar cambios' : 'Guardar entreno'}{vale > 0 ? <i>+{vale}</i> : sumado ? <Icono n="ok" t={24} g={3} /> : null}</Boton></div></>
}
