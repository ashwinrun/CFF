from chalicelib.models import Form, serialize_model
from chalicelib.util.emailPermissions import email_permission_key


def form_list():
    """Get forms user has access to."""
    from ..main import app

    userId = app.get_current_user_id()
    keys = [userId]
    email = app.get_current_user_email()
    if email:
        keys.append(email_permission_key(email))

    # Get all forms for superusers
    query = (
        {}
        if app.is_superuser()
        else {"$or": [{f"cff_permissions.{key}": {"$exists": True}} for key in keys]}
    )

    forms = Form.objects.raw(query).only(
        "name", "cff_permissions", "date_modified", "date_created", "tags"
    )
    forms = serialize_model(list(forms))
    return {"res": forms}
