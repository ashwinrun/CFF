from chalicelib.models import Form, Response, serialize_model
from pymodm.errors import DoesNotExist
from bson.objectid import ObjectId
from chalice import NotFoundError
from chalicelib.util.renameKey import renameKey, replaceKey
from pydash.objects import get
from chalicelib.util.patch import patch_predicate
from chalicelib.util.emailPermissions import (
    email_permission_key,
    is_email_permission_key,
)


def form_render(formId):
    """Render single form."""
    from ..main import app

    form = None
    try:
        form = Form.objects.only(
            "name", "schema", "uiSchema", "formOptions", "cff_permissions"
        ).get({"_id": ObjectId(formId)})
        # Convert __$ref back to $ref.
        if form.schema:
            form.schema = renameKey(form.schema, "__$ref", "$ref")
        if (
            form.formOptions
            and form.formOptions.dataOptions
            and "views" in form.formOptions.dataOptions
        ):
            form.formOptions.dataOptions["views"] = replaceKey(
                replaceKey(form.formOptions.dataOptions["views"], "||", "."), "|", "$"
            )
    except DoesNotExist:
        raise NotFoundError(f"Form ID not found: {formId}")
    # This route is public, so don't expose other people's email addresses.
    email = app.get_current_user_email()
    own_key = email_permission_key(email) if email else None
    form.cff_permissions = {
        k: v
        for k, v in (form.cff_permissions or {}).items()
        if k == own_key or not is_email_permission_key(k)
    }
    return {"res": serialize_model(form)}


def form_render_response(formId):
    from ..main import app

    form = Form.objects.only("formOptions").get({"_id": ObjectId(formId)})
    if (
        get(form, "formOptions.loginRequired", False) == True
        and app.get_current_user_id() != "cm:cognitoUserPool:anonymousUser"
    ):
        try:
            response = Response.objects.get(
                {"form": ObjectId(formId), "user": app.get_current_user_id()}
            )
            return {"res": serialize_model(response)}
        except DoesNotExist:
            predicateFormId = get(form, "formOptions.predicate.formId")
            if not predicateFormId:
                return {"res": None, "error": "No predicate formId."}
            try:
                predicateForm = Form.objects.only("formOptions").get(
                    {"_id": ObjectId(predicateFormId)}
                )
                if get(predicateForm, "formOptions.successor.formId") != formId:
                    return {
                        "res": None,
                        "error": "Successor formId doesn't match current formId.",
                    }
                response = Response.objects.get(
                    {
                        "form": ObjectId(predicateFormId),
                        "paid": True,
                        "user": app.get_current_user_id(),
                    }
                )
                value = patch_predicate(
                    response.value, get(form, "formOptions.predicate.patches", [])
                )
                return {
                    "res": {"value": value, "form": predicateFormId},
                    "predicate": True,
                }
            except DoesNotExist:
                return {"res": None}
    return {"res": None}
