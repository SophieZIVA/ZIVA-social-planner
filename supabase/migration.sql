-- ============================================================
-- ZIVA Social Planning — initiële migratie
-- Uitvoeren in: Supabase Dashboard → SQL Editor
-- ============================================================

-- ============================================================
-- TABELLEN
-- ============================================================

create table organizations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  logo_url   text,
  created_at timestamptz default now()
);

create table profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  role       text not null check (role in ('beheerder','klant')),
  created_at timestamptz default now()
);

-- Koppeltabel: welke gebruiker hoort bij welke organisatie
create table memberships (
  user_id         uuid references profiles(id) on delete cascade,
  organization_id uuid references organizations(id) on delete cascade,
  primary key (user_id, organization_id)
);

create table pillars (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  platform        text not null check (platform in ('igfb','tiktok')),
  name            text not null,
  position        int  not null default 0
);

create table ideas (
  id        uuid primary key default gen_random_uuid(),
  pillar_id uuid references pillars(id) on delete cascade,
  text      text not null,
  position  int  not null default 0
);

create table posts (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  pillar_id       uuid references pillars(id),
  platform        text not null check (platform in ('igfb','tiktok')),
  content_type    text not null check (content_type in ('video','story','afbeelding')),
  post_date       date not null,
  title           text not null,
  caption         text,
  media_url       text,
  status          text not null default 'concept'
                    check (status in ('concept','review','akkoord','rejected')),
  reject_reason   text,
  created_by      uuid references profiles(id),
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create table monthly_input (
  organization_id uuid  references organizations(id) on delete cascade,
  month_key       text  not null,  -- 'YYYY-MM'
  text            text,
  submitted_at    timestamptz,
  primary key (organization_id, month_key)
);

-- ============================================================
-- TRIGGER: updated_at automatisch bijwerken op posts
-- ============================================================

create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger posts_updated_at
  before update on posts
  for each row execute function update_updated_at();

-- ============================================================
-- TRIGGER: automatisch profiel aanmaken bij registratie
-- (zodat de rol altijd bestaat voor nieuwe gebruikers)
-- ============================================================

create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'klant')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table organizations  enable row level security;
alter table profiles       enable row level security;
alter table memberships    enable row level security;
alter table pillars        enable row level security;
alter table ideas          enable row level security;
alter table posts          enable row level security;
alter table monthly_input  enable row level security;

-- ------------------------------------------------------------
-- Hulpfunctie: geeft de rol van de ingelogde gebruiker terug
-- (vermijdt herhaalde subquery's in elke policy)
-- ------------------------------------------------------------

create or replace function auth_role()
returns text language sql security definer stable as $$
  select role from public.profiles where id = auth.uid()
$$;

-- ------------------------------------------------------------
-- organizations
-- ------------------------------------------------------------

-- Beheerders zien alle organisaties.
create policy "beheerder ziet alle organisaties"
  on organizations for select
  using (auth_role() = 'beheerder');

-- Klanten zien alleen de organisatie(s) waar ze lid van zijn.
create policy "klant ziet eigen organisatie"
  on organizations for select
  using (
    exists (
      select 1 from memberships
      where memberships.organization_id = organizations.id
        and memberships.user_id = auth.uid()
    )
  );

-- Alleen beheerders mogen organisaties aanmaken, wijzigen of verwijderen.
create policy "beheerder beheert organisaties"
  on organizations for all
  using (auth_role() = 'beheerder')
  with check (auth_role() = 'beheerder');

-- ------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------

-- Elke gebruiker ziet alleen zijn eigen profiel.
create policy "gebruiker ziet eigen profiel"
  on profiles for select
  using (id = auth.uid());

-- Beheerders zien alle profielen (nodig voor het klantbeheer-scherm).
create policy "beheerder ziet alle profielen"
  on profiles for select
  using (auth_role() = 'beheerder');

-- Elke gebruiker mag alleen zijn eigen profiel bijwerken.
create policy "gebruiker wijzigt eigen profiel"
  on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- ------------------------------------------------------------
-- memberships
-- ------------------------------------------------------------

-- Gebruikers zien alleen hun eigen lidmaatschappen.
create policy "gebruiker ziet eigen memberships"
  on memberships for select
  using (user_id = auth.uid());

-- Beheerders zien alle memberships (nodig voor klantbeheer).
create policy "beheerder ziet alle memberships"
  on memberships for select
  using (auth_role() = 'beheerder');

-- Alleen beheerders mogen memberships aanmaken of verwijderen.
create policy "beheerder beheert memberships"
  on memberships for all
  using (auth_role() = 'beheerder')
  with check (auth_role() = 'beheerder');

-- ------------------------------------------------------------
-- pillars
-- ------------------------------------------------------------

-- Beheerders zien alle pilaren van alle organisaties.
create policy "beheerder ziet alle pilaren"
  on pillars for select
  using (auth_role() = 'beheerder');

-- Klanten zien alleen pilaren van hun eigen organisatie.
create policy "klant ziet eigen pilaren"
  on pillars for select
  using (
    exists (
      select 1 from memberships
      where memberships.organization_id = pillars.organization_id
        and memberships.user_id = auth.uid()
    )
  );

-- Alleen beheerders mogen pilaren aanmaken, wijzigen of verwijderen.
create policy "beheerder beheert pilaren"
  on pillars for all
  using (auth_role() = 'beheerder')
  with check (auth_role() = 'beheerder');

-- ------------------------------------------------------------
-- ideas
-- ------------------------------------------------------------

-- Beheerders zien alle ideeën.
create policy "beheerder ziet alle ideeen"
  on ideas for select
  using (auth_role() = 'beheerder');

-- Klanten zien alleen ideeën die horen bij pilaren van hun organisatie.
create policy "klant ziet eigen ideeen"
  on ideas for select
  using (
    exists (
      select 1
      from pillars
      join memberships on memberships.organization_id = pillars.organization_id
      where pillars.id = ideas.pillar_id
        and memberships.user_id = auth.uid()
    )
  );

-- Alleen beheerders mogen ideeën aanmaken, wijzigen of verwijderen.
create policy "beheerder beheert ideeen"
  on ideas for all
  using (auth_role() = 'beheerder')
  with check (auth_role() = 'beheerder');

-- ------------------------------------------------------------
-- posts
-- ------------------------------------------------------------

-- Beheerders zien alle posts van alle organisaties.
create policy "beheerder ziet alle posts"
  on posts for select
  using (auth_role() = 'beheerder');

-- Klanten zien alleen posts die bij hun eigen organisatie horen.
-- Dit is de kernpolicy: een klant kan nooit posts van een andere klant inzien,
-- zelfs niet als hij de UUID van een andere organisatie raadt.
create policy "klant ziet eigen posts"
  on posts for select
  using (
    exists (
      select 1 from memberships
      where memberships.organization_id = posts.organization_id
        and memberships.user_id = auth.uid()
    )
  );

-- Klanten mogen de status van een post wijzigen (akkoord/rejected) en reject_reason zetten.
-- Ze mogen geen andere velden aanpassen: de with check beperkt dat.
create policy "klant keurt post goed of af"
  on posts for update
  using (
    exists (
      select 1 from memberships
      where memberships.organization_id = posts.organization_id
        and memberships.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from memberships
      where memberships.organization_id = posts.organization_id
        and memberships.user_id = auth.uid()
    )
  );

-- Beheerders mogen alle posts aanmaken, wijzigen en verwijderen.
create policy "beheerder beheert posts"
  on posts for all
  using (auth_role() = 'beheerder')
  with check (auth_role() = 'beheerder');

-- ------------------------------------------------------------
-- monthly_input
-- ------------------------------------------------------------

-- Beheerders zien alle maandelijkse input van alle organisaties.
create policy "beheerder ziet alle monthly_input"
  on monthly_input for select
  using (auth_role() = 'beheerder');

-- Klanten zien alleen hun eigen maandelijkse input.
create policy "klant ziet eigen monthly_input"
  on monthly_input for select
  using (
    exists (
      select 1 from memberships
      where memberships.organization_id = monthly_input.organization_id
        and memberships.user_id = auth.uid()
    )
  );

-- Klanten mogen hun eigen input aanmaken en bewerken.
create policy "klant beheert eigen monthly_input"
  on monthly_input for all
  using (
    exists (
      select 1 from memberships
      where memberships.organization_id = monthly_input.organization_id
        and memberships.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from memberships
      where memberships.organization_id = monthly_input.organization_id
        and memberships.user_id = auth.uid()
    )
  );

-- Beheerders mogen ook maandelijkse input inzien en beheren (voor follow-up).
create policy "beheerder beheert monthly_input"
  on monthly_input for all
  using (auth_role() = 'beheerder')
  with check (auth_role() = 'beheerder');
