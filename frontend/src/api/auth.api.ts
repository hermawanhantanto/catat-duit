import * as zod from "zod";
import { SendJsonRequest } from "@/api/client";
import {
  storedAuthSessionSchema,
  type StoredAuthSession,
} from "@/utils/secure-storage";

export const loginFormSchema = zod.object({
  email: zod
    .string()
    .trim()
    .min(1, "Email is required.")
    .toLowerCase()
    .max(255, "Email must be at most 255 characters.")
    .pipe(zod.email("Enter a valid email address.")),
  password: zod
    .string()
    .min(1, "Password is required.")
    .max(72, "Password must be at most 72 characters."),
});

export type LoginFormInput = zod.infer<typeof loginFormSchema>;

export const registerFormSchema = zod.object({
  name: zod
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  email: zod
    .string()
    .trim()
    .min(1, "Email is required.")
    .toLowerCase()
    .max(255, "Email must be at most 255 characters.")
    .pipe(zod.email("Enter a valid email address.")),
  password: zod
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be at most 72 characters."),
});

export type RegisterFormInput = zod.infer<typeof registerFormSchema>;

export async function LoginWithCredentials(
  input: LoginFormInput,
): Promise<StoredAuthSession> {
  return SendJsonRequest({
    path: "/api/auth/login",
    method: "POST",
    body: {
      email: input.email,
      password: input.password,
    },
    dataSchema: storedAuthSessionSchema,
  });
}

export async function RegisterWithCredentials(
  input: RegisterFormInput,
): Promise<StoredAuthSession> {
  return SendJsonRequest({
    path: "/api/auth/register",
    method: "POST",
    body: {
      name: input.name,
      email: input.email,
      password: input.password,
    },
    dataSchema: storedAuthSessionSchema,
  });
}
