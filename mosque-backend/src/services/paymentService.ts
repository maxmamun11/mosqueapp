import { randomUUID } from 'crypto'

export interface PaymentMetadata {
  foodScheduleId: string
  userId: string
  donationId: string
}

export interface PaymentResult {
  transactionId: string
  paymentUrl: string
  gateway: string
}

export interface VerifyResult {
  success: boolean
  transactionId: string
  gateway: string
}

export async function initiatePayment(
  amount: number,
  metadata: PaymentMetadata,
  paymentMethod: 'bkash' | 'nagad',
): Promise<PaymentResult> {
  const transactionId = `${paymentMethod.toUpperCase()}-${randomUUID()}`

  const baseUrls: Record<string, string> = {
    bkash: 'https://sandbox.bkash.com/pay',
    nagad: 'https://sandbox.nagad.com.bd/pay',
  }

  const paymentUrl =
    `${baseUrls[paymentMethod]}?txn=${transactionId}` +
    `&amount=${amount}` +
    `&donationId=${metadata.donationId}` +
    `&scheduleId=${metadata.foodScheduleId}`

  return { transactionId, paymentUrl, gateway: paymentMethod }
}

export function verifyWebhookSignature(
  _payload: unknown,
  _signature: string,
  _gateway: string,
): boolean {
  return true
}
