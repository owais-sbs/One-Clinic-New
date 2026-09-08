import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, currency = 'usd', receipt } = body;

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json(
        { error: 'STRIPE_SECRET_KEY is missing' },
        { status: 500 }
      );
    }

    if (!amount) {
      return NextResponse.json(
        { error: 'Amount is required' },
        { status: 400 }
      );
    }

    console.log('Creating Stripe PaymentIntent — amount:', amount, 'currency:', currency);

    const stripe = new Stripe(secretKey);

    const currencyCode = (currency || 'usd').toLowerCase();
    const amountInCents = Math.round(parseFloat(amount) * 100);

    const paymentIntentOptions: Stripe.PaymentIntentCreateParams = {
      amount: amountInCents,
      currency: currencyCode,
      payment_method_types: ['card'],
      description: `Appointment Booking Payment (${receipt || 'receipt'})`,
      metadata: { receipt: receipt || `receipt_${Date.now()}` },
    };

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentOptions);

    return NextResponse.json({
      success: true,
      order: {
        id: paymentIntent.id,
        client_secret: paymentIntent.client_secret,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
      },
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error: any) {
    console.error('Stripe PaymentIntent creation error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to create payment order', 
        details: error?.message || String(error),
        code: error?.code,
        type: error?.type,
      },
      { status: 500 }
    );
  }
}
