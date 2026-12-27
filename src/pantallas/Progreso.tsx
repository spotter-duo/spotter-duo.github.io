import { useEffect, useMemo, useRef, useState } from 'react'
import { useDatos } from '../estado'
import { corta, dif, larga, lunes, mayus, media } from '../fechas'
import { num, progreso, proximaFoto, ritmo, type Marca } from '../logica'
import { Borrar, Boton, cx, Icono, reducir, Segmentos } from '../ui'

const Pest = ({ v }: { v: string }) => <nav className="segmentos" aria-label="Progreso" style={{ gridTemplateColumns: '1fr 1fr' }}><a href="#/progreso" aria-current={v === 'e' ? 'page' : undefined}>Ejercicios</a><a href="#/fotos" aria-current={v === 'f' ? 'page' : undefined}>Fotos</a></nav>

export function Progreso() {
  const { d } = useDatos(), p = useMemo(() => progreso(d.entrenos.filter(e => e.user_id === d.yo.id)), [d]), xs = [...p.ejercicios.map(e => ({ ...e, run: false })), ...(p.run.length ? [{ nombre: 'Correr', xs: p.run, run: true }] : [])], [q, setQ] = useState(''), s = xs.find(x => x.nombre === q) ?? xs[0]
  const v = (x: Marca, run: boolean) => run ? ritmo(x.v) : `${num(x.v)} kg`
  const dife = (x: { xs: Marca[]; run: boolean }) => { const k = x.xs.at(-1)!.v - x.xs[0].v; return x.run ? k < 0 ? `${ritmo(-k)} menos por km` : k > 0 ? `${ritmo(k)} más por km` : 'Igual que al empezar' : k > 0 ? `+${num(k)} kg` : k < 0 ? `−${num(-k)} kg` : x.xs.length > 1 ? 'Igual que al empezar' : 'Primera marca' }
  return <main className="pantalla"><h1>Tu progreso</h1><Pest v="e" />
    {!s ? <section className="bloque vacio"><b>Acá vas a ver cómo subís</b><p>Aparece con tu primer entreno con pesos o tu primera carrera con distancia.</p></section> : <>
      <section className="grafica"><div className="fila"><div><h2>{s.nombre}</h2><b className="marca">{v(s.xs.at(-1)!, s.run)}{s.run && <small> min/km</small>}</b></div>{s.xs.length > 1 && <i>{dife(s)}</i>}</div><Barras xs={s.xs} run={s.run} /></section>
      <section className="bloque ejs">{xs.map(x => <button key={x.nombre} aria-pressed={x === s} onClick={() => { setQ(x.nombre); scrollTo({ top: 0, behavior: 'smooth' }) }}><span><b>{x.nombre}</b><small>{x.xs.length} {x.xs.length === 1 ? 'registro' : 'registros'}</small></span><span><b>{v(x.xs.at(-1)!, x.run)}</b><small>{dife(x)}</small></span></button>)}</section></>}</main>
}
function Barras({ xs, run }: { xs: Marca[]; run: boolean }) {
  const u = xs.slice(-7), max = Math.max(...u.map(x => x.v)), min = Math.min(...u.map(x => x.v)), base = max === min ? 0 : min - (max - min) * .9, mejor = run ? min : max, ul = u.findLastIndex(x => x.v === mejor)
  return <svg viewBox="0 0 312 194" role="img" aria-label={u.map(x => `${corta(x.fecha)}: ${run ? ritmo(x.v) : num(x.v) + ' kilos'}`).join(', ')}>{u.map((x, i) => { const h = 26 + 112 * (x.v - base) / (max - base || 1), l = 4 + i * 44.500; return <g key={x.fecha}><rect x={l} y={168 - h} width="34" height={h} rx="10" className={i === ul ? 'top' : ''} /><text x={l + 17} y={160 - h} className="v">{run ? ritmo(x.v) : num(x.v)}</text><text x={l + 17} y="187">{corta(x.fecha)}</text></g> })}</svg>
}

export function Fotos() {
  const { d, dia, api, hacer, aviso } = useDatos(), xs = d.fotos, r = d.reto!, prox = proximaFoto(r, xs.map(f => f.fecha), dia), ref = useRef<HTMLInputElement>(null), [o, setO] = useState(false), [ver, setVer] = useState<number | null>(null)
  const sem = (f: string) => `Semana ${Math.floor(dif(lunes(f), lunes(r.inicio)) / 7) + 1}`, a = xs[0], z = xs.at(-1)
  return <main className="pantalla"><h1>Tu progreso</h1><Pest v="f" />
    {!a ? <section className="bloque vacio"><b>Tu primera foto</b><p>Sacate una hoy y otra cada dos semanas, siempre con la misma luz y postura. Dentro de unos meses las vas a comparar.</p></section> : <>
      <div className="compara"><button onClick={() => setVer(0)}><img src={a.url} alt={`Primera foto, ${larga(a.fecha)}`} /></button>{xs.length > 1 ? <button onClick={() => setVer(xs.length - 1)}><img src={z!.url} alt={`Última foto, ${larga(z!.fecha)}`} /></button> : <span>Acá va la siguiente</span>}</div>
      <div className="extremos pie-foto"><span><b>{sem(a.fecha)}</b> · {corta(a.fecha)}</span>{xs.length > 1 && <span><b>{sem(z!.fecha)}</b> · {corta(z!.fecha)}</span>}</div>
      {xs.length > 2 && <section><h2 className="t">Todas tus fotos</h2><div className="galeria">{xs.map((f, i) => <button key={f.id} onClick={() => setVer(i)}><img src={f.url} alt={mayus(larga(f.fecha))} loading="lazy" /><b>{sem(f.fecha).replace('Semana', 'Sem.')}</b><small>{corta(f.fecha)}</small></button>)}</div></section>}</>}
    <section className="subir"><div><b>{!prox ? 'Reto terminado' : prox <= dia ? 'Toca foto' : `Próxima: ${media(prox)}`}</b><small>Solo las ves vos.</small></div><Boton v="lima" disabled={o} onClick={() => ref.current?.click()}>{o ? 'Subiendo…' : 'Subir foto'}</Boton>
      <input ref={ref} hidden type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setO(true); try { const b = await reducir(f, 1400, 'image/jpeg'); await hacer(() => api.subirFoto(b, dia), 'Foto guardada.') } catch (x) { aviso((x as Error).message) } setO(false) }} /></section>
    {ver !== null && xs[ver] && <Visor i={ver} poner={setVer} />}</main>
}
function Visor({ i, poner }: { i: number; poner: (n: number | null) => void }) {
  const { d, api, hacer } = useDatos(), f = d.fotos[i], ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} className="visor" onClose={() => poner(null)}><img src={f.url} alt={mayus(larga(f.fecha))} /><div><button aria-label="Anterior" disabled={!i} onClick={() => poner(i - 1)}><Icono n="atras" g={2.400} /></button><b>{mayus(larga(f.fecha))}</b><button aria-label="Siguiente" disabled={i === d.fotos.length - 1} onClick={() => poner(i + 1)}><Icono n="sig" g={2.400} /></button></div>
    <div><Borrar que="la foto para siempre" si={async () => { if (await hacer(() => api.borrarFoto(f.id), 'Foto borrada.')) poner(null) }}><Icono n="borrar" />Borrar</Borrar><button onClick={() => poner(null)}>Cerrar</button></div></dialog>
}
