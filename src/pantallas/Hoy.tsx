import { useState } from 'react'
import { useDatos } from '../estado'
import { corta, DIAS, dif, diaSem, larga, lunes, mayus, media, sumar } from '../fechas'
import { castigosNuevos, faltasPendientes, hizo, marcador, num, planDe, racha, semanaDe, toca, valorDia } from '../logica'
import { Avatar, Boton, cx, Enlace, Icono, useColor } from '../ui'
import { SinReto } from './Entrar'

export function useNombreDia() { const { d } = useDatos(); return (x: string) => x === 'c' ? { t: 'Correr', s: 'Tiempo y distancia', i: 'correr' } : x === 'p' ? { t: 'Paseo', s: 'Desde 10.000 pasos', i: 'paseo' } : (r => ({ t: `Entreno ${x}`, s: r ? [r.foco, `${r.ejercicios.length} ejercicios`].filter(Boolean).join(' · ') : 'Falta armar esta rutina', i: 'pesa' }))(d.rutinas.find(r => String(r.numero) === x)) }

export function Hoy() {
  const { d, dia, sinRed } = useDatos(), nombre = useNombreDia(), color = useColor(), r = d.reto!, yo = d.yo, otro = d.otro!, [nuevoReto, setN] = useState(false)
  if (nuevoReto) return <SinReto otra={() => setN(false)} />
  const mio = marcador(d, yo.id, dia).total, suyo = marcador(d, otro.id, dia).total, sem = lunes(dia), antes = dia < r.inicio, fin = dia > r.fin
  const total = Math.ceil((dif(r.fin, lunes(r.inicio)) + 1) / 7), n = Math.min(total, Math.floor(dif(sem, lunes(r.inicio)) / 7) + 1), quedan = antes ? dif(r.inicio, dia) : dif(r.fin, dia)
  const hoyToca = toca(d, yo.id, dia), hecho = hizo(d, yo.id, dia), plan = planDe(d, yo.id, sem), prox = planDe(d, yo.id, sumar(sem, 7)), porDecidir = faltasPendientes(d, otro.id, dia), castigo = castigosNuevos(d, yo.id)
  const sigue = Array.from({ length: 13 }, (_, i) => sumar(dia, i + 1)).find(f => toca(d, yo.id, f) !== 'd'), rr = racha(d, yo.id, dia)
  const pl = (x: number, s: string) => `${num(x)} ${s}${x === 1 ? '' : 's'}`
  return <main className="pantalla">
    <header className="cabeza"><div><span className="suave">{mayus(larga(dia))}</span><h1>Hola, {yo.nombre}</h1></div><a href="#/ajustes" aria-label="Tu perfil"><Avatar p={yo} t={60} /></a></header>
    {sinRed && <p className="nota">Sin conexión. Ves lo último que se guardó.</p>}
    {castigo[0] && <a className={cx('aviso-castigo', castigo[0].estado === 'perdonada' && 'bien')} href="#/recibido"><b>{castigo[0].estado === 'perdonada' ? `${otro.nombre} te perdonó` : 'Te tocó un castigo'}</b><Icono n="sig" t={20} g={2.400} /></a>}
    {porDecidir[0] && <a className="aviso-castigo" href="#/castigo"><b>{otro.nombre} faltó el {DIAS[diaSem(porDecidir[0])].toLowerCase()}. ¿Castigo?</b><Icono n="sig" t={20} g={2.400} /></a>}
    {fin ? <section className="cuenta final"><span>Terminó el reto</span><b className="titular">{mio === suyo ? '¡Empate!' : `Ganó ${mio > suyo ? yo.nombre : otro.nombre}`}</b><p>{num(Math.max(mio, suyo))} a {num(Math.min(mio, suyo))}. {mio !== suyo && `${mio > suyo ? otro.nombre : yo.nombre} paga: `}{r.premio}</p><Enlace a="reto" v="linea">Ver el marcador</Enlace><Boton onClick={() => setN(true)}>Empezar otro reto</Boton></section>
      : <a className="cuenta" href="#/reto"><span>{antes ? 'Faltan para empezar' : 'Quedan para el final'}</span><div className="dias"><b>{quedan}</b><i>{quedan === 1 ? 'día' : 'días'}</i>
        <svg width="92" height="84" viewBox="0 0 92 84" aria-hidden><path d="M12 84V10" stroke="#1F2123" strokeWidth="5" strokeLinecap="round" /><path d="M14 12C34 2 50 24 82 12V50C50 62 34 40 14 50Z" fill="#CCF75A" stroke="#1F2123" strokeWidth="3" strokeLinejoin="round" /></svg></div>
        <div className="tramo"><i style={{ width: antes ? 0 : `${Math.max(3, 100 * dif(dia, r.inicio) / Math.max(1, dif(r.fin, r.inicio)))}%` }} /></div>
        <div className="extremos"><span>{antes ? `Empieza el ${media(r.inicio)}` : `Semana ${n} de ${total}`}</span><span>{mio === suyo ? 'Van empatados' : mio > suyo ? `Vas ${pl(mio - suyo, 'punto')} arriba` : `${otro.nombre} va ${pl(suyo - mio, 'punto')} arriba`}</span></div></a>}
    {!fin && (hoyToca !== 'd' ? <section className={cx('toca', hecho && 'hecho')}><div className="fila"><div><h2>{hecho ? 'Hecho por hoy' : 'Hoy te toca'}</h2><b className="titular">{nombre(hoyToca).t}</b><p>{hecho ? `Racha de ${pl(rr, 'entreno')}` : `${nombre(hoyToca).s} · ${valorDia(d, yo.id, dia)} puntos`}</p></div><span className="icono"><Icono n={hecho ? 'ok' : nombre(hoyToca).i} t={32} g={2.600} /></span></div>
      <Enlace a="registrar" v={hecho ? 'linea' : 'fuerte'}>{hecho ? 'Ver o corregir' : 'Registrar entreno'}</Enlace></section>
      : !plan || (diaSem(dia) >= 5 && !prox && sumar(sem, 7) <= r.fin) ? <section className="toca"><div className="fila"><div><h2>{plan ? 'Hoy descansás' : 'Todavía sin plan'}</h2><b className="titular">{plan ? 'Prepará la próxima semana' : 'Planificá tu semana'}</b></div><span className="icono"><Icono n="plan" t={30} g={2.400} /></span></div><Enlace a="plan">Hacer mi plan</Enlace></section>
        : <section className="toca"><div className="fila"><div><h2>Hoy</h2><b className="titular">Descanso</b><p>{sigue ? `Sigue ${nombre(toca(d, yo.id, sigue)).t.toLowerCase()} el ${DIAS[diaSem(sigue)].toLowerCase()}` : 'Sin entrenos por delante'}</p></div><span className="icono"><Icono n="luna" t={30} g={2.400} /></span></div></section>)}
    <section className="semana"><div className="fila"><h2 className="t">Esta semana</h2><span className="suave">{rr ? `Racha de ${pl(rr, 'entreno')}` : 'Sin racha todavía'}</span></div>
      <div className="rejilla"><span />{'LMXJVSD'.split('').map((l, i) => <span key={l} className={cx('letra', i === diaSem(dia) && 'hoy')}>{l}</span>)}
        {[yo, otro].map((p, k) => <Fila key={p.id} t={k ? p.nombre : 'Vos'} c={color(p.id)} xs={semanaDe(d, p.id, sem, dia).dias} sem={sem} />)}</div></section>
  </main>
}
const TX = { hecho: 'hecho', falta: 'sin hacer', pendiente: 'planificado', descanso: 'descanso' }
const Fila = ({ t, c, xs, sem }: { t: string; c: string; xs: (keyof typeof TX)[]; sem: string }) => <><b className="quien">{t}</b>{xs.map((x, i) => <span key={i} role="img" aria-label={`${corta(sumar(sem, i))}: ${TX[x]}`} className={cx('casilla', x, x === 'hecho' && c)}>{x === 'hecho' ? <Icono n="ok" t={20} g={3} /> : x === 'falta' ? <Icono n="no" t={18} g={2.600} /> : null}</span>)}</>
