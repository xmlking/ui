import { buttonVariants, Button } from "@xmlking/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@xmlking/ui/components/ui/card";
import { Spinner } from "@xmlking/ui/components/ui/spinner";
import { BotIcon, ExternalLinkIcon } from "lucide-react";
import * as React from "react";

import { registerPretendAgent } from "#features/agent/pretend-agent";

type State =
  | { step: "idle" }
  | { step: "registering" }
  | { step: "registered"; userCode: string; link: string }
  | { step: "failed"; message: string };

/** A pretend AI agent: it registers with Agent Auth and hands over its approval link. */
export function AgentDemo() {
  const [state, setState] = React.useState<State>({ step: "idle" });
  const register = async () => {
    setState({ step: "registering" });
    try {
      setState({ step: "registered", ...(await registerPretendAgent()) });
    } catch (error) {
      setState({ step: "failed", message: error instanceof Error ? error.message : String(error) });
    }
  };
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BotIcon aria-hidden="true" className="size-5 text-muted-foreground" />
          Research assistant
        </CardTitle>
        <CardDescription>
          A pretend AI agent. It registers with this app and asks to read your profile and list your
          organizations; you allow it at the link it gives you.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 text-center">
        {state.step === "idle" && <Button onClick={register}>Connect the agent</Button>}
        {state.step === "registering" && <Spinner className="size-6" />}
        {state.step === "registered" && (
          <>
            <p className="text-sm text-muted-foreground">It shows this code:</p>
            <code className="font-mono text-3xl font-semibold tracking-widest">
              {state.userCode}
            </code>
            <a
              className={buttonVariants({ variant: "outline" })}
              href={state.link}
              rel="noreferrer"
              target="_blank"
            >
              <ExternalLinkIcon aria-hidden="true" data-icon="inline-start" />
              Open its approval link
            </a>
            <p className="text-sm text-muted-foreground">
              Once you allow it, it's on Settings, Security, where you can revoke what it may do.
            </p>
            <Button onClick={() => setState({ step: "idle" })} variant="ghost">
              Start over
            </Button>
          </>
        )}
        {state.step === "failed" && (
          <>
            <p role="alert">{state.message}</p>
            <Button onClick={register} variant="outline">
              Try again
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
