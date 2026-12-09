"""
Permissions can be granted to an email address instead of a Cognito user id.
They are stored in cff_permissions under a key derived from the email, and
apply to whoever logs in with that (verified) email.
"""
from urllib.parse import unquote

EMAIL_PERMISSION_PREFIX = "cm:email:"


def normalize_email(email):
    return email.strip().lower()


def email_permission_key(email):
    # "." and "$" are not allowed in MongoDB field names.
    encoded = (
        normalize_email(email)
        .replace("%", "%25")
        .replace(".", "%2E")
        .replace("$", "%24")
    )
    return EMAIL_PERMISSION_PREFIX + encoded


def is_email_permission_key(key):
    return key.startswith(EMAIL_PERMISSION_PREFIX)


def email_from_permission_key(key):
    return unquote(key[len(EMAIL_PERMISSION_PREFIX) :])


def verified_email_from_claims(claims):
    """Return the normalized email from JWT claims, only if it is verified."""
    email = claims.get("email")
    if not email or claims.get("email_verified") not in (True, "true"):
        return None
    return normalize_email(email)
