import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { describe, expect, it } from "vite-plus/test";

import {
  type DateAuthField,
  fromFieldValue,
  toFieldValue,
} from "@/registry/ui-sdk/lib/auth/fields";

const birthday: DateAuthField = { name: "birthday", label: "Birthday", type: "date" };

// A real better-auth, in memory, over HTTP: what a date field sends has to come back the same day.
function setup() {
  const auth = betterAuth({
    baseURL: "http://localhost:3000",
    secret: "a-test-secret-that-is-long-enough-for-better-auth",
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    emailAndPassword: { enabled: true },
    user: { additionalFields: { birthday: { type: "date", required: false } } },
  });
  const post = (path: string, body: unknown, cookie?: string) =>
    auth.handler(
      new Request(`http://localhost:3000/api/auth${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(cookie && { cookie }) },
        // As the client sends it: JSON, so the Date goes as its ISO string.
        body: JSON.stringify(body),
      }),
    );
  return { auth, post };
}

describe("a date field against better-auth", () => {
  it("stores the picked day at sign up and on update, and reads it back", async () => {
    const { auth, post } = setup();
    const signUp = await post("/sign-up/email", {
      name: "Ada",
      email: "ada@example.com",
      password: "analytical-engine",
      birthday: fromFieldValue(birthday, "1815-12-10"),
    });
    expect(signUp.status).toBe(200);
    const cookie = signUp.headers
      .getSetCookie()
      .map((one) => one.split(";")[0])
      .join("; ");
    const read = async () => {
      const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
      return (session?.user as { birthday?: unknown } | undefined)?.birthday;
    };
    const stored = await read();
    expect(stored).toBeInstanceOf(Date);
    expect(toFieldValue(birthday, stored)).toBe("1815-12-10");

    const update = await post(
      "/update-user",
      { birthday: fromFieldValue(birthday, "2071-03-04") },
      cookie,
    );
    expect(update.status).toBe(200);
    expect(toFieldValue(birthday, await read())).toBe("2071-03-04");
  });
});
