import assert from 'node:assert/strict'
import * as L from '../src/logica.ts'
import { sumar, lunes } from '../src/fechas.ts'
const reto = { id: 'r', estado: 'activo', inicio: '2026-12-28', fin: '2027-06-27', minimo: 3, premio: '', creador: 'a', rival: 'b', codigo: '', propuesta: null }
const P = ['1', 'd', '2', 'd', '3', 'd', 'd'], base = () => ({ reto, planes: [], entrenos: [], faltas: [] })
const sem = i => sumar('2026-12-28', i * 7), plan = (b, i, d = P) => b.planes.push({ user_id: 'a', semana: sem(i), dias: d })
const hacer = (b, f, tipo = 'g', datos = {}) => b.entrenos.push({ user_id: 'a', fecha: f, tipo, datos, rutina: 1, minutos: 60 })
const full = (b, i) => { plan(b, i); [0, 2, 4].forEach(d => hacer(b, sumar(sem(i), d))) }
let b = base(); for (let i = 0; i < 6; i++) full(b, i)
let m = L.marcador(b, 'a', sem(6))
assert.equal(m.total, 800); assert.deepEqual(m.semanas.map(s => s.doble), [false, false, true, false, false, true, false]) // x2 solo cada tercera
assert.equal(L.racha(b, 'a', sem(6)), 18)
b = base(); full(b, 0); full(b, 1); plan(b, 2); hacer(b, sem(2)); hacer(b, sumar(sem(2), 2)); full(b, 3) // la 3.ª falla: vuelve a empezar
m = L.marcador(b, 'a', sem(4)); assert.equal(m.total, 100 + 100 + 67 + 100); assert.equal(m.ciclo, 1); assert.equal(L.racha(b, 'a', sem(4)), 3)
assert.deepEqual(L.faltasPendientes(b, 'a', sem(4)), [sumar(sem(2), 4)])
b.faltas.push({ id: '1', user_id: 'a', fecha: sumar(sem(2), 4), estado: 'castigada', puntos: 50, texto: 'x', visto: false })
assert.equal(L.marcador(b, 'a', sem(4)).total, 317); assert.equal(L.faltasPendientes(b, 'a', sem(4)).length, 0); assert.equal(L.castigosNuevos(b, 'a').length, 1)
b = base(); plan(b, 0); assert.equal(L.racha(b, 'a', sem(0)), 0); assert.equal(L.faltasPendientes(b, 'a', sem(0)).length, 0) // hoy todavía no es falta
hacer(b, sem(0), 'p', { pasos: 9999 }); assert.equal(L.hizo(b, 'a', sem(0)), false); hacer(b, sem(0), 'p', { pasos: 10000 }); assert.equal(L.hizo(b, 'a', sem(0)), true)
assert.equal(L.marcador(b, 'a', sem(0)).total, 33); hacer(b, sumar(sem(0), 1)); assert.equal(L.marcador(b, 'a', sumar(sem(0), 1)).total, 33) // en descanso no suma
const p1 = { user_id: 'a', semana: sem(0), dias: P }
assert.match(L.problemaPlan(['1', 'd', 'd', 'd', 'd', 'd', 'd'], undefined, sem(0), reto, sem(0)), /mínimo común es 3. Faltan 2/)
assert.equal(L.problemaPlan(['d', 'd', 'd', 'd', 'd', '1', '2'], undefined, sem(0), reto, sumar(sem(0), 5)), null) // solo quedan 2 días
assert.equal(L.problemaPlan(['d', '1', '2', 'd', '3', 'd', 'd'], p1, sem(0), reto, sem(0)), null); assert.match(L.problemaPlan(['1', 'd', 'd', 'd', '3', 'd', 'd'], p1, sem(0), reto, sem(0)), /un entreno/)
const r2 = { ...reto, inicio: '2026-12-31' }; b = { ...base(), reto: r2 }; plan(b, 0, ['1', '1', '1', '1', 'd', '1', 'd']); assert.equal(L.semanaDe(b, 'a', sem(0), sem(0)).n, 2) // antes del inicio no cuenta
assert.equal(L.proximaFoto(reto, [], '2027-01-05'), '2026-12-28'); assert.equal(L.proximaFoto(reto, ['2026-12-30'], '2027-01-05'), '2027-01-11'); assert.equal(L.proximaFoto(reto, ['2026-12-30'], '2027-02-01'), '2027-01-25')
assert.equal(L.leerTiempo('32'), 1920); assert.equal(L.leerTiempo('1:05:00'), 3900); assert.equal(L.leerTiempo('a'), null); assert.equal(L.ritmo(384), '6:24'); assert.equal(L.leerNum('42,5'), 42.5)
assert.equal(lunes('2027-01-03'), '2026-12-28')
const g = L.progreso([{ user_id: 'a', fecha: '2027-01-02', tipo: 'g', datos: { ejercicios: [{ n: 'Press banca', r: 8, kg: [40, 42.5, null] }] } }, { user_id: 'a', fecha: '2027-01-01', tipo: 'g', datos: { ejercicios: [{ n: 'press banca ', r: 8, kg: [40] }] } }]); assert.deepEqual(g.ejercicios[0].xs.map(x => x.v), [40, 42.5])
console.log('✓ reglas de puntos, rachas, castigos, plan y fotos')
