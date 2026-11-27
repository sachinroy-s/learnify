import { z } from 'zod';

export const applyInstructorSchema = {
  body: z.object({
    headline: z.string().trim().min(5, 'Headline must be at least 5 characters').max(120),
    bio: z.string().trim().min(20, 'Bio must be at least 20 characters').max(1500),
    expertise: z.array(z.string().trim().min(2)).min(1, 'Select at least one area of expertise'),
    experienceYears: z.coerce.number().min(0).max(60),
    portfolioUrl: z.string().trim().url('Invalid portfolio URL').optional().or(z.literal('')),
    sampleVideoUrl: z.string().trim().url('Invalid video URL').optional().or(z.literal('')),
  }),
};
