import { Model } from '~/shared/helpers/model'
import { UserRole } from '~/modules/auth/contracts/auth'
import { phoneLabel } from '~/shared/helpers/phone'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const WORKSPACE_HOME = '/app/work'

export const ACCOUNT_HOME = '/account'

export interface IUserRaw {
  id: string
  first_name: string
  last_name: string
  email: string
  phone_number: string
  role: UserRole
  is_verified: boolean
  phone_verified?: boolean
  has_password?: boolean
}

export interface IUser {
  id: string
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  role: UserRole | null
  isVerified: boolean
  phoneVerified: boolean
  passwordSet: boolean
}

export class User extends Model<IUser> {
  protected static override mapRaw(raw: IUserRaw): IUser {
    return {
      id: raw.id,
      firstName: raw.first_name ?? '',
      lastName: raw.last_name ?? '',
      email: raw.email ?? '',
      phoneNumber: raw.phone_number ?? '',
      role: raw.role,
      isVerified: raw.is_verified,
      phoneVerified: Boolean(raw.phone_verified),
      passwordSet: raw.has_password ?? true,
    }
  }

  public isVerified(): boolean {
    return this.get('isVerified') ?? false
  }

  public isAgent(): boolean {
    return this.get('role') === UserRole.Agent || this.get('role') === UserRole.Freelancer
  }

  public isFreelancer(): boolean {
    return this.get('role') === UserRole.Freelancer
  }

  public canSeeAllClients(): boolean {
    const role = this.get('role')
    return role === UserRole.Manager || role === UserRole.Admin
  }

  public canAccessWorkspace(): boolean {
    return this.isAgent() || this.canSeeAllClients()
  }

  public isClient(): boolean {
    return this.get('role') === UserRole.Client
  }

  public homePath(): string {
    return this.canAccessWorkspace() ? WORKSPACE_HOME : ACCOUNT_HOME
  }

  public fullName(): string {
    return [this.get('firstName'), this.get('lastName')].map(part => part?.trim()).filter(Boolean).join(' ')
  }

  public hasEmail(): boolean {
    return Boolean(this.get('email')?.trim())
  }

  public hasPassword(): boolean {
    return this.get('passwordSet') ?? true
  }

  public phoneLabel(): string {
    return phoneLabel(this.get('phoneNumber') ?? '')
  }

  public displayName(): string {
    return this.fullName() || this.phoneLabel() || this.get('email')?.trim() || ''
  }

  public contact(): string {
    if (!this.fullName()) return this.hasEmail() && this.phoneLabel() ? this.get('email').trim() : ''

    return this.hasEmail() ? this.get('email').trim() : this.phoneLabel()
  }

  public initials(): string {
    return [this.get('firstName'), this.get('lastName')]
      .map(part => part?.trim().charAt(0).toUpperCase() ?? '')
      .join('')
      .slice(0, 2)
  }
}
