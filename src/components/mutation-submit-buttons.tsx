"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { MutationSubmit } from "./mutation-form";
import { el } from "@/lib/i18n/el";

/** Submit control for server-page forms wrapped in a client {@link MutationForm}. */
export function AppSaveButton({ className = "btn-primary", ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <MutationSubmit className={className} {...rest}>
      {el.app.save}
    </MutationSubmit>
  );
}

export function SupportPriceSubmitButton() {
  return <MutationSubmit className="btn-primary">{el.supportArea.priceAndReturn}</MutationSubmit>;
}

export function ReviseSubmitButton() {
  return <MutationSubmit className="btn-primary">{el.projects.requestOffer}</MutationSubmit>;
}

export function CloseProjectSubmitButton() {
  return <MutationSubmit className="btn-danger">{el.close.confirm}</MutationSubmit>;
}

export function MutationSubmitLabel({
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <MutationSubmit className={className} {...rest}>
      {children}
    </MutationSubmit>
  );
}