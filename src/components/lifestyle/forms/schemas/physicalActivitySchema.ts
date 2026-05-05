
import { z } from 'zod';

export const physicalActivitySchema = z.object({
  activity_date: z.string().min(1, 'Activity date is required'),
  activity_type: z.string().min(1, 'Activity type is required'),
  duration_minutes: z.number().min(1, 'Duration must be at least 1 minute'),
  steps: z.number().optional(),
  heart_rate_avg: z.number().optional(),
  calories_burned: z.number().optional(),
  intensity_level: z.string().optional(),
  notes: z.string().optional(),
});

export type PhysicalActivityFormData = z.infer<typeof physicalActivitySchema>;
