-- SECURITY FIX: Add missing search_path to SECURITY DEFINER functions (existing tables only)

CREATE OR REPLACE FUNCTION public.update_comorbidity_last_status_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
BEGIN
    NEW.last_status_change = now();
    
    -- Insert into history table
    INSERT INTO comorbidity_history 
    (comorbidity_id, user_id, status, notes, patient_notes, medical_team_notes)
    VALUES 
    (NEW.id, NEW.user_id, NEW.status, NEW.notes, NEW.patient_notes, NEW.medical_team_notes);
    
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.calculate_nudge_effectiveness(p_nudge_id uuid)
 RETURNS numeric
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
DECLARE
  avg_motivation numeric;
  avg_ability numeric;
  avg_trigger numeric;
  completion_rate numeric;
  effectiveness numeric;
BEGIN
  -- Get average scores from responses
  SELECT 
    COALESCE(AVG(motivation_level), 5),
    COALESCE(AVG(ability_level), 5),
    COUNT(CASE WHEN response_type = 'completed' THEN 1 END)::numeric / NULLIF(COUNT(*), 0)
  INTO avg_motivation, avg_ability, completion_rate
  FROM behavioral_nudge_responses 
  WHERE nudge_id = p_nudge_id;
  
  -- Get trigger effectiveness from nudge settings
  SELECT COALESCE(trigger_effectiveness, 5) INTO avg_trigger
  FROM ai_nudges WHERE id = p_nudge_id;
  
  -- Calculate effectiveness using modified Fogg model
  -- B = M × A × T × Completion Rate
  effectiveness := (avg_motivation / 10) * (avg_ability / 10) * (avg_trigger / 10) * COALESCE(completion_rate, 0) * 100;
  
  -- Update the nudge with calculated effectiveness
  UPDATE ai_nudges 
  SET effectiveness_score = effectiveness
  WHERE id = p_nudge_id;
  
  RETURN effectiveness;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_nudge_effectiveness()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
BEGIN
  PERFORM calculate_nudge_effectiveness(NEW.nudge_id);
  RETURN NEW;
END;
$function$;