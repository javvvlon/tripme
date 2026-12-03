import { User } from '~/modules/auth/models/User'
import type { IUserRaw } from '~/modules/auth/models/User'
import { PhoneLoginError } from '~/modules/auth/models/PhoneLoginError'
import type { IPhoneLoginErrorRaw } from '~/modules/auth/models/PhoneLoginError'
import {
  AuthLoginIntention,
  AuthProfileIntention,
  AuthVerifyIntention,
  PhoneCodeIntention,
  PhoneVerifyIntention,
} from '~/modules/auth/intentions/auth'
import type {
  IAuthCapabilities,
  IAuthLoginData,
  IAuthProfileData,
  IAuthTokens,
  IPhoneCodeRequest,
  IPhoneCodeSent,
  IPhoneSignIn,
  IPhoneVerifyData,
  IVerificationData,
} from '~/modules/auth/contracts/auth'
import { useAuthStorage } from '~/modules/auth/storage/auth-storage'
import type { AnyObject } from '~/shared/contracts/data'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
interface ITokensRaw {
  access_token: string
  refresh_token: string
}

interface IPhoneSignInRaw extends ITokensRaw {
  is_new?: boolean
}

export interface IPhoneCodeSentRaw {
  sent: boolean
  resend_in?: number
  expires_in?: number
  length?: number
}

interface ICapabilitiesRaw {
  email?: boolean
  sms?: boolean
  phone_login?: boolean
  email_login?: boolean
}

const DEFAULT_CODE_LENGTH = 6

const DEFAULT_RESEND_SECONDS = 60

const DEFAULT_EXPIRES_SECONDS = 300

const toTokens = (raw: ITokensRaw): IAuthTokens => ({
  accessToken: raw.access_token,
  refreshToken: raw.refresh_token,
})

export const toCodeSent = (raw: IPhoneCodeSentRaw): IPhoneCodeSent => ({
  resendIn: raw.resend_in ?? DEFAULT_RESEND_SECONDS,
  expiresIn: raw.expires_in ?? DEFAULT_EXPIRES_SECONDS,
  length: raw.length ?? DEFAULT_CODE_LENGTH,
})

const phoneFailure = (error: unknown): PhoneLoginError => PhoneLoginError.fromRaw(error as IPhoneLoginErrorRaw)

export const useAuthRepository = () => {
  const http = useHttp()

  const login = async (payload: IAuthLoginData): Promise<IAuthTokens> => {
    const body = new AuthLoginIntention().toRequest(payload)
    const response = await http.call<ITokensRaw>('Auth', 'login', {}, body as AnyObject)

    return toTokens(response.data)
  }

  const refresh = async (): Promise<IAuthTokens> => {
    const response = await http.call<ITokensRaw>('Auth', 'refresh')

    return toTokens(response.data)
  }

  const logout = async (): Promise<void> => {
    const refreshToken = useAuthStorage().getRefreshToken()

    await http.call<void>('Auth', 'logout', {}, refreshToken ? { refresh_token: refreshToken } : {})
  }

  const sendVerification = async (email: string): Promise<void> => {
    await http.call<void>('Auth', 'sendVerification', {}, { email })
  }

  const verify = async (payload: IVerificationData): Promise<IAuthTokens> => {
    const body = new AuthVerifyIntention().toRequest(payload)
    const response = await http.call<ITokensRaw>('Auth', 'verify', {}, body as AnyObject)

    return toTokens(response.data)
  }

  const me = async (): Promise<User> => {
    const response = await http.call<IUserRaw>('Auth', 'me')

    return User.fromRaw(response.data)
  }

  const capabilities = async (): Promise<IAuthCapabilities> => {
    const { data } = await http.call<ICapabilitiesRaw>('Auth', 'capabilities')

    return {
      email: data.email === true,
      sms: data.sms === true,
      phoneLogin: data.phone_login === true || data.sms === true,
      emailLogin: data.email_login !== false,
    }
  }

  const forgotPassword = async (email: string, locale: string): Promise<void> => {
    await http.call<void>('Auth', 'forgotPassword', {}, { email: email.trim(), locale } as AnyObject)
  }

  const resetPassword = async (email: string, code: string, password: string): Promise<IAuthTokens> => {
    const response = await http.call<ITokensRaw>('Auth', 'resetPassword', {}, { email: email.trim(), code: code.trim(), password } as AnyObject)

    return toTokens(response.data)
  }

  const sendPhoneCode = async (payload: IPhoneCodeRequest): Promise<IPhoneCodeSent> => {
    const body = new PhoneCodeIntention().toRequest(payload)

    try {
      return toCodeSent((await http.call<IPhoneCodeSentRaw>('Auth', 'phoneSendCode', {}, body as AnyObject)).data)
    }
    catch (error) {
      throw phoneFailure(error)
    }
  }

  const verifyPhone = async (payload: IPhoneVerifyData): Promise<IPhoneSignIn> => {
    const body = new PhoneVerifyIntention().toRequest(payload)

    try {
      const { data } = await http.call<IPhoneSignInRaw>('Auth', 'phoneVerify', {}, body as AnyObject)

      return { ...toTokens(data), isNew: data.is_new === true }
    }
    catch (error) {
      throw phoneFailure(error)
    }
  }

  const saveProfile = async (payload: IAuthProfileData): Promise<User> => {
    const body = new AuthProfileIntention().toRequest(payload)
    const response = await http.call<IUserRaw>('Auth', 'saveProfile', {}, body as AnyObject)

    return User.fromRaw(response.data)
  }

  return {
    login, refresh, logout, sendVerification, verify, me, capabilities, forgotPassword, resetPassword,
    sendPhoneCode, verifyPhone, saveProfile,
  }
}
