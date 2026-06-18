import uuid
from datetime import datetime, timezone
from decimal import Decimal

import stripe
from sqlalchemy.orm import Session

from config import get_settings
from core.exceptions import BadRequestError, NotFoundError, PaymentError
from models.booking import Booking
from models.payment import Payment
from schemas.payment import RefundRequest

settings = get_settings()
stripe.api_key = settings.stripe_secret_key


def create_payment_intent(db: Session, booking_id: uuid.UUID, user_id: uuid.UUID) -> Payment:
    booking = db.query(Booking).filter(
        Booking.id == booking_id, Booking.user_id == user_id
    ).first()
    if not booking:
        raise NotFoundError("Booking", str(booking_id))
    if booking.status not in ("pending", "confirmed"):
        raise BadRequestError("Booking is not in a payable state.")

    existing = db.query(Payment).filter(
        Payment.booking_id == booking_id,
        Payment.status == "succeeded",
    ).first()
    if existing:
        raise BadRequestError("Booking has already been paid.")

    amount_cents = int(booking.total_amount * 100)

    try:
        intent = stripe.PaymentIntent.create(
            amount=amount_cents,
            currency=booking.currency.lower(),
            metadata={
                "booking_id": str(booking_id),
                "booking_reference": booking.reference,
                "user_id": str(user_id),
            },
        )
    except stripe.StripeError as exc:
        raise PaymentError(f"Stripe error: {exc.user_message}") from exc

    payment = Payment(
        booking_id=booking_id,
        status="pending",
        amount=booking.total_amount,
        currency=booking.currency,
        stripe_payment_intent_id=intent.id,
        stripe_client_secret=intent.client_secret,
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


def handle_webhook(db: Session, payload: bytes, sig_header: str) -> dict:
    """Process Stripe webhook events (call from /payments/webhook)."""
    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.stripe_webhook_secret
        )
    except (stripe.SignatureVerificationError, ValueError) as exc:
        raise BadRequestError("Invalid Stripe webhook signature.") from exc

    if event["type"] == "payment_intent.succeeded":
        _on_payment_succeeded(db, event["data"]["object"])
    elif event["type"] == "payment_intent.payment_failed":
        _on_payment_failed(db, event["data"]["object"])

    return {"received": True}


def _on_payment_succeeded(db: Session, intent: dict) -> None:
    payment = db.query(Payment).filter(
        Payment.stripe_payment_intent_id == intent["id"]
    ).first()
    if not payment:
        return

    payment.status = "succeeded"
    payment.stripe_charge_id = (intent.get("latest_charge") or "")
    payment.paid_at = datetime.now(timezone.utc)

    booking = payment.booking
    if booking:
        booking.status = "confirmed"

    db.commit()


def _on_payment_failed(db: Session, intent: dict) -> None:
    payment = db.query(Payment).filter(
        Payment.stripe_payment_intent_id == intent["id"]
    ).first()
    if not payment:
        return

    payment.status = "failed"
    last_error = intent.get("last_payment_error") or {}
    payment.failure_reason = last_error.get("message", "Unknown error")
    db.commit()


def refund_payment(db: Session, booking_id: uuid.UUID, user_id: uuid.UUID, data: RefundRequest) -> Payment:
    payment = db.query(Payment).filter(
        Payment.booking_id == booking_id,
        Payment.status == "succeeded",
    ).first()
    if not payment:
        raise NotFoundError("Paid payment for booking", str(booking_id))

    refund_amount = data.amount or payment.amount
    if refund_amount > payment.amount:
        raise BadRequestError("Refund amount exceeds original payment.")

    try:
        stripe.Refund.create(
            charge=payment.stripe_charge_id,
            amount=int(refund_amount * 100),
            reason="requested_by_customer",
        )
    except stripe.StripeError as exc:
        raise PaymentError(f"Stripe refund error: {exc.user_message}") from exc

    payment.status = "refunded" if refund_amount >= payment.amount else "partially_refunded"
    payment.refunded_amount = refund_amount
    payment.refund_reason = data.reason

    booking = payment.booking
    if booking and refund_amount >= payment.amount:
        booking.status = "refunded"

    db.commit()
    db.refresh(payment)
    return payment


def get_payment(db: Session, booking_id: uuid.UUID, user_id: uuid.UUID) -> Payment:
    payment = db.query(Payment).join(Booking).filter(
        Payment.booking_id == booking_id,
        Booking.user_id == user_id,
    ).first()
    if not payment:
        raise NotFoundError("Payment for booking", str(booking_id))
    return payment
