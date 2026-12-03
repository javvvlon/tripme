/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IPhoneSettingsProps {
  hint?: string
}

export type PhoneSettingsMode = 'confirm' | 'change'

export type PhoneSettingsStep = 'number' | 'code'
