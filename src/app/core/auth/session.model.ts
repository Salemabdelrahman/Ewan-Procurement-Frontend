export interface AuthUser {
  readonly id: string;
  readonly userName: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly jobTitle?: string;
  readonly permissions: readonly string[];
}

export interface Session {
  readonly accessToken: string;
  readonly refreshToken: string | null;
  readonly user: AuthUser;
}
