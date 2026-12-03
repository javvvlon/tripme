import { User } from '~/modules/auth/models/User'
import type { IUserRaw } from '~/modules/auth/models/User'
import { PhoneLoginError } from '~/modules/auth/models/PhoneLoginError'
import type { IPhoneLoginErrorRaw } from '~/modules/auth/models/PhoneLoginError'
import type { IPhoneCodeSent } from '~/modules/auth/contracts/auth'
import { toCodeSent } from '~/modules/auth/repositories/auth.repository'
import type { IPhoneCodeSentRaw } from '~/modules/auth/repositories/auth.repository'
import { toE164 } from '~/shared/helpers/phone'
import type {
  ICustomerEsim, ICustomerOrder, ICustomerOrderDetail, ICustomerRequest, IDeletionProof, IPasswordDraft, IProfileDraft, ITraveller, ITravellerDraft,
  IUzumCheck, IUzumOffer, IUzumStart, UzumPayKind,
} from '../contracts/account'
import type { IClientSigning, ISignCodeSent, ISignDraft } from '../contracts/signing'
import type { AnyObject } from '~/shared/contracts/data'
import type { ISignedUrl } from '~/shared/contracts/files'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useAccountRepository = () => {
  const http = useHttp()

  const orders = async (): Promise<ICustomerOrder[]> => {
    const response = await http.call<ICustomerOrder[]>('Account', 'orders')

    return response.data
  }

  const order = async (id: string): Promise<ICustomerOrderDetail> => {
    const response = await http.call<ICustomerOrderDetail>('Account', 'order', { id })

    return response.data
  }

  const updateProfile = async (draft: IProfileDraft): Promise<User> => {
    const response = await http.call<IUserRaw>('Account', 'updateProfile', {}, {
      first_name: draft.firstName.trim(),
      last_name: draft.lastName.trim(),
    } as AnyObject)

    return User.fromRaw(response.data)
  }

  const changePassword = async (draft: IPasswordDraft): Promise<void> => {
    await http.call<void>('Account', 'changePassword', {}, {
      current_password: draft.current,
      new_password: draft.next,
    } as AnyObject)
  }

  const requests = async (): Promise<ICustomerRequest[]> => (await http.call<ICustomerRequest[]>('Account', 'requests')).data

  const esims = async (): Promise<ICustomerEsim[]> => (await http.call<ICustomerEsim[]>('Account', 'esim')).data

  const travellers = async (): Promise<ITraveller[]> => (await http.call<ITraveller[]>('Account', 'travellers')).data

  const saveTraveller = async (draft: ITravellerDraft, id?: string): Promise<ITraveller> => {
    const body = { ...draft } as unknown as AnyObject

    return id
      ? (await http.call<ITraveller>('Account', 'updateTraveller', { id }, body)).data
      : (await http.call<ITraveller>('Account', 'addTraveller', {}, body)).data
  }

  const removeTraveller = async (id: string): Promise<void> => {
    await http.call<void>('Account', 'removeTraveller', { id })
  }

  const phoneFailure = (error: unknown): PhoneLoginError => PhoneLoginError.fromRaw(error as IPhoneLoginErrorRaw)

  const sendPhoneCode = async (phone: string | null, locale: string): Promise<IPhoneCodeSent> => {
    try {
      const body = phone ? { phone_number: toE164(phone), locale } : { locale }

      return toCodeSent((await http.call<IPhoneCodeSentRaw>('Account', 'sendPhoneCode', {}, body as AnyObject)).data)
    }
    catch (error) {
      throw phoneFailure(error)
    }
  }

  const verifyPhone = async (code: string, phone: string | null): Promise<User> => {
    try {
      const body = phone ? { phone_number: toE164(phone), code: code.trim() } : { code: code.trim() }

      return User.fromRaw((await http.call<IUserRaw>('Account', 'verifyPhone', {}, body as AnyObject)).data)
    }
    catch (error) {
      throw phoneFailure(error)
    }
  }

  const updatePhone = async (phone: string): Promise<User> => {
    try {
      return User.fromRaw((await http.call<IUserRaw>('Account', 'updateProfile', {}, { phone_number: toE164(phone) } as AnyObject)).data)
    }
    catch (error) {
      throw phoneFailure(error)
    }
  }

  const addEmail = async (email: string): Promise<User> =>
    User.fromRaw((await http.call<IUserRaw>('Account', 'updateProfile', {}, { email: email.trim() } as AnyObject)).data)

  const sendDeletionCode = async (locale: string): Promise<IPhoneCodeSent> => {
    try {
      return toCodeSent((await http.call<IPhoneCodeSentRaw>('Account', 'sendDeletionCode', {}, { locale } as AnyObject)).data)
    }
    catch (error) {
      throw phoneFailure(error)
    }
  }

  const deleteAccount = async (proof: IDeletionProof): Promise<void> => {
    try {
      await http.call<void>('Account', 'deleteAccount', {}, (proof.code ? { code: proof.code.trim() } : { password: proof.password ?? '' }) as AnyObject)
    }
    catch (error) {
      if (proof.code) throw phoneFailure(error)

      throw error
    }
  }

  const uploadDocument = async (orderId: string, file: File): Promise<void> => {
    const body = new FormData()

    body.append('file', file, file.name)
    await http.call<unknown>('Account', 'uploadDocument', { id: orderId }, body)
  }

  const removeDocument = async (id: string): Promise<void> => {
    await http.call<void>('Account', 'removeDocument', { id })
  }

  const documentUrl = async (id: string): Promise<ISignedUrl> =>
    (await http.call<ISignedUrl>('Account', 'documentUrl', { id })).data

  const uzumOffer = async (orderId: string): Promise<IUzumOffer> =>
    (await http.call<IUzumOffer>('Account', 'uzumOffer', { id: orderId })).data

  const uzumStart = async (orderId: string, kind: UzumPayKind, locale: string): Promise<IUzumStart> =>
    (await http.call<IUzumStart>('Account', 'uzumStart', { id: orderId }, { kind, locale } as AnyObject)).data

  const uzumCheck = async (orderId: string, number: string): Promise<IUzumCheck> =>
    (await http.call<IUzumCheck>('Account', 'uzumCheck', { id: orderId, number })).data

  const signing = async (orderId: string, locale: string): Promise<IClientSigning> =>
    (await http.call<IClientSigning>('Account', 'signing', { id: orderId, locale })).data

  const requestSignCode = async (orderId: string, signatureId: string, locale: string): Promise<ISignCodeSent> =>
    (await http.call<ISignCodeSent>('Account', 'signingCode', { id: orderId }, { signature_id: signatureId, locale } as AnyObject)).data

  const sign = async (orderId: string, draft: ISignDraft, locale: string): Promise<IClientSigning> =>
    (await http.call<IClientSigning>('Account', 'sign', { id: orderId }, {
      signature_id: draft.signatureId,
      code: draft.code.trim(),
      consents: { privacy: draft.privacy, offer: draft.offer },
      offer_version_id: draft.offerVersionId,
      privacy_version_id: draft.privacyVersionId,
      locale,
    } as AnyObject)).data

  return {
    signing, requestSignCode, sign,
    uzumOffer, uzumStart, uzumCheck,
    uploadDocument, removeDocument, documentUrl,
    orders, order, updateProfile, changePassword, requests, esims,
    travellers, saveTraveller, removeTraveller, sendPhoneCode, verifyPhone, updatePhone, addEmail, sendDeletionCode, deleteAccount,
  }
}
