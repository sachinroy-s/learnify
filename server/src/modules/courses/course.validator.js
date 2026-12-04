import { z } from 'zod';

export const createCourseSchema = {
  body: z.object({
    title: z.string().trim().min(5, 'Title must be at least 5 characters').max(150),
    subtitle: z.string().trim().max(200).optional().default(''),
    description: z.string().trim().min(5, 'Description must be at least 5 characters'),
    category: z.string().min(1, 'Category is required'),
    price: z.coerce.number().min(0).default(0),
    discountPrice: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : v),
      z.coerce.number().min(0).nullable().optional()
    ),
    language: z.string().trim().optional().default('English'),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced', 'all']).default('beginner'),
    learningObjectives: z.array(z.string().trim().min(1)).optional().default([]),
    requirements: z.array(z.string().trim().min(1)).optional().default([]),
    thumbnail: z
      .object({
        url: z.string().optional().default(''),
        publicId: z.string().optional().default(''),
      })
      .optional(),
  }),
};

export const updateCourseSchema = {
  body: createCourseSchema.body.partial(),
};

export const importYouTubeCourseSchema = {
  body: z.object({
    url: z.string().trim().min(1, 'YouTube URL is required'),
    category: z.string().min(1, 'Category is required'),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced', 'all']).optional().default('beginner'),
    price: z.coerce.number().min(0).optional().default(0),
    language: z.string().trim().optional().default('English'),
  }),
};
