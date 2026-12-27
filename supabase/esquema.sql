-- Spotter: base de datos. Se ejecuta una sola vez en un proyecto nuevo de Supabase.
-- Cada persona ve lo suyo y los entrenos de su pareja. Las fotos de progreso, solo su dueño.

create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 40),
  avatar text,
  color text check (color in ('lima', 'naranja')),
  creado timestamptz not null default now()
);
-- Personajes ya preparados. Se cargan a mano, fuera del código. Si no hay ninguno, cada uno pone su nombre y su foto.
create table public.personajes (
  id int primary key, nombre text not null, ruta text not null,
  color text not null unique check (color in ('lima', 'naranja')),
  elegido_por uuid unique references public.perfiles on delete set null
);
create table public.retos (
  id uuid primary key default gen_random_uuid(),
  creador uuid not null default auth.uid() references public.perfiles on delete cascade,
  rival uuid references public.perfiles on delete cascade,
  inicio date not null, fin date not null,
  premio text not null check (char_length(premio) between 1 and 200),
  minimo int not null check (minimo between 1 and 7),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'activo')),
  propone uuid not null references public.perfiles on delete cascade, -- quien puso las condiciones actuales: el otro es quien acepta
  version int not null default 1,
  creado timestamptz not null default now(),
  check (fin > inicio), check (rival is distinct from creador)
);
create unique index un_reto_pendiente on public.retos ((true)) where estado = 'pendiente';
create table public.rutinas (
  user_id uuid not null default auth.uid() references public.perfiles on delete cascade,
  numero int not null check (numero between 1 and 5),
  foco text not null default '' check (char_length(foco) <= 80),
  ejercicios jsonb not null default '[]',
  primary key (user_id, numero)
);
create table public.planes (
  user_id uuid not null default auth.uid() references public.perfiles on delete cascade,
  semana date not null check (extract(isodow from semana) = 1),
  dias text[] not null check (array_length(dias, 1) = 7 and dias <@ array['d','c','p','1','2','3','4','5']),
  primary key (user_id, semana)
);
create table public.entrenos (
  user_id uuid not null default auth.uid() references public.perfiles on delete cascade,
  fecha date not null,
  tipo text not null check (tipo in ('g', 'c', 'p')),
  rutina int, minutos int check (minutos between 0 and 1440),
  datos jsonb not null default '{}',
  primary key (user_id, fecha, tipo)
);
create table public.faltas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.perfiles on delete cascade,
  fecha date not null,
  estado text not null check (estado in ('perdonada', 'castigada')),
  texto text not null default '' check (char_length(texto) <= 500),
  puntos int not null default 0 check (puntos between 0 and 50),
  visto boolean not null default false,
  unique (user_id, fecha), check (estado = 'castigada' or puntos = 0)
);
create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.perfiles on delete cascade,
  fecha date not null, ruta text not null
);

create function public.hoy() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'Europe/Madrid')::date $$;

create function public.mi_pareja() returns setof uuid language sql stable security definer set search_path = '' as
$$ select case when creador = auth.uid() then rival else creador end from public.retos
   where estado = 'activo' and auth.uid() in (creador, rival) $$;

-- Reglas que no se pueden saltar desde el móvil
create function public.revisar_entreno() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.fecha <> old.fecha or new.user_id <> old.user_id or new.tipo <> old.tipo then raise exception 'No se puede cambiar el día de un entreno'; end if;
    if old.fecha < public.hoy() - 1 then raise exception 'Solo se pueden cambiar entrenos de hoy o de ayer'; end if;
  elsif new.fecha not between public.hoy() - 1 and public.hoy() then raise exception 'Solo se puede registrar hoy o ayer';
  end if;
  return new;
end $$;
create trigger revisar before insert or update on public.entrenos for each row execute function public.revisar_entreno();

create function public.revisar_plan() returns trigger language plpgsql set search_path = '' as $$
declare i int; n int; v int;
begin
  if new.semana + 6 < public.hoy() then raise exception 'Esa semana ya pasó'; end if;
  if tg_op = 'UPDATE' then
    if new.semana <> old.semana or new.user_id <> old.user_id then raise exception 'No se puede cambiar la semana del plan'; end if;
    select count(*) into n from unnest(new.dias) x where x <> 'd';
    select count(*) into v from unnest(old.dias) x where x <> 'd';
    if n <> v then raise exception 'Se pueden mover entrenos, no quitarlos'; end if;
  end if;
  for i in 1..7 loop
    if new.semana + (i - 1) < public.hoy() and new.dias[i] <> (case when tg_op = 'UPDATE' then old.dias[i] else 'd' end)
      then raise exception 'No se pueden cambiar días que ya pasaron'; end if;
  end loop;
  return new;
end $$;
create trigger revisar before insert or update on public.planes for each row execute function public.revisar_plan();

-- Elegir personaje: uno por persona y sin repetir
create function public.elegir_personaje(p int) returns void language plpgsql security definer set search_path = '' as $$
declare x public.personajes;
begin
  if auth.uid() is null then raise exception 'Tenés que volver a entrar'; end if;
  select * into x from public.personajes where id = p and elegido_por is null for update;
  if x.id is null then raise exception 'Ese personaje ya está elegido'; end if;
  insert into public.perfiles (id, nombre, avatar, color) values (auth.uid(), x.nombre, x.ruta, x.color);
  update public.personajes set elegido_por = auth.uid() where id = p;
end $$;

-- Los dos que juegan son quienes eligieron personaje
create function public.es_jugador() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.personajes where elegido_por = auth.uid()) $$;

-- Proponer un reto, o responder con otras condiciones. Nada queda acordado hasta que el otro acepta.
create function public.proponer_reto(i date, f date, p text, m int) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_jugador() then raise exception 'Primero elegí tu personaje'; end if;
  if exists (select 1 from public.retos where estado = 'activo' and fin >= public.hoy()) then raise exception 'Ya hay un reto en marcha'; end if;
  if i < public.hoy() then raise exception 'El reto no puede empezar en el pasado'; end if;
  if f < i + 6 then raise exception 'El reto tiene que durar al menos una semana'; end if;
  update public.retos set inicio = i, fin = f, premio = trim(p), minimo = m, propone = auth.uid(), version = version + 1 where estado = 'pendiente';
  if not found then insert into public.retos (inicio, fin, premio, minimo, creador, propone) values (i, f, trim(p), m, auth.uid(), auth.uid()); end if;
end $$;

-- Aceptar exactamente lo que se vio: si las condiciones cambiaron mientras tanto, no vale.
create function public.aceptar_reto(r uuid, v int) returns void language plpgsql security definer set search_path = '' as $$
declare x public.retos;
begin
  if not public.es_jugador() then raise exception 'Primero elegí tu personaje'; end if;
  select * into x from public.retos where id = r and estado = 'pendiente' for update;
  if x.id is null then raise exception 'Esa propuesta ya no está'; end if;
  if x.propone = auth.uid() then raise exception 'Tiene que aceptar la otra persona'; end if;
  if x.version <> v then raise exception 'La propuesta cambió. Mirala de nuevo'; end if;
  if x.fin < public.hoy() + 6 then raise exception 'Esas fechas ya pasaron. Proponé otras'; end if;
  update public.retos set estado = 'activo', inicio = greatest(inicio, public.hoy()), rival = case when creador = auth.uid() then x.propone else auth.uid() end where id = r;
end $$;

create function public.ver_castigo(f uuid) returns void language sql security definer set search_path = '' as
$$ update public.faltas set visto = true where id = f and user_id = auth.uid() $$;

create function public.avatar_visible(dueno text) returns boolean language sql stable security definer set search_path = '' as
$$ select dueno = auth.uid()::text or (dueno = 'personajes' and auth.uid() is not null) or exists (select 1 from public.retos r where
     r.estado = 'activo' and auth.uid() in (r.creador, r.rival) and dueno in (r.creador::text, r.rival::text)) $$;

-- Permisos
alter table public.perfiles enable row level security; alter table public.retos enable row level security;
alter table public.rutinas enable row level security; alter table public.planes enable row level security;
alter table public.entrenos enable row level security; alter table public.faltas enable row level security;
alter table public.fotos enable row level security; alter table public.personajes enable row level security;

create policy ver on public.perfiles for select to authenticated using (id = auth.uid() or id in (select public.mi_pareja()) or (color is not null and public.es_jugador()));
create policy crear on public.perfiles for insert to authenticated with check (id = auth.uid() and color is null);
create policy cambiar on public.perfiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy ver on public.personajes for select to authenticated using (true);

create policy ver on public.retos for select to authenticated using (auth.uid() in (creador, rival) or (estado = 'pendiente' and public.es_jugador()));

create policy mias on public.rutinas for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy ver on public.planes for select to authenticated using (user_id = auth.uid() or user_id in (select public.mi_pareja()));
create policy crear on public.planes for insert to authenticated with check (user_id = auth.uid());
create policy cambiar on public.planes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy ver on public.entrenos for select to authenticated using (user_id = auth.uid() or user_id in (select public.mi_pareja()));
create policy crear on public.entrenos for insert to authenticated with check (user_id = auth.uid());
create policy cambiar on public.entrenos for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy ver on public.faltas for select to authenticated using (user_id = auth.uid() or user_id in (select public.mi_pareja()));
create policy decidir on public.faltas for insert to authenticated with check (user_id in (select public.mi_pareja()) and fecha < public.hoy() and not visto);

create policy mias on public.fotos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant usage on schema public to authenticated;
grant select, insert, update on public.planes, public.entrenos to authenticated;
grant select, insert, update (nombre, avatar) on public.perfiles to authenticated;
grant select on public.retos to authenticated; -- se cambia solo con proponer_reto y aceptar_reto
grant select, insert, update, delete on public.rutinas to authenticated;
grant select on public.personajes to authenticated;
grant select, insert on public.faltas to authenticated;
grant select, insert, delete on public.fotos to authenticated;
revoke all on public.perfiles, public.retos, public.rutinas, public.planes, public.entrenos, public.faltas, public.fotos, public.personajes from anon;
revoke execute on function public.mi_pareja(), public.elegir_personaje(int), public.es_jugador(), public.proponer_reto(date, date, text, int), public.aceptar_reto(uuid, int), public.ver_castigo(uuid), public.avatar_visible(text) from public, anon;
grant execute on function public.mi_pareja(), public.elegir_personaje(int), public.es_jugador(), public.proponer_reto(date, date, text, int), public.aceptar_reto(uuid, int), public.ver_castigo(uuid), public.avatar_visible(text) to authenticated;

-- Archivos: privados. Cada uno sube a su propia carpeta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('fotos', 'fotos', false, 5242880, array['image/jpeg']), ('avatares', 'avatares', false, 2097152, array['image/png', 'image/webp', 'image/jpeg']);
create policy spotter_fotos on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy spotter_avatar_propio on storage.objects for all to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);
create policy spotter_avatar_ver on storage.objects for select to authenticated using (bucket_id = 'avatares' and public.avatar_visible((storage.foldername(name))[1]));

-- Avisos en vivo entre los dos móviles
alter publication supabase_realtime add table public.retos, public.planes, public.entrenos, public.faltas, public.perfiles;
