export interface SignupDTO {
  firstname: string;
  lastname: string;
  businessName: string;
  email: string;
  password: string;
  avatar?: string;
}

export interface SigninDTO {
  email: string;
  password: string;
}

export interface AuthUserDTO {
  id: string;
  email: string;
  firstname: string;
  lastname: string;
  businessName: string;
  avatar: string | null;
  role: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserDTO;
}

export interface RefreshTokenDTO {
  refreshToken: string;
}

export interface ChangePasswordDTO {
  userId: string;
  oldPassword: string;
  newPassword: string;
}

export interface VerifyOtpDTO {
  email: string;
  otp: string;
}

export interface ResetPasswordDTO {
  email: string;
  otp: string;
  newPassword: string;
}

export interface RequestPasswordResetDTO {
  email: string;
}
