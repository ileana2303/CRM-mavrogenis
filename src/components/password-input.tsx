"use client";

import { useState, type InputHTMLAttributes } from "react";
import { el } from "@/lib/i18n/el";
import { Icon } from "./icons";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className">;

/** Password input with an eye button that shows / hides what was typed. */
export function PasswordInput(props: Props) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className="input pr-11" />
      <button
        type="button"
        tabIndex={-1} // Tab goes field → field; the eye is for mouse / touch
        className="absolute right-0 top-0 flex h-full w-11 items-center justify-center rounded-r-xl text-[var(--muted)] hover:bg-brand-50 hover:text-brand-700"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? el.login.hidePassword : el.login.showPassword}
        aria-pressed={show}
      >
        {show ? <Icon.eyeOff size={20} /> : <Icon.eye size={20} />}
      </button>
    </div>
  );
}
