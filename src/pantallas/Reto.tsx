import { useState } from 'react'
import { useDatos } from '../estado'
import { corta, DIAS, diaSem, lunes, media } from '../fechas'
import { castigosNuevos, faltasPendientes, hizo, marcador, MAX_CASTIGO, num, semanaDe } from '../logica'
import type { Perfil } from '../tipos'
import { Avatar, Boton, Campo, cx, Icono, ir, Paso, useColor, Volver } from '../ui'
import { useNombreDia } from './Hoy'

export function Reto() {
  const { d, dia } = useDatos(), color = useColor(), r = d.reto!, ps = [d.yo, d.otro!].sort(p => p.id === r.creador ? -1 : 1), ms = ps.map(p => marcador(d, p.id, dia)), t = ms[0].total + ms[1].total, porDecidir = faltasPendientes(d, d.otro!.id, dia).length
  const nom = (p: Perfil) => p.id === d.yo.id ? 'Vos' : p.nombre, vivo = dia >= r.inicio && dia <= r.fin, semanas = ms[0].semanas.map((s, i) => [s, ms[1].semanas[i]]).reverse()
  return <main className="pantalla sola"><Volver /><h1>El reto</h1>
    <section className="marcador"><div>{ps.map((p, i) => <div key={p.id} className={color(p.id)}><Avatar p={p} t={92} /><span>{p.nombre}</span><b>{num(ms[i].total)}</b></div>)}</div><div className="pulso" aria-hidden><i className={color(ps[0].id)} style={{ width: `${t ? Math.min(92, Math.max(8, 100 * ms[0].total / t)) : 50}%` }} /><i className={color(ps[1].id)} /></div></section>
    <section className="bloque violeta"><h2>Se juegan</h2><b className="titular">{r.premio}</b><p>{dia > r.fin ? 'Pagaba' : 'Paga'} quien termine abajo el {media(r.fin)}.</p></section>
    {vivo && <section className="bloque"><h2 className="t">La tercera perfecta vale doble</h2><div className="ciclo">{ps.map((p, i) => { const c = ms[i].ciclo, x = semanaDe(d, p.id, lunes(dia), dia); return [<b key={p.id}>{nom(p)}</b>, ...[0, 1, 2].map(j => <span key={p.id + j} className={cx(j < c || (j === c && x.perfecta) ? color(p.id) : j === c ? 'esta' : 'luego')}>{j < c ? '100 %' : j === c ? `${x.pct} %${j === 2 ? ' x2' : ''}` : j === 2 ? 'x2' : `${j + 1}.ª`}</span>)] })}</div></section>}
    <a className="boton linea entre" href={porDecidir ? '#/castigo' : '#/castigos'}><span><b>Castigos</b>{porDecidir ? ` · ${porDecidir} por decidir` : d.faltas.length ? '' : ' · ninguno'}</span><Icono n="sig" t={20} g={2.400} /></a>
    {semanas.length > 0 && <section className="bloque"><h2 className="t">Semana a semana</h2><div className="tabla"><span />{ps.map(p => <b key={p.id}>{nom(p)}</b>)}{semanas.map(([a, b]) => [<span key={a.sem}>{corta(a.sem)}</span>, ...[a, b].map((s, i) => <span key={a.sem + i} className={cx('pts', s.perfecta && color(ps[i].id))}>{s.puntos}{s.doble && <small> x2</small>}</span>)])}</div></section>}</main>
}

export function Castigo() {
  const { d, dia, api, hacer } = useDatos(), nombre = useNombreDia(), otro = d.otro!, f = faltasPendientes(d, otro.id, dia)[0], [modo, setModo] = useState<'' | 'castigo'>(''), [t, setT] = useState(''), [p, setP] = useState(0), [o, setO] = useState(false)
  if (!f) return <main className="pantalla sola"><Volver a="reto" /><h1>Nada que decidir</h1><p className="grande">{otro.nombre} no tiene faltas pendientes.</p></main>
  const x = d.planes.find(q => q.user_id === otro.id && q.semana === lunes(f))!.dias[diaSem(f)], que = x === 'c' ? 'correr' : x === 'p' ? 'un paseo' : nombre(x).t
  const decidir = async (estado: 'perdonada' | 'castigada') => { setO(true); if (await hacer(() => api.decidirFalta({ user_id: otro.id, fecha: f, estado, texto: estado === 'castigada' ? t.trim() : '', puntos: estado === 'castigada' ? p : 0 }), estado === 'castigada' ? `Castigo enviado. ${otro.nombre} lo ve al entrar.` : `Le perdonaste el ${DIAS[diaSem(f)].toLowerCase()}.`)) { setModo(''); setT(''); setP(0); ir('reto') } setO(false) }
  return <main className="pantalla sola sobre-naranja"><Volver a="reto" /><Avatar p={otro} t={104} fondo="blanco" /><h1 className="gigante">{otro.nombre} no entrenó el {DIAS[diaSem(f)].toLowerCase()}</h1><p className="grande">El {media(f)} tenía {que} en el plan y el día quedó vacío. La racha se rompió. Lo demás lo decidís vos.</p>
    {modo && <section className="bloque columna"><Campo t="Tu castigo"><textarea rows={3} maxLength={500} autoFocus value={t} placeholder="Escribí lo que le toca" onChange={e => setT(e.target.value)} /></Campo><div className="fila"><div><b>Puntos que pierde</b><small>Máximo {MAX_CASTIGO}</small></div><Paso v={p} min={0} max={MAX_CASTIGO} paso={10} poner={setP} que="puntos" /></div></section>}
    <div className="pie">{modo ? <><Boton disabled={o || (!t.trim() && !p)} onClick={() => decidir('castigada')}>Enviar castigo</Boton><Boton v="linea" onClick={() => setModo('')}>Cancelar</Boton></> : <><Boton onClick={() => setModo('castigo')}>Inventar castigo</Boton><Boton v="linea" disabled={o} onClick={() => decidir('perdonada')}>Perdonar</Boton></>}</div></main>
}

export function Recibido() {
  const { d, api, hacer } = useDatos(), c = castigosNuevos(d, d.yo.id)[0], otro = d.otro!
  if (!c) return <main className="pantalla sola"><Volver /><h1>Estás al día</h1></main>
  const mal = c.estado === 'castigada'
  return <main className={cx('pantalla sola', mal ? 'sobre-naranja' : 'sobre-violeta')}><Volver /><Avatar p={otro} t={104} fondo="blanco" /><h1 className="gigante">{mal ? `${otro.nombre} te puso un castigo` : `${otro.nombre} te perdonó`}</h1><p className="grande">Por el {DIAS[diaSem(c.fecha)].toLowerCase()} {media(c.fecha)}, que quedó sin registrar.</p>
    {mal && <section className="bloque columna">{c.texto && <p className="grande">{c.texto}</p>}{c.puntos > 0 && <div className="fila"><b>Puntos</b><b className="titular">−{c.puntos}</b></div>}</section>}
    <div className="pie"><Boton onClick={async () => { if (await hacer(() => api.verCastigo(c.id))) ir() }}>{mal ? 'Entendido' : 'Gracias'}</Boton></div></main>
}

export function Castigos() {
  const { d } = useDatos(), xs = d.faltas.filter(f => !hizo(d, f.user_id, f.fecha))
  return <main className="pantalla sola"><Volver a="reto" /><h1>Castigos</h1>{!xs.length && <p className="grande">Todavía no hay ninguno. Que siga así.</p>}
    {xs.map(f => { const p = f.user_id === d.yo.id ? d.yo : d.otro!; return <section key={f.id} className="bloque historia"><Avatar p={p} t={52} /><div><small>{p.id === d.yo.id ? 'Vos' : p.nombre} · {media(f.fecha)}</small><p>{f.estado === 'perdonada' ? 'Perdonado' : f.texto || 'Pérdida de puntos'}</p></div>{f.puntos > 0 && <b>−{f.puntos}</b>}</section> })}</main>
}
