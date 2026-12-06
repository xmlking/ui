import { UserButton } from "@xmlking/ui/components/auth/user-button";
import { DropdownMenuItem } from "@xmlking/ui/components/ui/dropdown-menu";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** Both sizes, signed in as Ada: open either menu, sign out, and sign back in. */
export default function UserButtonDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada], signedInAs: ada.email }}
      home={
        <div className="flex w-full max-w-sm items-center gap-4">
          {/* size="default": avatar, name and email, for a sidebar */}
          <UserButton className="flex-1">
            <DropdownMenuItem>Billing</DropdownMenuItem>
          </UserButton>
          {/* size="icon": just the avatar, for a toolbar */}
          <UserButton size="icon" />
        </div>
      }
      path="/"
    />
  );
}
