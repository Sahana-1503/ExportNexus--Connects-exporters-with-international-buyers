
from typing import List

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import desc

from app.database import SessionLocal
from app.models import Buyer, EmailCampaign


router = APIRouter(
    prefix="/api/campaigns",
    tags=["Email Campaigns"]
)


class CampaignCreate(BaseModel):
    buyer_ids: List[int] = Field(min_length=1)
    subject: str = Field(min_length=1, max_length=500)
    message: str = Field(min_length=1)


@router.post("/")
def create_campaign(payload: CampaignCreate):
    db = SessionLocal()

    try:
        subject = payload.subject.strip()
        message = payload.message.strip()

        if not subject or not message:
            raise HTTPException(
                status_code=400,
                detail="Subject and message cannot be empty."
            )

        buyer_ids = list(dict.fromkeys(payload.buyer_ids))

        buyers = db.query(Buyer).filter(
            Buyer.id.in_(buyer_ids)
        ).all()

        buyer_map = {buyer.id: buyer for buyer in buyers}

        missing_ids = [
            buyer_id for buyer_id in buyer_ids
            if buyer_id not in buyer_map
        ]

        if missing_ids:
            raise HTTPException(
                status_code=404,
                detail=f"Buyer records not found: {missing_ids}"
            )

        recipients_without_email = [
            buyer.company_name
            for buyer in buyers
            if not buyer.email or not buyer.email.strip()
        ]

        if recipients_without_email:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Email address missing for: "
                    + ", ".join(recipients_without_email)
                )
            )

        campaigns = []

        for buyer_id in buyer_ids:
            buyer = buyer_map[buyer_id]

            campaign = EmailCampaign(
                buyer_id=buyer.id,
                recipient_email=buyer.email.strip(),
                subject=subject,
                message=message,
                status="Draft"
            )

            db.add(campaign)
            campaigns.append(campaign)

        db.commit()

        for campaign in campaigns:
            db.refresh(campaign)

        return {
            "message": "Campaign drafts created successfully.",
            "total_recipients": len(campaigns),
            "status": "Draft",
            "campaigns": [
                {
                    "id": campaign.id,
                    "buyer_id": campaign.buyer_id,
                    "recipient_email": campaign.recipient_email,
                    "subject": campaign.subject,
                    "message": campaign.message,
                    "status": campaign.status,
                    "created_at": campaign.created_at
                }
                for campaign in campaigns
            ]
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not create campaign drafts: {str(error)}"
        )

    finally:
        db.close()


@router.get("/")
def get_campaigns():
    db = SessionLocal()

    try:
        campaigns = db.query(EmailCampaign).order_by(
            desc(EmailCampaign.created_at),
            desc(EmailCampaign.id)
        ).all()

        return [
            {
                "id": campaign.id,
                "buyer_id": campaign.buyer_id,
                "recipient_email": campaign.recipient_email,
                "subject": campaign.subject,
                "message": campaign.message,
                "status": campaign.status,
                "sent_at": campaign.sent_at,
                "created_at": campaign.created_at
            }
            for campaign in campaigns
        ]

    finally:
        db.close()


@router.get("/{campaign_id}")
def get_campaign(campaign_id: int):
    db = SessionLocal()

    try:
        campaign = db.query(EmailCampaign).filter(
            EmailCampaign.id == campaign_id
        ).first()

        if not campaign:
            raise HTTPException(
                status_code=404,
                detail="Campaign not found."
            )

        return {
            "id": campaign.id,
            "buyer_id": campaign.buyer_id,
            "recipient_email": campaign.recipient_email,
            "subject": campaign.subject,
            "message": campaign.message,
            "status": campaign.status,
            "sent_at": campaign.sent_at,
            "created_at": campaign.created_at
        }

    finally:
        db.close()


@router.delete("/{campaign_id}")
def delete_campaign(campaign_id: int):
    db = SessionLocal()

    try:
        campaign = db.query(EmailCampaign).filter(
            EmailCampaign.id == campaign_id
        ).first()

        if not campaign:
            raise HTTPException(
                status_code=404,
                detail="Campaign not found."
            )

        if campaign.status == "Sent":
            raise HTTPException(
                status_code=400,
                detail="Sent campaign records cannot be deleted."
            )

        db.delete(campaign)
        db.commit()

        return {
            "message": "Campaign draft deleted successfully.",
            "campaign_id": campaign_id
        }

    except HTTPException:
        db.rollback()
        raise

    finally:
        db.close()
