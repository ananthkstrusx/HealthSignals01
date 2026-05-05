-- Fix security definer view by explicitly setting SECURITY INVOKER
DROP VIEW IF EXISTS public.physician_average_ratings;

CREATE VIEW public.physician_average_ratings 
WITH (security_invoker = true)
AS
SELECT 
  physician_id,
  COUNT(*) as total_ratings,
  AVG(rating) as average_rating,
  COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star_count,
  COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star_count,
  COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star_count,
  COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star_count,
  COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star_count
FROM public.physician_ratings
GROUP BY physician_id;

-- Grant access to view
GRANT SELECT ON public.physician_average_ratings TO authenticated;