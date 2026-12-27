import { useEffect, useLayoutEffect, useState } from 'react'
import { memoria, useApp } from './estado'
import { demo, NOMBRES } from './demo'
import { completa } from './fechas'
import { Boton, Icono, S, Volver } from './ui'
import { Dato, EditarPerfil, Pendiente, Portada, PrimerPerfil, SinReto } from './pantallas/Entrar'
import { Hoy } from './pantallas/Hoy'
import { EditarRutina, Plan, Rutinas } from './pantallas/Plan'
import { Registrar } from './pantallas/Registrar'
import { Castigo, Castigos, Recibido, Reto } from './pantallas/Reto'
import { Fotos, Progreso } from './pantallas/Progreso'
import { Recetas, UnaReceta } from './pantallas/Recetas'

const leer = () => location.hash.replace(/^#\/?/, '').split('/')
const PEST: [string, string, string, string[]][] = [['', 'Hoy', 'hoy', ['']], ['plan', 'Plan', 'plan', ['plan', 'rutinas']], ['registrar', 'Registrar entreno', 'mas', []], ['progreso', 'Progreso', 'progreso', ['progreso', 'fotos']], ['recetas', 'Recetas', 'recetas', ['recetas']]]

export function App() {
  const { fase, d, api } = useApp(), [r, setR] = useState(leer)
  useEffect(() => { const f = () => setR(leer()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useLayoutEffect(() => { scrollTo(0, 0) }, [r.join('/'), fase, d?.yo.id, d?.reto?.id, d?.reto?.estado])
  return <>{api.demo && <Barra />}{fase === 'cargando' ? <Carga /> : fase === 'fuera' ? <Portada /> : fase === 'sinPerfil' ? <PrimerPerfil key={demo.quien()} /> : <Dentro r={r} key={d!.yo.id} />}</>
}
const Carga = () => <div className="arranque"><S t={150} /></div>
function Dentro({ r }: { r: string[] }) {
  const { d, aviso } = useApp(), p = r[0], K = 'spotter-espera-' + d!.yo.id, est = d!.reto?.estado
  // Quien propuso se entera al entrar de que le aceptaron
  useEffect(() => { if (est === 'pendiente') memoria.poner(K, d!.reto!.propone === d!.yo.id ? 1 : null); else if (est === 'activo' && memoria.leer(K)) { memoria.poner(K, null); aviso(`${d!.otro?.nombre} aceptó el reto. ¡Empieza!`) } }, [est, d!.reto?.propone])
  if (p === 'ajustes') return <Ajustes />
  if (!d!.reto) return <SinReto />
  if (d!.reto.estado === 'pendiente' || !d!.otro) return <Pendiente />
  const tabs = PEST.some(x => x[3].includes(p)) && !(p !== 'fotos' && r[1])
  return <>{p === 'plan' ? <Plan /> : p === 'rutinas' ? r[1] ? <EditarRutina key={r[1]} n={Math.min(5, Math.max(1, +r[1] || 1))} /> : <Rutinas /> : p === 'registrar' ? <Registrar /> : p === 'reto' ? <Reto /> : p === 'castigo' ? <Castigo /> : p === 'castigos' ? <Castigos /> : p === 'recibido' ? <Recibido /> : p === 'progreso' ? <Progreso /> : p === 'fotos' ? <Fotos /> : p === 'recetas' ? r[1] ? <UnaReceta id={r[1]} /> : <Recetas /> : <Hoy />}
    {tabs && <nav className="tabs" aria-label="Principal">{PEST.map(([a, t, i, xs]) => i === 'mas' ? <a key={a} href="#/registrar" aria-label={t}><span><Icono n="mas" t={26} g={3} /></span></a> : <a key={a} href={'#/' + a} aria-current={xs.includes(p) ? 'page' : undefined}><Icono n={i} />{t}</a>)}</nav>}</>
}
function Ajustes() {
  const { d, api, hacer, aviso } = useApp(), r = d!.reto
  return <main className="pantalla sola"><Volver /><h1>Tu perfil</h1><EditarPerfil nombre={d!.yo.nombre} avatar={d!.yo.avatar} texto="Guardar" listo={() => aviso('Perfil guardado.')} />
    {r?.estado === 'activo' && <section className="bloque lista"><h2 className="t">El reto</h2><Dato t="Empezó" v={completa(r.inicio)} /><Dato t="Termina" v={completa(r.fin)} /><Dato t="Se juegan" v={r.premio} /><Dato t="Mínimo" v={`${r.minimo} por semana`} /></section>}
    <div className="pie"><Boton v="linea" onClick={() => { location.hash = ''; hacer(() => api.salir()) }}>Cerrar sesión</Boton></div></main>
}
function Barra() {
  const { d } = useApp(), m = demo.quien() !== 'n', q = NOMBRES[m ? 0 : 1], otro = NOMBRES[m ? 1 : 0], a = () => { location.hash = '' }
  return <div className="barra-demo"><span>Prueba · sos <b>{d?.yo.nombre ?? q}</b></span><button onClick={() => { a(); demo.otro() }}>Ver como {otro}</button><button onClick={() => { a(); d?.reto && d.rutinas.length ? demo.cero() : demo.ejemplo() }}>{d?.reto && d.rutinas.length ? 'Desde cero' : 'Con ejemplo'}</button></div>
}
