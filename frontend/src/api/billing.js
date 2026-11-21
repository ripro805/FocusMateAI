/**
 * FocusMate AI - Module 11 Billing API Client.
 * Communicates with /api/v1/billing/* REST endpoints via apiFetch.
 */

import { apiFetch } from './client.js';

export async function getBillingPlans() {
  return await apiFetch('/api/v1/billing/plans/', { skipAuth: true });
}

export async function getUserEntitlements() {
  return await apiFetch('/api/v1/billing/entitlements/');
}

export async function getPriceQuote(planCode, coupon = '') {
  return await apiFetch('/api/v1/billing/quote/', {
    method: 'POST',
    body: JSON.stringify({
      plan_code: planCode,
      coupon,
    }),
    skipAuth: true,
  });
}

export async function createCheckoutSession({ planCode, provider, coupon = '', isGift = false, idempotencyKey }) {
  return await apiFetch('/api/v1/billing/checkout/', {
    method: 'POST',
    body: JSON.stringify({
      plan_code: planCode,
      provider,
      coupon,
      gift: isGift,
      idempotency_key: idempotencyKey,
    }),
  });
}

export async function getPaymentStatus(paymentId) {
  return await apiFetch(`/api/v1/billing/payments/${paymentId}/`);
}

export async function getPaymentHistory(page = 1) {
  return await apiFetch(`/api/v1/billing/payments/?page=${page}`);
}

export async function getReceipt(paymentId) {
  return await apiFetch(`/api/v1/billing/receipts/${paymentId}/`);
}

export async function redeemVoucherCode(code) {
  return await apiFetch('/api/v1/billing/vouchers/redeem/', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function startFreeTrial() {
  return await apiFetch('/api/v1/billing/trial/start/', {
    method: 'POST',
  });
}

export async function getReferralStats() {
  return await apiFetch('/api/v1/billing/referral/me/');
}

export async function claimReferralCode(code) {
  return await apiFetch('/api/v1/billing/referral/claim/', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function cancelAutoRenewSubscription() {
  return await apiFetch('/api/v1/billing/subscription/cancel/', {
    method: 'POST',
  });
}
