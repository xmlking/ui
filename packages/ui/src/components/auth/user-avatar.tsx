import { cn } from "cn";
import { UserIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui-sdk/components/ui/avatar";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";

import { isGuest, type User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useSession } from "@/registry/ui-sdk/lib/auth/queries";

type AvatarUser = Pick<User, "name" | "email"> & { image?: string | null };

const sizes = { sm: "size-6", default: "size-8", lg: "size-10" };

/** "Ada Lovelace" → "AL"; without a name, the email's first two letters. */
export function initials({ name, email }: AvatarUser) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 0) {
    return words
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

/** The user's picture, else their initials, or an icon for a guest. Without a `user`, the signed-in one. */
export function UserAvatar({
  user,
  size = "default",
  className,
}: {
  user?: AvatarUser;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const session = useSession();
  const shown = user ?? session.data?.user;

  if (!shown && session.isPending) {
    return <Skeleton className={cn("shrink-0 rounded-full", sizes[size], className)} />;
  }
  return (
    <Avatar className={className} size={size}>
      {shown?.image && <AvatarImage alt={shown.name} src={shown.image} />}
      {/* The delay keeps initials from flashing while a quick image loads. */}
      <AvatarFallback delay={shown?.image ? 600 : undefined}>
        {shown && !isGuest(shown as User) ? (
          initials(shown)
        ) : (
          <UserIcon aria-hidden="true" className="size-4" />
        )}
      </AvatarFallback>
    </Avatar>
  );
}
