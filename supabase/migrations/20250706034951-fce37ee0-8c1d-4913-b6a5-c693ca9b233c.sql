
-- Drop the agentic AI related tables
DROP TABLE IF EXISTS public.agentic_workflow_results CASCADE;
DROP TABLE IF EXISTS public.agentic_agent_results CASCADE;
DROP TABLE IF EXISTS public.agentic_ai_agents CASCADE;

-- Drop the trigger function for agentic workflow results if it exists
DROP FUNCTION IF EXISTS public.update_agentic_workflow_results_updated_at() CASCADE;
