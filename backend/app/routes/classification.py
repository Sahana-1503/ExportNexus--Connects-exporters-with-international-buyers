
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Buyer
from app.services.gemini_classifier import classify_buyer

router = APIRouter(
    prefix="/api/classification",
    tags=["AI Classification"]
)


def classify_and_save(buyer, db):
    try:
        result = classify_buyer(buyer)

        buyer.entity_type = result["entity_type"]
        buyer.buyer_type = result["buyer_type"]
        buyer.is_classified = True

        db.commit()
        db.refresh(buyer)

        return {
            "buyer_id": buyer.id,
            "company_name": buyer.company_name,
            **result,
            "status": "Classified",
        }

    except Exception as exc:
        db.rollback()
        raise exc


@router.post("/buyers/{buyer_id}")
def classify_single_buyer(
    buyer_id: int,
    db: Session = Depends(get_db)
):
    buyer = db.query(Buyer).filter(Buyer.id == buyer_id).first()

    if not buyer:
        raise HTTPException(
            status_code=404,
            detail="Buyer not found."
        )

    try:
        return classify_and_save(buyer, db)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"AI classification failed: {str(exc)}"
        )


@router.post("/classify-all")
def classify_all_buyers(
    force: bool = Query(default=False),
    limit: int = Query(default=25, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(Buyer)

    if not force:
        query = query.filter(Buyer.is_classified.is_(False))

    buyers = query.order_by(Buyer.id.asc()).limit(limit).all()

    results = []
    errors = []

    for buyer in buyers:
        try:
            results.append(classify_and_save(buyer, db))
        except Exception as exc:
            errors.append({
                "buyer_id": buyer.id,
                "company_name": buyer.company_name,
                "error": str(exc),
            })

    return {
        "message": "AI classification process completed.",
        "total_selected": len(buyers),
        "classified": len(results),
        "failed": len(errors),
        "results": results,
        "errors": errors,
    }
