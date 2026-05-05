
-- SECURITY FIX: Encrypt integration tokens at rest using pgcrypto
-- Affected tables: teams_tokens, emr_integrations, thoroughcare_integrations, jira_integration_settings

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Teams tokens: encrypt access_token and refresh_token on insert/update
CREATE OR REPLACE FUNCTION public.encrypt_teams_tokens()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only encrypt if the value doesn't look already encrypted (not starting with pgcrypto prefix)
  IF NEW.access_token IS NOT NULL AND LEFT(NEW.access_token, 6) != '\xc30d0' THEN
    NEW.access_token := encode(pgp_sym_encrypt(NEW.access_token, current_setting('app.encryption_key', true)), 'base64');
  END IF;
  IF NEW.refresh_token IS NOT NULL AND LEFT(NEW.refresh_token, 6) != '\xc30d0' THEN
    NEW.refresh_token := encode(pgp_sym_encrypt(NEW.refresh_token, current_setting('app.encryption_key', true)), 'base64');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_encrypt_teams_tokens ON public.teams_tokens;
CREATE TRIGGER trg_encrypt_teams_tokens
  BEFORE INSERT OR UPDATE OF access_token, refresh_token ON public.teams_tokens
  FOR EACH ROW EXECUTE FUNCTION public.encrypt_teams_tokens();

-- 2. EMR integrations: encrypt credentials JSONB on insert/update
CREATE OR REPLACE FUNCTION public.encrypt_emr_credentials()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.credentials IS NOT NULL AND NEW.credentials::text NOT LIKE 'encrypted:%' THEN
    NEW.credentials := to_jsonb('encrypted:' || encode(pgp_sym_encrypt(NEW.credentials::text, current_setting('app.encryption_key', true)), 'base64'));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_encrypt_emr_credentials ON public.emr_integrations;
CREATE TRIGGER trg_encrypt_emr_credentials
  BEFORE INSERT OR UPDATE OF credentials ON public.emr_integrations
  FOR EACH ROW EXECUTE FUNCTION public.encrypt_emr_credentials();

-- 3. ThoroughCare integrations: encrypt api_token
CREATE OR REPLACE FUNCTION public.encrypt_thoroughcare_token()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.api_token IS NOT NULL AND LEFT(NEW.api_token, 4) != 'enc:' THEN
    NEW.api_token := 'enc:' || encode(pgp_sym_encrypt(NEW.api_token, current_setting('app.encryption_key', true)), 'base64');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_encrypt_thoroughcare_token ON public.thoroughcare_integrations;
CREATE TRIGGER trg_encrypt_thoroughcare_token
  BEFORE INSERT OR UPDATE OF api_token ON public.thoroughcare_integrations
  FOR EACH ROW EXECUTE FUNCTION public.encrypt_thoroughcare_token();

-- 4. Jira integration settings: encrypt jira_api_token
CREATE OR REPLACE FUNCTION public.encrypt_jira_token()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.jira_api_token IS NOT NULL AND LEFT(NEW.jira_api_token, 4) != 'enc:' THEN
    NEW.jira_api_token := 'enc:' || encode(pgp_sym_encrypt(NEW.jira_api_token, current_setting('app.encryption_key', true)), 'base64');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_encrypt_jira_token ON public.jira_integration_settings;
CREATE TRIGGER trg_encrypt_jira_token
  BEFORE INSERT OR UPDATE OF jira_api_token ON public.jira_integration_settings
  FOR EACH ROW EXECUTE FUNCTION public.encrypt_jira_token();

-- 5. Create decryption helper function (for use in edge functions only)
CREATE OR REPLACE FUNCTION public.decrypt_integration_token(encrypted_value text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  clean_value text;
BEGIN
  -- Strip prefix markers
  IF LEFT(encrypted_value, 4) = 'enc:' THEN
    clean_value := substring(encrypted_value FROM 5);
  ELSE
    clean_value := encrypted_value;
  END IF;
  
  RETURN pgp_sym_decrypt(decode(clean_value, 'base64'), current_setting('app.encryption_key', true));
EXCEPTION WHEN OTHERS THEN
  -- Return NULL if decryption fails (value may not be encrypted)
  RETURN encrypted_value;
END;
$$;
