/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IAuthLoginData {
  email: string
  password: string
}

export interface IAuthTokens {
  accessToken: string
  refreshToken: string
}

export interface IVerificationData {
  code: string
  email: string
}

export interface IAuthCapabilities {
  email: boolean
  sms: boolean
  phoneLogin: boolean
  emailLogin: boolean
}

export interface IPhoneCodeRequest {
  phoneNumber: string
  locale: string
}

export interface IPhoneCodeSent {
  resendIn: number
  expiresIn: number
  length: number
}

export interface IPhoneVerifyData {
  phoneNumber: string
  code: string
  consent: boolean
}

export interface IPhoneSignIn extends IAuthTokens {
  isNew: boolean
}

export interface IAuthProfileData {
  firstName: string
  lastName: string
  email?: string
}

export enum PhoneLoginFailure {
  InvalidPhone = 'invalid_phone',
  TooManyRequests = 'too_many_requests',
  SmsUnavailable = 'sms_unavailable',
  InvalidCode = 'invalid_code',
  ConsentRequired = 'consent_required',
  CodeExpired = 'code_expired',
  TooManyAttempts = 'too_many_attempts',
  Deactivated = 'account_deactivated',
  PhoneNotUz = 'phone_not_uz',
  PhoneAmbiguous = 'phone_ambiguous',
  TestNumber = 'test_number',
  EmailLoginDisabled = 'email_login_disabled',
  PhoneTaken = 'phone_taken',
  PhoneUnchanged = 'phone_unchanged',
  PhoneNeedsCode = 'phone_needs_code',
  NoPhone = 'no_phone',
  CodeRequired = 'code_required',
  Unknown = 'unknown',
}

export interface IPhoneLoginError {
  failure: PhoneLoginFailure
  status: number
  attemptsLeft: number | null
  retryAfter: number | null
  locked: boolean
}

export enum UserRole {
  Client = 'CLIENT',
  Agent = 'AGENT',
  Freelancer = 'FREELANCER',
  Manager = 'MANAGER',
  Admin = 'ADMIN',
}
