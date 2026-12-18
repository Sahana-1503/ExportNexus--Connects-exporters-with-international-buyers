
import io
import pandas as pd
from app.services.email_validator import validate_buyer_email

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import Optional
from email_validator import validate_email, EmailNotValidError

from app.database import get_db
from app.models.buyer import Buyer
from app.schemas.buyer import BuyerCreate, BuyerResponse

router = APIRouter(prefix="/api/buyers", tags=["Buyers"])


@router.post("/", response_model=BuyerResponse, status_code=201)
def create_buyer(payload: BuyerCreate, db: Session = Depends(get_db)):
    if payload.email:
        existing = db.query(Buyer).filter(
            Buyer.email == str(payload.email)
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="A buyer with this email already exists."
            )

    buyer_data = payload.model_dump()

    if buyer_data.get("email"):
        buyer_data["email"] = str(buyer_data["email"]).lower().strip()

    buyer = Buyer(**buyer_data)
    db.add(buyer)

    try:
        db.commit()
        db.refresh(buyer)
        return buyer
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Duplicate buyer record."
        )


@router.get("/", response_model=list[BuyerResponse])
def get_buyers(
    search: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    db: Session = Depends(get_db)
):
    query = db.query(Buyer)

    if search:
        term = f"%{search}%"
        query = query.filter(
            Buyer.company_name.ilike(term) |
            Buyer.email.ilike(term) |
            Buyer.contact_name.ilike(term)
        )

    if country:
        query = query.filter(Buyer.country.ilike(country))

    if state:
        query = query.filter(Buyer.state.ilike(state))

    if city:
        query = query.filter(Buyer.city.ilike(city))

    return query.order_by(Buyer.created_at.desc()).all()


@router.get("/{buyer_id}", response_model=BuyerResponse)
def get_buyer(buyer_id: int, db: Session = Depends(get_db)):
    buyer = db.query(Buyer).filter(Buyer.id == buyer_id).first()

    if not buyer:
        raise HTTPException(status_code=404, detail="Buyer not found.")

    return buyer


@router.delete("/{buyer_id}")
def delete_buyer(buyer_id: int, db: Session = Depends(get_db)):
    buyer = db.query(Buyer).filter(Buyer.id == buyer_id).first()

    if not buyer:
        raise HTTPException(status_code=404, detail="Buyer not found.")

    db.delete(buyer)
    db.commit()

    return {"message": "Buyer deleted successfully."}


@router.post("/import-csv")
async def import_buyers_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file."
        )

    contents = await file.read()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="The uploaded CSV file is empty."
        )

    try:
        dataframe = pd.read_csv(io.BytesIO(contents))
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read CSV. Please check its format."
        )

    dataframe.columns = [
        str(column).strip().lower().replace(" ", "_")
        for column in dataframe.columns
    ]

    if "company_name" not in dataframe.columns:
        raise HTTPException(
            status_code=400,
            detail="CSV must contain a company_name column."
        )

    imported = 0
    skipped = 0
    invalid = 0
    errors = []
    seen_emails = set()

    for index, row in dataframe.iterrows():
        company_name = str(row.get("company_name", "")).strip()

        if not company_name or company_name.lower() == "nan":
            invalid += 1
            errors.append({
                "row": int(index) + 2,
                "reason": "Company name is required."
            })
            continue

        def clean(value):
            if pd.isna(value):
                return None
            value = str(value).strip()
            return value if value else None

        email = clean(row.get("email"))
        if email:
            email = email.lower()

            try:
                validate_email(email, check_deliverability=False)
            except EmailNotValidError:
                invalid += 1
                errors.append({
                    "row": int(index) + 2,
                    "reason": "Invalid email format."
                })
                continue

            if email in seen_emails:
                skipped += 1
                continue

            seen_emails.add(email)

            existing = db.query(Buyer).filter(
                Buyer.email == email
            ).first()

            if existing:
                skipped += 1
                continue

        buyer = Buyer(
            company_name=company_name,
            contact_name=clean(row.get("contact_name")),
            email=email,
            phone=clean(row.get("phone")),
            website=clean(row.get("website")),
            country=clean(row.get("country")) or "USA",
            state=clean(row.get("state")),
            city=clean(row.get("city")),
            source=clean(row.get("source")) or "CSV Import",
            buyer_type=clean(row.get("buyer_type")),
            email_status="Pending",
            is_classified=False,
            notes=clean(row.get("notes"))
        )

        db.add(buyer)

        try:
            db.commit()
            imported += 1
        except IntegrityError:
            db.rollback()
            skipped += 1

    return {
        "message": "CSV import completed.",
        "total_rows": len(dataframe),
        "imported": imported,
        "skipped": skipped,
        "invalid": invalid,
        "errors": errors
    }


@router.post("/validate-all")
def validate_all_buyer_emails(db: Session = Depends(get_db)):
    buyers = db.query(Buyer).all()

    checked = 0
    valid = 0
    invalid = 0
    domain_invalid = 0
    failed = 0
    not_provided = 0

    results = []

    for buyer in buyers:
        if not buyer.email:
            buyer.email_status = "Not Provided"
            not_provided += 1

            results.append({
                "buyer_id": buyer.id,
                "company_name": buyer.company_name,
                "email": None,
                "status": "Not Provided",
                "message": "No email address provided."
            })
            continue

        result = validate_buyer_email(buyer.email)

        buyer.email_status = result["status"]
        checked += 1

        if result["status"] == "Valid":
            valid += 1
        elif result["status"] == "Invalid":
            invalid += 1
        elif result["status"] == "Domain Invalid":
            domain_invalid += 1
        else:
            failed += 1

        results.append({
            "buyer_id": buyer.id,
            "company_name": buyer.company_name,
            "email": buyer.email,
            "status": result["status"],
            "message": result["message"]
        })

    db.commit()

    return {
        "message": "Email validation completed.",
        "total_buyers": len(buyers),
        "checked": checked,
        "valid": valid,
        "invalid": invalid,
        "domain_invalid": domain_invalid,
        "check_failed": failed,
        "not_provided": not_provided,
        "results": results
    }