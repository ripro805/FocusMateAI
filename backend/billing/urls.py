from django.urls import path
from . import views

urlpatterns = [
    path('plans/', views.PublicPlansView.as_view(), name='billing-plans'),
    path('entitlements/', views.UserEntitlementsView.as_view(), name='billing-entitlements'),
    path('quote/', views.PriceQuoteView.as_view(), name='billing-quote'),
    path('checkout/', views.CheckoutView.as_view(), name='billing-checkout'),
    path('payments/', views.PaymentHistoryView.as_view(), name='billing-payments-history'),
    path('payments/<uuid:pk>/', views.PaymentStatusView.as_view(), name='billing-payment-status'),
    path('receipts/<uuid:payment_id>/', views.ReceiptDetailView.as_view(), name='billing-receipt-detail'),
    path('webhooks/<str:provider>/', views.WebhookNotificationView.as_view(), name='billing-webhook'),
    path('return/<str:provider>/', views.ProviderReturnLandingView.as_view(), name='billing-return-landing'),
    path('vouchers/redeem/', views.RedeemVoucherView.as_view(), name='billing-voucher-redeem'),
    path('trial/start/', views.StartTrialView.as_view(), name='billing-trial-start'),
    path('referral/me/', views.ReferralMeView.as_view(), name='billing-referral-me'),
    path('referral/claim/', views.ClaimReferralView.as_view(), name='billing-referral-claim'),
    path('subscription/cancel/', views.SubscriptionCancelView.as_view(), name='billing-subscription-cancel'),
]
