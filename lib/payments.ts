/**
 * PAYMENTS SWITCH. While this is false nobody can pay on Gallery: every pay button shows
 * PAYMENTS_SOON instead, and the server refuses payment requests too.
 *
 * Turn on only when Stripe is connected AND commission payments really charge the buyer
 * (commission.confirmPayment just changes the status today, no money moves).
 */
export const PAYMENTS_LIVE: boolean = false

export const PAYMENTS_SOON = "Payments coming soon"
