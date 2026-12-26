import { Field } from './Field';
import { TextBox } from './TextBox';

type Props = {
  label: string;
  /** For screen readers, when the label alone does not say which one it is. */
  spoken?: string;
  optional?: boolean;
  text: string;
  onChangeText: (text: string) => void;
  error?: string;
  invalid?: boolean;
};

/** A whole number with its label. */
export function NumberField({
  label,
  spoken,
  optional,
  text,
  onChangeText,
  error,
  invalid,
}: Props) {
  return (
    <Field label={label} optional={optional} error={error}>
      <TextBox
        accessibilityLabel={spoken ?? label}
        inputMode="numeric"
        value={text}
        onChangeText={onChangeText}
        invalid={invalid ?? Boolean(error)}
      />
    </Field>
  );
}
