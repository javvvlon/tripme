import type { IFinanceRaw, IFiscalDraft, IPaymentDraft } from '../contracts/finance'
import type { AnyObject } from '~/shared/contracts/data'
import type { ISignedUrl } from '~/shared/contracts/files'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
const digits = (value: string): string => value.replace(/\s/g, '').replace(',', '.')

export const useFinanceRepository = () => {
  const http = useHttp()

  const overview = async (orderId: string): Promise<IFinanceRaw> => {
    const response = await http.call<IFinanceRaw>('Finance', 'overview', { id: orderId })

    return response.data
  }

  const record = async (orderId: string, draft: IPaymentDraft): Promise<IFinanceRaw> => {
    const body = new FormData()

    body.append('direction', draft.direction)
    body.append('amount', String(draft.amount ?? ''))
    body.append('currency', draft.currency)
    body.append('method', draft.method)
    body.append('paid_at', draft.paidAt)
    body.append('note', draft.note.trim())
    if (draft.currency !== 'UZS' && draft.fxRate.trim()) body.append('fx_rate', digits(draft.fxRate))
    if (draft.receipt) body.append('receipt', draft.receipt, draft.receipt.name)
    if (draft.fiscalUrl.trim()) {
      body.append('fiscal_url', draft.fiscalUrl.trim())
      body.append('fiscal_kind', draft.fiscalKind)
    }

    const response = await http.call<IFinanceRaw>('Finance', 'recordPayment', { id: orderId }, body)

    return response.data
  }

  const reverse = async (paymentId: string, note = ''): Promise<IFinanceRaw> => {
    const response = await http.call<IFinanceRaw>('Finance', 'reversePayment', { id: paymentId }, { note } as AnyObject)

    return response.data
  }

  const setFiscal = async (paymentId: string, draft: IFiscalDraft): Promise<IFinanceRaw> =>
    (await http.call<IFinanceRaw>('Finance', 'setFiscal', { id: paymentId }, { kind: draft.kind, url: draft.url.trim() } as AnyObject)).data

  const setDeposit = async (orderId: string, percent: number | null): Promise<IFinanceRaw> => {
    const response = await http.call<IFinanceRaw>('Finance', 'setDeposit', { id: orderId }, { percent } as AnyObject)

    return response.data
  }

  const refundUzum = async (paymentId: string, amountUzs: number): Promise<void> => {
    await http.call<unknown>('Finance', 'refundUzum', { id: paymentId }, { amount_uzs: amountUzs } as AnyObject)
  }

  const uzumRefundable = async (paymentId: string): Promise<{ refunded_uzs: number, refundable_uzs: number }> =>
    (await http.call<{ refunded_uzs: number, refundable_uzs: number }>('Finance', 'uzumRefundable', { id: paymentId })).data

  const receiptUrl = async (documentId: string): Promise<ISignedUrl> =>
    (await http.call<ISignedUrl>('Finance', 'receiptUrl', { id: documentId })).data

  const setBalanceDue = async (orderId: string, date: string | null): Promise<IFinanceRaw> =>
    (await http.call<IFinanceRaw>('Finance', 'setBalanceDue', { id: orderId }, { date } as AnyObject)).data

  return { overview, record, reverse, setFiscal, setDeposit, setBalanceDue, refundUzum, uzumRefundable, receiptUrl }
}
