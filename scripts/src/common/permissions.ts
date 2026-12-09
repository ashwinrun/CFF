import { isArray } from "lodash";

interface IPermissionsAuth {
  userId?: string;
  user?: { email?: string; email_verified?: boolean | string };
}

// Must match email_permission_key in lambda/chalicelib/util/emailPermissions.py
export function emailPermissionKey(email: string) {
  return (
    "cm:email:" +
    email
      .trim()
      .toLowerCase()
      .replace(/%/g, "%25")
      .replace(/\./g, "%2E")
      .replace(/\$/g, "%24")
  );
}

export function hasPermission(
  cff_permissions,
  permissionNames: string | string[],
  auth: IPermissionsAuth
) {
  const names = [
    ...(isArray(permissionNames) ? permissionNames : [permissionNames]),
    "owner"
  ];
  const { userId, user }: IPermissionsAuth = auth || {};
  const keys = [userId];
  if (
    user &&
    user.email &&
    (user.email_verified === true || user.email_verified === "true")
  ) {
    keys.push(emailPermissionKey(user.email));
  }
  return keys.some(key =>
    names.some(name => ((cff_permissions || {})[key] || {})[name] === true)
  );
}
