
from email_validator import (
    validate_email,
    EmailSyntaxError,
    EmailUndeliverableError,
)


def validate_buyer_email(email: str) -> dict:
    """
    Checks email syntax and domain mail DNS records.

    A successful result does not guarantee that the
    recipient's individual mailbox exists.
    """

    if not email or not email.strip():
        return {
            "status": "Not Provided",
            "message": "No email address provided."
        }

    try:
        result = validate_email(
            email.strip(),
            check_deliverability=True
        )

        return {
            "status": "Valid",
            "message": "Email syntax and domain mail DNS checks passed.",
            "normalized_email": result.normalized
        }

    except EmailSyntaxError as error:
        return {
            "status": "Invalid",
            "message": str(error)
        }

    except EmailUndeliverableError as error:
        return {
            "status": "Domain Invalid",
            "message": str(error)
        }

    except Exception as error:
        return {
            "status": "Check Failed",
            "message": str(error)
        }
