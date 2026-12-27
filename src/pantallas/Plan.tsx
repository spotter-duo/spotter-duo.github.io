import { useEffect, useState } from 'react'
import { useDatos } from '../estado'
import { DIAS, diaSem, lunes, media, sumar } from '../fechas'
import { enReto, hizo, num, planDe, problemaPlan } from '../logica'
import type { Ejercicio } from '../tipos'
import { Borrar, Boton, Campo, cx, Enlace, Icono, ir, Volver } from '../ui'

const Pestanas = ({ v }: { v: string }) => <nav className="segmentos" aria-label="Plan" style={{ gridTemplateColumns: '1fr 1fr' }}><a href="#/plan" aria-current={v === 'plan' ? 'page' : undefined}>La semana</a><a href="#/rutinas" aria-current={v === 'rutinas' ? 'page' : undefined}>Mis entrenos</a></nav>

export function Plan() {
  const { d, dia, api, hacer } = useDatos(), r = d.reto!, yo = d.yo.id, esta = lunes(dia), sig = sumar(esta, 7), hayEsta = !!planDe(d, yo, esta), sirveEsta = r.inicio <= sumar(esta, 6), sirveSig = sig <= r.fin
  const [sem, setSem] = useState(() => sirveSig && (!sirveEsta || (hayEsta && diaSem(dia) >= 5)) ? sig : esta), viejo = planDe(d, yo, sem), firma = viejo?.dias.join()
  const fijo = (i: number) => { const f = sumar(sem, i); return f < dia || !enReto(r, f) || (viejo && hizo(d, yo, f)) }
  const inicial = () => viejo?.dias ?? (d.planes.filter(p => p.user_id === yo && p.semana < sem).sort((a, b) => b.semana.localeCompare(a.semana))[0]?.dias ?? Array(7).fill('d')).map((x, i) => fijo(i) ? 'd' : x)
  const [dias, setDias] = useState(inicial), [o, setO] = useState(false)
  useEffect(() => setDias(inicial()), [sem, firma])
  const n = dias.filter(x => x !== 'd').length, problema = problemaPlan(dias, viejo, sem, r, dia), cambio = !viejo || dias.join() !== firma
  return <main className="pantalla"><div className="cabeza"><h1>{sem === esta ? 'Tu semana' : 'Tu próxima semana'}</h1>{sirveEsta && sirveSig && <button className="redondo" aria-label={sem === esta ? 'Ver la próxima semana' : 'Ver esta semana'} onClick={() => setSem(sem === esta ? sig : esta)}><Icono n={sem === esta ? 'sig' : 'atras'} g={2.400} /></button>}</div>
    <p className="suave bajo">Del {media(sem)} al {media(sumar(sem, 6))}</p><Pestanas v="plan" />
    <section className="bloque dias-plan">{DIAS.map((nom, i) => { const f = fijo(i), hecho = !!viejo && dias[i] !== 'd' && hizo(d, yo, sumar(sem, i)), t = dias[i]
      return <div key={nom}><label htmlFor={'d' + i}>{nom}{hecho && <Icono n="ok" t={18} g={3} />}</label><select id={'d' + i} disabled={f} value={t} className={cx(t === 'd' ? 'd' : t === 'c' ? 'c' : t === 'p' ? 'p' : 'g')} onChange={e => setDias(dias.map((x, j) => j === i ? e.target.value : x))}>
        <option value="d">Descanso</option>{[...new Set([...d.rutinas.map(x => String(x.numero)), ...(/\d/.test(t) ? [t] : [])])].sort().map(x => <option key={x} value={x}>Entreno {x}</option>)}<option value="c">Correr</option><option value="p">Paseo</option></select></div> })}</section>
    {!d.rutinas.length && <p className="nota">Para poner días de gimnasio, primero <a href="#/rutinas/1">armá tu Entreno 1</a>.</p>}
    <section className="bloque violeta resumen"><b>{n}</b><p><strong>{n === 1 ? 'entreno planificado' : 'entrenos planificados'}</strong><br />{problema ?? (n ? `Cada uno vale ${num(Math.round(1000 / n) / 10)} puntos.` : '')}</p></section>
    <Boton disabled={o || !!problema || !cambio} onClick={async () => { setO(true); await hacer(() => api.guardarPlan(sem, dias, !viejo), viejo ? 'Plan cambiado.' : 'Semana cerrada. ¡A por ella!'); setO(false) }}>{viejo ? cambio ? 'Guardar cambios' : 'Semana cerrada' : 'Cerrar mi semana'}</Boton>
    <p className="suave centro">{viejo ? 'Podés mover entrenos a otro día, pero no quitarlos.' : 'Después podés mover días, pero no quitar entrenos.'}</p></main>
}

export function Rutinas() {
  const { d } = useDatos(), libre = [1, 2, 3, 4, 5].find(n => !d.rutinas.some(r => r.numero === n))
  return <main className="pantalla"><h1>Mis entrenos</h1><Pestanas v="rutinas" /><p className="suave">Armás cada rutina una sola vez. Después solo anotás los pesos.</p>
    {d.rutinas.map(r => <a key={r.numero} className="rutina" href={'#/rutinas/' + r.numero}><i className={['lima', 'violeta', 'naranja'][(r.numero - 1) % 3]}>{r.numero}</i><span><b>Entreno {r.numero}</b><small>{[r.foco, `${r.ejercicios.length} ${r.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'}`].filter(Boolean).join(' · ')}</small></span><Icono n="sig" t={20} g={2.400} /></a>)}
    {libre && <Enlace a={'rutinas/' + libre} v="punteado"><Icono n="mas" t={20} g={2.600} />Añadir entreno</Enlace>}</main>
}

type Fila = { n: string; s: string; r: string; k: number }
let k = 0
const fila = (e?: Ejercicio): Fila => ({ n: e?.n ?? '', s: String(e?.s ?? 3), r: String(e?.r ?? 10), k: ++k })
export function EditarRutina({ n }: { n: number }) {
  const { d, api, hacer, aviso } = useDatos(), r = d.rutinas.find(x => x.numero === n), [foco, setFoco] = useState(r?.foco ?? ''), [xs, setXs] = useState<Fila[]>(() => r?.ejercicios.length ? r.ejercicios.map(fila) : [fila(), fila(), fila()]), [o, setO] = useState(false)
  const pon = (i: number, c: 'n' | 's' | 'r', v: string) => setXs(xs.map((x, j) => j === i ? { ...x, [c]: v } : x)), usada = d.planes.some(p => p.user_id === d.yo.id && p.semana >= lunes(new Date().toISOString().slice(0, 10)) && p.dias.includes(String(n)))
  return <main className="pantalla sola"><Volver a="rutinas" /><h1>Entreno {n}</h1>
    <form className="columna llena" onSubmit={async e => { e.preventDefault(); const ej = xs.filter(x => x.n.trim()).map(x => ({ n: x.n.trim(), s: Math.min(10, Math.max(1, parseInt(x.s) || 1)), r: Math.min(100, Math.max(1, parseInt(x.r) || 1)) })); if (!ej.length) return aviso('Escribí al menos un ejercicio.'); setO(true); if (await hacer(() => api.guardarRutina({ numero: n, foco: foco.trim(), ejercicios: ej }), 'Rutina guardada.')) ir('rutinas'); setO(false) }}>
      <Campo t="Qué trabajás"><input value={foco} maxLength={80} placeholder="Pecho y hombro" onChange={e => setFoco(e.target.value)} /></Campo>
      <section className="bloque ejercicios"><div className="cab"><span>Ejercicio</span><span>Series</span><span>Reps</span><span /></div>
        {xs.map((x, i) => <div key={x.k}><input aria-label={`Ejercicio ${i + 1}`} placeholder="Escribí el ejercicio" maxLength={60} value={x.n} onChange={e => pon(i, 'n', e.target.value)} /><input aria-label="Series" inputMode="numeric" maxLength={2} value={x.s} onChange={e => pon(i, 's', e.target.value)} /><input aria-label="Repeticiones" inputMode="numeric" maxLength={3} value={x.r} onChange={e => pon(i, 'r', e.target.value)} /><button type="button" aria-label={`Quitar ${x.n || 'ejercicio'}`} onClick={() => setXs(xs.filter((_, j) => j !== i))}><Icono n="no" t={18} /></button></div>)}
        {xs.length < 15 && <Boton v="suave" onClick={() => setXs([...xs, fila()])}>Añadir ejercicio</Boton>}</section>
      <div className="pie"><Boton type="submit" disabled={o}>Guardar entreno</Boton>{r && <Borrar className="boton texto" que={`el Entreno ${n}`} disabled={usada} si={async () => { if (await hacer(() => api.borrarRutina(n), 'Rutina borrada.')) ir('rutinas') }}>{usada ? 'Está en tu plan: no se puede borrar' : 'Borrar este entreno'}</Borrar>}</div></form></main>
}
