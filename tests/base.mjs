// Comprueba la base de datos con un Postgres real en memoria: reglas y quién puede ver qué.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const db = new PGlite()
await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage; create publication supabase_realtime;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n, '/'))[1:array_length(string_to_array(n, '/'), 1) - 1] $$;
grant usage on schema auth, storage to authenticated, anon; grant all on storage.objects to authenticated; grant execute on function auth.uid() to authenticated, anon;`)
await db.exec(readFileSync(new URL('../supabase/esquema.sql', import.meta.url), 'utf8'))
const [M, N, X] = ['a', 'b', 'c'].map(c => c.repeat(8) + '-0000-4000-8000-000000000000')
for (const u of [M, N, X]) await db.query('insert into auth.users values ($1)', [u])
const como = async (u, q, p = [], rol = 'authenticated') => { await db.exec(`set role ${rol}; select set_config('app.uid', '${u ?? ''}', false)`); try { return (await db.query(q, p)).rows } finally { await db.exec('reset role') } }
const falla = async (re, ...a) => { await assert.rejects(como(...a), e => re.test(e.message) || assert.fail('otro error: ' + e.message)) }
await db.exec("insert into personajes values (1, 'Uno', 'personajes/1.png', 'lima'), (2, 'Dos', 'personajes/2.png', 'naranja')"); await db.exec("insert into storage.objects (bucket_id, name) values ('avatares', 'personajes/1.png')")
await falla(/permission/, null, 'select elegir_personaje(1)', [], 'anon'); await como(M, 'select elegir_personaje(1)'); await falla(/ya está elegido/, N, 'select elegir_personaje(1)'); await falla(/duplicate|unique/, M, 'select elegir_personaje(2)')
assert.equal((await como(N, 'select * from storage.objects')).length, 1); await como(N, 'select elegir_personaje(2)'); await falla(/ya está elegido/, X, 'select elegir_personaje(2)'); await falla(/permission/, X, 'update personajes set elegido_por = null')
await como(X, 'insert into perfiles (id, nombre) values ($1, $2)', [X, 'Tres']); await db.exec("delete from storage.objects")
await falla(/row-level/, X, 'insert into perfiles (id, nombre) values (gen_random_uuid(), $1)', ['trampa'])
const prop = (u, i = 'hoy()', f = 'hoy() + 100', p = 'Premio', m = 3) => como(u, `select proponer_reto(${i}, ${f}, '${p}', ${m})`), reto = async u => (await como(u, 'select * from retos'))[0]
await falla(/personaje/, X, `select proponer_reto(hoy(), hoy() + 30, 'x', 3)`); await assert.rejects(prop(M, 'hoy() - 1'), /pasado/); await assert.rejects(prop(M, 'hoy()', 'hoy() + 3'), /una semana/); await prop(M)
let r = await reto(N); assert.equal(r.propone, M); assert.equal(await reto(X), undefined); await falla(/otra persona/, M, 'select aceptar_reto($1, 1)', [r.id]); await falla(/personaje/, X, 'select aceptar_reto($1, 1)', [r.id])
await falla(/permission/, M, `update retos set estado = 'activo'`); await falla(/permission/, M, `insert into retos (inicio, fin, premio, minimo, creador, propone) values (hoy(), hoy() + 9, 'x', 1, '${M}', '${M}')`)
await prop(N, 'hoy() + 2', 'hoy() + 90', 'Otro'); r = await reto(M); assert.equal(r.version, 2); assert.equal(r.propone, N); assert.equal((await como(M, 'select * from retos')).length, 1) // contrapropuesta: ahora decide M
await falla(/otra persona/, N, 'select aceptar_reto($1, 2)', [r.id]); await falla(/cambió/, M, 'select aceptar_reto($1, 1)', [r.id]); assert.equal((await como(M, 'select * from entrenos')).length, 0)
await como(M, 'select aceptar_reto($1, 2)', [r.id]); r = await reto(M); assert.deepEqual([r.estado, r.creador, r.rival, r.premio], ['activo', M, N, 'Otro']); await assert.rejects(prop(N), /en marcha/); await falla(/ya no está/, N, 'select aceptar_reto($1, 2)', [r.id])
await falla(/permission/, M, `update perfiles set color = 'naranja'`); assert.equal((await como(X, 'select * from retos')).length, 0); await db.exec('update retos set inicio = hoy() - 20')
// planes
const L = '(date_trunc(\'week\', hoy() + 7))::date'
await falla(/ya pasó/, M, `insert into planes (semana, dias) values (${L} - 14, array['1','d','d','d','d','d','d'])`)
await como(M, `insert into planes (semana, dias) values (${L}, array['1','d','c','d','p','d','d'])`)
await como(M, `update planes set dias = array['d','1','c','d','p','d','d']`); await falla(/no quitarlos/, M, `update planes set dias = array['d','1','c','d','d','d','d']`)
assert.equal((await como(N, 'select * from planes')).length, 1); assert.equal((await como(X, 'select * from planes')).length, 0)
await como(N, `update planes set dias = array['c','c','c','c','c','c','c']`); assert.equal((await como(M, 'select dias from planes'))[0].dias[0], 'd')
await db.exec(`alter table planes disable trigger revisar; insert into planes values ('${M}', (date_trunc('week', hoy()))::date, array['1','1','1','1','1','1','1']); alter table planes enable trigger revisar`)
const [{ dow }] = await como(M, 'select extract(isodow from hoy())::int dow'); if (dow > 1) await falla(/ya pasaron/, M, `update planes set dias = array['2','1','1','1','1','1','1'] where semana <= hoy()`)
// entrenos
await como(M, `insert into entrenos (fecha, tipo, datos) values (hoy(), 'g', '{}'), (hoy() - 1, 'c', '{}')`)
await falla(/hoy o ayer/, M, `insert into entrenos (fecha, tipo) values (hoy() - 2, 'g')`); await falla(/hoy o ayer/, M, `insert into entrenos (fecha, tipo) values (hoy() + 1, 'g')`)
await falla(/row-level/, N, `insert into entrenos (user_id, fecha, tipo) values ('${M}', hoy(), 'p')`)
await como(M, `insert into entrenos (fecha, tipo, minutos) values (hoy(), 'g', 60) on conflict (user_id, fecha, tipo) do update set minutos = excluded.minutos`)
assert.equal((await como(N, 'select * from entrenos')).length, 2); assert.equal((await como(X, 'select * from entrenos')).length, 0)
// castigos
const falta = (u, d, p = 0) => [`insert into faltas (user_id, fecha, estado, texto, puntos) values ('${u}', hoy() - ${d}, 'castigada', 'Cocinás', ${p})`]
await falla(/row-level/, M, ...falta(M, 3)); await falla(/row-level/, X, ...falta(M, 3)); await falla(/row-level/, N, ...falta(M, 0)); await falla(/puntos_check|check/, N, ...falta(M, 3, 51))
await como(N, ...falta(M, 3, 50)); await falla(/unique|duplicate/, N, ...falta(M, 3, 10)); await falla(/permission/, M, 'update faltas set puntos = 0'); await falla(/permission/, M, 'delete from faltas')
const [f] = await como(M, 'select * from faltas'); await como(N, 'select ver_castigo($1)', [f.id]); assert.equal((await como(M, 'select visto from faltas'))[0].visto, false); await como(M, 'select ver_castigo($1)', [f.id]); assert.equal((await como(M, 'select visto from faltas'))[0].visto, true)
// fotos privadas
await como(M, `insert into fotos (fecha, ruta) values (hoy(), '${M}/1.jpg')`); await como(M, `insert into storage.objects (bucket_id, name) values ('fotos', '${M}/1.jpg'), ('avatares', '${M}/a.png')`)
assert.equal((await como(N, 'select * from fotos')).length, 0); assert.deepEqual((await como(N, 'select bucket_id from storage.objects')).map(x => x.bucket_id), ['avatares']); assert.equal((await como(X, 'select * from storage.objects')).length, 0)
await falla(/row-level/, N, `insert into storage.objects (bucket_id, name) values ('fotos', '${M}/2.jpg')`)
for (const t of ['perfiles', 'retos', 'entrenos', 'planes', 'faltas', 'fotos', 'rutinas', 'personajes']) await falla(/permission/, null, `select * from ${t}`, [], 'anon')
await falla(/permission/, null, `select proponer_reto(hoy(), hoy() + 30, 'x', 1)`, [], 'anon')
console.log('✓ base de datos: permisos y reglas')
process.exit(0)
