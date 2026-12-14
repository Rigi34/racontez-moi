-- Livres à thème « Un être cher disparu » (section R) et « L'arrivée d'un
-- enfant » (section S) : 2 x 12 questions validées par Régis le 14/12/2026,
-- propres à ces thèmes (hors parcours « toute la vie », cf. lib/themes.ts).
-- Source : scripts/data/banque-205-questions.md (213 à 236).
alter table banque_questions drop constraint if exists banque_questions_section_check;
alter table banque_questions add constraint banque_questions_section_check
  check (section in ('A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S'));

insert into banque_questions (numero, section, titre_section, texte, est_nucleaire) values
  (213, 'R', 'Un être cher disparu', 'Qui était cette personne pour vous, et comment la présenteriez-vous à quelqu''un qui ne l''a pas connue ?', false),
  (214, 'R', 'Un être cher disparu', 'Quel est votre plus ancien souvenir avec elle ?', false),
  (215, 'R', 'Un être cher disparu', 'Quel geste, quelle habitude, quelle expression lui ressemblaient le plus ?', false),
  (216, 'R', 'Un être cher disparu', 'Racontez une journée ordinaire passée ensemble.', false),
  (217, 'R', 'Un être cher disparu', 'Quel moment heureux avec elle aimeriez-vous que personne n''oublie ?', false),
  (218, 'R', 'Un être cher disparu', 'Qu''est-ce qu''elle vous a appris, peut-être sans le vouloir ?', false),
  (219, 'R', 'Un être cher disparu', 'Y a-t-il quelque chose que vous voulez raconter de la période où vous l''avez perdue ? Vous pouvez aussi passer cette question.', false),
  (220, 'R', 'Un être cher disparu', 'Qui a été présent pour vous à ce moment-là, et qu''a-t-il fait ou dit ?', false),
  (221, 'R', 'Un être cher disparu', 'Qu''avez-vous gardé d''elle : un objet, une recette, une phrase ?', false),
  (222, 'R', 'Un être cher disparu', 'Dans quels moments vous semble-t-elle encore proche aujourd''hui ?', false),
  (223, 'R', 'Un être cher disparu', 'Qu''aimeriez-vous que vos enfants ou petits-enfants sachent d''elle ?', false),
  (224, 'R', 'Un être cher disparu', 'Si vous pouviez lui raconter quelque chose aujourd''hui, que lui diriez-vous ?', true),
  (225, 'S', 'L''arrivée d''un enfant', 'Comment avez-vous appris que vous alliez devenir parent ?', false),
  (226, 'S', 'L''arrivée d''un enfant', 'À qui l''avez-vous annoncé en premier, et comment ?', false),
  (227, 'S', 'L''arrivée d''un enfant', 'Comment se sont passés les mois d''attente : les préparatifs, la chambre, les prénoms envisagés ?', false),
  (228, 'S', 'L''arrivée d''un enfant', 'Comment avez-vous choisi son prénom ?', false),
  (229, 'S', 'L''arrivée d''un enfant', 'Racontez le jour de sa naissance, ou de son arrivée chez vous, tel que vous vous en souvenez.', false),
  (230, 'S', 'L''arrivée d''un enfant', 'Quel a été votre premier moment seul avec lui ou elle ?', false),
  (231, 'S', 'L''arrivée d''un enfant', 'Qui est venu le voir en premier, et qu''est-ce qu''on a dit ?', false),
  (232, 'S', 'L''arrivée d''un enfant', 'Comment étaient les premières nuits, les premières semaines à la maison ?', false),
  (233, 'S', 'L''arrivée d''un enfant', 'Quel « premier » vous a le plus marqué : premier sourire, premier mot, premiers pas ?', false),
  (234, 'S', 'L''arrivée d''un enfant', 'Qu''est-ce qui a changé dans votre vie, dans votre couple ou dans votre famille ?', false),
  (235, 'S', 'L''arrivée d''un enfant', 'Qu''avez-vous découvert de vous-même, cette première année ?', false),
  (236, 'S', 'L''arrivée d''un enfant', 'Que voudriez-vous qu''il ou elle sache un jour de son arrivée dans votre vie ?', true)
on conflict (numero) do nothing;

alter table profil_narrateur drop constraint if exists profil_narrateur_theme_check;
alter table profil_narrateur add constraint profil_narrateur_theme_check
  check (theme is null or theme in ('vie', 'enfance', 'metier', 'famille', 'amour', 'passions', 'epreuves', 'disparu', 'naissance'));
