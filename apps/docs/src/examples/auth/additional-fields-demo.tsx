import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const additionalFields = [
  { name: "company", label: "Company", required: true },
  { name: "seats", label: "Team size", type: "number" as const, min: 1, max: 500 },
  {
    name: "plan",
    label: "Plan",
    type: "select" as const,
    options: [
      { label: "Free", value: "free" },
      { label: "Pro", value: "pro" },
    ],
  },
  { name: "birthday", label: "Birthday", type: "date" as const },
  { name: "terms", label: "I accept the terms", type: "boolean" as const, required: true },
];

/** Sign up with the server's additional fields and the password strength meter. */
export default function AdditionalFieldsDemo() {
  return (
    <AuthDemo
      additionalFields={additionalFields}
      emailAndPassword={{ strengthMeter: true }}
      path="/auth/sign-up"
    />
  );
}
