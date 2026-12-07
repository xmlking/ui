import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { agentAuthPlugin } from "@/registry/ui-sdk/components/auth/agent-auth/agent-auth";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

const capabilities = [
  { name: "read_notes", description: "Read your notes" },
  { name: "send_email", description: "Send email as you" },
  { name: "delete_notes", description: "Delete notes", approvalStrength: "webauthn" as const },
];

const fakeWith = (
  grants: { capability: string; status?: "active" | "pending"; reason?: string }[],
) =>
  createFakeAuthClient({
    users: [ada],
    signedInAs: ada.email,
    capabilities,
    agents: [{ name: "Research assistant", owner: ada.email, host: "Claude Desktop", grants }],
  });

const approvalPath = (fake: ReturnType<typeof createFakeAuthClient>) =>
  `/auth/agent?agent_id=${fake.agentIdOf("Research assistant")}&code=ABCD-1234`;

describe("agentAuthPlugin", () => {
  it("allows only the capabilities left checked", async () => {
    const fake = fakeWith([
      { capability: "read_notes", status: "pending", reason: "To summarize them" },
      { capability: "send_email", status: "pending" },
    ]);
    const { screen } = await renderWithAuth(null, {
      path: approvalPath(fake),
      fake,
      plugins: [agentAuthPlugin(fake)],
    });
    await expect.element(screen.getByText("Research assistant")).toBeVisible();
    await expect.element(screen.getByText("Why: To summarize them")).toBeVisible();
    await screen.getByRole("checkbox", { name: /Send email as you/ }).click();
    await screen.getByRole("button", { name: "Allow selected" }).click();
    await expect.element(screen.getByRole("heading", { name: "Access approved" })).toBeVisible();
    expect(fake.grantsOf("Research assistant")).toEqual({
      read_notes: "active",
      send_email: "denied",
    });
  });

  it("denies everything it asks", async () => {
    const fake = fakeWith([{ capability: "read_notes", status: "pending" }]);
    const { screen } = await renderWithAuth(null, {
      path: approvalPath(fake),
      fake,
      plugins: [agentAuthPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Deny" }).click();
    await expect.element(screen.getByRole("heading", { name: "Access denied" })).toBeVisible();
    expect(fake.grantsOf("Research assistant")).toEqual({ read_notes: "denied" });
  });

  it("asks for a passkey for capabilities that need one", async () => {
    const fake = fakeWith([{ capability: "delete_notes", status: "pending" }]);
    const asked: unknown[] = [];
    const { screen } = await renderWithAuth(null, {
      path: approvalPath(fake),
      fake,
      plugins: [
        agentAuthPlugin(fake, {
          authenticateWithPasskey: async (options) => {
            asked.push(options);
            return { id: "credential" };
          },
        }),
      ],
    });
    await expect.element(screen.getByText("Passkey required")).toBeVisible();
    await screen.getByRole("button", { name: "Allow selected" }).click();
    await expect.element(screen.getByRole("heading", { name: "Access approved" })).toBeVisible();
    expect(asked).toEqual([{ challenge: "fake-challenge" }]);
    expect(fake.grantsOf("Research assistant")).toEqual({ delete_notes: "active" });
  });

  it("says so when a passkey is needed but the app can't ask for one", async () => {
    const fake = fakeWith([{ capability: "delete_notes", status: "pending" }]);
    const { screen } = await renderWithAuth(null, {
      path: approvalPath(fake),
      fake,
      plugins: [agentAuthPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Allow selected" }).click();
    await expect
      .element(toasts().getByText("Allowing this needs a passkey, and this app can't ask for one."))
      .toBeVisible();
    expect(fake.grantsOf("Research assistant")).toEqual({ delete_notes: "pending" });
  });

  it("lists agents on the security tab, and revokes a capability", async () => {
    const fake = fakeWith([
      { capability: "read_notes", status: "active" },
      { capability: "send_email", status: "active" },
    ]);
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [agentAuthPlugin(fake)],
    });
    const agents = screen.getByRole("list", { name: "Agents" });
    await expect.element(agents.getByText("Research assistant")).toBeVisible();
    await expect.element(agents.getByText(/From Claude Desktop/)).toBeVisible();
    await agents
      .getByRole("button", { name: "Revoke Send email as you from Research assistant" })
      .click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Revoke" }).click();
    await expect
      .element(toasts().getByText("Revoked Send email as you from Research assistant."))
      .toBeVisible();
    expect(fake.grantsOf("Research assistant")).toEqual({
      read_notes: "active",
      send_email: "revoked",
    });
  });

  it("connects an agent nobody has claimed yet, with its code", async () => {
    const fake = createFakeAuthClient({
      users: [ada],
      signedInAs: ada.email,
      capabilities,
      agents: [
        {
          name: "Research assistant",
          userCode: "JP4Y-WQHX",
          grants: [{ capability: "read_notes", status: "pending" }],
        },
      ],
    });
    const id = fake.agentIdOf("Research assistant");
    const { screen } = await renderWithAuth(null, {
      path: `/auth/agent?agent_id=${id}&code=JP4Y-WQHX`,
      fake,
      plugins: [agentAuthPlugin(fake)],
    });
    await expect.element(screen.getByRole("heading", { name: "Connect an agent?" })).toBeVisible();
    await expect.element(screen.getByText("JP4Y-WQHX")).toBeVisible();
    await screen.getByRole("button", { name: "Allow", exact: true }).click();
    await expect.element(screen.getByRole("heading", { name: "Access approved" })).toBeVisible();
    expect(fake.grantsOf("Research assistant")).toEqual({ read_notes: "active" });
  });

  it("sends signed-out visitors to sign in, then back to the request", async () => {
    const fake = createFakeAuthClient({
      users: [ada],
      capabilities,
      agents: [
        {
          name: "Research assistant",
          owner: ada.email,
          grants: [{ capability: "read_notes", status: "pending" }],
        },
      ],
    });
    const id = fake.agentIdOf("Research assistant");
    const { screen, pathname, search } = await renderWithAuth(null, {
      path: `/auth/agent?agent_id=${id}&code=ABCD`,
      fake,
      plugins: [agentAuthPlugin(fake)],
    });
    await expect.poll(pathname).toBe("/auth/sign-in");
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password").fill(ada.password);
    await screen.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect.poll(pathname).toBe("/auth/agent");
    expect(search()).toBe(`?agent_id=${id}&code=ABCD`);
    await expect.element(screen.getByRole("button", { name: "Allow selected" })).toBeVisible();
  });
});
