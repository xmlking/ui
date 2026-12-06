import { defineSuite } from "../../../scripts/suite";

/**
 * The sumo suite: primitives shadcn's ui-sdk styles don't ship, built on the UI SDK and
 * styled with the installing project's theme and ui components. Each installs to
 * components/sumo/, so it never collides with the project's shadcn components/ui.
 */
export default defineSuite({
  items: {
    "file-upload": {
      title: "File Upload",
      description: "A drop zone and file list on the UI SDK file input.",
    },
    rating: {
      title: "Rating",
      description: "Star rating on the UI SDK rating, with exact partial stars.",
    },
    "segmented-control": {
      title: "Segmented Control",
      description: "Mutually exclusive segments with a sliding indicator, on the UI SDK.",
    },
    toaster: {
      title: "Toaster",
      description:
        "Stacked, swipeable toasts on the UI SDK toast, with an icon per type. Render it once and call toast().",
    },
  },
});
