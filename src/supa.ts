import { createClient } from '@supabase/supabase-js'
import type { Api } from './api'
import type { Datos, Entreno, Falta, Foto, Perfil, Personaje, Plan, Reto, Rutina } from './tipos'

const TXT: [RegExp, string][] = [
  [/invalid login/i, 'El correo o la contraseña no coinciden.'], [/already registered/i, 'Ya hay una cuenta con ese correo. Probá a entrar.'],
  [/password should|weak/i, 'La contraseña tiene que tener al menos 8 caracteres.'], [/signups? not allowed|disabled/i, 'El registro está cerrado.'],
  [/rate limit/i, 'Demasiados intentos. Esperá un minuto.'], [/fetch|network|load failed/i, 'No hay conexión. Probá de nuevo cuando tengas internet.'],
  [/not confirmed/i, 'Falta confirmar el correo. Mirá tu bandeja de entrada.'], [/valid.*email|email.*invalid/i, 'Ese correo no es válido.'],
  [/duplicate key/i, 'Eso ya estaba guardado.'], [/row-level|permission/i, 'No tenés permiso para hacer eso.'],
]
const bien = (r: { data: any; error: { message: string } | null }): any => { if (r.error) throw new Error(TXT.find(([re]) => re.test(r.error!.message))?.[1] ?? r.error.message); return r.data }

export function apiSupabase(url: string, clave: string): Api {
  const s = createClient(url, clave)
  const id = async () => { const { data } = await s.auth.getSession(); if (!data.session) throw new Error('Tenés que volver a entrar.'); return data.session.user.id }
  const firmadas = new Map<string, { u: string; t: number }>()
  const firmar = async (cubo: string, rutas: string[]) => {
    const faltan = rutas.filter(r => !r.startsWith('data:') && (firmadas.get(cubo + r)?.t ?? 0) < Date.now())
    if (faltan.length) for (const x of bien(await s.storage.from(cubo).createSignedUrls(faltan, 86400)) ?? []) if (x.path && x.signedUrl) firmadas.set(cubo + x.path, { u: x.signedUrl, t: Date.now() + 72e6 })
    return (r: string | null) => r?.startsWith('data:') ? r : r ? firmadas.get(cubo + r)?.u ?? null : null
  }
  return {
    demo: false,
    sesion: async () => !!(await s.auth.getSession()).data.session,
    entrar: async (email, password) => { bien(await s.auth.signInWithPassword({ email, password })) },
    registrarse: async (email, password) => { const d = bien(await s.auth.signUp({ email, password })); if (!d.session) throw new Error('Cuenta creada. Confirmá el correo que te llegó y después entrá.') },
    salir: async () => { await s.auth.signOut({ scope: 'local' }) },
    async cargar() {
      const yo = await id()
      const [ps, rs, ru, pl, en, fa, fo] = await Promise.all([
        s.from('perfiles').select('id,nombre,avatar,color'), s.from('retos').select('*').order('creado', { ascending: false }).limit(1), s.from('rutinas').select('numero,foco,ejercicios').order('numero'),
        s.from('planes').select('*'), s.from('entrenos').select('*').order('fecha', { ascending: false }).limit(1000), s.from('faltas').select('*').order('fecha', { ascending: false }), s.from('fotos').select('*').order('fecha'),
      ])
      const perfiles = bien(ps) as Perfil[], mio = perfiles.find(p => p.id === yo)
      if (!mio) return null
      const reto = (bien(rs) as Reto[])[0] ?? null, fotos = bien(fo) as { id: string; fecha: string; ruta: string }[]
      const [av, ft] = await Promise.all([firmar('avatares', perfiles.flatMap(p => p.avatar ?? [])), firmar('fotos', fotos.map(f => f.ruta))])
      const con = (p?: Perfil) => p ? { ...p, avatar: av(p.avatar) } : null
      const otro = reto?.rival ? (reto.creador === yo ? reto.rival : reto.creador) : perfiles.find(p => p.id !== yo)?.id
      return { yo: con(mio)!, otro: con(perfiles.find(p => p.id === otro)), reto, rutinas: bien(ru) as Rutina[], planes: bien(pl) as Plan[], entrenos: bien(en) as Entreno[], faltas: bien(fa) as Falta[],
        fotos: fotos.map((f): Foto => ({ id: f.id, fecha: f.fecha, url: ft(f.ruta) ?? '' })) } satisfies Datos
    },
    async personajes() { const xs = bien(await s.from('personajes').select('id,nombre,ruta,color,elegido_por').order('id')) as (Personaje & { ruta: string; elegido_por: string | null })[], f = await firmar('avatares', xs.map(x => x.ruta)); return xs.map(x => ({ id: x.id, nombre: x.nombre, color: x.color, avatar: f(x.ruta), libre: !x.elegido_por })) },
    elegirPersonaje: async p => { bien(await s.rpc('elegir_personaje', { p })) },
    async guardarPerfil(nombre, avatar) {
      const yo = await id(); let ruta: string | undefined
      if (avatar) { ruta = `${yo}/${Date.now()}.${avatar.type === 'image/png' ? 'png' : avatar.type === 'image/webp' ? 'webp' : 'jpg'}`; bien(await s.storage.from('avatares').upload(ruta, avatar, { contentType: avatar.type })) }
      const hay = bien(await s.from('perfiles').select('id').eq('id', yo)) as unknown[]
      bien(hay.length ? await s.from('perfiles').update({ nombre, ...(ruta ? { avatar: ruta } : {}) }).eq('id', yo) : await s.from('perfiles').insert({ id: yo, nombre, avatar: ruta ?? null }))
    },
    proponerReto: async r => { bien(await s.rpc('proponer_reto', { i: r.inicio, f: r.fin, p: r.premio, m: r.minimo })) },
    aceptarReto: async (r, v) => { bien(await s.rpc('aceptar_reto', { r, v })) },
    guardarRutina: async r => { bien(await s.from('rutinas').upsert({ ...r, user_id: await id() })) },
    borrarRutina: async n => { bien(await s.from('rutinas').delete().eq('numero', n).eq('user_id', await id())) },
    guardarPlan: async (semana, dias, nuevo) => { const user_id = await id(); bien(nuevo ? await s.from('planes').insert({ user_id, semana, dias }) : await s.from('planes').update({ dias }).eq('semana', semana).eq('user_id', user_id)) },
    guardarEntreno: async e => { bien(await s.from('entrenos').upsert({ ...e, user_id: await id() })) },
    decidirFalta: async f => { bien(await s.from('faltas').insert(f)) },
    verCastigo: async f => { bien(await s.rpc('ver_castigo', { f })) },
    async subirFoto(b, fecha) { const yo = await id(), ruta = `${yo}/${Date.now()}.jpg`; bien(await s.storage.from('fotos').upload(ruta, b, { contentType: 'image/jpeg' })); bien(await s.from('fotos').insert({ fecha, ruta })) },
    async borrarFoto(i) { const x = (bien(await s.from('fotos').delete().eq('id', i).select('ruta')) as { ruta: string }[])[0]; if (x) await s.storage.from('fotos').remove([x.ruta]) },
    escuchar(cb) {
      const c = s.channel('spotter'); for (const table of ['retos', 'planes', 'entrenos', 'faltas', 'perfiles']) c.on('postgres_changes', { event: '*', schema: 'public', table }, cb)
      c.subscribe(); return () => { s.removeChannel(c) }
    },
  }
}
