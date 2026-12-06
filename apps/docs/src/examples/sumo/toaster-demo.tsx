import { Button } from "@xmlking/ui/components/ui/button";
import { Toaster, toast } from "@xmlking/ui/components/sumo/toaster";

export default function ToasterDemo() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button
        onClick={() =>
          toast("Session revoked", {
            description: "Firefox on Linux was signed out.",
            action: { label: "Undo", onAction: () => toast.success("Session restored") },
          })
        }
        variant="outline"
      >
        Default
      </Button>
      <Button onClick={() => toast.success("Password changed")} variant="outline">
        Success
      </Button>
      <Button onClick={() => toast.error("That email and password don't match.")} variant="outline">
        Error
      </Button>
      <Button
        onClick={() =>
          toast.promise(() => new Promise((resolve) => setTimeout(resolve, 1500)), {
            loading: "Sending reset link…",
            success: "Check your inbox",
            error: "Couldn't send the link",
          })
        }
        variant="outline"
      >
        Promise
      </Button>
      <Toaster />
    </div>
  );
}
