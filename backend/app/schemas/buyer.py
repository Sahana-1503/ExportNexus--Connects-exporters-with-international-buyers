
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr


class BuyerCreate(BaseModel):
    company_name: str
    contact_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    website: Optional[str] = None

    country: str = "USA"
    state: Optional[str] = None
    city: Optional[str] = None
    source: Optional[str] = None

    entity_type: Optional[str] = None
    buyer_type: Optional[str] = None

    email_status: str = "Pending"
    is_classified: bool = False
    notes: Optional[str] = None


class BuyerResponse(BuyerCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)
