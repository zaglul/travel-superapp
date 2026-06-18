import uuid

from fastapi import APIRouter, Depends, Header, Request, status
from sqlalchemy.orm import Session

from core.dependencies import get_current_user
from database import get_db
from models.user import User
from schemas.payment import PaymentIntentOut, PaymentOut, RefundRequest
from services.payment import (
    create_payment_intent, get_payment, handle_webhook, refund_payment,
)

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post("/bookings/{booking_id}/pay", response_model=PaymentIntentOut, status_code=status.HTTP_201_CREATED)
def initiate_payment(
    booking_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaymentIntentOut:
    payment = create_payment_intent(db, booking_id, current_user.id)
    return PaymentIntentOut(
        payment_id=payment.id,
        client_secret=payment.stripe_client_secret or "",
        amount=payment.amount,
        currency=payment.currency,
        status=payment.status,
    )


@router.get("/bookings/{booking_id}", response_model=PaymentOut)
def get_payment_status(
    booking_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaymentOut:
    return PaymentOut.model_validate(get_payment(db, booking_id, current_user.id))


@router.post("/bookings/{booking_id}/refund", response_model=PaymentOut)
def refund(
    booking_id: uuid.UUID,
    data: RefundRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaymentOut:
    return PaymentOut.model_validate(refund_payment(db, booking_id, current_user.id, data))


@router.post("/webhook", status_code=status.HTTP_200_OK, include_in_schema=False)
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(alias="stripe-signature"),
    db: Session = Depends(get_db),
) -> dict:
    payload = await request.body()
    return handle_webhook(db, payload, stripe_signature)
