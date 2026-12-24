-- Removes two rules that gave every signed-in Supabase Auth user full access to
-- customer messages and staff accounts. The site has no Supabase Auth users: the
-- admin functions use the service-role key, which bypasses RLS, and the public
-- form only needs its INSERT rule, which stays.

DROP POLICY IF EXISTS auth_full_access_contact_submissions ON public.contact_submissions;
DROP POLICY IF EXISTS authenticated_only_backend_members ON public.backend_members;
