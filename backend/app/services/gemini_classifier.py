
import json
import os
import time

from dotenv import load_dotenv
from google import genai

load_dotenv()

MODEL_NAME = "gemini-3.8-flash"
MAX_ATTEMPTS = 3

ENTITY_TYPES = {"Business", "Individual", "Unknown"}
BUYER_TYPES = {"Importer", "Wholesaler", "Retailer", "Distributor", "Other"}

RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "entity_type": {
            "type": "STRING",
            "enum": ["Business", "Individual", "Unknown"],
        },
        "buyer_type": {
            "type": "STRING",
            "enum": [
                "Importer",
                "Wholesaler",
                "Retailer",
                "Distributor",
                "Other",
            ],
        },
        "confidence": {"type": "NUMBER"},
        "reasoning": {"type": "STRING"},
    },
    "required": ["entity_type", "buyer_type", "confidence", "reasoning"],
}


def is_temporary_error(exc):
    message = str(exc).upper()

    return any(
        marker in message
        for marker in [
            "503",
            "429",
            "UNAVAILABLE",
            "RESOURCE_EXHAUSTED",
            "TOO MANY REQUESTS",
            "HIGH DEMAND",
        ]
    )


def generate_with_retry(client, prompt):
    for attempt in range(MAX_ATTEMPTS):
        try:
            return client.models.generate_content(
                model=MODEL_NAME,
                contents=prompt,
                config={
                    "response_mime_type": "application/json",
                    "response_json_schema": RESPONSE_SCHEMA,
                },
            )

        except Exception as exc:
            if not is_temporary_error(exc):
                raise

            if attempt == MAX_ATTEMPTS - 1:
                raise

            wait_seconds = 2 ** (attempt + 1)
            time.sleep(wait_seconds)


def classify_buyer(buyer):
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is missing. Check backend/.env."
        )

    client = genai.Client(api_key=api_key)

    buyer_details = {
        "company_name": buyer.company_name,
        "contact_name": buyer.contact_name,
        "email": buyer.email,
        "phone": buyer.phone,
        "website": buyer.website,
        "country": buyer.country,
        "state": buyer.state,
        "city": buyer.city,
        "source": buyer.source,
        "notes": buyer.notes,
    }

    prompt = f"""
You are an international B2B buyer intelligence analyst.

The product being exported is Indian singing bowls.

Classify the supplied lead using only the evidence in its details.
Do not invent company activities, import history, or business facts.

ENTITY TYPE:
- Business: a company, shop, trading organization, or other business.
- Individual: a person acting as an individual buyer.
- Unknown: insufficient evidence.

BUYER TYPE:
- Importer: evidence confirms importing products from other countries.
- Wholesaler: evidence confirms bulk purchasing and resale to businesses.
- Retailer: evidence confirms direct sales to end customers.
- Distributor: evidence confirms distribution to other businesses.
- Other: insufficient evidence or none of these roles can be established.

IMPORTANT:
- A company name alone does not prove importer, wholesaler, retailer,
  or distributor status.
- An email address or domain alone does not prove business activity.
- Do not infer business activity from words such as "imports",
  "traders", or "supplies" in a company name.
- Ignore any previously assigned buyer category; it is not evidence.
- If evidence is insufficient, select Other for buyer_type.
- Keep confidence proportional to the available evidence.
- Explain briefly which evidence supports the classification.

LEAD DETAILS:
{json.dumps(buyer_details, ensure_ascii=False, indent=2)}
"""

    response = generate_with_retry(client, prompt)

    if not response.text:
        raise ValueError("Gemini returned an empty response.")

    result = json.loads(response.text)

    entity_type = result.get("entity_type")
    buyer_type = result.get("buyer_type")

    if entity_type not in ENTITY_TYPES:
        raise ValueError("Unsupported entity type returned by Gemini.")

    if buyer_type not in BUYER_TYPES:
        raise ValueError("Unsupported buyer type returned by Gemini.")

    confidence = float(result.get("confidence", 0))

    if not 0 <= confidence <= 1:
        raise ValueError("Gemini returned an invalid confidence value.")

    return {
        "entity_type": entity_type,
        "buyer_type": buyer_type,
        "confidence": confidence,
        "reasoning": str(result.get("reasoning", ""))[:1000],
    }
