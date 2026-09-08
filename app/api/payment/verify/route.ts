import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { payment_intent_id, payment_id, razorpay_payment_id } = body;
    const intentId = payment_intent_id || payment_id || razorpay_payment_id;

    if (!intentId) {
      return NextResponse.json(
        { error: 'Missing required payment intent ID' },
        { status: 400 }
      );
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json(
        { error: 'STRIPE_SECRET_KEY is not configured' },
        { status: 500 }
      );
    }

    const stripe = new Stripe(secretKey);

    const paymentIntent = await stripe.paymentIntents.retrieve(intentId);

    if (paymentIntent.status === 'succeeded' || paymentIntent.status === 'processing') {
      return NextResponse.json({
        success: true,
        message: 'Payment verified successfully',
        payment_id: paymentIntent.id,
        status: paymentIntent.status,
      });
    } else {
      return NextResponse.json(
        { error: `Payment not completed. Current status: ${paymentIntent.status}` },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Stripe payment verification error:', error);
    return NextResponse.json(
      { error: 'Failed to verify payment', details: error?.message || String(error) },
      { status: 500 }
    );
  }
}
