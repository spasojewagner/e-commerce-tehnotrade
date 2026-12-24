import { useState, type FormEvent } from 'react';

const MESSAGES: Partial<Record<keyof ValidityState, string>> = {
  valueMissing: 'Popuni ovo polje.',
  typeMismatch: 'Email treba da izgleda kao ime@primer.rs.',
  tooShort: 'Prekratko je.',
  patternMismatch: 'Proveri ovaj podatak.',
};

/** Spread on a phone field. The server accepts the same characters. */
export const PHONE = { pattern: '[0-9+\\-\\s\\(\\)]{6,}', title: 'Upiši broj telefona ciframa, na primer 064 123 4567.' };

function check(input: HTMLInputElement): string {
  const problem = (Object.keys(MESSAGES) as (keyof ValidityState)[]).find((key) => input.validity[key]);
  return problem ? input.title && problem !== 'valueMissing' ? input.title : MESSAGES[problem]! : '';
}

/** The browser's own rules (required, type, pattern), with messages in Serbian next to the field. */
export function useForm(send: (values: Record<string, string>) => Promise<unknown>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const inputs = [...form.querySelectorAll('input')].filter((input) => input.name);
    const found = Object.fromEntries(inputs.flatMap((input) => (check(input) ? [[input.name, check(input)]] : [])));
    setErrors(found);
    setFailed('');
    const first = inputs.find((input) => found[input.name]);
    if (first) return first.focus();
    setSending(true);
    try {
      await send(Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value).trim()])));
    } catch (error) {
      setFailed((error as Error).message);
    } finally {
      setSending(false);
    }
  };

  /** Spread on a Field: its message, checked again when the field is left. */
  const field = (name: string) => {
    const recheck = (event: FormEvent<HTMLInputElement>) => {
      const message = check(event.currentTarget);
      setErrors((before) => ({ ...before, [name]: message }));
    };
    return {
      name,
      error: errors[name],
      // The message goes away while typing. If it waited for the click on the button, the button would move from under it.
      onInput: errors[name] ? recheck : undefined,
      onBlur: (event: FormEvent<HTMLInputElement>) => {
        if (event.currentTarget.value) recheck(event);
      },
    };
  };

  return { form: { onSubmit: submit, noValidate: true }, field, failed, sending };
}
