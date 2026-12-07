import { createFileRoute } from "@tanstack/react-router";

import { DeviceSignIn } from "#features/device/device-sign-in";

export const Route = createFileRoute("/device-sign-in")({
  component: DeviceSignInPage,
});

function DeviceSignInPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-4 py-10">
      <DeviceSignIn />
      <p className="max-w-md text-center text-sm text-muted-foreground">
        The code is approved at <code className="font-mono text-xs">/auth/device</code>, signed in
        as anyone. Approve it from a private window to sign the TV in as a second account.
      </p>
    </main>
  );
}
