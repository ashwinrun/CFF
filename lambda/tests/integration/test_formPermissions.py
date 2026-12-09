import unittest
from chalice.config import Config
from chalice.local import LocalGateway
import json
from .constants import (
    AWS_REGION,
    CENTER_ID,
    FORM_ID,
    RESPONSE_ID,
    EXPECTED_RES_VALUE,
    DEV_COGNITO_IDENTITY_ID,
    DEV_COGNITO_IDENTITY_ID_SPLIT,
    COGNITO_IDENTITY_ID_NO_PERMISSIONS,
    USER_POOL_ID,
)
from app import app
import uuid
import os
import boto3
from unittest import mock
from unittest.mock import MagicMock, PropertyMock
from tests.integration.baseTestCase import BaseTestCase

"""
pipenv run python -m unittest tests.integration.test_formPermissions
"""


class FormPermissions(BaseTestCase):
    def setUp(self):
        super(FormPermissions, self).setUp()
        self.formId = self.create_form()

    @mock.patch("boto3.client")
    def test_list_permissions(self, mock_boto_client):
        cognito_idp_mock = MagicMock()
        mock_boto_client.return_value = cognito_idp_mock
        admin_get_user = PropertyMock(
            return_value={
                "UserAttributes": [
                    {"Name": "name", "value": "unknown"},
                    {"Name": "email", "value": "unknown"},
                ]
            }
        )
        cognito_idp_mock.admin_get_user = admin_get_user

        """Load form permissions."""
        response = self.lg.handle_request(
            method="GET",
            path=f"/forms/{self.formId}/permissions",
            headers={"authorization": "auth"},
            body="",
        )
        self.assertEqual(response["statusCode"], 200, response)
        body = json.loads(response["body"])
        # Do permissions have at least an id and name and email?
        for userId, user in body["res"]["userLookup"].items():
            self.assertEqual(user["id"], DEV_COGNITO_IDENTITY_ID)
            self.assertEqual(user["name"], "unknown")
            self.assertEqual(user["email"], "unknown")
            self.assertEqual(userId, user["id"])
        for perm in body["res"]["permissions"].values():
            self.assertTrue(type(perm) is dict)
        self.assertTrue(type(body["res"]["possiblePermissions"]) is list)

        mock_boto_client.assert_called_once_with("cognito-idp", region_name=AWS_REGION)
        admin_get_user.assert_called_once_with(
            UserPoolId=USER_POOL_ID, Username=DEV_COGNITO_IDENTITY_ID_SPLIT
        )

    def test_list_permissions_mine(self):
        """List *my* permissions. (not used currently in client side)."""
        response = self.lg.handle_request(
            method="GET",
            path=f"/forms/{self.formId}/permissions?mine=1",
            headers={"authorization": "auth"},
            body="",
        )
        self.assertEqual(response["statusCode"], 200, response)
        body = json.loads(response["body"])
        self.assertEqual(list(body["res"].keys()), ["permissions"])

    def test_edit_and_delete_permissions(self):
        """Edit Permissions."""
        # Add two permissions.
        body = {
            "userId": COGNITO_IDENTITY_ID_NO_PERMISSIONS,
            "permissions": {"Responses_Edit": True, "Responses_View": True},
        }
        response = self.lg.handle_request(
            method="POST",
            path=f"/forms/{self.formId}/permissions",
            headers={"authorization": "auth", "Content-Type": "application/json"},
            body=json.dumps(body),
        )
        self.assertEqual(response["statusCode"], 200, response)
        body = json.loads(response["body"])
        self.assertEqual(
            {"Responses_Edit": True, "Responses_View": True},
            body["res"]["permissions"][COGNITO_IDENTITY_ID_NO_PERMISSIONS],
        )
        # Remove permissions.
        body = {"userId": COGNITO_IDENTITY_ID_NO_PERMISSIONS, "permissions": {}}
        response = self.lg.handle_request(
            method="POST",
            path=f"/forms/{self.formId}/permissions",
            headers={"authorization": "auth", "Content-Type": "application/json"},
            body=json.dumps(body),
        )
        self.assertEqual(response["statusCode"], 200, response)
        body = json.loads(response["body"])
        self.assertTrue(len(body["res"]) > 0, "No forms returned!")
        self.assertTrue(COGNITO_IDENTITY_ID_NO_PERMISSIONS not in body["res"])

    def share_with_email(self, email, permissions):
        return self.lg.handle_request(
            method="POST",
            path=f"/forms/{self.formId}/permissions",
            headers={"authorization": "auth", "Content-Type": "application/json"},
            body=json.dumps({"email": email, "permissions": permissions}),
        )

    def request_as(self, claims, path):
        with mock.patch("chalicelib.main.get_claims", return_value=dict(claims)):
            return self.lg.handle_request(
                method="GET", path=path, headers={"authorization": "auth"}, body=""
            )

    @mock.patch("boto3.client")
    def test_edit_and_delete_permissions_with_email(self, mock_boto_client):
        """Sharing by email stores an email key and does not call Cognito."""
        key = "cm:email:first%2Elast@example%2Ecom"
        response = self.share_with_email(
            " First.Last@Example.com ", {"Responses_View": True}
        )
        self.assertEqual(response["statusCode"], 200, response)
        body = json.loads(response["body"])
        self.assertEqual({"Responses_View": True}, body["res"]["permissions"][key])
        self.assertEqual(
            {"name": "", "email": "first.last@example.com", "id": key},
            body["res"]["userLookup"][key],
        )
        mock_boto_client.assert_not_called()

        # Remove permissions.
        response = self.share_with_email("first.last@example.com", {})
        self.assertEqual(response["statusCode"], 200, response)
        body = json.loads(response["body"])
        self.assertNotIn(key, body["res"]["permissions"])

    def test_share_with_invalid_email(self):
        response = self.share_with_email("not an email", {"Responses_View": True})
        self.assertEqual(response["statusCode"], 400, response)

    def test_email_permissions_apply_to_verified_email_only(self):
        response = self.share_with_email(
            "first.last@example.com", {"Forms_PermissionsView": True}
        )
        self.assertEqual(response["statusCode"], 200, response)
        path = f"/forms/{self.formId}/permissions"
        claims = {
            "sub": "some-other-user",
            "email": "First.Last@example.com",
            "email_verified": True,
        }

        response = self.request_as(claims, path)
        self.assertEqual(response["statusCode"], 200, response)
        response = self.request_as(claims, "/forms")
        self.assertEqual(response["statusCode"], 200, response)
        forms = json.loads(response["body"])["res"]
        self.assertEqual([self.formId], [form["_id"]["$oid"] for form in forms])

        for denied in (
            {**claims, "email_verified": False},
            {**claims, "email": "someone.else@example.com"},
            {"sub": "some-other-user"},
        ):
            response = self.request_as(denied, path)
            self.assertEqual(response["statusCode"], 401, response)
            response = self.request_as(denied, "/forms")
            self.assertEqual([], json.loads(response["body"])["res"])

    def tearDown(self):
        super(FormPermissions, self).tearDown()

    def test_form_render_hides_other_emails(self):
        key = "cm:email:first%2Elast@example%2Ecom"
        self.share_with_email("first.last@example.com", {"Responses_Edit": True})
        path = f"/forms/{self.formId}"
        claims = {"sub": "some-other-user", "email_verified": True}
        response = self.request_as(dict(claims, email="other@example.com"), path)
        self.assertEqual(response["statusCode"], 200, response)
        self.assertNotIn(key, json.loads(response["body"])["res"]["cff_permissions"])
        response = self.request_as(dict(claims, email="first.last@example.com"), path)
        self.assertEqual(
            {"Responses_Edit": True},
            json.loads(response["body"])["res"]["cff_permissions"][key],
        )
