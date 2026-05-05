-- SECURITY FIX: Step 3 - Enable RLS on all remaining unprotected tables and apply minimal secure policies

-- First, get a count of unprotected tables
DO $$
DECLARE
    table_name text;
    sql_command text;
BEGIN
    -- Enable RLS on all public tables that don't have it yet
    FOR table_name IN 
        SELECT t.table_name 
        FROM information_schema.tables t
        WHERE t.table_schema = 'public' 
        AND t.table_type = 'BASE TABLE'
        AND t.table_name NOT IN (
            SELECT pt.tablename 
            FROM pg_tables pt 
            WHERE pt.schemaname = 'public' AND pt.rowsecurity = true
        )
        AND t.table_name NOT LIKE '%migration%'
        LIMIT 50 -- Process in batches to avoid timeout
    LOOP
        sql_command := format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
        EXECUTE sql_command;
        
        -- Apply a basic authenticated-only policy for each table
        sql_command := format('DROP POLICY IF EXISTS "Authenticated access only" ON public.%I', table_name);
        EXECUTE sql_command;
        
        sql_command := format('CREATE POLICY "Authenticated access only" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', table_name);
        EXECUTE sql_command;
        
        RAISE NOTICE 'Secured table: %', table_name;
    END LOOP;
END
$$;