import { Intention } from '~/shared/helpers/intentions'
import type {
  IAuthLoginData,
  IAuthProfileData,
  IPhoneCodeRequest,
  IPhoneVerifyData,
  IVerificationData,
} from '~/modules/auth/contracts/auth'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export class AuthLoginIntention extends Intention<IAuthLoginData> {
  protected map = {
    email: 'email',
    password: 'password',
  } as const
}

export class AuthVerifyIntention extends Intention<IVerificationData> {
  protected map = {
    code: 'code',
    email: 'email',
  } as const
}

export class PhoneCodeIntention extends Intention<IPhoneCodeRequest> {
  protected map = {
    phoneNumber: 'phone_number',
    locale: 'locale',
  } as const
}

export class PhoneVerifyIntention extends Intention<IPhoneVerifyData> {
  protected map = {
    phoneNumber: 'phone_number',
    code: 'code',
    consent: 'consent',
  } as const
}

export class AuthProfileIntention extends Intention<IAuthProfileData> {
  protected map = {
    firstName: 'first_name',
    lastName: 'last_name',
    email: 'email',
  } as const
}
