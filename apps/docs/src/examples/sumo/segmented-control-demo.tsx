import { LayoutGridIcon, ListIcon, TableIcon } from "lucide-react";
import * as React from "react";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@xmlking/ui/components/sumo/segmented-control";

export default function SegmentedControlDemo() {
  const [view, setView] = React.useState<string | null>("grid");
  return (
    <div className="flex flex-col items-center gap-4">
      <SegmentedControl aria-label="View" onValueChange={setView} value={view}>
        <SegmentedControlItem value="list">
          <ListIcon /> List
        </SegmentedControlItem>
        <SegmentedControlItem value="grid">
          <LayoutGridIcon /> Grid
        </SegmentedControlItem>
        <SegmentedControlItem value="table">
          <TableIcon /> Table
        </SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl aria-label="Billing" defaultValue="monthly" size="sm">
        <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
        <SegmentedControlItem value="yearly">Yearly</SegmentedControlItem>
      </SegmentedControl>
      <p className="text-sm text-muted-foreground">View: {view ?? "none"}</p>
    </div>
  );
}
