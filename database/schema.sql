-- Initial relational model for StudySpace (Supabase/PostgreSQL).
-- Apply only after creating a Supabase project and reviewing authentication/RLS policies.

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  syllabus_path text,
  created_at timestamptz not null default now()
);

create table if not exists units (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subjects(id) on delete cascade,
  title text not null,
  unit_number integer not null,
  created_at timestamptz not null default now(),
  unique(subject_id, unit_number)
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references subjects(id) on delete cascade,
  unit_id uuid references units(id) on delete cascade,
  library_category text,
  file_name text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  due_at timestamptz,
  priority text not null default 'medium',
  is_completed boolean not null default false,
  repeat_rule text,
  created_at timestamptz not null default now()
);
