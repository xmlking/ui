import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export default function SliderFieldDemo() {
  const form = useAppForm({ defaultValues: { volume: 60, budget: [200, 800] } });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="volume">
          {(field) => <field.SliderField formatValue={(v) => `${String(v)}%`} label="Volume" />}
        </form.AppField>
        <form.AppField name="budget">
          {(field) => (
            <field.SliderField
              description="Drag either end."
              formatValue={(v) => (Array.isArray(v) ? v.map((n) => usd.format(n)).join(" – ") : v)}
              label="Budget"
              max={1000}
              step={50}
            />
          )}
        </form.AppField>
        <form.SubmitButton>Apply</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
