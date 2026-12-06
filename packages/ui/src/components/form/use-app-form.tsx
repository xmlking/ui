import { createFormHook } from "@tanstack/react-form";

import { CheckboxField } from "@/registry/ui-sdk/components/form/checkbox-field";
import { CheckboxGroupField } from "@/registry/ui-sdk/components/form/checkbox-group-field";
import { ComboboxField } from "@/registry/ui-sdk/components/form/combobox-field";
import { fieldContext, formContext } from "@/registry/ui-sdk/components/form/context";
import { DateField } from "@/registry/ui-sdk/components/form/date-field";
import { FileUploadField } from "@/registry/ui-sdk/components/form/file-upload-field";
import { FormErrors } from "@/registry/ui-sdk/components/form/form-errors";
import { FormWrapper } from "@/registry/ui-sdk/components/form/form-wrapper";
import { HiddenField } from "@/registry/ui-sdk/components/form/hidden-field";
import { MultiSelectField } from "@/registry/ui-sdk/components/form/multi-select-field";
import { NumberField } from "@/registry/ui-sdk/components/form/number-field";
import { OTPField } from "@/registry/ui-sdk/components/form/otp-field";
import { PasswordField } from "@/registry/ui-sdk/components/form/password-field";
import { RadioGroupField } from "@/registry/ui-sdk/components/form/radio-group-field";
import { RatingField } from "@/registry/ui-sdk/components/form/rating-field";
import { ResetButton } from "@/registry/ui-sdk/components/form/reset-button";
import { SegmentedControlField } from "@/registry/ui-sdk/components/form/segmented-control-field";
import { SelectField } from "@/registry/ui-sdk/components/form/select-field";
import { SliderField } from "@/registry/ui-sdk/components/form/slider-field";
import { SubmitButton } from "@/registry/ui-sdk/components/form/submit-button";
import { SwitchField } from "@/registry/ui-sdk/components/form/switch-field";
import { TagField } from "@/registry/ui-sdk/components/form/tag-field";
import { TextField } from "@/registry/ui-sdk/components/form/text-field";
import { TextareaField } from "@/registry/ui-sdk/components/form/textarea-field";
import { ToggleGroupField } from "@/registry/ui-sdk/components/form/toggle-group-field";

/** Your form hook, with every field from `xmlking/ui/form-fields` registered. */
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    CheckboxField,
    CheckboxGroupField,
    ComboboxField,
    DateField,
    FileUploadField,
    HiddenField,
    MultiSelectField,
    NumberField,
    OTPField,
    PasswordField,
    RadioGroupField,
    RatingField,
    SegmentedControlField,
    SelectField,
    SliderField,
    SwitchField,
    TagField,
    TextareaField,
    TextField,
    ToggleGroupField,
  },
  formComponents: {
    FormErrors,
    FormWrapper,
    ResetButton,
    SubmitButton,
  },
});
