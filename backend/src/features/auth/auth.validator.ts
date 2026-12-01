import * as zod from "zod";

export const registerSchema = zod.object({
  name: zod
    .string("Name is required")
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  email: zod
    .string("Email is required")
    .trim()
    .toLowerCase()
    .max(255, "Email must be at most 255 characters")
    .pipe(zod.email("Invalid email address")),
  password: zod
    .string("Password is required")
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters"),
});

export type RegisterInput = zod.infer<typeof registerSchema>;

export const loginSchema = zod.object({
  email: zod
    .string("Email is required")
    .trim()
    .toLowerCase()
    .max(255, "Email must be at most 255 characters")
    .pipe(zod.email("Invalid email address")),
  password: zod
    .string("Password is required")
    .min(1, "Password is required")
    .max(72, "Password must be at most 72 characters"),
});

export type LoginInput = zod.infer<typeof loginSchema>;
