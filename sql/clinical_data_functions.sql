
-- Function to safely get user encounters
CREATE OR REPLACE FUNCTION public.get_user_encounters(user_id_param UUID)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  encounter_date TIMESTAMP WITH TIME ZONE,
  provider_name TEXT,
  encounter_type TEXT,
  location TEXT,
  reason TEXT,
  summary TEXT,
  source TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT e.id, e.user_id, e.encounter_date, e.provider_name, e.encounter_type, 
         e.location, e.reason, e.summary, e.source, e.created_at, e.updated_at
  FROM public.encounters e
  WHERE e.user_id = user_id_param
  ORDER BY e.encounter_date DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to safely get user clinical notes
CREATE OR REPLACE FUNCTION public.get_user_clinical_notes(user_id_param UUID)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  note_date TIMESTAMP WITH TIME ZONE,
  title TEXT,
  content TEXT,
  author TEXT,
  category TEXT,
  encounter_id UUID,
  source TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT cn.id, cn.user_id, cn.note_date, cn.title, cn.content, 
         cn.author, cn.category, cn.encounter_id, cn.source, cn.created_at, cn.updated_at
  FROM public.clinical_notes cn
  WHERE cn.user_id = user_id_param
  ORDER BY cn.note_date DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to safely insert an encounter
CREATE OR REPLACE FUNCTION public.insert_encounter(
  user_id_param UUID,
  provider_name_param TEXT,
  encounter_type_param TEXT,
  encounter_date_param TIMESTAMP WITH TIME ZONE,
  location_param TEXT,
  reason_param TEXT,
  summary_param TEXT,
  source_param TEXT
) RETURNS void AS $$
BEGIN
  INSERT INTO public.encounters (
    user_id, provider_name, encounter_type, encounter_date, 
    location, reason, summary, source
  ) VALUES (
    user_id_param, provider_name_param, encounter_type_param, encounter_date_param,
    location_param, reason_param, summary_param, source_param
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to safely insert a clinical note
CREATE OR REPLACE FUNCTION public.insert_clinical_note(
  user_id_param UUID,
  title_param TEXT,
  content_param TEXT,
  note_date_param TIMESTAMP WITH TIME ZONE,
  author_param TEXT,
  category_param TEXT,
  source_param TEXT
) RETURNS void AS $$
BEGIN
  INSERT INTO public.clinical_notes (
    user_id, title, content, note_date, author, category, source
  ) VALUES (
    user_id_param, title_param, content_param, note_date_param,
    author_param, category_param, source_param
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
