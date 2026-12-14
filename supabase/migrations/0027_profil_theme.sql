-- Livre à thème (14/12/2026, décision de Régis) : la personne peut raconter
-- toute sa vie (null ou 'vie') ou un seul pan (enfance, métier…). Les
-- questions sont alors tirées des seules sections de ce thème
-- (cf. lib/themes.ts). Modifiable à tout moment depuis le tableau de bord.
alter table profil_narrateur add column if not exists theme text;
alter table profil_narrateur drop constraint if exists profil_narrateur_theme_check;
alter table profil_narrateur add constraint profil_narrateur_theme_check
  check (theme is null or theme in ('vie', 'enfance', 'metier', 'famille', 'amour', 'passions', 'epreuves'));
