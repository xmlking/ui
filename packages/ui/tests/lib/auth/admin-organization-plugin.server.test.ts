import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { admin, organization } from "better-auth/plugins";
import { describe, expect, it } from "vite-plus/test";

import {
  adminOrganization,
  isSystemAdmin,
} from "@/registry/ui-sdk/lib/auth/admin-organization-plugin";

// A real better-auth, in memory, so the plugin drives the organization plugin as it does in the app.
async function setup({ adminUserIds }: { adminUserIds?: string[] } = {}) {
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
      // As apps/web does: only admins create organizations themselves.
      organization({
        allowUserToCreateOrganization: (user) => isSystemAdmin(user, { adminUserIds }),
      }),
      admin({ adminUserIds }),
      adminOrganization(),
    ],
  });
  const context = await auth.$context;
  async function signUp(email: string, role?: string) {
    const { headers, response } = await auth.api.signUpEmail({
      body: { email, password: "analytical-engine", name: email.split("@")[0] ?? email },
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
      body: { name: "Bletchley", slug: "bletchley", ownerEmail: "Grace@Example.com" },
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

  it("searches by name and pages newest first", async () => {
    const { auth, context, signUp } = await setup();
    const ada = await signUp("ada@example.com", "admin");
    await signUp("grace@example.com");
    for (const [day, name, slug] of [
      [1, "Engines", "engines"],
      [2, "Compilers", "compilers"],
      [3, "Compiler Tools", "compiler-tools"],
    ] as const) {
      const { id } = (await auth.api.createOrganizationForOwner({
        headers: ada.headers,
        body: { name, slug, ownerEmail: "grace@example.com" },
      })) as { id: string };
      // Created in the same millisecond otherwise, which leaves "newest first" undecided.
      await context.adapter.update({
        model: "organization",
        where: [{ field: "id", value: id }],
        update: { createdAt: new Date(2026, 0, day) },
      });
    }

    const found = await auth.api.listAllOrganizations({
      headers: ada.headers,
      query: { searchValue: "Compiler", limit: 1, offset: 0 },
    });
    expect(found.total).toBe(2);
    expect(found.organizations.map(({ slug }) => slug)).toEqual(["compiler-tools"]);
  });

  it("takes http(s) and uploaded-image logos, and refuses other schemes", async () => {
    const { auth, signUp } = await setup();
    const ada = await signUp("ada@example.com", "admin");
    await signUp("grace@example.com");
    const create = (slug: string, logo: string) =>
      auth.api.createOrganizationForOwner({
        headers: ada.headers,
        body: { name: slug, slug, logo, ownerEmail: "grace@example.com" },
      }) as Promise<{ id: string; logo?: string | null }>;

    expect((await create("linked", "https://example.com/logo.png")).logo).toBe(
      "https://example.com/logo.png",
    );
    const { id } = await create("uploaded", "data:image/png;base64,iVBORw0KGgo=");
    await expect(create("scripted", "javascript:alert(1)")).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(
      auth.api.updateAnyOrganization({
        headers: ada.headers,
        body: { organizationId: id, data: { logo: "javascript:alert(1)" } },
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("refuses a slug another organization already has", async () => {
    const { auth, signUp } = await setup();
    const ada = await signUp("ada@example.com", "admin");
    await signUp("grace@example.com");
    const create = (name: string, slug: string) =>
      auth.api.createOrganizationForOwner({
        headers: ada.headers,
        body: { name, slug, ownerEmail: "grace@example.com" },
      }) as Promise<{ id: string }>;
    await create("Engines", "engines");
    const { id } = await create("Compilers", "compilers");

    await expect(
      auth.api.updateAnyOrganization({
        headers: ada.headers,
        body: { organizationId: id, data: { slug: "engines" } },
      }),
    ).rejects.toMatchObject({ body: { code: "ORGANIZATION_SLUG_ALREADY_TAKEN" } });
  });

  it("leaves no session with a deleted organization active", async () => {
    const { auth, context, signUp } = await setup();
    const ada = await signUp("ada@example.com", "admin");
    const grace = await signUp("grace@example.com");
    const { id } = (await auth.api.createOrganizationForOwner({
      headers: ada.headers,
      body: { name: "Bletchley", slug: "bletchley", ownerEmail: "grace@example.com" },
    })) as { id: string };
    await auth.api.setActiveOrganization({ headers: grace.headers, body: { organizationId: id } });

    await auth.api.deleteAnyOrganization({ headers: ada.headers, body: { organizationId: id } });
    const sessions = await context.adapter.findMany<{ activeOrganizationId?: string | null }>({
      model: "session",
      where: [{ field: "userId", value: grace.id }],
    });
    expect(sessions.map((session) => session.activeOrganizationId ?? null)).toEqual([null]);
  });

  it("counts users listed in the admin plugin's adminUserIds as admins", async () => {
    // The plugin reads the admin plugin's options per request, so the id can be listed after sign-up.
    const adminUserIds: string[] = [];
    const { auth, signUp } = await setup({ adminUserIds });
    const grace = await signUp("grace@example.com");
    await expect(
      auth.api.listAllOrganizations({ headers: grace.headers, query: {} }),
    ).rejects.toMatchObject({ body: { code: "YOU_ARE_NOT_AN_ADMIN" } });

    adminUserIds.push(grace.id);
    const list = await auth.api.listAllOrganizations({ headers: grace.headers, query: {} });
    expect(list).toEqual({ organizations: [], total: 0 });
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

  it("stops users creating organizations themselves, but not an admin creating one for them", async () => {
    const { auth, signUp, membersOf } = await setup();
    const ada = await signUp("ada@example.com", "admin");
    const grace = await signUp("grace@example.com");

    await expect(
      auth.api.createOrganization({
        headers: grace.headers,
        body: { name: "Grace's", slug: "graces" },
      }),
    ).rejects.toMatchObject({ statusCode: 403 });

    // The admin's create runs as a system action, so Grace may own one without the right to create.
    const created = (await auth.api.createOrganizationForOwner({
      headers: ada.headers,
      body: { name: "Grace's", slug: "graces", ownerEmail: "grace@example.com" },
    })) as { id: string };
    expect(await membersOf(created.id)).toEqual([{ userId: grace.id, role: "owner" }]);
  });
});

describe("isSystemAdmin", () => {
  it.each([
    [{ id: "u1", role: "admin" }, {}, true],
    [{ id: "u1", role: "user, admin" }, {}, true],
    [{ id: "u1", role: "user" }, {}, false],
    [{ id: "u1", role: null }, {}, false],
    [{ id: "u1", role: "user" }, { adminUserIds: ["u1"] }, true],
    [{ id: "u1", role: "ops" }, { adminRoles: "ops,admin" }, true],
    [{ id: "u1", role: "admin" }, { adminRoles: ["ops"] }, false],
  ])("%j with %j → %s", (user, options, expected) => {
    expect(isSystemAdmin(user, options)).toBe(expected);
  });
});
