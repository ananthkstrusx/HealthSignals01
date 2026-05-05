import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface PhysicianRatingProps {
  physicianId: string;
  physicianName: string;
}

interface Rating {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export const PhysicianRating: React.FC<PhysicianRatingProps> = ({ physicianId, physicianName }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [existingRating, setExistingRating] = useState<Rating | null>(null);
  const [loading, setLoading] = useState(false);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalRatings, setTotalRatings] = useState<number>(0);

  useEffect(() => {
    fetchExistingRating();
    fetchAverageRating();
  }, [physicianId, user]);

  const fetchExistingRating = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('physician_ratings')
        .select('*')
        .eq('physician_id', physicianId)
        .eq('patient_id', user.id)
        .single();

      if (data) {
        setExistingRating(data);
        setRating(data.rating);
        setComment(data.comment || '');
      }
    } catch (err) {
      // No existing rating
    }
  };

  const fetchAverageRating = async () => {
    try {
      const { data, error } = await supabase
        .from('physician_average_ratings')
        .select('*')
        .eq('physician_id', physicianId)
        .single();

      if (data) {
        setAverageRating(data.average_rating || 0);
        setTotalRatings(data.total_ratings || 0);
      }
    } catch (err) {
      // No ratings yet
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      toast({
        title: 'Error',
        description: 'You must be logged in to rate a physician',
        variant: 'destructive',
      });
      return;
    }

    if (rating === 0) {
      toast({
        title: 'Error',
        description: 'Please select a rating',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      if (existingRating) {
        // Update existing rating
        const { error } = await supabase
          .from('physician_ratings')
          .update({
            rating,
            comment: comment || null,
          })
          .eq('id', existingRating.id);

        if (error) throw error;

        toast({
          title: 'Success',
          description: 'Your rating has been updated',
        });
      } else {
        // Create new rating
        const { error } = await supabase
          .from('physician_ratings')
          .insert({
            physician_id: physicianId,
            patient_id: user.id,
            rating,
            comment: comment || null,
          });

        if (error) throw error;

        toast({
          title: 'Success',
          description: 'Thank you for rating this physician',
        });
      }

      await fetchExistingRating();
      await fetchAverageRating();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: `Failed to submit rating: ${error.message}`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const ratingLabels = ['Very Poor', 'Poor', 'Average', 'Good', 'Excellent'];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rate {physicianName}</CardTitle>
        <CardDescription>
          {totalRatings > 0 ? (
            <div className="flex items-center gap-2">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= Math.round(averageRating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-muted-foreground'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm">
                {averageRating.toFixed(1)} ({totalRatings} rating{totalRatings !== 1 ? 's' : ''})
              </span>
            </div>
          ) : (
            'Be the first to rate this physician'
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Your Rating</label>
          <div className="flex gap-2 items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="transition-transform hover:scale-110"
              >
                <Star
                  className={`h-8 w-8 ${
                    star <= (hoverRating || rating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-muted-foreground'
                  }`}
                />
              </button>
            ))}
            {(hoverRating || rating) > 0 && (
              <span className="text-sm font-medium ml-2">
                {ratingLabels[(hoverRating || rating) - 1]}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Comment (Optional)</label>
          <Textarea
            placeholder="Share your experience with this physician..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="resize-none min-h-[100px]"
          />
        </div>

        <Button onClick={handleSubmit} disabled={loading || rating === 0}>
          {loading ? 'Submitting...' : existingRating ? 'Update Rating' : 'Submit Rating'}
        </Button>
      </CardContent>
    </Card>
  );
};
