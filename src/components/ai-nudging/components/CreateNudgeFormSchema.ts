
import { z } from 'zod';

export const formSchema = z.object({
  user_id: z.string().uuid('Please select a valid user'),
  nudge_type: z.enum(['reminder', 'encouragement', 'milestone', 'education']),
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  message: z.string().min(1, "Message is required").max(1000, "Message too long"),
  action_required: z.string().optional(),
  action_complexity: z.enum(['low', 'medium', 'high']).default('medium'),
  timing_preference: z.enum(['optimal', 'immediate', 'delayed']).default('optimal'),
});

export type FormValues = z.infer<typeof formSchema>;
