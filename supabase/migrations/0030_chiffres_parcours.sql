-- Page privée « Visites » de Régis (21/12/2026) : combien de personnes vont
-- jusqu'à une question, répondent, terminent une séance, paient.
-- Ne renvoie que cinq nombres : ni identifiant, ni texte, ni e-mail.
-- Appelable avec la clé publique, mais seulement avec le code secret gardé
-- sur le mini-PC ; seule son empreinte SHA-256 figure ici.

create or replace function public.chiffres_parcours(p_code text, p_depuis timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_depuis timestamptz := greatest(p_depuis, now() - interval '31 days');
begin
  if encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex')
     <> 'd825edebd506e5a7ded8fc31d34f46f66ab2e3ba174093b90c6739b3c2839c64' then
    raise exception 'Accès refusé' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'question', count(distinct s.user_id),
      'reponse',  count(distinct s.user_id) filter (where s.transcript @> '[{"role":"narrateur"}]'),
      'souvenir', count(distinct s.user_id) filter (where s.status = 'completed' and s.transcript @> '[{"role":"fragment"}]'),
      'achat',    (select count(*) from public.abonnements a where a.created_at >= v_depuis),
      'cadeau',   (select count(*) from public.codes_cadeau c where c.created_at >= v_depuis)
    )
    from public.sessions s
    where s.started_at >= v_depuis
  );
end;
$$;

revoke all on function public.chiffres_parcours(text, timestamptz) from public;
grant execute on function public.chiffres_parcours(text, timestamptz) to anon;
