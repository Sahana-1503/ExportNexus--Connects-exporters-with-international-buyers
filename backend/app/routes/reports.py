
from datetime import datetime

from fastapi import APIRouter, HTTPException
from sqlalchemy import func, extract

from app.database import SessionLocal
from app.models import Buyer, EmailCampaign


router = APIRouter(
    prefix="/api/reports",
    tags=["Reports and Analytics"]
)


@router.get("/")
def get_reports():
    db = SessionLocal()

    try:
        current_year = datetime.now().year

        # Main summary
        total_buyers = db.query(
            func.count(Buyer.id)
        ).scalar() or 0

        classified_buyers = db.query(
            func.count(Buyer.id)
        ).filter(
            Buyer.is_classified.is_(True)
        ).scalar() or 0

        unclassified_buyers = total_buyers - classified_buyers

        valid_emails = db.query(
            func.count(Buyer.id)
        ).filter(
            func.lower(Buyer.email_status).in_(["valid", "verified"])
        ).scalar() or 0

        invalid_emails = db.query(
            func.count(Buyer.id)
        ).filter(
            func.lower(Buyer.email_status).in_(["invalid", "domain invalid"])
        ).scalar() or 0

        pending_emails = db.query(
            func.count(Buyer.id)
        ).filter(
            func.lower(func.coalesce(Buyer.email_status, "Pending")) == "pending"
        ).scalar() or 0

        total_campaigns = db.query(
            func.count(EmailCampaign.id)
        ).scalar() or 0

        draft_campaigns = db.query(
            func.count(EmailCampaign.id)
        ).filter(
            EmailCampaign.status == "Draft"
        ).scalar() or 0

        sent_campaigns = db.query(
            func.count(EmailCampaign.id)
        ).filter(
            EmailCampaign.status == "Sent"
        ).scalar() or 0

        # Buyers by country
        country_rows = db.query(
            Buyer.country,
            func.count(Buyer.id).label("count")
        ).group_by(
            Buyer.country
        ).order_by(
            func.count(Buyer.id).desc()
        ).all()

        buyers_by_country = [
            {
                "country": row.country or "Not specified",
                "count": row.count
            }
            for row in country_rows
        ]

        # Buyers by source
        source_rows = db.query(
            Buyer.source,
            func.count(Buyer.id).label("count")
        ).group_by(
            Buyer.source
        ).order_by(
            func.count(Buyer.id).desc()
        ).all()

        buyers_by_source = [
            {
                "source": row.source or "Not specified",
                "count": row.count
            }
            for row in source_rows
        ]

        # Email validation breakdown
        email_status_rows = db.query(
            Buyer.email_status,
            func.count(Buyer.id).label("count")
        ).group_by(
            Buyer.email_status
        ).order_by(
            func.count(Buyer.id).desc()
        ).all()

        email_status_breakdown = [
            {
                "status": row.email_status or "Pending",
                "count": row.count
            }
            for row in email_status_rows
        ]

        # AI classification breakdown
        classification_rows = db.query(
            Buyer.entity_type,
            func.count(Buyer.id).label("count")
        ).group_by(
            Buyer.entity_type
        ).order_by(
            func.count(Buyer.id).desc()
        ).all()

        classification_breakdown = [
            {
                "entity_type": row.entity_type or "Not classified",
                "count": row.count
            }
            for row in classification_rows
        ]

        # Campaign status breakdown
        campaign_rows = db.query(
            EmailCampaign.status,
            func.count(EmailCampaign.id).label("count")
        ).group_by(
            EmailCampaign.status
        ).order_by(
            func.count(EmailCampaign.id).desc()
        ).all()

        campaign_status_breakdown = [
            {
                "status": row.status or "Not specified",
                "count": row.count
            }
            for row in campaign_rows
        ]

        # Monthly buyer additions for the current year
        monthly_rows = db.query(
            extract("month", Buyer.created_at).label("month"),
            func.count(Buyer.id).label("count")
        ).filter(
            extract("year", Buyer.created_at) == current_year
        ).group_by(
            extract("month", Buyer.created_at)
        ).all()

        monthly_counts = {
            int(row.month): row.count
            for row in monthly_rows
            if row.month is not None
        }

        month_names = [
            "Jan", "Feb", "Mar", "Apr",
            "May", "Jun", "Jul", "Aug",
            "Sep", "Oct", "Nov", "Dec"
        ]

        monthly_buyers = [
            {
                "month": month_names[index - 1],
                "buyers": monthly_counts.get(index, 0)
            }
            for index in range(1, 13)
        ]

        return {
            "summary": {
                "total_buyers": total_buyers,
                "classified_buyers": classified_buyers,
                "unclassified_buyers": unclassified_buyers,
                "valid_emails": valid_emails,
                "invalid_emails": invalid_emails,
                "pending_emails": pending_emails,
                "total_campaigns": total_campaigns,
                "draft_campaigns": draft_campaigns,
                "sent_campaigns": sent_campaigns
            },
            "buyers_by_country": buyers_by_country,
            "buyers_by_source": buyers_by_source,
            "email_status_breakdown": email_status_breakdown,
            "classification_breakdown": classification_breakdown,
            "campaign_status_breakdown": campaign_status_breakdown,
            "monthly_buyers": monthly_buyers,
            "reporting_year": current_year
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not generate reports: {str(error)}"
        )

    finally:
        db.close()
