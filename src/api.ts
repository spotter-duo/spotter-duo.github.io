import type { Datos, Entreno, Falta, Personaje, Reto, Rutina } from './tipos'
export type NuevoReto = Pick<Reto, 'inicio' | 'fin' | 'premio' | 'minimo'>
export interface Api {
  demo: boolean
  sesion(): Promise<boolean>
  entrar(correo: string, clave: string): Promise<void>
  registrarse(correo: string, clave: string): Promise<void>
  salir(): Promise<void>
  cargar(): Promise<Datos | null> // null: hay sesión pero falta crear el perfil
  personajes(): Promise<Personaje[]> // vacío: cada uno pone su nombre y su foto
  elegirPersonaje(id: string): Promise<void>
  guardarPerfil(nombre: string, avatar: Blob | null): Promise<void>
  proponerReto(r: NuevoReto): Promise<void>
  aceptarReto(id: string, version: number): Promise<void>
  guardarRutina(r: Rutina): Promise<void>
  borrarRutina(n: number): Promise<void>
  guardarPlan(semana: string, dias: string[], nuevo: boolean): Promise<void>
  guardarEntreno(e: Entreno): Promise<void>
  decidirFalta(f: Pick<Falta, 'user_id' | 'fecha' | 'estado' | 'texto' | 'puntos'>): Promise<void>
  verCastigo(id: string): Promise<void>
  subirFoto(b: Blob, fecha: string): Promise<void>
  borrarFoto(id: string): Promise<void>
  escuchar(cb: () => void): () => void
}
