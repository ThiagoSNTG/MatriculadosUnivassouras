-- Gestão de Alunos Univassouras
-- Execute no SQL Editor do Supabase. As tabelas usam prefixo student_ para não conflitar
-- com tabelas de outros sistemas existentes no mesmo projeto.

create extension if not exists pgcrypto;

create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('admin','staff')),
  created_at timestamptz not null default now()
);

create table if not exists public.student_courses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.student_records (
  id uuid primary key default gen_random_uuid(),
  enrollment_number text unique,
  ra text,
  name text not null,
  university text,
  course_id uuid not null references public.student_courses(id) on delete restrict,
  status text,
  phone text,
  email text,
  course_origin text,
  sex text,
  birth_date date,
  pcd boolean,
  present boolean,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_records_name_idx on public.student_records using gin (to_tsvector('simple', name));
create index if not exists student_records_course_idx on public.student_records(course_id);

create or replace function public.student_touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists student_records_updated_at on public.student_records;
create trigger student_records_updated_at before update on public.student_records
for each row execute function public.student_touch_updated_at();

create or replace function public.student_is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.student_profiles p where p.user_id = auth.uid() and p.role in ('admin','staff'));
$$;

alter table public.student_profiles enable row level security;
alter table public.student_courses enable row level security;
alter table public.student_records enable row level security;

drop policy if exists "read own profile" on public.student_profiles;
create policy "read own profile" on public.student_profiles for select to authenticated using (user_id = auth.uid());
drop policy if exists "staff read courses" on public.student_courses;
create policy "staff read courses" on public.student_courses for select to authenticated using (public.student_is_staff());
drop policy if exists "staff manage courses" on public.student_courses;
create policy "staff manage courses" on public.student_courses for all to authenticated using (public.student_is_staff()) with check (public.student_is_staff());
drop policy if exists "staff read students" on public.student_records;
create policy "staff read students" on public.student_records for select to authenticated using (public.student_is_staff());
drop policy if exists "staff manage students" on public.student_records;
create policy "staff manage students" on public.student_records for all to authenticated using (public.student_is_staff()) with check (public.student_is_staff());

-- CONFIGURAÇÃO INICIAL:
-- 1) Crie o usuário em Authentication > Users (ou habilite convite por e-mail).
-- 2) Copie o UUID do usuário e execute o INSERT abaixo, substituindo os valores.
-- insert into public.student_profiles (user_id, full_name, role)
-- values ('UUID-DO-USUARIO', 'Administrador', 'admin');
--
-- Para cadastrar cursos manualmente, opcionalmente:
-- insert into public.student_courses(name) values ('Administração'), ('Biomedicina');
