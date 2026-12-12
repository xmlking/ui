import { defineSuite } from "../../../scripts/suite";

/** The form suite: TanStack Form fields. Read by scripts/build-registry.ts. */
export default defineSuite({
  core: {
    name: "form",
    title: "Form",
    description:
      "TanStack Form hook for shadcn: field context, BaseField with label, description, tooltip and errors, plus FormWrapper, FormErrors, SubmitButton and ResetButton. Register the fields you install in use-app-form.tsx.",
    files: [
      "context.ts",
      "base-field.tsx",
      "form-wrapper.tsx",
      "form-errors.tsx",
      "submit-button.tsx",
      "reset-button.tsx",
      { file: "use-app-form.starter.tsx", target: "use-app-form.tsx" },
    ],
    docs: "Add fields with `shadcn add`, then register each one in components/form/use-app-form.tsx.",
    // Same rule as src/styles/globals.css: exiting popups hold their last frame instead of
    // flashing back before they're removed. shadcn puts it in @layer base, hence !important.
    css: { "[data-ending-style]": { "animation-fill-mode": "forwards !important" } },
  },
  items: {
    "checkbox-field": {
      title: "Checkbox Field",
      description: "A boolean checkbox with its label beside it, for consents and opt-ins.",
    },
    "checkbox-group-field": {
      title: "Checkbox Group Field",
      description: "Several checkboxes whose checked values make up a string[].",
    },
    "combobox-field": {
      title: "Combobox Field",
      description: "Picks one value from a list the user can search by typing.",
    },
    "date-field": {
      title: "Date Field",
      description:
        "A date picker popover in single, multiple or range mode. Values are ISO date strings.",
    },
    "file-upload-field": {
      title: "File Upload Field",
      description:
        "Drop, paste or browse for files, with type and size limits and inline rejection messages. The value is File[].",
    },
    "hidden-field": {
      title: "Hidden Field",
      description: "Carries a value the user doesn't edit, such as an id.",
    },
    "multi-select-field": {
      title: "Multi Select Field",
      description:
        "Picks several values shown as removable chips, with search, a selection limit, optional creation of new values and chip collapsing.",
    },
    "number-field": {
      title: "Number Field",
      description: "A numeric input whose value is a number, or undefined when empty.",
    },
    "otp-field": {
      title: "OTP Field",
      description: "A one-time code input with grouped slots.",
    },
    "password-field": {
      title: "Password Field",
      description: "A password input with a show and hide toggle.",
    },
    "radio-group-field": {
      title: "Radio Group Field",
      description: "Picks one option from a list or from selectable cards.",
    },
    "rating-field": {
      title: "Rating Field",
      description: "A star rating, with half stars via step={0.5}.",
    },
    "segmented-control-field": {
      title: "Segmented Control Field",
      description: "Picks one option from a row of segments with a sliding indicator.",
    },
    "select-field": {
      title: "Select Field",
      description: "Picks one value from a short list in a popup.",
    },
    "slider-field": {
      title: "Slider Field",
      description: "A slider for one number, or a [start, end] range.",
    },
    "switch-field": {
      title: "Switch Field",
      description: "A boolean switch with its label and description beside it.",
    },
    "tag-field": {
      title: "Tag Field",
      description: "Free-form string[] tags with optional suggestions: type a tag and press Enter.",
    },
    "text-field": {
      title: "Text Field",
      description: "A text input for text, email, url, tel or search values.",
    },
    "textarea-field": {
      title: "Textarea Field",
      description: "Multi-line text with an optional character count.",
    },
    "toggle-group-field": {
      title: "Toggle Group Field",
      description: "Single (string) or multiple (string[]) choice from a row of toggles.",
    },
  },
  bundle: {
    name: "form-fields",
    title: "Form Fields",
    description:
      "Every form field, with use-app-form.tsx registering them all. Install this to get the whole set at once.",
    file: "use-app-form.tsx",
    target: "use-app-form.tsx",
    docs: "This replaces components/form/use-app-form.tsx with one that registers every field.",
  },
  itemDocs: ({ name, exported }) =>
    `Register it in components/form/use-app-form.tsx: import { ${exported} } from "@/components/form/${name}", then add ${exported} to fieldComponents.`,
});
