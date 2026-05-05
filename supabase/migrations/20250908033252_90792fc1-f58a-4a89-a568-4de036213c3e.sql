-- SECURITY FIX: Add RLS policies for reference and configuration tables

-- Enable RLS on reference tables that are currently publicly readable
ALTER TABLE public.laboratory_reference_ranges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biomarker_reference_ranges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.neuropsych_index_reference_ranges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pulmonary_reference_ranges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_page_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_tab_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_service_permissions ENABLE ROW LEVEL SECURITY;

-- Create policies for reference tables (read-only for authenticated users)
CREATE POLICY "Reference ranges are readable by authenticated users" 
ON public.laboratory_reference_ranges FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Biomarker reference ranges are readable by authenticated users" 
ON public.biomarker_reference_ranges FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Neuropsych reference ranges are readable by authenticated users" 
ON public.neuropsych_index_reference_ranges FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Pulmonary reference ranges are readable by authenticated users" 
ON public.pulmonary_reference_ranges FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Create policies for application configuration (readable by authenticated users, admin-only writes)
CREATE POLICY "Application pages are readable by authenticated users" 
ON public.application_pages FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin can manage application pages" 
ON public.application_pages FOR ALL 
USING (public.is_admin_or_super_user());

CREATE POLICY "Role permissions are readable by authenticated users" 
ON public.role_page_permissions FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin can manage role permissions" 
ON public.role_page_permissions FOR ALL 
USING (public.is_admin_or_super_user());

CREATE POLICY "Role tab permissions are readable by authenticated users" 
ON public.role_tab_permissions FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin can manage role tab permissions" 
ON public.role_tab_permissions FOR ALL 
USING (public.is_admin_or_super_user());

CREATE POLICY "AI service permissions are readable by authenticated users" 
ON public.ai_service_permissions FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin can manage AI service permissions" 
ON public.ai_service_permissions FOR ALL 
USING (public.is_admin_or_super_user());

-- SECURITY FIX: Add missing search_path to SECURITY DEFINER functions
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

CREATE OR REPLACE FUNCTION public.update_lab_result_abnormal()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
BEGIN
    SELECT 
        check_test_abnormal(NEW.test_name, NEW.value, lr.reference_low, lr.reference_high)
    INTO NEW.is_abnormal
    FROM laboratory_reference_ranges lr
    WHERE lr.test_name = NEW.test_name;
    
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_symptom_trends()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
DECLARE
  symptom_item text;
  symptom_list text[];
BEGIN
  -- Extract symptoms from the new assessment
  IF NEW.symptoms IS NOT NULL AND NEW.symptoms->'list' IS NOT NULL THEN
    symptom_list := ARRAY(SELECT jsonb_array_elements_text(NEW.symptoms->'list'));
    
    -- Update trends for each symptom
    FOREACH symptom_item IN ARRAY symptom_list
    LOOP
      INSERT INTO symptom_trends (
        user_id,
        symptom_category,
        symptom_name,
        frequency_score,
        first_occurrence,
        last_occurrence,
        total_occurrences,
        average_severity
      ) VALUES (
        NEW.user_id,
        COALESCE(NEW.category, 'general'),
        symptom_item,
        1,
        NEW.assessment_date,
        NEW.assessment_date,
        1,
        COALESCE(NEW.severity_score, 5)
      )
      ON CONFLICT (user_id, symptom_name) DO UPDATE SET
        total_occurrences = symptom_trends.total_occurrences + 1,
        last_occurrence = NEW.assessment_date,
        frequency_score = LEAST(symptom_trends.frequency_score + 1, 10),
        average_severity = (symptom_trends.average_severity * symptom_trends.total_occurrences + COALESCE(NEW.severity_score, 5)) / (symptom_trends.total_occurrences + 1),
        severity_trend = CASE 
          WHEN COALESCE(NEW.severity_score, 5) > symptom_trends.average_severity THEN 'worsening'
          WHEN COALESCE(NEW.severity_score, 5) < symptom_trends.average_severity THEN 'improving'
          ELSE 'stable'
        END,
        updated_at = now();
    END LOOP;
  END IF;
  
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