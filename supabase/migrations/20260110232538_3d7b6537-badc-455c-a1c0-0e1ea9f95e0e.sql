-- Clean up duplicate session-* records with static values (HR 72)
-- These were created by old code and contain fake physiological values

-- Delete session-* records that have the static HR 72 pattern
DELETE FROM vitalfusion_results
WHERE session_id LIKE 'session-%'
  AND (
    -- Check for static HR 72 in vitals JSON
    (vitals->>'heartRate')::text LIKE '%72%'
    OR (vitals->'heartRate'->>'value')::text = '72'
  );

-- Also delete session-* duplicates created within 60 seconds of scan-* records
DELETE FROM vitalfusion_results a
USING vitalfusion_results b
WHERE a.session_id LIKE 'session-%'
  AND b.session_id LIKE 'scan-%'
  AND a.user_id = b.user_id
  AND a.id != b.id
  AND ABS(EXTRACT(EPOCH FROM (a.created_at - b.created_at))) < 60;