from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, text

from app.database import engine, SessionLocal, Base
from app.models import Buyer, EmailCampaign

from app.routes.buyers import router as buyers_router
from app.routes.classification import router as classification_router
from app.routes.campaigns import router as campaigns_router
from app.routes.reports import router as reports_router


Base.metadata.create_all(bind=engine)

with engine.begin() as connection:
    connection.execute(
        text(
            "ALTER TABLE buyers "
            "ADD COLUMN IF NOT EXISTS entity_type VARCHAR(50)"
        )
    )


app = FastAPI(
    title="ExportIQ API",
    description="International Buyer Intelligence and Outreach Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(buyers_router)
app.include_router(classification_router)
app.include_router(campaigns_router)
app.include_router(reports_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to ExportIQ API",
        "status": "running"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "ExportIQ",
        "database": "connected"
    }


@app.get("/api/dashboard/stats")
def dashboard_stats():
    db = SessionLocal()

    try:
        total_buyers = db.query(
            func.count(Buyer.id)
        ).scalar() or 0

        valid_emails = db.query(
            func.count(Buyer.id)
        ).filter(
            func.lower(Buyer.email_status).in_(["valid", "verified"])
        ).scalar() or 0

        ai_classified = db.query(
            func.count(Buyer.id)
        ).filter(
            Buyer.is_classified.is_(True)
        ).scalar() or 0

        emails_sent = db.query(
            func.count(EmailCampaign.id)
        ).filter(
            EmailCampaign.status == "Sent"
        ).scalar() or 0

        return {
            "total_buyers": total_buyers,
            "verified_emails": valid_emails,
            "ai_classified": ai_classified,
            "emails_sent": emails_sent
        }

    finally:
        db.close()