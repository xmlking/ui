import { deviceAuthorizationPlugin } from "@xmlking/ui/components/auth/device-authorization/device-authorization";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** A TV shows the code ABCD-EFGH. Enter it, then approve or deny the TV. */
export default function DeviceAuthorizationDemo() {
  return (
    <AuthDemo
      fake={{
        users: [ada],
        signedInAs: ada.email,
        devices: [{ userCode: "ABCD-EFGH", clientId: "living-room-tv", scope: "openid profile" }],
      }}
      path="/auth/device"
      plugins={(client) => [deviceAuthorizationPlugin(client)]}
    />
  );
}
