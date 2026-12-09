import { z } from 'zod';

/** POST /auth/login */
export const loginBody = z.object({
  /** Email (staff), phone (parents) or admission number (learners). */
  identifier: z.string().trim().min(1, 'Required').max(200),
  password: z.string().min(1, 'Required').max(200),
});

/** POST /auth/forgot-password */
export const forgotPasswordBody = z.object({ email: z.email() });

/** POST /auth/set-password */
export const setPasswordBody = z.object({
  token: z.string().min(20),
  password: z.string().min(10, 'Use at least 10 characters').max(200),
});
