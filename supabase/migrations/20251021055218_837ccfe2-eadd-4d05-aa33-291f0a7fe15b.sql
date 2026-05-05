-- Fix search_path for update_cameras_updated_at function
CREATE OR REPLACE FUNCTION public.update_cameras_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_temp;