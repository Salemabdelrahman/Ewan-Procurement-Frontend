export interface LoginRequestDto {
    readonly userName: string;
    readonly password: string;
    readonly rememberMe: boolean;
    readonly applicationId: string;
}

export interface ValidateOtpRequestDto {
    readonly code: string;
    readonly rememberMe: boolean;
}

export interface TokenResultDto {
    readonly token: string;
    readonly expiresAt: string;
    readonly requiresVerification: boolean;
}

export interface AuthUserDto {
    readonly id: number;
    readonly userName: string;
    readonly arabicFullName: string;
    readonly englishFullName: string;
    readonly roleName?: string;
    readonly currentPermission?: readonly string[];
    readonly mustChangePassword?: boolean;
}