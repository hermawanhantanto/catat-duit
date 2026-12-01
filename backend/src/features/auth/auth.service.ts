import bcrypt from "bcryptjs";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/app-error.js";
import { IsUniqueEmailConflict, SignAuthToken } from "./auth.helper.js";
import { type AuthResult } from "./auth.types.js";
import { type RegisterInput } from "./auth.validator.js";

const BCRYPT_SALT_ROUNDS = 12;

export async function RegisterUser(input: RegisterInput): Promise<AuthResult> {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError("Email is already registered", 409, "EMAIL_ALREADY_EXISTS");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });

    const token = SignAuthToken({
      sub: user.id,
      email: user.email,
    });

    return { user, token };
  } catch (error: unknown) {
    if (IsUniqueEmailConflict(error)) {
      throw new AppError("Email is already registered", 409, "EMAIL_ALREADY_EXISTS");
    }

    throw error;
  }
}
