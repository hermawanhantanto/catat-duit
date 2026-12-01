import bcrypt from "bcryptjs";
import { prisma } from "../../db/prisma.js";
import { AppError } from "../../utils/app-error.js";
import { SignAuthToken } from "../../utils/jwt.js";
import { IsUniqueEmailConflict } from "./auth.helper.js";
import { type AuthResult, type AuthUser } from "./auth.types.js";
import { type LoginInput, type RegisterInput } from "./auth.validator.js";

const BCRYPT_SALT_ROUNDS = 12;

// WHY: Dummy hash with matching cost factor prevents user enumeration via login timing attacks
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  "dummy-password-for-timing-mitigation",
  BCRYPT_SALT_ROUNDS,
);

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

export async function LoginUser(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      createdAt: true,
    },
  });

  const passwordHashToCompare = user ? user.passwordHash : DUMMY_PASSWORD_HASH;
  const isPasswordValid = await bcrypt.compare(input.password, passwordHashToCompare);

  if (!user || !isPasswordValid) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
  };

  const token = SignAuthToken({
    sub: authUser.id,
    email: authUser.email,
  });

  return { user: authUser, token };
}
