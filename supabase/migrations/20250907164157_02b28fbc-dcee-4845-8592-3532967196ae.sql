-- Drop all Synergetics agents tables and related infrastructure
DROP TABLE IF EXISTS public.synergetics_agent_executions CASCADE;
DROP TABLE IF EXISTS public.synergetics_agent_memory CASCADE;
DROP TABLE IF EXISTS public.synergetics_agents CASCADE;
DROP TABLE IF EXISTS public.synergetics_api_credentials CASCADE;

-- Drop any associated functions
DROP FUNCTION IF EXISTS public.update_synergetics_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.update_synergetics_api_credentials_updated_at() CASCADE;

-- Drop any indexes that might remain
DROP INDEX IF EXISTS public.idx_synergetics_api_credentials_user_id;
DROP INDEX IF EXISTS public.idx_synergetics_agents_user_id;
DROP INDEX IF EXISTS public.idx_synergetics_agent_executions_agent_id;
DROP INDEX IF EXISTS public.idx_synergetics_agent_memory_agent_id;