-- ============================================================================
-- COMPREHENSIVE SECURITY FIXES - Final Version
-- ============================================================================

-- ============================================================================
-- PART 1: Drop functions with CASCADE to remove dependent policies
-- ============================================================================

DROP FUNCTION IF EXISTS public.can_access_patient_data(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.is_medical_professional() CASCADE;
DROP FUNCTION IF EXISTS public.is_admin_or_super_user() CASCADE;
DROP FUNCTION IF EXISTS public.is_medical_staff() CASCADE;
DROP FUNCTION IF EXISTS public.is_admin_user() CASCADE;

-- Recreate core security functions
CREATE FUNCTION public.is_admin_or_super_user()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('super_user', 'org_admin')
  );
END;
$$;

CREATE FUNCTION public.is_medical_professional()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('medical_provider', 'physician', 'pa_admin')
  );
END;
$$;

CREATE FUNCTION public.is_medical_staff()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  RETURN public.is_medical_professional() OR public.is_admin_or_super_user();
END;
$$;

CREATE FUNCTION public.can_access_patient_data(patient_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() = patient_user_id THEN
    RETURN true;
  END IF;
  
  IF public.is_admin_or_super_user() THEN
    RETURN true;
  END IF;
  
  IF public.is_medical_professional() THEN
    RETURN EXISTS (
      SELECT 1 FROM public.patient_consents
      WHERE patient_id = patient_user_id
      AND granted_to_user_id = auth.uid()
      AND status = 'active'
      AND (valid_until IS NULL OR valid_until > now())
    );
  END IF;
  
  RETURN false;
END;
$$;

CREATE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  RETURN public.is_admin_or_super_user();
END;
$$;

-- ============================================================================
-- PART 2: Recreate policies for medical data tables
-- ============================================================================

-- ECG analyses policies
CREATE POLICY "ecg_select_with_access"
  ON ai_ecg_analyses FOR SELECT
  USING (can_access_patient_data(user_id));

CREATE POLICY "ecg_insert_own_or_medical"
  ON ai_ecg_analyses FOR INSERT
  WITH CHECK ((auth.uid() = user_id) OR is_medical_professional());

CREATE POLICY "ecg_update_with_access"
  ON ai_ecg_analyses FOR UPDATE
  USING (can_access_patient_data(user_id))
  WITH CHECK (can_access_patient_data(user_id));

CREATE POLICY "ecg_delete_with_access"
  ON ai_ecg_analyses FOR DELETE
  USING (can_access_patient_data(user_id));

-- Dermatology analyses policies  
CREATE POLICY "derma_select_with_access"
  ON ai_dermatology_analyses FOR SELECT
  USING (can_access_patient_data(user_id));

CREATE POLICY "derma_insert_own_or_medical"
  ON ai_dermatology_analyses FOR INSERT
  WITH CHECK ((auth.uid() = user_id) OR is_medical_professional());

CREATE POLICY "derma_update_with_access"
  ON ai_dermatology_analyses FOR UPDATE
  USING (can_access_patient_data(user_id))
  WITH CHECK (can_access_patient_data(user_id));

CREATE POLICY "derma_delete_with_access"
  ON ai_dermatology_analyses FOR DELETE
  USING (can_access_patient_data(user_id));

-- Cognitive assessments policies
CREATE POLICY "cognitive_select_with_access"
  ON ai_cognitive_assessments FOR SELECT
  USING (can_access_patient_data(user_id));

CREATE POLICY "cognitive_insert_own_or_medical"
  ON ai_cognitive_assessments FOR INSERT
  WITH CHECK ((auth.uid() = user_id) OR is_medical_professional());

CREATE POLICY "cognitive_update_with_access"
  ON ai_cognitive_assessments FOR UPDATE
  USING (can_access_patient_data(user_id))
  WITH CHECK (can_access_patient_data(user_id));

CREATE POLICY "cognitive_delete_with_access"
  ON ai_cognitive_assessments FOR DELETE
  USING (can_access_patient_data(user_id));

-- Cancer intelligence policies
CREATE POLICY "cancer_intel_select_with_access"
  ON ai_cancer_intelligence_analyses FOR SELECT
  USING (can_access_patient_data(user_id));

CREATE POLICY "cancer_intel_insert_own_or_medical"
  ON ai_cancer_intelligence_analyses FOR INSERT
  WITH CHECK ((auth.uid() = user_id) OR is_medical_professional());

CREATE POLICY "cancer_intel_update_with_access"
  ON ai_cancer_intelligence_analyses FOR UPDATE
  USING (can_access_patient_data(user_id))
  WITH CHECK (can_access_patient_data(user_id));

CREATE POLICY "cancer_intel_delete_with_access"
  ON ai_cancer_intelligence_analyses FOR DELETE
  USING (can_access_patient_data(user_id));

-- Cancer imaging policies
CREATE POLICY "cancer_imaging_select_with_access"
  ON ai_cancer_imaging_analyses FOR SELECT
  USING (can_access_patient_data(user_id));

CREATE POLICY "cancer_imaging_insert_own_or_medical"
  ON ai_cancer_imaging_analyses FOR INSERT
  WITH CHECK ((auth.uid() = user_id) OR is_medical_professional());

CREATE POLICY "cancer_imaging_update_with_access"
  ON ai_cancer_imaging_analyses FOR UPDATE
  USING (can_access_patient_data(user_id))
  WITH CHECK (can_access_patient_data(user_id));

CREATE POLICY "cancer_imaging_delete_with_access"
  ON ai_cancer_imaging_analyses FOR DELETE
  USING (can_access_patient_data(user_id));

-- ============================================================================
-- PART 3: Consolidated profiles policies
-- ============================================================================

DO $$ 
BEGIN
  DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Admin can view all profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Admin can update all profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Super users can view all profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Super users can update all profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Org admins can view org profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Org admins can update org profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Medical providers can view patient profiles with consent" ON public.profiles;
  DROP POLICY IF EXISTS "Public profile data is viewable" ON public.profiles;
  DROP POLICY IF EXISTS "Enable delete for authenticated users" ON public.profiles;
  DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
  DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
  DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
  DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
  DROP POLICY IF EXISTS "profiles_select_medical_consent" ON public.profiles;
END $$;

CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_select_admin"
  ON public.profiles FOR SELECT
  USING (public.is_admin_or_super_user());

CREATE POLICY "profiles_update_admin"
  ON public.profiles FOR UPDATE
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "profiles_select_medical_consent"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.patient_consents pc
      WHERE pc.patient_id = profiles.id
      AND pc.granted_to_user_id = auth.uid()
      AND pc.status = 'active'
      AND (pc.valid_until IS NULL OR pc.valid_until > now())
    )
  );

-- ============================================================================
-- PART 4: Consolidated user_roles policies
-- ============================================================================

DO $$ 
BEGIN
  DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
  DROP POLICY IF EXISTS "Admin can view all roles" ON public.user_roles;
  DROP POLICY IF EXISTS "Admin can insert roles" ON public.user_roles;
  DROP POLICY IF EXISTS "Admin can update roles" ON public.user_roles;
  DROP POLICY IF EXISTS "Admin can delete roles" ON public.user_roles;
  DROP POLICY IF EXISTS "Super users can manage all roles" ON public.user_roles;
  DROP POLICY IF EXISTS "Org admins can view org roles" ON public.user_roles;
  DROP POLICY IF EXISTS "Org admins can manage org roles" ON public.user_roles;
  DROP POLICY IF EXISTS "user_roles_select_own" ON public.user_roles;
  DROP POLICY IF EXISTS "user_roles_select_admin" ON public.user_roles;
  DROP POLICY IF EXISTS "user_roles_all_admin" ON public.user_roles;
END $$;

CREATE POLICY "user_roles_select_own"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_roles_select_admin"
  ON public.user_roles FOR SELECT
  USING (public.is_admin_or_super_user());

CREATE POLICY "user_roles_all_admin"
  ON public.user_roles FOR ALL
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());

-- ============================================================================
-- PART 5: Privilege escalation detection
-- ============================================================================

DROP FUNCTION IF EXISTS public.detect_privilege_escalation() CASCADE;

CREATE FUNCTION public.detect_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    IF NEW.role IN ('super_user', 'org_admin') THEN
      IF NOT public.is_admin_or_super_user() THEN
        INSERT INTO public.security_monitoring_events (
          event_type,
          severity,
          source_function,
          user_id,
          event_data
        ) VALUES (
          'privilege_escalation_attempt',
          'critical',
          'detect_privilege_escalation',
          auth.uid(),
          jsonb_build_object(
            'attempted_role', NEW.role,
            'target_user', NEW.user_id,
            'operation', TG_OP,
            'timestamp', now()
          )
        );
        
        RAISE EXCEPTION 'Access denied: insufficient permissions to grant admin roles';
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_detect_privilege_escalation ON public.user_roles;
CREATE TRIGGER trigger_detect_privilege_escalation
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.detect_privilege_escalation();