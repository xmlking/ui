import * as React from "react";

import { Rating } from "@xmlking/ui/components/sumo/rating";

export default function RatingDemo() {
  const [score, setScore] = React.useState<number | null>(3.5);
  return (
    <div className="flex flex-col items-center gap-4">
      <Rating aria-label="Your rating" onValueChange={setScore} step={0.5} value={score} />
      <p className="text-sm text-muted-foreground tabular-nums">
        {score === null ? "Not rated yet" : `${score} of 5`}
      </p>
      <div className="flex items-center gap-6">
        <Rating aria-label="Small, read-only" defaultValue={4.3} readOnly size="sm" step={0.1} />
        <Rating
          aria-label="Large, in the primary color"
          className="[--rating-color:var(--color-primary)]"
          defaultValue={2}
          size="lg"
        />
      </div>
    </div>
  );
}
