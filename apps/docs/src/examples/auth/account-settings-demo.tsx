import { AuthDemo } from "@xmlking/ui/testing/auth-demo";
import * as React from "react";

const ada = {
  name: "Ada Lovelace",
  email: "ada@gmail.com",
  password: "analytical-engine",
};

const additionalFields = [
  { name: "company", label: "Company" },
  {
    name: "role",
    label: "Role",
    type: "select" as const,
    options: [
      { label: "Engineer", value: "engineer" },
      { label: "Designer", value: "designer" },
      { label: "Manager", value: "manager" },
    ],
  },
  { name: "birthday", label: "Birthday", type: "date" as const },
  { name: "newsletter", label: "Send me product news", type: "boolean" as const },
];

/**
 * The Account tab with every card: avatar, name, email, profile fields, appearance and delete
 * account. Ada's password is analytical-engine. In your app, pass your theme provider's
 * `useTheme()` as `theme`.
 */
export default function AccountSettingsDemo() {
  const [theme, setTheme] = React.useState("system");
  return (
    <AuthDemo
      additionalFields={additionalFields}
      deleteUser
      fake={{ users: [ada], signedInAs: ada.email, deleteAccountVerification: true }}
      path="/settings/account"
      theme={{ theme, setTheme }}
    />
  );
}
