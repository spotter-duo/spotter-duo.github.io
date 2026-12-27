import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Api } from './api'
import type { Datos } from './tipos'
import { hoy } from './fechas'

type Fase = 'cargando' | 'fuera' | 'sinPerfil' | 'dentro'
interface Ctx { api: Api; d: Datos | null; fase: Fase; dia: string; sinRed: boolean; recargar: () => Promise<void>; hacer: (f: () => Promise<unknown>, ok?: string) => Promise<boolean>; aviso: (t: string) => void }
const C = createContext<Ctx>(null!)
export const useApp = () => useContext(C)
/** Dentro de la app siempre hay datos. */
export const useDatos = () => { const c = useContext(C); return { ...c, d: c.d! } }
const K = 'spotter-datos'
export const memoria = { leer: <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k)!) } catch { return null } }, poner: (k: string, v: unknown) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin espacio o sin permiso */ } } }

export function Proveedor({ api, children }: { api: Api; children: ReactNode }) {
  const [d, setD] = useState<Datos | null>(() => api.demo ? null : memoria.leer<Datos>(K)), [fase, setFase] = useState<Fase>(d ? 'dentro' : 'cargando'), [dia, setDia] = useState(hoy), [sinRed, setSinRed] = useState(false), [txt, setTxt] = useState<{ t: string; n: number } | null>(null)
  const vez = useRef(0)
  const aviso = useCallback((t: string) => setTxt({ t, n: Date.now() }), [])
  const recargar = useCallback(async () => {
    const n = ++vez.current; setDia(hoy())
    try {
      if (!await api.sesion()) { setD(null); memoria.poner(K, null); setFase('fuera'); return }
      const x = await api.cargar(); if (n !== vez.current) return
      setSinRed(false); setD(x); setFase(x ? 'dentro' : 'sinPerfil'); if (!api.demo) memoria.poner(K, x)
    } catch (e) { if (n !== vez.current) return; setSinRed(true); setFase(f => f === 'cargando' ? 'fuera' : f); if (!memoria.leer(K)) aviso((e as Error).message) }
  }, [api, aviso])
  useEffect(() => {
    recargar(); let t = 0; const pronto = () => { clearTimeout(t); t = window.setTimeout(recargar, api.demo ? 0 : 250) }, ver = () => document.visibilityState === 'visible' && pronto()
    document.addEventListener('visibilitychange', ver); window.addEventListener('online', pronto); const cada = setInterval(() => hoy() !== dia && pronto(), 6e4)
    return () => { clearTimeout(t); clearInterval(cada); document.removeEventListener('visibilitychange', ver); window.removeEventListener('online', pronto) }
  }, [recargar, api, dia])
  useEffect(() => fase === 'dentro' || api.demo ? api.escuchar(() => { recargar() }) : undefined, [fase, api, recargar])
  useEffect(() => { if (!txt) return; const t = setTimeout(() => setTxt(null), 3800); return () => clearTimeout(t) }, [txt])
  const hacer = useCallback(async (f: () => Promise<unknown>, ok?: string) => {
    try { await f(); await recargar(); if (ok) aviso(ok); return true } catch (e) { const m = (e as Error).message; aviso(/fetch|load failed|network/i.test(m) ? 'No hay conexión. No se guardó: probá de nuevo cuando tengas internet.' : m); return false }
  }, [recargar, aviso])
  const v = useMemo(() => ({ api, d, fase, dia, sinRed, recargar, hacer, aviso }), [api, d, fase, dia, sinRed, recargar, hacer, aviso])
  return <C.Provider value={v}>{children}<div className="avisos" role="status">{txt && <div key={txt.n}>{txt.t}</div>}</div></C.Provider>
}
