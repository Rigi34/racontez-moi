-- « Sa première année » (21/12/2026) : avis sur une idée de livre.
-- Deux tables sans lien entre elles : les réponses restent anonymes, les
-- adresses ne servent qu'à un seul message d'annonce.
-- Aucune politique RLS : seul le serveur (service role) lit et écrit.

create table public.premiere_annee_avis (
  id bigint generated always as identity primary key,
  jour date not null default current_date,
  situation smallint not null check (situation between 0 and 3),
  garder smallint not null check (garder between 0 and 3),
  rythme smallint not null check (rythme between 0 and 3)
);

create table public.premiere_annee_emails (
  email text primary key check (length(email) <= 254),
  created_at timestamptz not null default now()
);

alter table public.premiere_annee_avis enable row level security;
alter table public.premiere_annee_emails enable row level security;
revoke all on public.premiere_annee_avis, public.premiere_annee_emails from anon, authenticated;
grant select, insert, delete on public.premiere_annee_avis to service_role;
grant select, insert, update, delete on public.premiere_annee_emails to service_role;

-- Même fonction que 0026, avec la route « premiere_annee » en plus.
create or replace function public.incrementer_et_verifier_usage_anonyme(
  p_ip text,
  p_route text,
  p_limite int
)
returns table (autorise boolean, compteur int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_compteur int;
begin
  if p_route not in (
    'contact', 'certificat_apercu', 'ecoute_voix', 'seance_anonyme',
    'transcribe_anonyme', 'certificat_code', 'activation_code',
    'premiere_annee'
  ) then
    raise exception 'Route de quota inconnue : %', p_route;
  end if;

  insert into usage_anonyme (ip, route, jour, compteur)
  values (p_ip, p_route, current_date, 1)
  on conflict (ip, route, jour)
  do update set compteur = usage_anonyme.compteur + 1
  returning usage_anonyme.compteur into v_compteur;
  return query select v_compteur <= p_limite, v_compteur;
end;
$$;

revoke all on function public.incrementer_et_verifier_usage_anonyme(text, text, int) from public, anon, authenticated;
grant execute on function public.incrementer_et_verifier_usage_anonyme(text, text, int) to service_role;
