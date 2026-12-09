import { emailPermissionKey, hasPermission } from "../common/permissions";

const emailKey = "cm:email:first%2Elast@example%2Ecom";

it("builds the same email key as the backend", () => {
  expect(emailPermissionKey(" First.Last@Example.com ")).toEqual(emailKey);
});

it("checks permissions by user id", () => {
  const perms = { user1: { Responses_Edit: true }, user2: { owner: true } };
  expect(hasPermission(perms, "Responses_Edit", { userId: "user1" })).toBe(
    true
  );
  expect(hasPermission(perms, "Forms_Edit", { userId: "user1" })).toBe(false);
  expect(hasPermission(perms, "Forms_Edit", { userId: "user2" })).toBe(true);
  expect(hasPermission(undefined, "Forms_Edit", { userId: "user2" })).toBe(
    false
  );
});

it("checks permissions by verified email", () => {
  const perms = { [emailKey]: { Responses_Edit: true } };
  const user = { email: "First.Last@example.com", email_verified: true };
  expect(hasPermission(perms, "Responses_Edit", { userId: "u", user })).toBe(
    true
  );
  expect(
    hasPermission(perms, "Responses_Edit", {
      userId: "u",
      user: { ...user, email_verified: false }
    })
  ).toBe(false);
});
