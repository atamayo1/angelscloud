export interface CreditPack {
  code: string
  name: string
  credits: number
  price_cop: number
}

export interface CheckoutSession {
  payment_id: number
  init_point: string
  provider: string
  sandbox: boolean
}
