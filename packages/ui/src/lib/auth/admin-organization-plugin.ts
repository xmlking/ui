import { type AuthContext, type BetterAuthPlugin, defineErrorCodes, type User } from "better-auth";
import { APIError, createAuthEndpoint, sessionMiddleware } from "better-auth/api";
import { getOrgAdapter } from "better-auth/plugins/organization";
import * as z from "zod";

/** Error codes of `adminOrganization()`, by name, with their default messages. */
export const ADMIN_ORGANIZATION_ERROR_CODES = defineErrorCodes({
  YOU_ARE_NOT_AN_ADMIN: "Only admins can manage every organization",
  OWNER_NOT_FOUND: "No account has that email",
  ORGANIZATION_NOT_FOUND: "Organization not found",
  ORGANIZATION_SLUG_ALREADY_TAKEN: "Organization slug already taken",
  ORGANIZATION_PLUGIN_REQUIRED: "adminOrganization() needs the organization plugin",
});

type Code = keyof typeof ADMIN_ORGANIZATION_ERROR_CODES;
const error = (
  status: "FORBIDDEN" | "BAD_REQUEST" | "NOT_FOUND" | "INTERNAL_SERVER_ERROR",
  code: Code,
) => APIError.from(status, ADMIN_ORGANIZATION_ERROR_CODES[code]);

export type AdminOrganizationOptions = {
  /**
   * Who counts as an admin. By default, like the admin plugin: a role in its `adminRoles`
   * (`["admin"]`), or an id in its `adminUserIds`.
   */
  isAdmin?: (user: User & { role?: string | null }) => boolean | Promise<boolean>;
};

type AdminPluginOptions = { adminRoles?: string | string[]; adminUserIds?: string[] };

/**
 * Whether a user is an admin the way the admin plugin decides: one of their roles is in
 * `adminRoles` (default `["admin"]`), or their id is in `adminUserIds`. Use it for the organization
 * plugin's `allowUserToCreateOrganization` too, so both agree on who's an admin.
 */
export function isSystemAdmin(
  user: { id: string; role?: string | null },
  { adminRoles = ["admin"], adminUserIds }: AdminPluginOptions = {},
) {
  const roles = new Set(
    (Array.isArray(adminRoles) ? adminRoles : adminRoles.split(",")).map((role) => role.trim()),
  );
  return (
    Boolean(adminUserIds?.includes(user.id)) ||
    (user.role ?? "").split(",").some((role) => roles.has(role.trim()))
  );
}

/** A logo is an http(s) link or an uploaded image's data URL, never `javascript:` and the like. */
function isSafeLogo(logo: string) {
  if (logo.startsWith("data:image/")) return true;
  try {
    return ["https:", "http:"].includes(new URL(logo).protocol);
  } catch {
    return false;
  }
}

const logoSchema = z
  .string()
  .refine((logo) => logo === "" || isSafeLogo(logo), "Use an http(s) link or an image");

type Context = AuthContext;

function organizationPlugin(context: Context) {
  const plugin = context.getPlugin?.("organization") as
    | (BetterAuthPlugin & { options?: Parameters<typeof getOrgAdapter>[1] })
    | null
    | undefined;
  if (!plugin) throw error("INTERNAL_SERVER_ERROR", "ORGANIZATION_PLUGIN_REQUIRED");
  return plugin;
}

const slugSchema = z.string().trim().min(1).max(64);

/**
 * Lets admins manage every organization, member or not: list them all, create one for an
 * owner by email (the admin doesn't join it), rename it or change its slug and logo, and
 * delete it. Add it to `betterAuth({ plugins })` after `admin()` and `organization()`, and
 * `adminOrganizationClient()` to the client.
 */
export function adminOrganization(options: AdminOrganizationOptions = {}) {
  async function requireAdmin(context: Context, user: User & { role?: string | null }) {
    let allowed: boolean;
    if (options.isAdmin) {
      allowed = await options.isAdmin(user);
    } else {
      const admin = (context.getPlugin?.("admin") as { options?: AdminPluginOptions } | null)
        ?.options;
      allowed = isSystemAdmin(user, admin);
    }
    if (!allowed) throw error("FORBIDDEN", "YOU_ARE_NOT_AN_ADMIN");
  }

  return {
    id: "admin-organization",
    $ERROR_CODES: ADMIN_ORGANIZATION_ERROR_CODES,
    endpoints: {
      listAllOrganizations: createAuthEndpoint(
        "/admin-organization/list",
        {
          method: "GET",
          use: [sessionMiddleware],
          query: z.object({
            searchValue: z.string().optional(),
            limit: z.coerce.number().int().min(1).max(100).optional(),
            offset: z.coerce.number().int().min(0).optional(),
          }),
        },
        async (ctx) => {
          await requireAdmin(ctx.context, ctx.context.session.user);
          organizationPlugin(ctx.context);
          const { adapter } = ctx.context;
          const search = ctx.query.searchValue?.trim();
          const where = search
            ? [{ field: "name", operator: "contains" as const, value: search }]
            : undefined;
          const [organizations, total] = await Promise.all([
            adapter.findMany<{
              id: string;
              name: string;
              slug: string;
              logo?: string | null;
              createdAt: Date;
            }>({
              model: "organization",
              where,
              limit: ctx.query.limit ?? 10,
              offset: ctx.query.offset ?? 0,
              sortBy: { field: "createdAt", direction: "desc" },
            }),
            adapter.count({ model: "organization", where }),
          ]);
          const counts = await Promise.all(
            organizations.map((organization) =>
              adapter.count({
                model: "member",
                where: [{ field: "organizationId", value: organization.id }],
              }),
            ),
          );
          return ctx.json({
            organizations: organizations.map((organization, index) => ({
              ...organization,
              memberCount: counts[index] ?? 0,
            })),
            total,
          });
        },
      ),
      createOrganizationForOwner: createAuthEndpoint(
        "/admin-organization/create",
        {
          method: "POST",
          use: [sessionMiddleware],
          body: z.object({
            name: z.string().trim().min(1),
            slug: slugSchema,
            logo: logoSchema.optional(),
            ownerEmail: z.string().email(),
          }),
        },
        async (ctx) => {
          await requireAdmin(ctx.context, ctx.context.session.user);
          const plugin = organizationPlugin(ctx.context);
          const owner = await ctx.context.internalAdapter.findUserByEmail(
            ctx.body.ownerEmail.toLowerCase(),
          );
          if (!owner) throw error("BAD_REQUEST", "OWNER_NOT_FOUND");
          const create = plugin.endpoints?.createOrganization as
            | ((input: object) => Promise<Record<string, unknown> | null>)
            | undefined;
          if (!create) throw error("INTERNAL_SERVER_ERROR", "ORGANIZATION_PLUGIN_REQUIRED");
          // Without headers or a session, it's the organization plugin's own "system action":
          // the owner becomes the creator, with its hooks, limits and default team, and the
          // admin isn't added or switched to it. The admin's session must not ride along in the
          // context, or the plugin takes the admin for the creator.
          const organization = await create({
            ...ctx,
            context: { ...ctx.context, session: null },
            body: {
              name: ctx.body.name,
              slug: ctx.body.slug,
              logo: ctx.body.logo || undefined,
              userId: owner.user.id,
              keepCurrentActiveOrganization: true,
            },
            headers: undefined,
            request: undefined,
            asResponse: false,
            returnHeaders: false,
            returnStatus: false,
          });
          return ctx.json(organization);
        },
      ),
      updateAnyOrganization: createAuthEndpoint(
        "/admin-organization/update",
        {
          method: "POST",
          use: [sessionMiddleware],
          body: z.object({
            organizationId: z.string(),
            data: z.object({
              name: z.string().trim().min(1).optional(),
              slug: slugSchema.optional(),
              logo: logoSchema.nullable().optional(),
            }),
          }),
        },
        async (ctx) => {
          await requireAdmin(ctx.context, ctx.context.session.user);
          const plugin = organizationPlugin(ctx.context);
          const organizations = getOrgAdapter(ctx.context, plugin.options);
          const { organizationId, data } = ctx.body;
          if (!(await organizations.findOrganizationById(organizationId))) {
            throw error("NOT_FOUND", "ORGANIZATION_NOT_FOUND");
          }
          if (data.slug) {
            const taken = await organizations.findOrganizationBySlug(data.slug);
            if (taken && taken.id !== organizationId) {
              throw error("BAD_REQUEST", "ORGANIZATION_SLUG_ALREADY_TAKEN");
            }
          }
          const updated = await organizations.updateOrganization(organizationId, {
            ...data,
            logo: data.logo === null ? undefined : data.logo,
          });
          return ctx.json(updated);
        },
      ),
      deleteAnyOrganization: createAuthEndpoint(
        "/admin-organization/delete",
        {
          method: "POST",
          use: [sessionMiddleware],
          body: z.object({ organizationId: z.string() }),
        },
        async (ctx) => {
          const { user } = ctx.context.session;
          await requireAdmin(ctx.context, user);
          const plugin = organizationPlugin(ctx.context);
          const organizations = getOrgAdapter(ctx.context, plugin.options);
          const organization = await organizations.findOrganizationById(ctx.body.organizationId);
          if (!organization) throw error("NOT_FOUND", "ORGANIZATION_NOT_FOUND");
          // The same hooks as an owner's delete, with the admin as the user.
          const hooks = plugin.options?.organizationHooks;
          await hooks?.beforeDeleteOrganization?.({ organization, user }, ctx);
          await organizations.deleteOrganization(organization.id);
          // Nobody stays in it: sessions that had it active have none.
          await ctx.context.adapter.updateMany({
            model: "session",
            where: [{ field: "activeOrganizationId", value: organization.id }],
            update: { activeOrganizationId: null },
          });
          await hooks?.afterDeleteOrganization?.({ organization, user }, ctx);
          return ctx.json(organization);
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}
