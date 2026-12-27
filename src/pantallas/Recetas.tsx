import { useState } from 'react'
import { RECETAS, type Momento } from '../recetas'
import { cx, Icono, ir } from '../ui'
const foto = (id: string) => (globalThis as any).__RECETAS__?.[id] ?? `./recetas/${id}.webp`, FONDO: Record<Momento, string> = { Comida: 'violeta', Cena: 'blanco', Postre: 'lima', Merienda: 'naranja' }
let filtro: Momento | 'Todas' = 'Todas'
export function Recetas() {
  const [f, setF] = useState(filtro)
  return <main className="pantalla"><div><h1>¿Qué cocinan hoy?</h1><p className="suave">Recetas fáciles, para dos.</p></div>
    <div className="filtros" role="group" aria-label="Momento">{(['Todas', 'Comida', 'Cena', 'Postre', 'Merienda'] as const).map(x => <button key={x} aria-pressed={x === f} onClick={() => { filtro = x; setF(x) }}>{x === 'Todas' ? x : x + 's'}</button>)}</div>
    {RECETAS.filter(r => f === 'Todas' || r.momento === f).map(r => <a key={r.id} className={cx('receta', FONDO[r.momento])} href={'#/recetas/' + r.id}><img src={foto(r.id)} alt="" width="800" height="600" /><div><span>{r.momento}</span><b>{r.nombre}</b><span className="min"><Icono n="reloj" t={18} />{r.min} min</span></div></a>)}</main>
}
export function UnaReceta({ id }: { id: string }) {
  const r = RECETAS.find(x => x.id === id); if (!r) { ir('recetas'); return null }
  return <main className="pantalla detalle"><div className="plato"><img src={foto(r.id)} alt={r.nombre} width="800" height="600" /><a href="#/recetas" aria-label="Volver a recetas"><Icono n="atras" g={2.400} /></a></div>
    <div className="hoja"><h1>{r.nombre}</h1><div className="etiquetas"><span className="lima"><Icono n="reloj" t={18} />{r.min} min</span><span>2 personas</span><span>{r.momento}</span></div>{r.nota && <p className="nota">{r.nota}</p>}
      <section className="bloque lista"><h2 className="t">Ingredientes</h2>{r.ingredientes.map(([a, b]) => <div className="dato ing" key={a}><span>{a}</span><b>{b}</b></div>)}</section>
      <section className="bloque violeta"><h2 className="t">Vas a usar</h2><p>{r.usar}</p></section>
      <section><h2 className="t">Paso a paso</h2><ol className="pasos">{r.pasos.map(([t, m, x], i) => <li key={t}><i>{i + 1}</i><div><div className="fila"><b>{t}</b><span className="suave">{m}</span></div><p>{x}</p></div></li>)}</ol></section></div></main>
}
