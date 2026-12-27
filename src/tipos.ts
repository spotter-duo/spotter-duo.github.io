/** Día del plan: 'd' descanso, 'c' correr, 'p' paseo, '1'..'5' el número de rutina. */
export type Dia = string
export type Color = 'lima' | 'naranja'
export interface Perfil { id: string; nombre: string; avatar: string | null; color: Color | null }
/** Personaje ya preparado: se elige al entrar por primera vez. */
export interface Personaje { id: string; nombre: string; avatar: string | null; color: Color; libre: boolean }
export interface Reto { id: string; creador: string; rival: string | null; inicio: string; fin: string; premio: string; minimo: number; estado: 'pendiente' | 'activo'; propone: string; version: number }
export interface Ejercicio { n: string; s: number; r: number }
export interface Rutina { numero: number; foco: string; ejercicios: Ejercicio[] }
export interface Plan { user_id: string; semana: string; dias: Dia[] }
export type Tipo = 'g' | 'c' | 'p'
export interface Entreno {
  user_id: string; fecha: string; tipo: Tipo; rutina: number | null; minutos: number | null
  datos: { ejercicios?: { n: string; r: number; kg: (number | null)[] }[]; segundos?: number; km?: number; pasos?: number }
}
export interface Falta { id: string; user_id: string; fecha: string; estado: 'perdonada' | 'castigada'; texto: string; puntos: number; visto: boolean }
export interface Foto { id: string; fecha: string; url: string }
export interface Datos { yo: Perfil; otro: Perfil | null; reto: Reto | null; rutinas: Rutina[]; planes: Plan[]; entrenos: Entreno[]; faltas: Falta[]; fotos: Foto[] }
