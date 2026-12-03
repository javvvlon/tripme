/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export type EmailLoginOrigin = 'client' | 'staff'

export interface IEmailLoginProps {
  origin?: EmailLoginOrigin
}
