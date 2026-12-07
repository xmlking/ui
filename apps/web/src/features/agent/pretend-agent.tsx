import { createServerFn } from "@tanstack/react-start";

// Plays an AI agent on its own laptop: a host key and an agent key, a signed host+jwt, then
// Agent Auth's /agent/register. A real agent keeps its keys; this one forgets them.
export const registerPretendAgent = createServerFn({ method: "POST" }).handler(async () => {
  const crypto = await import("node:crypto");
  const base = process.env.BETTER_AUTH_URL || "http://localhost:3000";
  const b64 = (value: unknown) =>
    Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");
  const keys = () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
    return { privateKey, jwk: publicKey.export({ format: "jwk" }) };
  };
  const host = keys();
  const agent = keys();
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "EdDSA", typ: "host+jwt" })}.${b64({
    iss: crypto.randomUUID(),
    aud: `${base}/api/auth`,
    iat: now,
    exp: now + 60,
    jti: crypto.randomUUID(),
    host_public_key: host.jwk,
    agent_public_key: agent.jwk,
    host_name: "Pretend agent",
  })}`;
  const signature = crypto.sign(null, Buffer.from(unsigned), host.privateKey).toString("base64url");
  const response = await fetch(`${base}/api/auth/agent/register`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${unsigned}.${signature}`,
      origin: base,
    },
    body: JSON.stringify({
      name: "Research assistant",
      capabilities: ["read_profile", "list_organizations"],
      reason: "To summarize your account",
      mode: "delegated",
      preferred_method: "device_authorization",
    }),
  });
  const body = (await response.json()) as {
    message?: string;
    approval?: { user_code: string; verification_uri_complete: string };
  };
  if (!response.ok || !body.approval)
    throw new Error(body.message || "The agent couldn't register.");
  return { userCode: body.approval.user_code, link: body.approval.verification_uri_complete };
});
