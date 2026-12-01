import { z } from 'zod';

const positiveIdString = z
  .string()
  .regex(/^[1-9]\d*$/, 'Event ID must be a positive integer');

export const createEventSchema = z.object({
  body: z.object({
    title: z
      .string({ required_error: 'Title is required' })
      .trim()
      .min(1, 'Title cannot be empty'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(1, 'Description cannot be empty'),
    category: z
      .string({ required_error: 'Category is required' })
      .trim()
      .min(1, 'Category cannot be empty'),
    date: z
      .string({ required_error: 'Date is required' })
      .refine((value) => !Number.isNaN(Date.parse(value)), {
        message: 'Date must be a valid ISO date string',
      }),
    location: z
      .string({ required_error: 'Location is required' })
      .trim()
      .min(1, 'Location cannot be empty'),
    total_seats: z
      .number({ required_error: 'Total seats is required' })
      .int('Total seats must be an integer')
      .positive('Total seats must be greater than 0'),
    price: z
      .number({ required_error: 'Price is required' })
      .min(0, 'Price must be 0 or greater'),
  }),
});

export const getEventsQuerySchema = z.object({
  query: z.object({
    search: z.string().optional(),
  }),
});

export const eventIdParamSchema = z.object({
  params: z.object({
    id: positiveIdString,
  }),
});

export const updateEventSchema = z.object({
  params: z.object({
    id: positiveIdString,
  }),
  body: z
    .object({
      title: z.string().trim().min(1, 'Title cannot be empty').optional(),
      description: z
        .string()
        .trim()
        .min(1, 'Description cannot be empty')
        .optional(),
      category: z.string().trim().min(1, 'Category cannot be empty').optional(),
      date: z
        .string()
        .refine((value) => !Number.isNaN(Date.parse(value)), {
          message: 'Date must be a valid ISO date string',
        })
        .optional(),
      location: z.string().trim().min(1, 'Location cannot be empty').optional(),
      total_seats: z
        .number()
        .int('Total seats must be an integer')
        .positive('Total seats must be greater than 0')
        .optional(),
      price: z.number().min(0, 'Price must be 0 or greater').optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one updatable field is required',
    }),
});
