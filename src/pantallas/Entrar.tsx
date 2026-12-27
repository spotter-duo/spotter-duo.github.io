import { useEffect, useState } from 'react'
import { useApp } from '../estado'
import type { Personaje } from '../tipos'
import { completa, sumar } from '../fechas'
import { Avatar, Boton, Campo, cx, Icono, Paso, reducir, S } from '../ui'

export function Portada() {
  const { api, hacer, aviso } = useApp(), [modo, setModo] = useState<'' | 'crear' | 'entrar'>(''), [c, setC] = useState(''), [p, setP] = useState(''), [ocupado, setO] = useState(false)
  const instalada = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone
  return <div className="portada">
    <svg className="equipo" viewBox="0 24 390 372" aria-hidden><path d="M0 0H390V350Q195 440 0 350Z" fill="#BDB2F5" /><circle cx="312" cy="78" r="96" fill="#D3CBFA" />
      <g transform="translate(118 122) rotate(-28) scale(1.05)"><rect x="-70" y="-7" width="140" height="14" rx="5" fill="#5137C4" /><g fill="#1F2123"><rect x="-78" y="-38" width="26" height="76" rx="9" /><rect x="-100" y="-26" width="20" height="52" rx="8" /><rect x="52" y="-38" width="26" height="76" rx="9" /><rect x="80" y="-26" width="20" height="52" rx="8" /></g></g>
      <g transform="translate(262 214)"><path d="M-30 14L-44 -44Q-48 -72 -20 -72H20Q48 -72 44 -44L30 14" fill="none" stroke="#1F2123" strokeWidth="19" strokeLinejoin="round" /><circle cy="56" r="64" fill="#CCF75A" /><path d="M-40 106H40A64 64 0 0 1 -40 106Z" fill="#1F2123" /><text y="68" textAnchor="middle" fontWeight="900" fontSize="38" fill="#1F2123">16</text></g>
      <g transform="translate(92 292)"><circle r="52" fill="#FF9A4D" /><circle r="36" fill="#F6F6F8" /><path d="M0 0V-22M0 0L14 9" stroke="#1F2123" strokeWidth="6" strokeLinecap="round" /><rect x="-10" y="-68" width="20" height="16" rx="5" fill="#1F2123" /></g></svg>
    <main><h1>Spotter</h1><p>Cada uno con su plan, en el mismo reto.</p>
      {!modo ? <div className="pie">{!instalada && !api.demo && <p className="nota">Instalala antes de entrar. En iPhone: Compartir y “Añadir a pantalla de inicio”. En Android: menú y “Instalar aplicación”.</p>}
        <Boton onClick={() => setModo('crear')}>Crear mi cuenta</Boton><Boton v="linea" onClick={() => setModo('entrar')}>Ya tengo cuenta</Boton></div>
        : <form className="pie" onSubmit={async e => { e.preventDefault(); if (modo === 'crear' && p.length < 8) return aviso('La contraseña tiene que tener al menos 8 caracteres.'); setO(true); await hacer(() => modo === 'crear' ? api.registrarse(c.trim(), p) : api.entrar(c.trim(), p)); setO(false) }}>
          <Campo t="Correo"><input type="email" required autoComplete="email" value={c} onChange={e => setC(e.target.value)} /></Campo>
          <Campo t={modo === 'crear' ? 'Contraseña (8 caracteres o más)' : 'Contraseña'}><input type="password" required autoComplete={modo === 'crear' ? 'new-password' : 'current-password'} value={p} onChange={e => setP(e.target.value)} /></Campo>
          <Boton type="submit" disabled={ocupado}>{ocupado ? 'Un momento…' : modo === 'crear' ? 'Crear cuenta' : 'Entrar'}</Boton><Boton v="texto" onClick={() => setModo('')}>Volver</Boton></form>}
    </main></div>
}

export function EditarPerfil({ nombre = '', avatar = null, texto, listo }: { nombre?: string; avatar?: string | null; texto: string; listo?: () => void }) {
  const { api, d, hacer, aviso } = useApp(), [n, setN] = useState(nombre), [b, setB] = useState<Blob | null>(null), [u, setU] = useState(avatar), [o, setO] = useState(false)
  useEffect(() => { if (!b) return; const x = URL.createObjectURL(b); setU(x); return () => URL.revokeObjectURL(x) }, [b])
  return <form className="columna" onSubmit={async e => { e.preventDefault(); if (!n.trim()) return; setO(true); if (await hacer(() => api.guardarPerfil(n.trim(), b))) listo?.(); setO(false) }}>
    {d?.yo.color ? <div className="elegir-avatar fijo"><Avatar p={d.yo} t={132} /></div> : <label className="elegir-avatar"><Avatar p={{ id: d?.yo.id, nombre: n || '?', avatar: u }} t={132} /><span>{u ? 'Cambiar avatar' : 'Poner mi avatar'}</span><input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) try { setB(await reducir(f, 400, 'image/png', true)) } catch (x) { aviso((x as Error).message) } }} /></label>}
    <Campo t="Tu nombre"><input value={n} maxLength={40} required onChange={e => setN(e.target.value)} /></Campo>
    <Boton type="submit" disabled={o || !n.trim()}>{o ? 'Guardando…' : texto}</Boton></form>
}
export function PrimerPerfil() {
  const { api, hacer, aviso } = useApp(), [xs, setXs] = useState<Personaje[] | null>(null), [v, setV] = useState(''), [o, setO] = useState(false), p = xs?.find(x => x.id === v)
  const leer = () => api.personajes().then(x => { setXs(x); const l = x.filter(y => y.libre); if (l.length === 1) setV(l[0].id) }).catch(e => aviso(e.message))
  useEffect(() => { leer() }, [])
  if (!xs) return <main className="pantalla sola"><h1>¿Quién sos?</h1><div className="pie"><Boton v="texto" onClick={leer}>Volver a intentar</Boton></div></main>
  if (!xs.length) return <main className="pantalla sola"><h1>¿Quién sos?</h1><p className="suave">La otra persona ve tu nombre y tu avatar.</p><EditarPerfil texto="Seguir" /></main>
  return <main className="pantalla sola"><h1 className="gigante">¿Quién sos?</h1><p className="grande">Elegí tu personaje. Es el que ve la otra persona.</p>
    <div className="personajes" role="group" aria-label="Personaje">{xs.map(x => <button key={x.id} disabled={!x.libre} aria-pressed={x.id === v} className={cx(x.color, !!v && x.id !== v && 'apagado')} onClick={() => setV(x.id)}>{x.avatar ? <img src={x.avatar} alt="" /> : <i>{x.nombre.charAt(0)}</i>}<b>{x.nombre}{!x.libre && <small>Ya está dentro</small>}</b></button>)}</div>
    <div className="pie"><Boton disabled={!p?.libre || o} onClick={async () => { setO(true); if (!await hacer(() => api.elegirPersonaje(v))) leer(); setO(false) }}>{p ? `Entrar como ${p.nombre}` : 'Elegí uno'}</Boton></div></main>
}

/** El nombre del otro, aunque todavía no haya entrado. */
function useOtro() {
  const { api, d } = useApp(), [n, setN] = useState('')
  useEffect(() => { if (!d!.otro) api.personajes().then(xs => setN(xs.find(x => x.color !== d!.yo.color)?.nombre ?? '')).catch(() => {}) }, [!d!.otro])
  return d!.otro?.nombre ?? (n || 'la otra persona')
}
export function SinReto({ otra }: { otra?: () => void }) {
  const { d } = useApp(), [m, setM] = useState(false), otro = useOtro()
  if (m) return <ArmarReto volver={() => setM(false)} />
  return <main className="pantalla sola"><div className="cabeza"><h1>Hola, {d!.yo.nombre}</h1><Avatar p={d!.yo} t={60} /></div><p className="grande">Todavía no hay reto. Proponé las fechas y el premio: a {otro} le aparece al entrar y, cuando acepta, queda acordado.</p>
    <div className="pie"><Boton onClick={() => setM(true)}>Proponer un reto</Boton>{otra && <Boton v="texto" onClick={otra}>Volver</Boton>}</div></main>
}
export function ArmarReto({ volver }: { volver: () => void }) {
  const { api, d, dia, hacer, aviso } = useApp(), r = d!.reto?.estado === 'pendiente' ? d!.reto : null, otro = useOtro(), contra = !!r && r.propone !== d!.yo.id
  const [ini, setI] = useState(r && r.inicio > dia ? r.inicio : dia), [fin, setF] = useState(r?.fin ?? ''), [pre, setP] = useState(r?.premio ?? ''), [min, setM] = useState(r?.minimo ?? 3), [o, setO] = useState(false)
  const igual = !!r && ini === r.inicio && fin === r.fin && pre.trim() === r.premio && min === r.minimo
  return <main className="pantalla sola"><button className="volver" onClick={volver}><Icono n="atras" t={22} g={2.400} />Volver</button><h1>{contra ? 'Proponé un cambio' : r ? 'Cambiar la propuesta' : 'Armá el reto'}</h1>
    <form className="columna llena" onSubmit={async e => { e.preventDefault(); if (fin < sumar(ini, 6)) return aviso('El reto tiene que durar al menos una semana.'); setO(true); if (await hacer(() => api.proponerReto({ inicio: ini, fin, premio: pre.trim(), minimo: min }), 'Propuesta enviada.')) volver(); setO(false) }}>
      <section className="bloque violeta"><div className="dos"><Campo t="Empieza"><input type="date" required min={dia} value={ini} onChange={e => setI(e.target.value)} /></Campo><Campo t="Termina"><input type="date" required min={ini} value={fin} onChange={e => setF(e.target.value)} /></Campo></div>
        <Campo t="Qué se juegan"><input required maxLength={200} placeholder="Escribí el premio" value={pre} onChange={e => setP(e.target.value)} /></Campo></section>
      <section className="bloque fila"><div><b>Mínimo por semana</b><small>Entrenos para los dos</small></div><Paso v={min} min={1} max={7} poner={setM} que="entrenos" /></section>
      <div className="pie"><p className="nota">No empieza nada hasta que {otro} acepte. Desde ese momento, la fecha y el premio quedan cerrados.</p><Boton type="submit" disabled={o || !fin || !pre.trim() || igual}>Enviar a {otro}</Boton></div></form></main>
}
const Condiciones = () => { const r = useApp().d!.reto!; return <section className="bloque lista"><Dato t="Empieza" v={completa(r.inicio)} /><Dato t="Termina" v={completa(r.fin)} /><Dato t="Se juegan" v={r.premio} /><Dato t="Mínimo" v={`${r.minimo} por semana`} /></section> }
/** Propuesta en el aire: uno espera, el otro acepta o responde con otras condiciones. */
export function Pendiente() {
  const { d, api, dia, hacer, aviso } = useApp(), r = d!.reto!, yo = d!.yo, otro = d!.otro, nombre = useOtro(), [ed, setEd] = useState(false), [o, setO] = useState(false)
  if (ed) return <ArmarReto volver={() => setEd(false)} />
  if (r.propone === yo.id || !otro) {
    const url = location.origin + location.pathname, avisar = async () => { const text = 'Te propuse un reto en Spotter. Entrá para verlo.'; try { if (navigator.share) await navigator.share({ title: 'Spotter', text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); aviso('Mensaje copiado.') } } catch (e) { if ((e as Error).name !== 'AbortError') aviso('No se pudo compartir desde acá.') } }
    return <main className="pantalla sola">{otro && <Avatar p={otro} t={104} />}<h1 className="gigante">Falta que {nombre} acepte</h1><p className="grande">{otro ? 'Le aparece al abrir Spotter. Puede aceptar o proponerte otras fechas.' : `${nombre} todavía no entró a Spotter. Tu propuesta le aparece apenas elija su personaje.`}</p><Condiciones />
      <div className="pie"><Boton onClick={avisar}>{otro ? 'Avisarle' : 'Mandarle la app'} a {nombre}</Boton><Boton v="linea" onClick={() => setEd(true)}>Cambiar la propuesta</Boton></div></main>
  }
  return <main className="pantalla sola reta"><div className={cx('retador', otro.color)}>{otro.avatar ? <img src={otro.avatar} alt="" /> : <S t={200} />}</div><h1>{r.version === 1 ? `${yo.nombre}, ${otro.nombre} te reta` : `${otro.nombre} propone un cambio`}</h1><Condiciones />
    {r.inicio < dia && <p className="nota">La fecha de inicio ya pasó: si aceptás, empieza hoy.</p>}
    <div className="pie"><Boton disabled={o} onClick={async () => { setO(true); await hacer(() => api.aceptarReto(r.id, r.version), '¡Reto acordado!'); setO(false) }}>Acepto el reto</Boton><Boton v="linea" onClick={() => setEd(true)}>Proponer un cambio</Boton></div></main>
}
export const Dato = ({ t, v }: { t: string; v: string }) => <div className="dato"><span>{t}</span><b>{v}</b></div>
