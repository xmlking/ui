import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { admin, organization } from "better-auth/plugins";
import { describe, expect, it } from "vite-plus/test";

import { adminOrganization } from "@/registry/ui-sdk/lib/auth/admin-organization-plugin";

// A real better-auth, in memory: the browser specs' fake can't show how the plugin drives it.
async function setup() {
  const auth = betterAuth({
    baseURL: "http://localhost:3000",
    secret: "a-test-secret-that-is-long-enough-for-better-auth",
    database: memoryAdapter({
      user: [],
      session: [],
      account: [],
      verification: [],
      organization: [],
      member: [],
      invitation: [],
    }),
    emailAndPassword: { enabled: true },
    plugins: [
      admin(),
      organization({
        allowUserToCreateOrganization: (user) => (user as { role?: string }).role === "admin",
      }),
      adminOrganization(),
    ],
  });
  const context = await auth.$context;
  async function signUp(email: string, role?: string) {
    const { headers, response } = await auth.api.signUpEmail({
      body: { email, password: "analytical-engine", name: email.split("@")[0]! },
      returnHeaders: true,
    });
    if (role) await context.internalAdapter.updateUser(response.user.id, { role });
    const cookie = headers
      .getSetCookie()
      .map((one) => one.split(";")[0])
      .join("; ");
    return { id: response.user.id, headers: new Headers({ cookie }) };
  }
  const membersOf = async (organizationId: string) =>
    (
      await context.adapter.findMany<{ userId: string; role: string }>({
        model: "member",
        where: [{ field: "organizationId", value: organizationId }],
      })
    ).map(({ userId, role }) => ({ userId, role }));
  return { auth, context, signUp, membersOf };
}

describe("adminOrganization()", () => {
  it("creates an organization owned by the owner, without the admin in it", async () => {
    const { auth, signUp, membersOf } = await setup();
    const ada = await signUp("ada@example.com", "admin");
    const grace = await signUp("grace@example.com");
    const created = (await auth.api.createOrganizationForOwner({
      headers: ada.headers,
      body: { name: "Bletchley", slug: "bletchley", ownerEmail: "grace@example.com" },
    })) as { id: string; slug: string };
    expect(created.slug).toBe("bletchley");
    expect(await membersOf(created.id)).toEqual([{ userId: grace.id, role: "owner" }]);
  });

  it("lists, updates and deletes organizations the admin isn't in", async () => {
    const { auth, context, signUp, membersOf } = await setup();
    const ada = await signUp("ada@example.com", "admin");
    await signUp("grace@example.com");
    const { id } = (await auth.api.createOrganizationForOwner({
      headers: ada.headers,
      body: { name: "Bletchley", slug: "bletchley", ownerEmail: "grace@example.com" },
    })) as { id: string };

    const list = await auth.api.listAllOrganizations({ headers: ada.headers, query: {} });
    expect(list.total).toBe(1);
    expect(list.organizations[0]).toMatchObject({ slug: "bletchley", memberCount: 1 });

    await auth.api.updateAnyOrganization({
      headers: ada.headers,
      body: { organizationId: id, data: { name: "Bletchley Park", slug: "park" } },
    });
    const updated = await context.adapter.findOne<{ name: string; slug: string }>({
      model: "organization",
      where: [{ field: "id", value: id }],
    });
    expect(updated).toMatchObject({ name: "Bletchley Park", slug: "park" });

    await auth.api.deleteAnyOrganization({ headers: ada.headers, body: { organizationId: id } });
    expect(
      await context.adapter.findOne({ model: "organization", where: [{ field: "id", value: id }] }),
    ).toBeNull();
    expect(await membersOf(id)).toEqual([]);
  });

  it("refuses everyone but admins, and owners that don't exist", async () => {
    const { auth, signUp } = await setup();
    const ada = await signUp("ada@example.com", "admin");
    const grace = await signUp("grace@example.com");
    await expect(
      auth.api.listAllOrganizations({ headers: grace.headers, query: {} }),
    ).rejects.toMatchObject({ body: { code: "YOU_ARE_NOT_AN_ADMIN" } });
    await expect(
      auth.api.createOrganizationForOwner({
        headers: ada.headers,
        body: { name: "Nobody's", slug: "nobodys", ownerEmail: "nobody@example.com" },
      }),
    ).rejects.toMatchObject({ body: { code: "OWNER_NOT_FOUND" } });
  });
});
