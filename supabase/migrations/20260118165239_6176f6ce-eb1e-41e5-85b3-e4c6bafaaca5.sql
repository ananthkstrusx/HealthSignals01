-- Fix incorrect Creatinine baseline value (11 should be 1.1)
UPDATE laboratory_results 
SET numeric_value = 1.1, updated_at = now()
WHERE id = 'ad437d68-d071-4113-bb00-76b44831899d' 
  AND test_id = 'da8d0393-0a94-4601-acfc-4637fe9cb9e7'
  AND numeric_value = 11;