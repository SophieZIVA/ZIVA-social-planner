# ZIVA Social Planning — technische specificatie voor de bouwversie

Dit document beschrijft hoe de mockup wordt vertaald naar een echt, live product op
GitHub + Vercel + Supabase. Bedoeld om aan Claude Code (of een developer) te geven als
bouwopdracht.

## 0. Realistische verwachting vooraf

Dit is geen middag werk. De mockup deed alsof met neppe logins en data die alleen in de
browser van de gebruiker leeft. De bouwversie moet echte accounts, echte beveiliging tussen
klanten onderling, echte bestandsopslag en een achtergrondtaak voor e-mails hebben. Reken op
een project van meerdere weken, ook met Claude Code, niet een paar uur. Beter nu weten dan
halverwege ontdekken.

## 1. Tech stack

| Onderdeel | Keuze | Waarom |
|---|---|---|
| Frontend + backend | Next.js (App Router), TypeScript | Draait native op Vercel, server + client in één project |
| Database | Supabase (Postgres) | Managed, gratis tier ruim voldoende om mee te starten |
| Auth | Supabase Auth (magic link) | Vervangt de neplogin-lijst; lost de "geen echte beveiliging"-kanttekening uit de mockup op |
| Rechten tussen klanten | Postgres Row Level Security (RLS) | Dwingt op databaseniveau af dat een klant nooit een andere klant kan zien, niet alleen in de UI |
| Media-opslag | Supabase Storage | Losse bucket per organisatie, geen 5MB-limiet zoals in de mockup |
| E-mail | Resend of Postmark | Transactionele mail, goedkoop, makkelijk te koppelen aan Next.js |
| Geplande taken (reminders) | Vercel Cron (of Supabase Scheduled Functions) | Triggert dagelijks een check: wie moet een mail krijgen |
| Hosting | Vercel | Git-push-to-deploy vanuit GitHub |
| Versiebeheer | GitHub | Prive repo, Vercel koppelt hier automatisch aan |

## 2. Datamodel (Supabase/Postgres)

```sql
-- Organisaties = klanten
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  created_at timestamptz default now()
);

-- Gebruikers, gekoppeld aan Supabase Auth
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('beheerder','klant')),
  created_at timestamptz default now()
);

-- Koppeltabel: welke gebruiker hoort bij welke organisatie
create table memberships (
  user_id uuid references profiles(id) on delete cascade,
  organization_id uuid references organizations(id) on delete cascade,
  primary key (user_id, organization_id)
);

create table pillars (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  platform text not null check (platform in ('igfb','tiktok')),
  name text not null,
  position int not null default 0
);

create table ideas (
  id uuid primary key default gen_random_uuid(),
  pillar_id uuid references pillars(id) on delete cascade,
  text text not null,
  position int not null default 0
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade,
  pillar_id uuid references pillars(id),
  platform text not null check (platform in ('igfb','tiktok')),
  content_type text not null check (content_type in ('video','story','afbeelding')),
  post_date date not null,
  title text not null,
  caption text,
  media_url text,
  status text not null default 'concept'
    check (status in ('concept','review','akkoord','rejected')),
  reject_reason text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table monthly_input (
  organization_id uuid references organizations(id) on delete cascade,
  month_key text not null,      -- 'YYYY-MM'
  text text,
  submitted_at timestamptz,
  primary key (organization_id, month_key)
);
```

**Row Level Security, het belangrijkste stuk:** elke tabel met een `organization_id` krijgt
een policy die controleert of de ingelogde gebruiker een `membership` heeft bij die
organisatie. Beheerders krijgen een aparte policy die alle organisaties mag zien. Dit is
waar de "klant mag nooit een andere klant zien"-eis echt afgedwongen wordt, niet met een
if-statement in de frontend zoals in de mockup.

## 3. Belangrijkste routes/schermen

Komt overeen met de mockup, nu als echte pagina's met server-side auth-check:

- `/login` — magic link via Supabase Auth
- `/dashboard` — beheerder, overzicht alle klanten
- `/klanten` — beheerder, klantbeheer (logo, e-mailadressen → koppelt aan `memberships`)
- `/klanten/[id]/kalender` — beheerder, kalender + goedkeuring
- `/klanten/[id]/pilaren` — beheerder, kanban
- `/portaal/kalender` — klant, eigen kalender (organization_id komt uit de sessie, niet uit de URL)
- `/portaal/input` — klant, maandelijkse input

## 4. Media-upload

Vervang de base64-in-localStorage-truc door een echte flow:
1. Client vraagt een signed upload URL aan bij Supabase Storage.
2. Bestand gaat rechtstreeks van de browser naar Supabase Storage (niet via je eigen server).
3. Alleen de resulterende URL wordt in `posts.media_url` opgeslagen.

Dit lost de 1,5MB-limiet uit de mockup volledig op.

## 5. Reminders (e-mail)

Vercel Cron draait dagelijks een route, bijvoorbeeld `/api/cron/reminders`:
1. Query: welke organisaties hebben posts met status `review` die nog geen mail kregen vandaag?
2. Query: welke organisaties hebben een `monthly_input` deadline binnen 7 dagen zonder `submitted_at`?
3. Voor elke match: verstuur via Resend naar de e-mailadressen uit `memberships`.
4. Log de verzending (aparte tabel `reminder_log`) zodat je niet twee keer per dag dezelfde mail stuurt.

**Vereist:** domeinverificatie bij Resend (SPF/DKIM/DMARC), anders belandt alles in spam.
Dit moet je vroeg in het project regelen, niet als laatste stap, want DNS-verificatie kan
soms een dag duren.

## 6. Fasering (aanrader)

1. **Fase 1:** Supabase-schema + auth + RLS + kalender/pilaren/input. Dit is functioneel
   gelijk aan de huidige mockup, maar dan echt beveiligd. Dit is het punt waarop het al
   live kan staan voor Rembrandt.
2. **Fase 2:** echte media-upload naar Supabase Storage, inclusief bewerken van bestaande posts.
3. **Fase 3:** e-mail-reminders via Resend + Vercel Cron.

Elke fase is los oplevbaar en test baar, dat voorkomt dat je in één keer een half werkend
geheel probeert te bouwen. Begin bij Fase 1 met Claude Code, en zet die pas live nadat je
zelf en Rembrandt er een tijdje in geklikt hebben.

## 7. Bewust buiten scope voor nu

- **PWA / installeerbaar op telefoon**: later toevoegen, geen impact op het datamodel hierboven.
- **Planable-koppeling**: later toevoegen. De `posts`-tabel heeft er nu bewust geen kolommen
  voor, die kun je er met een simpele migratie bij zetten zodra dit weer actueel wordt.

## 8. Wat er niet meeverhuist uit de mockup

De data die nu in de browser-opslag van het artifact staat (klanten, posts, pilaren) gaat
niet automatisch mee naar Supabase. Reken op het handmatig opnieuw invoeren van Rembrandt als
eerste klant, of een eenmalig importscriptje als er tegen die tijd te veel data in staat om
over te typen.
