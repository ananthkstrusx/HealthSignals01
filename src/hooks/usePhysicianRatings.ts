import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export interface PhysicianRating {
  id: string;
  patient_id: string;
  physician_id: string;
  rating: number;
  comment?: string;
  created_at: string;
  updated_at: string;
}

export interface AverageRating {
  physician_id: string;
  total_ratings: number;
  average_rating: number;
  five_star_count: number;
  four_star_count: number;
  three_star_count: number;
  two_star_count: number;
  one_star_count: number;
}

export const usePhysicianRatings = (physicianId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [ratings, setRatings] = useState<PhysicianRating[]>([]);
  const [averageRating, setAverageRating] = useState<AverageRating | null>(null);
  const [userRating, setUserRating] = useState<PhysicianRating | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRatings = useCallback(async () => {
    if (!physicianId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Fetch all ratings for this physician
      const { data: ratingsData, error: ratingsError } = await supabase
        .from('physician_ratings')
        .select('*')
        .eq('physician_id', physicianId)
        .order('created_at', { ascending: false });

      if (ratingsError) throw ratingsError;

      setRatings(ratingsData || []);

      // Fetch average rating
      const { data: avgData, error: avgError } = await supabase
        .from('physician_average_ratings')
        .select('*')
        .eq('physician_id', physicianId)
        .single();

      if (avgError && avgError.code !== 'PGRST116') throw avgError;

      setAverageRating(avgData || null);

      // Fetch user's rating if logged in
      if (user) {
        const { data: userRatingData, error: userRatingError } = await supabase
          .from('physician_ratings')
          .select('*')
          .eq('physician_id', physicianId)
          .eq('patient_id', user.id)
          .single();

        if (userRatingError && userRatingError.code !== 'PGRST116') throw userRatingError;

        setUserRating(userRatingData || null);
      }
    } catch (err) {
      console.error('Error fetching ratings:', err);
      toast({
        title: 'Error',
        description: 'Failed to load ratings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [physicianId, user, toast]);

  const createOrUpdateRating = useCallback(async (
    physicianId: string,
    rating: number,
    comment?: string
  ) => {
    if (!user) {
      toast({
        title: 'Error',
        description: 'You must be logged in to rate physicians',
        variant: 'destructive',
      });
      return;
    }

    try {
      const ratingData = {
        patient_id: user.id,
        physician_id: physicianId,
        rating,
        comment: comment || null,
      };

      const { data, error } = await supabase
        .from('physician_ratings')
        .upsert(ratingData, { onConflict: 'patient_id,physician_id' })
        .select()
        .single();

      if (error) throw error;

      setUserRating(data);
      await fetchRatings(); // Refresh all ratings

      toast({
        title: 'Success',
        description: 'Your rating has been submitted',
      });

      return data;
    } catch (err) {
      console.error('Error submitting rating:', err);
      toast({
        title: 'Error',
        description: 'Failed to submit rating',
        variant: 'destructive',
      });
      throw err;
    }
  }, [user, toast, fetchRatings]);

  const deleteRating = useCallback(async (ratingId: string) => {
    try {
      const { error } = await supabase
        .from('physician_ratings')
        .delete()
        .eq('id', ratingId);

      if (error) throw error;

      setUserRating(null);
      await fetchRatings(); // Refresh all ratings

      toast({
        title: 'Success',
        description: 'Your rating has been removed',
      });
    } catch (err) {
      console.error('Error deleting rating:', err);
      toast({
        title: 'Error',
        description: 'Failed to delete rating',
        variant: 'destructive',
      });
      throw err;
    }
  }, [toast, fetchRatings]);

  useEffect(() => {
    fetchRatings();
  }, [fetchRatings]);

  return {
    ratings,
    averageRating,
    userRating,
    loading,
    createOrUpdateRating,
    deleteRating,
    refetch: fetchRatings,
  };
};
