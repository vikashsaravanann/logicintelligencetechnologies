-- SEO monitoring: the fourth property is Groundline, not VoiceShield
-- (VoiceShield is excluded from LIT's public pages). Preview before delete:
--   select site_id, domain from public.seo_site_properties where site_id = 'voice_shield';  -- 1 row
--   select count(*) from public.seo_cycle_runs where site_id = 'voice_shield';              -- 0
alter table public.seo_site_properties drop constraint if exists seo_site_properties_site_id_check;
delete from public.seo_site_properties where site_id = 'voice_shield';
alter table public.seo_site_properties add constraint seo_site_properties_site_id_check
  check (site_id = any (array['corporate', 'healthcare', 'logic_voice', 'groundline']));
insert into public.seo_site_properties
  (site_id, domain, sitemap_url, robots_url, gsc_property_id, gsc_verified, quota_limit_per_day, quota_used_today, monitoring_interval_hours, next_crawl_at, updated_at)
values
  ('groundline', 'https://groundline.logicintelligencetechnologies.in', 'https://groundline.logicintelligencetechnologies.in/sitemap.xml',
   'https://groundline.logicintelligencetechnologies.in/robots.txt', 'https://groundline.logicintelligencetechnologies.in/', false, 2000, 0, 72, now(), now())
on conflict (site_id) do nothing;
