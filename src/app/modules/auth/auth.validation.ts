import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

const registerSchema = z
  .object({
    firstName: z.string().trim().min(2).max(100),

    lastName: z.string().trim().min(2).max(100),

    email: emailSchema,

    password: z
      .string()
      .min(15, "Password must contain at least 15 characters")
      .max(128),
  })
  .strict();

const loginSchema = z
  .object({
    email: emailSchema,

    password: z.string().min(1).max(128),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;

export type LoginInput = z.infer<typeof loginSchema>;

export const AuthValidation = {
  registerSchema,
  loginSchema,
};
