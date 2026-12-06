import { describe, expect, it } from "vite-plus/test";

import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

describe("createFakeAuthClient", () => {
  it("signs in, out and up like better-auth, with its error codes", async () => {
    const client = createFakeAuthClient({ users: [ada] });

    expect((await client.signIn.email({ email: ada.email, password: "nope" })).error?.code).toBe(
      "INVALID_EMAIL_OR_PASSWORD",
    );
    await client.signIn.email({ email: ada.email, password: ada.password });
    expect((await client.getSession()).data?.user.email).toBe(ada.email);

    await client.signOut();
    expect((await client.getSession()).data).toBeNull();

    const taken = await client.signUp.email({ ...ada, name: "Ada" });
    expect(taken.error?.code).toBe("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL");
  });

  it("completes a password reset with the mailed token", async () => {
    const client = createFakeAuthClient({ users: [ada] });
    await client.requestPasswordReset({ email: ada.email });
    const token = client.lastToken(ada.email, "reset-password")!;

    expect(
      (await client.resetPassword({ newPassword: "new-password", token: "bad" })).error?.code,
    ).toBe("INVALID_TOKEN");
    await client.resetPassword({ newPassword: "new-password", token });

    expect(
      (await client.signIn.email({ email: ada.email, password: "new-password" })).error,
    ).toBeNull();
    // A reset link works once.
    expect((await client.resetPassword({ newPassword: "again", token })).error?.code).toBe(
      "INVALID_TOKEN",
    );
  });

  it("holds unverified users back when verification is required", async () => {
    const client = createFakeAuthClient({ requireEmailVerification: true });
    await client.signUp.email({ ...ada });
    expect((await client.getSession()).data).toBeNull();
    expect(client.lastToken(ada.email, "verification")).toBeDefined();

    const blocked = await client.signIn.email({ email: ada.email, password: ada.password });
    expect(blocked.error?.code).toBe("EMAIL_NOT_VERIFIED");

    client.verifyEmail(ada.email);
    expect(
      (await client.signIn.email({ email: ada.email, password: ada.password })).error,
    ).toBeNull();
  });

  it("revokes other devices and refuses to unlink the last account", async () => {
    const client = createFakeAuthClient({
      users: [{ ...ada, otherSessions: ["Firefox on Linux", "Safari on iPhone"] }],
      signedInAs: ada.email,
    });
    expect((await client.listSessions()).data).toHaveLength(3);
    await client.revokeOtherSessions();
    expect((await client.listSessions()).data).toHaveLength(1);

    const [credential] = (await client.listAccounts()).data!;
    const unlink = await client.unlinkAccount({ accountId: credential!.accountId });
    expect(unlink.error?.code).toBe("FAILED_TO_UNLINK_LAST_ACCOUNT");
  });

  it("answers 401 to signed-in calls when signed out", async () => {
    const client = createFakeAuthClient({ users: [ada] });
    expect((await client.listSessions()).error?.status).toBe(401);
  });
});
