
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from sqlalchemy.sql import func

from app.database import Base


class Buyer(Base):
    __tablename__ = "buyers"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(255), nullable=False, index=True)
    contact_name = Column(String(255), nullable=True)
    email = Column(String(255), unique=True, index=True, nullable=True)
    phone = Column(String(50), nullable=True)
    website = Column(String(500), nullable=True)

    country = Column(String(100), default="USA")
    state = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    source = Column(String(100), nullable=True)

    entity_type = Column(String(50), nullable=True)
    buyer_type = Column(String(100), nullable=True)

    email_status = Column(String(50), default="Pending")
    is_classified = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
