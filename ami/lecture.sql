-- À coller dans Supabase, « SQL Editor », puis « Run ».
-- Ajoute une fonction qui ne fait que lire : on lui donne l'identifiant d'un navigateur, elle répond le pseudo et le record qui vont avec.
-- Pour l'enlever un jour : drop function public.bonne_question_pseudo(uuid);
create or replace function public.bonne_question_pseudo(p_id uuid)
returns table (pseudo text, score bigint)
language sql stable security definer set search_path = ''
as $$
  select s.pseudo::text, s.score::bigint from public.scores s where s.id = p_id
$$;
revoke all on function public.bonne_question_pseudo(uuid) from public;
grant execute on function public.bonne_question_pseudo(uuid) to anon;
