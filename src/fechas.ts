const Z = 'Europe/Madrid'
const u = (f: string) => { const [a, m, d] = f.split('-').map(Number); return Date.UTC(a, m - 1, d) }
const de = (t: number) => new Date(t).toISOString().slice(0, 10)
/** Hoy en Madrid, igual que en la base de datos. */
export const hoy = () => new Intl.DateTimeFormat('sv-SE', { timeZone: Z }).format(new Date())
export const sumar = (f: string, n: number) => de(u(f) + n * 864e5)
export const dif = (a: string, b: string) => Math.round((u(a) - u(b)) / 864e5)
/** 0 = lunes ... 6 = domingo */
export const diaSem = (f: string) => (new Date(u(f)).getUTCDay() + 6) % 7
export const lunes = (f: string) => sumar(f, -diaSem(f))
const fmt = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', ...o }); return (f: string) => x.format(u(f)) }
export const larga = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
export const media = fmt({ day: 'numeric', month: 'long' })
export const completa = fmt({ day: 'numeric', month: 'long', year: 'numeric' })
export const corta = fmt({ day: 'numeric', month: 'short' })
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
