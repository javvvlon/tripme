/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IApiFailure {
  data?: { code?: string, message?: string | string[] }
  statusCode?: number
}

const KNOWN: Array<[RegExp, string]> = [
  [/^Gemini needs billing/i, 'cms.marketing.errors.billing'],
  [/^GEMINI_API_KEY is not set$/i, 'cms.marketing.aiOff'],
  [/^Gemini (answered|did not answer|returned)/i, 'cms.marketing.errors.gemini'],
  [/^File storage is not configured/i, 'cms.marketing.errors.storage'],
  [/^Pick at least one tour$/i, 'cms.marketing.errors.noTours'],
  [/^A selection needs at least one tour$/i, 'cms.marketing.lastTour'],
  [/^This lead has a (paid|confirmed) order and cannot be rejected$/i, 'cms.errors.guards.leadPaid'],
  [/^The order cannot be confirmed yet/i, 'cms.errors.guards.confirmationIncomplete'],
  [/^The booking cannot be sent to the operator yet/i, 'cms.errors.guards.requestUnsecured'],
  [/^A receipt is required for client money$/i, 'cms.errors.guards.receiptRequired'],
  [/^Only a manager can reverse a payment$/i, 'cms.errors.guards.reverseForbidden'],
  [/^This payment is already reversed$/i, 'cms.errors.guards.alreadyReversed'],
  [/^A reversal cannot be reversed$/i, 'cms.errors.guards.alreadyReversed'],
  [/^A payment receipt cannot be deleted$/i, 'cms.errors.guards.receiptLocked'],
  [/^Paste the link from the QR code on the fiscal receipt$/i, 'cms.errors.guards.fiscalLink'],
  [/^This receipt kind does not match the payment$/i, 'cms.errors.guards.fiscalKind'],
  [/^Only a manager can replace a fiscal receipt$/i, 'cms.errors.guards.fiscalReplace'],
  [/^A fiscal receipt belongs to client money only$/i, 'cms.errors.guards.fiscalClientOnly'],
  [/^A cancelled service cannot be (confirmed|changed|issued)$/i, 'cms.errors.guards.serviceCancelled'],
  [/^This service is already cancelled$/i, 'cms.errors.guards.serviceCancelled'],
  [/^An issued service cannot be changed$/i, 'cms.errors.guards.serviceIssued'],
  [/^This service is already issued$/i, 'cms.errors.guards.serviceIssued'],
  [/^The tour package (follows the order details|is issued with the order)$/i, 'cms.errors.guards.packageLocked'],
  [/^A closed order cannot take new services$/i, 'cms.errors.guards.orderClosed'],
  [/^Pick a tour for the lead before creating an order$/i, 'cms.leads.orderNeedsTour'],
  [/^Restore the lead before creating an order$/i, 'cms.archive.restoreFirst'],
  [/^Only archived records can be deleted$/i, 'cms.archive.delete.notArchived'],
  [/^Records with payments cannot be deleted$/i, 'cms.archive.delete.hasPayments'],
  [/^The service cannot end before it starts$/i, 'cms.errors.guards.serviceDates'],
  [/^Only a manager records money paid to suppliers$/i, 'cms.errors.guards.supplierPaymentForbidden'],
  [/^A payment cannot be dated in the future$/i, 'cms.errors.guards.futurePayment'],
  [/^The amount must be positive$/i, 'cms.errors.guards.amountPositive'],
  [/^No exchange rate available/i, 'cms.errors.guards.rateMissing'],
  [/^The rate must be a positive number$/i, 'cms.errors.guards.rateMissing'],
  [/^The supplier booking number is required$/i, 'cms.errors.guards.supplierRefRequired'],
  [/^The deposit must be a whole percent from \d+ to 100$/i, 'cms.errors.guards.depositPercent'],
  [/^A rejected lead cannot take new orders$/i, 'cms.errors.guards.leadRejected'],
  [/^Unknown order status$/i, 'cms.errors.guards.unknownStatus'],
  [/^Lead not found$/i, 'cms.errors.guards.leadMissing'],
  [/^Order not found$/i, 'cms.errors.guards.orderMissing'],
  [/^A first name is required$/i, 'cms.errors.guards.firstNameRequired'],
  [/^A phone number is required$/i, 'cms.errors.guards.phoneRequired'],
  [/^The current password is wrong$/i, 'account.profile.wrongPassword'],
  [/^That code is invalid or has expired$/i, 'account.errors.badCode'],
  [/^Too many codes requested/i, 'account.errors.tooManyCodes'],
  [/^Phone confirmation is not available yet$/i, 'account.errors.noSms'],
  [/^Password reset is not available yet$/i, 'account.errors.noEmail'],
  [/^Add a phone number first$/i, 'account.errors.noPhone'],
  [/^A password needs at least 8 characters$/i, 'account.errors.shortPassword'],
  [/^Names must be in Latin letters/i, 'account.errors.latin'],
  [/^A traveller needs a first and a last name/i, 'account.errors.travellerName'],
  [/^Up to 20 travellers per account$/i, 'account.errors.tooManyTravellers'],
  [/^Staff accounts are removed by an administrator$/i, 'account.errors.staffDelete'],
  [/^A message cannot be empty$/i, 'messages.errors.empty'],
  [/^A message is at most/i, 'messages.errors.long'],
  [/^This client belongs to another agent$/i, 'messages.errors.foreign'],
  [/^The balance cannot go below zero$/i, 'cms.errors.guards.pointsBelowZero'],
  [/^An adjustment needs a non-zero amount$/i, 'cms.points.customer.amountRequired'],
  [/^A tier needs a name$/i, 'cms.errors.guards.tierName'],
  [/^A threshold must be zero or more points$/i, 'cms.errors.guards.tierThreshold'],
  [/^A discount must be between 0 and 100 percent$/i, 'cms.errors.guards.tierDiscount'],
  [/^Rate for \w+ must be a number of points per unit$/i, 'cms.errors.guards.pointsRate'],
  [/^Tier not found$/i, 'cms.errors.guards.tierMissing'],
  [/^Customer not found$/i, 'cms.errors.guards.customerMissing'],
  [/^A cancelled order needs a reason$/i, 'cms.errors.guards.cancelReason'],
  [/^The passport expires before the trip ends$/i, 'cms.errors.guards.passportExpired'],
  [/^The passport must stay valid \d+ months after the trip ends$/i, 'cms.errors.guards.passportShort'],
]

const CODES: Record<string, string> = {
  task_title_required: 'cms.tasks.errors.titleRequired',
  task_status_unknown: 'cms.tasks.errors.statusUnknown',
  task_priority_unknown: 'cms.tasks.errors.priorityUnknown',
  task_due_format: 'cms.tasks.errors.dueFormat',
  task_parent_missing: 'cms.tasks.errors.parentMissing',
  task_parent_self: 'cms.tasks.errors.parentSelf',
  task_parent_nested: 'cms.tasks.errors.parentNested',
  task_parent_archived: 'cms.tasks.errors.parentArchived',
  task_has_subtasks: 'cms.tasks.errors.hasSubtasks',
  task_comment_empty: 'cms.tasks.errors.commentEmpty',
  task_archived: 'cms.tasks.errors.archived',
  task_assign_forbidden: 'cms.tasks.errors.assignForbidden',
  task_assignee_inactive: 'cms.tasks.errors.assigneeInactive',
  task_not_found: 'cms.tasks.errors.notFound',
}

const TRANSITION = /^An order cannot go from (\w+) to (\w+)$/i

const first = (message: string | string[] | undefined): string =>
  (Array.isArray(message) ? message[0] : message) ?? ''

export function readFailure(
  error: unknown,
  translate: (key: string, params?: Record<string, unknown>) => string,
): string {
  const data = (error as IApiFailure)?.data
  const coded = data?.code ? CODES[data.code] : undefined

  if (coded) return translate(coded)

  const message = first(data?.message).trim()

  if (!message) return translate('cms.errors.save')

  const transition = TRANSITION.exec(message)

  if (transition) {
    return translate('cms.errors.guards.transition', {
      from: translate(`cms.orders.status.${transition[1]}`),
      to: translate(`cms.orders.status.${transition[2]}`),
    })
  }

  for (const [pattern, key] of KNOWN) {
    if (pattern.test(message)) return translate(key)
  }

  if (import.meta.dev) console.warn(`[toast] untranslated API refusal: ${message}`)

  return translate('cms.errors.save')
}
