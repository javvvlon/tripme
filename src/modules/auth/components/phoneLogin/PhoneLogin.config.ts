/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const PHONE_LOGIN_STEPS = ['phone', 'code', 'about'] as const

export type PhoneLoginStep = typeof PHONE_LOGIN_STEPS[number]

export const DEFAULT_CODE_LENGTH = 6

export const CODE_CLEAR_DELAY = 450

export const SECOND = 1000
