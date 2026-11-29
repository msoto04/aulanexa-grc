-- =====================================================================
--  Aulanexa GRC · Esquema de base de datos (Supabase / PostgreSQL 15+)
--  Ejecutar UNA vez en: Supabase > SQL Editor > New query > Run
--
--  Contiene:
--   1. Catálogos del mapeo normativo (marcos, requisitos, crosswalk,
--      controles unificados y su trazabilidad)
--   2. Inventario (procesos, activos MAGERIT, amenazas MAGERIT)
--   3. Registro de riesgos, controles existentes y tratamientos
--   4. Cálculo automático de riesgo inherente, residual y objetivo
--   5. Flujo de tratamiento y validación con segregación de funciones
--   6. Control de acceso por rol (Row Level Security)
--   7. Histórico de evolución y registro de auditoría
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 0. Perfiles y roles
-- ---------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum ('admin','gestor','responsable','validador','direccion');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text unique not null,
  full_name   text not null,
  job_title   text,
  role        public.app_role not null default 'responsable',
  created_at  timestamptz not null default now()
);

-- Alta automática del perfil al crear un usuario en Supabase Auth.
-- El script de instalación pasa full_name, job_title y role en user_metadata.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, job_title, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'job_title',
    coalesce((new.raw_app_meta_data->>'role')::public.app_role, 'responsable')  -- app_metadata: solo la fija el service role
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Rol del usuario autenticado (null si es el service role / instalación)
create or replace function public.my_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() in ('admin','gestor'), false)
$$;

-- ---------------------------------------------------------------------
-- 1. Mapeo normativo
-- ---------------------------------------------------------------------
create table if not exists public.frameworks (
  id       text primary key,            -- ISO, ENS, RGPD
  name     text not null,
  version  text not null,
  role     text                         -- papel en el trabajo
);

create table if not exists public.domains (
  id    text primary key,               -- D1..D6
  name  text not null
);

create table if not exists public.requirements (
  id            text primary key,       -- p. ej. ISO-A.5.15
  framework_id  text not null references public.frameworks(id),
  ref           text not null,          -- referencia original
  title         text not null,
  summary       text,
  domain_id     text references public.domains(id),
  applicable    boolean not null default true,
  applicability text                    -- refuerzos ENS aplicables, etc.
);

create table if not exists public.controls (
  id               text primary key,    -- UCC-01..UCC-23
  name             text not null,
  domain_id        text references public.domains(id),
  description      text,
  control_type     text not null check (control_type in ('Preventivo','Detectivo','Correctivo')),
  owner_name       text,
  status           text not null check (status in ('Implantado','Parcial','No implantado')),
  verified         boolean not null default false,
  level_framework  text,                -- marco que marca el listón
  gap_note         text,
  updated_at       timestamptz not null default now()
);

create table if not exists public.control_requirements (
  control_id      text references public.controls(id) on delete cascade,
  requirement_id  text references public.requirements(id) on delete cascade,
  primary key (control_id, requirement_id)
);

create table if not exists public.crosswalk (
  id             text primary key,      -- CW-01..CW-30
  domain_id      text references public.domains(id),
  req_a          text not null references public.requirements(id),
  req_b          text references public.requirements(id),
  grade          text not null check (grade in ('Total','Parcial','Inexistente')),
  stricter       text,                  -- ENS, ISO, RGPD, Complementarios
  justification  text not null,
  ccn825         text,                  -- contraste con la guía CCN-STIC 825
  control_id     text references public.controls(id)
);

-- ---------------------------------------------------------------------
-- 2. Inventario MAGERIT
-- ---------------------------------------------------------------------
create table if not exists public.processes (
  id           text primary key,
  name         text not null,
  description  text,
  owner_name   text,
  criticality  text,
  rto_hours    int
);

create table if not exists public.asset_types (
  code  text primary key,               -- [info], [D]...
  name  text not null
);

create table if not exists public.assets (
  id            text primary key,
  asset_type    text not null references public.asset_types(code),
  magerit_code  text not null,          -- código completo, p. ej. [info][per][A]
  name          text not null,
  description   text,
  processes     text[] not null default '{}',
  supports      text,
  owner_name    text,
  essential     boolean not null default false,
  sensitive     boolean not null default false,  -- datos de NEE o salud
  val_c int check (val_c between 1 and 5),
  val_i int check (val_i between 1 and 5),
  val_d int check (val_d between 1 and 5),
  val_a int check (val_a between 1 and 5),
  val_t int check (val_t between 1 and 5)
);

create table if not exists public.threats (
  code    text primary key,             -- [A.6]
  name    text not null,
  origin  text not null                 -- Natural, Industrial, Error, Ataque
);

-- ---------------------------------------------------------------------
-- 3. Registro de riesgos
-- ---------------------------------------------------------------------
create or replace function public.risk_level(score int) returns text
language sql immutable as $$
  select case
    when score is null then null
    when score >= 15 then 'Crítico'
    when score >= 10 then 'Alto'
    when score >= 5  then 'Medio'
    else 'Bajo' end
$$;

create table if not exists public.risks (
  risk_id             text primary key,
  asset_id            text not null references public.assets(id),
  asset_type          text,                               -- se copia del activo
  threat_code         text references public.threats(code),
  vulnerability       text,
  name                text not null,
  description         text,
  risk_owner          uuid references public.profiles(id),
  identified_at       date not null default current_date,

  -- Riesgo inherente
  inh_likelihood      int check (inh_likelihood between 1 and 5),
  inh_impact          int check (inh_impact between 1 and 5),
  temporal_factor     boolean not null default false,     -- +1 impacto en evaluaciones
  inh_justification   text,
  inh_impact_eff      int generated always as (least(5, inh_impact + case when temporal_factor then 1 else 0 end)) stored,
  inh_score           int generated always as (inh_likelihood * least(5, inh_impact + case when temporal_factor then 1 else 0 end)) stored,
  inh_level           text generated always as (public.risk_level(inh_likelihood * least(5, inh_impact + case when temporal_factor then 1 else 0 end))) stored,

  -- Riesgo residual (calculado por trigger a partir de risk_controls)
  res_likelihood      int,
  res_impact          int,
  res_score           int,
  res_level           text,

  -- Riesgo residual objetivo (tras los tratamientos previstos)
  target_likelihood   int,
  target_impact       int,
  target_score        int,
  target_level        text,

  -- Reglas de aceptación
  sensitive_data      boolean not null default false,     -- datos de NEE / salud
  compliance_gap      boolean not null default false,     -- incumplimiento normativo

  -- Tratamiento
  treatment_strategy  text check (treatment_strategy in ('Mitigar','Evitar','Transferir/Compartir','Aceptar')),
  accepted_by         uuid references public.profiles(id),
  accepted_at         timestamptz,
  acceptance_until    date,
  acceptance_note     text,

  status              text not null default 'Identificado',
  last_review         date,
  next_review         date,
  review_note         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table if not exists public.risk_controls (
  risk_id        text references public.risks(risk_id) on delete cascade,
  control_id     text references public.controls(id),
  effectiveness  text not null check (effectiveness in ('Alta','Media','Baja','Nula')),
  justification  text,
  primary key (risk_id, control_id)
);

create table if not exists public.treatments (
  id               uuid primary key default gen_random_uuid(),
  risk_id          text not null references public.risks(risk_id) on delete cascade,
  control_id       text references public.controls(id),
  action           text not null,
  owner_id         uuid references public.profiles(id),
  deadline         date,
  status           text not null default 'Planificado'
                   check (status in ('Planificado','En curso','Pendiente de validación','Completado')),
  evidence         text,
  validation       text not null default 'Pendiente' check (validation in ('Pendiente','Validado','Rechazado')),
  validation_note  text,
  validated_by     uuid references public.profiles(id),
  validated_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.risk_history (
  id         bigserial primary key,
  risk_id    text references public.risks(risk_id) on delete cascade,
  at         timestamptz not null default now(),
  inh_score  int,
  res_score  int,
  res_level  text,
  status     text
);

create table if not exists public.audit_log (
  id          bigserial primary key,
  at          timestamptz not null default now(),
  actor       uuid,
  actor_name  text,
  entity      text not null,
  entity_id   text not null,
  action      text not null,
  changes     jsonb
);

create index if not exists idx_treatments_risk on public.treatments(risk_id);
create index if not exists idx_treatments_owner on public.treatments(owner_id);
create index if not exists idx_risks_owner on public.risks(risk_owner);
create index if not exists idx_history_risk on public.risk_history(risk_id, at);
create index if not exists idx_audit_entity on public.audit_log(entity, entity_id);

-- ---------------------------------------------------------------------
-- 4. Cálculo automático (fuente única de verdad)
-- ---------------------------------------------------------------------
create or replace function public.eff_reduction(eff text) returns int
language sql immutable as $$
  select case eff when 'Alta' then 2 when 'Media' then 1 else 0 end
$$;

-- Eficacia por defecto según el estado del control en el catálogo
create or replace function public.default_effectiveness(p_control text) returns text
language sql stable security definer set search_path = public as $$
  select case
    when c.status = 'Implantado' and c.verified then 'Alta'
    when c.status = 'Implantado' then 'Media'
    when c.status = 'Parcial' then 'Baja'
    else 'Nula' end
  from public.controls c where c.id = p_control
$$;

create or replace function public.risks_before_write() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_prev int; v_det int; v_tprev int; v_tdet int;
  n_total int; n_validated int; n_pending int; v_interval interval;
begin
  -- Tipo de activo (catálogo MAGERIT) copiado del activo
  select a.asset_type into new.asset_type from public.assets a where a.id = new.asset_id;

  -- Guardas de rol: solo gestión puede reasignar el responsable o tocar la aceptación
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_manager() then
    if new.risk_owner is distinct from old.risk_owner then
      raise exception 'Solo el gestor de riesgos puede reasignar el responsable del riesgo';
    end if;
  end if;

  -- Residual: la MAYOR reducción por eje (no la suma)
  select coalesce(max(public.eff_reduction(rc.effectiveness)) filter (where c.control_type = 'Preventivo'), 0),
         coalesce(max(public.eff_reduction(rc.effectiveness)) filter (where c.control_type <> 'Preventivo'), 0)
    into v_prev, v_det
  from public.risk_controls rc join public.controls c on c.id = rc.control_id
  where rc.risk_id = new.risk_id;

  if new.inh_likelihood is not null and new.inh_impact is not null then
    new.res_likelihood := greatest(1, new.inh_likelihood - v_prev);
    new.res_impact     := greatest(1, least(5, new.inh_impact + case when new.temporal_factor then 1 else 0 end) - v_det);
    new.res_score      := new.res_likelihood * new.res_impact;
    new.res_level      := public.risk_level(new.res_score);

    -- Objetivo: controles existentes + controles de los tratamientos no rechazados, con eficacia Alta
    select greatest(v_prev, coalesce(max(2) filter (where c.control_type = 'Preventivo'), 0)),
           greatest(v_det,  coalesce(max(2) filter (where c.control_type <> 'Preventivo'), 0))
      into v_tprev, v_tdet
    from public.treatments t join public.controls c on c.id = t.control_id
    where t.risk_id = new.risk_id and t.validation <> 'Rechazado';

    new.target_likelihood := greatest(1, new.inh_likelihood - coalesce(v_tprev, v_prev));
    new.target_impact     := greatest(1, least(5, new.inh_impact + case when new.temporal_factor then 1 else 0 end) - coalesce(v_tdet, v_det));
    new.target_score      := new.target_likelihood * new.target_impact;
    new.target_level      := public.risk_level(new.target_score);
  else
    new.res_likelihood := null; new.res_impact := null; new.res_score := null; new.res_level := null;
    new.target_likelihood := null; new.target_impact := null; new.target_score := null; new.target_level := null;
  end if;

  -- Estado del riesgo derivado del ciclo de vida
  select count(*), count(*) filter (where validation = 'Validado'),
         count(*) filter (where status = 'Pendiente de validación' and validation <> 'Validado')
    into n_total, n_validated, n_pending
  from public.treatments where risk_id = new.risk_id;

  if new.accepted_by is not null then
    new.status := 'Aceptado';
  elsif new.inh_likelihood is null then
    new.status := 'Identificado';
  elsif n_total = 0 then
    new.status := 'Evaluado';
  elsif n_validated = n_total then
    new.status := 'Cerrado';
  elsif n_pending > 0 then
    new.status := 'Pendiente de validación';
  else
    new.status := 'En tratamiento';
  end if;

  -- Próxima revisión según el nivel residual
  v_interval := case new.res_level
                  when 'Crítico' then interval '3 months'
                  when 'Alto'    then interval '3 months'
                  when 'Medio'   then interval '6 months'
                  else interval '12 months' end;
  new.next_review := (coalesce(new.last_review, new.identified_at) + v_interval)::date;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_risks_before on public.risks;
create trigger trg_risks_before before insert or update on public.risks
  for each row execute function public.risks_before_write();

-- Recalcular un riesgo cuando cambian sus controles o tratamientos
create or replace function public.touch_risk(p_risk text) returns void
language sql security definer set search_path = public as $$
  update public.risks set updated_at = now() where risk_id = p_risk
$$;

create or replace function public.risk_children_changed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE','DELETE') then perform public.touch_risk(old.risk_id); end if;
  if tg_op in ('INSERT','UPDATE') then perform public.touch_risk(new.risk_id); end if;
  return null;
end $$;

drop trigger if exists trg_rc_changed on public.risk_controls;
create trigger trg_rc_changed after insert or update or delete on public.risk_controls
  for each row execute function public.risk_children_changed();

-- ---------------------------------------------------------------------
-- 5. Flujo de tratamiento y validación (segregación de funciones)
-- ---------------------------------------------------------------------
create or replace function public.treatments_before_write() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_role public.app_role := public.my_role();
begin
  if v_uid is null then           -- instalación / service role
    return new;
  end if;

  if tg_op = 'INSERT' then
    if not (public.is_manager()
            or exists (select 1 from public.risks r where r.risk_id = new.risk_id and r.risk_owner = v_uid)) then
      raise exception 'Solo el gestor o el responsable del riesgo pueden definir tratamientos';
    end if;
    new.validation := 'Pendiente'; new.validated_by := null; new.validated_at := null;
    return new;
  end if;

  -- Cambios de validación
  if new.validation is distinct from old.validation then
    if v_role not in ('validador','admin') then
      raise exception 'Solo un validador puede validar o rechazar un tratamiento';
    end if;
    if v_uid = old.owner_id then
      raise exception 'Segregación de funciones: quien ejecuta un tratamiento no puede validarlo';
    end if;
    if old.status <> 'Pendiente de validación' then
      raise exception 'El tratamiento no está pendiente de validación';
    end if;
    if new.validation = 'Validado' then
      new.status := 'Completado';
    elsif new.validation = 'Rechazado' then
      new.status := 'En curso';
      if coalesce(new.validation_note,'') = '' then
        raise exception 'Indica el motivo del rechazo';
      end if;
    end if;
    new.validated_by := v_uid; new.validated_at := now();
  else
    -- Un validador no puede tocar la ejecución de tratamientos ajenos
    if not public.is_manager() and v_uid <> old.owner_id then
      raise exception 'Solo el responsable del tratamiento puede registrar su ejecución';
    end if;
    if new.owner_id is distinct from old.owner_id and not public.is_manager() then
      raise exception 'Solo el gestor puede reasignar un tratamiento';
    end if;
    if new.status = 'Pendiente de validación' and coalesce(new.evidence,'') = '' then
      raise exception 'Adjunta una evidencia antes de enviar a validación';
    end if;
    if new.status = 'Completado' then
      raise exception 'Un tratamiento solo se completa al validarse';
    end if;
    -- Si se reenvía tras un rechazo, la validación vuelve a pendiente
    if new.status = 'Pendiente de validación' and old.validation = 'Rechazado' then
      new.validation := 'Pendiente';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_treat_before on public.treatments;
create trigger trg_treat_before before insert or update on public.treatments
  for each row execute function public.treatments_before_write();

-- Al validar: el control queda implantado y verificado en el catálogo, y la
-- eficacia pasa a Alta en todos los riesgos que lo usan (propagación).
create or replace function public.treatments_after_write() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_op <> 'DELETE' and new.validation = 'Validado'
     and (tg_op = 'INSERT' or old.validation is distinct from 'Validado')
     and new.control_id is not null then
    update public.controls set status = 'Implantado', verified = true, updated_at = now()
      where id = new.control_id;
    insert into public.risk_controls (risk_id, control_id, effectiveness, justification)
      values (new.risk_id, new.control_id, 'Alta', 'Tratamiento validado')
      on conflict (risk_id, control_id) do update set effectiveness = 'Alta', justification = 'Tratamiento validado';
    for r in select distinct risk_id from public.risk_controls where control_id = new.control_id and risk_id <> new.risk_id loop
      update public.risk_controls set effectiveness = 'Alta', justification = 'Control verificado en ' || new.risk_id
        where risk_id = r.risk_id and control_id = new.control_id;
    end loop;
  end if;
  if tg_op in ('UPDATE','DELETE') then perform public.touch_risk(old.risk_id); end if;
  if tg_op in ('INSERT','UPDATE') then perform public.touch_risk(new.risk_id); end if;
  return null;
end $$;

drop trigger if exists trg_treat_after on public.treatments;
create trigger trg_treat_after after insert or update or delete on public.treatments
  for each row execute function public.treatments_after_write();

-- Aceptación del riesgo con los criterios del apetito de riesgo
create or replace function public.accept_risk(p_risk text, p_note text, p_until date default null)
returns void language plpgsql security definer set search_path = public as $$
declare r public.risks; v_role public.app_role := public.my_role(); v_uid uuid := auth.uid();
begin
  select * into r from public.risks where risk_id = p_risk;
  if not found then raise exception 'Riesgo no encontrado'; end if;
  if r.res_level is null then raise exception 'El riesgo no está evaluado'; end if;
  if coalesce(p_note,'') = '' then raise exception 'La aceptación debe justificarse'; end if;
  if r.compliance_gap then
    raise exception 'Un incumplimiento legal o del ENS no se acepta: trátalo o usa una medida compensatoria (art. 28.3 RD 311/2022)';
  end if;
  if r.sensitive_data and r.res_level <> 'Bajo' then
    raise exception 'Tolerancia nula: los riesgos sobre datos de NEE o salud solo se aceptan con residual Bajo';
  end if;
  if r.temporal_factor and r.res_level in ('Alto','Crítico') then
    raise exception 'Disponibilidad en evaluaciones: solo se acepta hasta nivel Medio';
  end if;
  case r.res_level
    when 'Crítico' then raise exception 'Un riesgo Crítico no se puede aceptar';
    when 'Alto' then
      if v_role not in ('direccion','admin') then raise exception 'Un riesgo Alto solo lo puede aceptar la Dirección'; end if;
      if p_until is null or p_until > current_date + interval '6 months' then
        raise exception 'La aceptación de un riesgo Alto es temporal: máximo 6 meses';
      end if;
    when 'Medio' then
      if v_role not in ('gestor','admin') then raise exception 'Un riesgo Medio lo acepta el CISO (gestor de riesgos)'; end if;
    else
      if not (v_role in ('gestor','admin') or r.risk_owner = v_uid) then
        raise exception 'Un riesgo Bajo lo acepta su responsable';
      end if;
  end case;
  update public.risks set accepted_by = v_uid, accepted_at = now(), acceptance_until = p_until,
    acceptance_note = p_note, treatment_strategy = 'Aceptar' where risk_id = p_risk;
end $$;

create or replace function public.revoke_acceptance(p_risk text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_manager() or public.my_role() = 'direccion') then
    raise exception 'Sin permiso para revocar la aceptación';
  end if;
  update public.risks set accepted_by = null, accepted_at = null, acceptance_until = null,
    acceptance_note = null where risk_id = p_risk;
end $$;

-- ---------------------------------------------------------------------
-- 7. Histórico y auditoría
-- ---------------------------------------------------------------------
create or replace function public.risks_after_write() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT'
     or new.res_score is distinct from old.res_score
     or new.inh_score is distinct from old.inh_score
     or new.status is distinct from old.status then
    insert into public.risk_history (risk_id, inh_score, res_score, res_level, status)
    values (new.risk_id, new.inh_score, new.res_score, new.res_level, new.status);
  end if;
  return null;
end $$;

drop trigger if exists trg_risks_after on public.risks;
create trigger trg_risks_after after insert or update on public.risks
  for each row execute function public.risks_after_write();

create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_old jsonb; v_new jsonb; v_diff jsonb := '{}'::jsonb; k text; v_id text;
begin
  v_old := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(v_new) loop
      if k not in ('updated_at') and (v_new->k) is distinct from (v_old->k) then
        v_diff := v_diff || jsonb_build_object(k, jsonb_build_object('de', v_old->k, 'a', v_new->k));
      end if;
    end loop;
    if v_diff = '{}'::jsonb then return null; end if;
  elsif tg_op = 'INSERT' then v_diff := v_new;
  else v_diff := v_old; end if;

  v_id := coalesce(v_new->>'risk_id', v_old->>'risk_id', v_new->>'id', v_old->>'id');
  if tg_table_name = 'treatments' then
    v_id := coalesce(v_new->>'risk_id', v_old->>'risk_id') || ' · ' || coalesce(v_new->>'control_id', v_old->>'control_id', 'tratamiento');
  elsif tg_table_name = 'risk_controls' then
    v_id := coalesce(v_new->>'risk_id', v_old->>'risk_id') || ' · ' || coalesce(v_new->>'control_id', v_old->>'control_id');
  end if;

  insert into public.audit_log (actor, actor_name, entity, entity_id, action, changes)
  values (auth.uid(), (select full_name from public.profiles where id = auth.uid()),
          tg_table_name, v_id, lower(tg_op), v_diff);
  return null;
end $$;

drop trigger if exists trg_audit_risks on public.risks;
create trigger trg_audit_risks after insert or update or delete on public.risks
  for each row execute function public.audit_trigger();
drop trigger if exists trg_audit_treat on public.treatments;
create trigger trg_audit_treat after insert or update or delete on public.treatments
  for each row execute function public.audit_trigger();
drop trigger if exists trg_audit_rc on public.risk_controls;
create trigger trg_audit_rc after insert or update or delete on public.risk_controls
  for each row execute function public.audit_trigger();
drop trigger if exists trg_audit_controls on public.controls;
create trigger trg_audit_controls after update on public.controls
  for each row execute function public.audit_trigger();

-- ---------------------------------------------------------------------
-- Vista del registro con los campos del enunciado (respeta RLS)
-- ---------------------------------------------------------------------
create or replace view public.risk_register with (security_invoker = true) as
select r.*,
  (select string_agg(rc.control_id, ', ' order by rc.control_id) from public.risk_controls rc where rc.risk_id = r.risk_id) as existing_controls,
  (select string_agg(distinct q.id, ', ') from public.risk_controls rc
     join public.control_requirements cr on cr.control_id = rc.control_id
     join public.requirements q on q.id = cr.requirement_id
     where rc.risk_id = r.risk_id) as compliance_mapping,
  (select string_agg(t.action, ' | ' order by t.deadline) from public.treatments t where t.risk_id = r.risk_id) as treatment_actions,
  (select min(t.deadline) from public.treatments t where t.risk_id = r.risk_id and t.validation <> 'Validado') as deadline,
  exists (select 1 from public.treatments t where t.risk_id = r.risk_id and t.validation <> 'Validado' and t.deadline < current_date) as overdue
from public.risks r;

-- ---------------------------------------------------------------------
-- 6. Control de acceso (Row Level Security)
--    Restricción efectiva: la base de datos NO devuelve las filas que el
--    usuario no puede ver, aunque se llame a la API directamente.
-- ---------------------------------------------------------------------
create or replace function public.can_see_risk(p_risk text) returns boolean
language sql stable security definer set search_path = public as $$
  select
    public.my_role() in ('admin','gestor','direccion')
    or exists (select 1 from public.risks r where r.risk_id = p_risk and r.risk_owner = auth.uid())
    or exists (select 1 from public.treatments t where t.risk_id = p_risk and t.owner_id = auth.uid())
    or (public.my_role() = 'validador' and exists (
          select 1 from public.treatments t where t.risk_id = p_risk
            and (t.status = 'Pendiente de validación' or t.validated_by = auth.uid())))
$$;

alter table public.profiles             enable row level security;
alter table public.frameworks           enable row level security;
alter table public.domains              enable row level security;
alter table public.requirements         enable row level security;
alter table public.controls             enable row level security;
alter table public.control_requirements enable row level security;
alter table public.crosswalk            enable row level security;
alter table public.processes            enable row level security;
alter table public.asset_types          enable row level security;
alter table public.assets               enable row level security;
alter table public.threats              enable row level security;
alter table public.risks                enable row level security;
alter table public.risk_controls        enable row level security;
alter table public.treatments           enable row level security;
alter table public.risk_history         enable row level security;
alter table public.audit_log            enable row level security;

-- Perfiles: todos los autenticados ven nombres y roles; solo admin los modifica
drop policy if exists p_profiles_sel on public.profiles;
create policy p_profiles_sel on public.profiles for select to authenticated using (true);
drop policy if exists p_profiles_upd on public.profiles;
create policy p_profiles_upd on public.profiles for update to authenticated using (public.my_role() = 'admin');

-- Catálogos: lectura para todos, escritura solo admin y gestor
do $$
declare t text;
begin
  foreach t in array array['frameworks','domains','requirements','controls','control_requirements',
                           'crosswalk','processes','asset_types','assets','threats'] loop
    execute format('drop policy if exists p_%1$s_sel on public.%1$s', t);
    execute format('create policy p_%1$s_sel on public.%1$s for select to authenticated using (true)', t);
    execute format('drop policy if exists p_%1$s_wr on public.%1$s', t);
    execute format('create policy p_%1$s_wr on public.%1$s for all to authenticated using (public.is_manager()) with check (public.is_manager())', t);
  end loop;
end $$;

-- Riesgos
drop policy if exists p_risks_sel on public.risks;
create policy p_risks_sel on public.risks for select to authenticated using (public.can_see_risk(risk_id));
drop policy if exists p_risks_ins on public.risks;
create policy p_risks_ins on public.risks for insert to authenticated with check (public.is_manager());
drop policy if exists p_risks_upd on public.risks;
create policy p_risks_upd on public.risks for update to authenticated
  using (public.is_manager() or risk_owner = auth.uid())
  with check (public.is_manager() or risk_owner = auth.uid());
drop policy if exists p_risks_del on public.risks;
create policy p_risks_del on public.risks for delete to authenticated using (public.my_role() = 'admin');

-- Controles existentes de cada riesgo
drop policy if exists p_rc_sel on public.risk_controls;
create policy p_rc_sel on public.risk_controls for select to authenticated using (public.can_see_risk(risk_id));
drop policy if exists p_rc_wr on public.risk_controls;
create policy p_rc_wr on public.risk_controls for all to authenticated
  using (public.is_manager() or exists (select 1 from public.risks r where r.risk_id = risk_controls.risk_id and r.risk_owner = auth.uid()))
  with check (public.is_manager() or exists (select 1 from public.risks r where r.risk_id = risk_controls.risk_id and r.risk_owner = auth.uid()));

-- Tratamientos
drop policy if exists p_tr_sel on public.treatments;
create policy p_tr_sel on public.treatments for select to authenticated using (public.can_see_risk(risk_id));
drop policy if exists p_tr_ins on public.treatments;
create policy p_tr_ins on public.treatments for insert to authenticated
  with check (public.is_manager() or exists (select 1 from public.risks r where r.risk_id = treatments.risk_id and r.risk_owner = auth.uid()));
drop policy if exists p_tr_upd on public.treatments;
create policy p_tr_upd on public.treatments for update to authenticated
  using (public.is_manager() or owner_id = auth.uid()
         or (public.my_role() = 'validador' and status = 'Pendiente de validación'))
  with check (true);
drop policy if exists p_tr_del on public.treatments;
create policy p_tr_del on public.treatments for delete to authenticated using (public.is_manager());

-- Histórico: visible si se ve el riesgo. Auditoría: gestión y dirección.
drop policy if exists p_hist_sel on public.risk_history;
create policy p_hist_sel on public.risk_history for select to authenticated using (public.can_see_risk(risk_id));
drop policy if exists p_audit_sel on public.audit_log;
create policy p_audit_sel on public.audit_log for select to authenticated
  using (public.my_role() in ('admin','gestor','direccion'));

-- Permisos de tabla (las filas las filtra RLS)
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.accept_risk(text, text, date) to authenticated;
grant execute on function public.revoke_acceptance(text) to authenticated;
-- Las funciones internas no se exponen como API
revoke execute on function public.touch_risk(text) from public, anon, authenticated;
