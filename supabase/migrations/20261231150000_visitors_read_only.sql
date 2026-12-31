-- Visitors read. Every write goes through the site's own API routes, which use the service
-- key and carry the rate limits and the moderation. Staging reads the same database with the
-- visitor key, so these rules are also what keeps staging from changing live content.
--
-- page_views keeps its insert rule until the release that records views with the service key
-- is live; the next migration removes it.

drop policy if exists "Anyone can create threads" on public.threads;
drop policy if exists "Anyone can create posts" on public.thread_posts;
drop policy if exists "Anyone can vote threads" on public.thread_votes;
drop policy if exists "Anyone can vote" on public.votes;
drop policy if exists "Service role can insert uap sightings" on public.uap_sightings;
drop policy if exists "Service role can update uap sightings" on public.uap_sightings;
drop policy if exists "Anyone can create uap comments" on public.uap_sighting_comments;
drop policy if exists "Service role can update uap comments" on public.uap_sighting_comments;
drop policy if exists "Allow insert url analyses" on public.url_analyses;
drop policy if exists "api_logs_insert_public" on public.api_request_logs;

-- New functions are callable by everyone unless that is taken away. These are only ever
-- called by the server.
do $$
declare
  fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in (
        'admin_page_view_counts',
        'admin_page_views_by_country',
        'admin_page_views_by_device',
        'admin_page_views_by_referrer',
        'admin_unique_visitors',
        'claim_founding_operative',
        'cleanup_old_logs',
        'increment_post_reaction'
      )
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
    execute format('grant execute on function %s to service_role', fn);
  end loop;
end $$;
