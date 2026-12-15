-- VoiceShield has been retired from the company website. All of these tables
-- were empty (0 rows) when this migration was written. Old migrations stay as history.
DROP TABLE IF EXISTS public.voice_forensic_results CASCADE;
DROP TABLE IF EXISTS public.voice_forensic_jobs CASCADE;
DROP TABLE IF EXISTS public.voice_threat_alerts CASCADE;
DROP TABLE IF EXISTS public.voice_detection_events CASCADE;
DROP TABLE IF EXISTS public.voice_sessions CASCADE;
DROP TABLE IF EXISTS public.vs_demo_requests CASCADE;
DROP TABLE IF EXISTS public.voiceshield_demo_requests CASCADE;
