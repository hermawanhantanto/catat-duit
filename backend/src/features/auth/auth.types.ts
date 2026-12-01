export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface AuthResult {
  user: AuthUser;
  token: string;
}

export interface AuthTokenPayload {
  sub: string;
  email: string;
}
