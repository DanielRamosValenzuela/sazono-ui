"use client";

import type { ComponentProps } from "react";
import {
  formatPhone,
  formatRut,
  maskInput,
  maxPhoneDigits,
  RUT_MAX_CHARS,
  TAX_ID_MAX_LENGTH,
  withDialCode,
} from "@/shared/lib/input-masks";
import { TextInput } from "@/shared/ui/form-controls";

type InputProps = ComponentProps<typeof TextInput>;

const typedOneChar = (event: Event) =>
  (event as InputEvent).inputType === "insertText" &&
  (event as InputEvent).data?.length === 1;

const countRutChars = (value: string) => value.replace(/[^0-9kK]/g, "").length;

export function RutInput({ onChange, ...props }: InputProps) {
  return (
    <TextInput
      maxLength={TAX_ID_MAX_LENGTH}
      autoComplete="off"
      placeholder="12.345.678-5"
      {...props}
      onChange={(event) => {
        const typed = typedOneChar(event.nativeEvent);
        maskInput(
          event.target,
          formatRut,
          (value) => typed && countRutChars(value) > RUT_MAX_CHARS
        );
        onChange?.(event);
      }}
    />
  );
}

export function TaxIdInput({
  country,
  ...props
}: InputProps & { country: string }) {
  return country === "CL" ? (
    <RutInput {...props} />
  ) : (
    <TextInput maxLength={TAX_ID_MAX_LENGTH} autoComplete="off" {...props} />
  );
}

export function PhoneInput({
  country,
  onChange,
  onBlur,
  ...props
}: InputProps & { country?: string }) {
  return (
    <TextInput
      type="tel"
      inputMode="tel"
      placeholder="+56 9 1234 5678"
      {...props}
      onChange={(event) => {
        const typed = typedOneChar(event.nativeEvent);
        maskInput(
          event.target,
          (value) => formatPhone(value, country),
          (value) =>
            typed &&
            value.replace(/\D/g, "").length > maxPhoneDigits(value, country)
        );
        onChange?.(event);
      }}
      onBlur={(event) => {
        if (country) {
          const next = withDialCode(event.target.value, country);

          if (next !== event.target.value) {
            event.target.value = next;
            onChange?.(event);
          }
        }
        onBlur?.(event);
      }}
    />
  );
}
