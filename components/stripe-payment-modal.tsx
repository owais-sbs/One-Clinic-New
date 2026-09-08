'use client';

import React, { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { X, Lock, CreditCard } from 'lucide-react';

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
    'pk_test_51RfjghPsmlHUlf163kwN1KkbLTGL9M6j7kOobHe75tsZwnvt52hzSrAiKMybye1gCT7oTQ9ZL4zaHQlapcZHgr3g00HqFU48U8'
);

interface StripeCheckoutFormProps {
  clientSecret: string;
  amount: number;
  currency: string;
  serviceName: string;
  customerName: string;
  customerEmail: string;
  onSuccess: (paymentIntentId: string) => Promise<void>;
  onCancel: () => void;
}

function StripeCheckoutForm({
  clientSecret,
  amount,
  currency,
  serviceName,
  customerName,
  customerEmail,
  onSuccess,
  onCancel,
}: StripeCheckoutFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      setIsProcessing(false);
      return;
    }

    try {
      const { paymentIntent, error } = await stripe.confirmCardPayment(
        clientSecret,
        {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: customerName || 'Valued Patient',
              email: customerEmail || undefined,
            },
          },
        }
      );

      if (error) {
        setErrorMessage(error.message || 'Payment failed. Please try again.');
        setIsProcessing(false);
      } else if (paymentIntent && (paymentIntent.status === 'succeeded' || paymentIntent.status === 'processing')) {
        await onSuccess(paymentIntent.id);
      } else {
        setErrorMessage('Payment status unknown. Please check your card.');
        setIsProcessing(false);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred');
      setIsProcessing(false);
    }
  };

  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
  }).format(amount);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
            Service
          </span>
          <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
            Amount
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-900 font-medium text-sm">
            {serviceName}
          </span>
          <span className="text-emerald-600 font-bold text-lg">
            {formattedAmount}
          </span>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
          Card Information
        </label>
        <div className="p-3.5 border border-slate-300 rounded-xl bg-white focus-within:ring-2 focus-within:ring-emerald-500 focus-within:border-emerald-500 transition-all">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: '16px',
                  color: '#1e293b',
                  '::placeholder': {
                    color: '#94a3b8',
                  },
                },
                invalid: {
                  color: '#ef4444',
                },
              },
            }}
          />
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl">
          {errorMessage}
        </div>
      )}

      <div className="pt-2 flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isProcessing}
          className="w-1/3 py-3 px-4 rounded-xl border border-slate-300 text-slate-700 font-medium hover:bg-slate-100 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || isProcessing}
          className="w-2/3 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing ? (
            <span>Processing...</span>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Pay {formattedAmount}</span>
            </>
          )}
        </button>
      </div>

      <p className="text-center text-xs text-slate-400 flex items-center justify-center gap-1">
        <Lock className="w-3 h-3" /> Encrypted & Secured by Stripe
      </p>
    </form>
  );
}

export interface StripePaymentModalProps {
  isOpen: boolean;
  clientSecret: string;
  amount: number;
  currency: string;
  serviceName: string;
  customerName: string;
  customerEmail: string;
  onSuccess: (paymentIntentId: string) => Promise<void>;
  onClose: () => void;
}

export function StripePaymentModal({
  isOpen,
  clientSecret,
  amount,
  currency,
  serviceName,
  customerName,
  customerEmail,
  onSuccess,
  onClose,
}: StripePaymentModalProps) {
  if (!isOpen || !clientSecret) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2 text-slate-800 font-semibold">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            <span>Secure Card Payment</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <StripeCheckoutForm
              clientSecret={clientSecret}
              amount={amount}
              currency={currency}
              serviceName={serviceName}
              customerName={customerName}
              customerEmail={customerEmail}
              onSuccess={onSuccess}
              onCancel={onClose}
            />
          </Elements>
        </div>
      </div>
    </div>
  );
}
