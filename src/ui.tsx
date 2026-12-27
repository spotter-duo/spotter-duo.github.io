import { useEffect, useState, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { Color, Perfil } from './tipos'
import { useApp } from './estado'
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export const ir = (r = '') => { location.hash = '/' + r }
const P: Record<string, string> = {
  hoy: 'M4 11L12 4L20 11V20H4Z', plan: 'M4 6H20V20H4ZM4 11H20M9 3V7M15 3V7', mas: 'M12 4V20M4 12H20', progreso: 'M4 17L10 11L14 14L20 6M15 6H20V11', recetas: 'M3 11H21C21 16 17 20 12 20S3 16 3 11ZM9 7C9 5 10 5 10 3M14 7C14 5 15 5 15 3',
  atras: 'M15 5L8 12L15 19', sig: 'M9 5L16 12L9 19', ok: 'M5 12.500L10 17.500L19 7', no: 'M7 7L17 17M17 7L7 17', pesa: 'M8 12H16M6 6V18M18 6V18M2.500 9V15M21.500 9V15', correr: 'M3 17L8 11L12 14L16 6L21 11', paseo: 'M12 21C8 16 6 13 6 9.500A6 6 0 0 1 18 9.500C18 13 16 16 12 21ZM12 11.500V8', reloj: 'M12 21A9 9 0 1 0 12 3A9 9 0 0 0 12 21ZM12 8V12L15 14', luna: 'M19 14A8 8 0 1 1 10 5A6.500 6.500 0 0 0 19 14Z', borrar: 'M5 7H19M10 7V4H14V7M7 7L8 20H16L17 7',
}
export const Icono = ({ n, t = 24, g = 2 }: { n: string; t?: number; g?: number }) => <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>
export const Boton = ({ v = 'fuerte', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { v?: 'fuerte' | 'linea' | 'suave' | 'texto' | 'lima' }) => <button type="button" {...p} className={cx('boton', v, className)} />
/** Borra al segundo toque, para que no pase por accidente. */
export function Borrar({ que, si, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { que: string; si: () => void }) {
  const [seguro, setS] = useState(false); useEffect(() => { if (!seguro) return; const t = setTimeout(() => setS(false), 4000); return () => clearTimeout(t) }, [seguro])
  return <button type="button" {...p} onClick={() => seguro ? si() : setS(true)}>{seguro ? `Tocá otra vez para borrar ${que}` : children}</button>
}
export const Enlace = ({ a, v = 'fuerte', className, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { a: string; v?: string }) => <a href={'#/' + a} {...p} className={cx('boton', v, className)} />
export const Volver = ({ a = '' }: { a?: string }) => <a className="volver" href={'#/' + a}><Icono n="atras" t={22} g={2.400} />Volver</a>
export const Campo = ({ t, children }: { t: ReactNode; children: ReactNode }) => <label className="campo"><span>{t}</span>{children}</label>
export function Segmentos<T extends string>({ xs, v, poner, nombre }: { xs: [T, string][]; v: T; poner: (x: T) => void; nombre: string }) {
  return <div className="segmentos" role="group" aria-label={nombre} style={{ gridTemplateColumns: `repeat(${xs.length},minmax(0,1fr))` }}>{xs.map(([k, t]) => <button key={k} type="button" aria-pressed={k === v} onClick={() => poner(k)}>{t}</button>)}</div>
}
export const Paso = ({ v, min, max, paso = 1, poner, que }: { v: number; min: number; max: number; paso?: number; poner: (n: number) => void; que: string }) => <div className="paso">
  <button type="button" aria-label={`Menos ${que}`} disabled={v <= min} onClick={() => poner(Math.max(min, v - paso))}>−</button><output>{v}</output><button type="button" aria-label={`Más ${que}`} disabled={v >= max} onClick={() => poner(Math.min(max, v + paso))}>+</button></div>
/** Cada personaje trae su color. Sin personaje, quien creó el reto es verde y quien se unió, naranja. */
export function useColor() { const { d } = useApp(); return (id?: string): Color => [d?.yo, d?.otro].find(p => p && p.id === id)?.color ?? (id && d?.reto && d.reto.creador !== id ? 'naranja' : 'lima') }
export function Avatar({ p, t = 52, fondo }: { p: Pick<Perfil, 'nombre' | 'avatar'> & { id?: string }; t?: number; fondo?: string }) {
  const c = useColor()
  return <span className={cx('avatar', fondo ?? c(p.id))} style={{ width: t, height: t, fontSize: t * .4 }}>{p.avatar ? <img src={p.avatar} alt="" /> : p.nombre.charAt(0).toUpperCase()}</span>
}
export const S = ({ t = 64, className }: { t?: number; className?: string }) => <svg width={t} height={t} viewBox="0 0 100 100" className={className} aria-hidden><g transform="translate(50 50) scale(.8) translate(-50 -50)" fill="none"><path d="M68.500 31.500A18.500 18.500 0 1 0 50 50A18.500 18.500 0 1 1 31.500 68.500" stroke="currentColor" strokeWidth="16.500" strokeLinecap="round" /><path d="M55.500 38.500L44.500 61.500" stroke="var(--corte,#5137C4)" strokeWidth="5.500" /></g></svg>

/** Reduce la foto antes de subirla. Al volver a dibujarla también se pierden los datos de ubicación. */
export async function reducir(f: Blob, max: number, tipo: 'image/jpeg' | 'image/png', cuadrada = false): Promise<Blob> {
  const m = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw new Error('No se pudo leer esa imagen. Probá con otra.') })
  const l = Math.min(m.width, m.height), [w, h] = cuadrada ? [l, l] : [m.width, m.height], k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas')
  c.width = Math.round(w * k); c.height = Math.round(h * k)
  c.getContext('2d')!.drawImage(m, (m.width - w) / 2, cuadrada ? 0 : (m.height - h) / 2, w, h, 0, 0, c.width, c.height)
  return new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('No se pudo preparar la imagen.')), tipo, .85))
}
