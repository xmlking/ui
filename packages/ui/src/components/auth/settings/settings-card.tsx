import { cn } from "cn";
import type * as React from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/ui-sdk/components/ui/card";

/** A settings section: a titled card, with its action, like Save, in the footer. */
export function SettingsCard({
  title,
  description,
  action,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className={cn("w-full", className)}>
      <CardHeader>
        <CardTitle aria-level={2} className="text-lg" role="heading">
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
      {action && <CardFooter className="justify-end gap-2">{action}</CardFooter>}
    </Card>
  );
}
