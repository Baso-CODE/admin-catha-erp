"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "cn";
import { Input } from "@/components/ui/input";

type PasswordInputProps = Omit<React.ComponentProps<"input">, "type"> & {
  passwordLabel?: string;
};

function PasswordInput({
  className,
  disabled,
  id,
  passwordLabel = "password",
  ...props
}: PasswordInputProps) {
  const generatedId = React.useId();
  const [visible, setVisible] = React.useState(false);
  const inputId = id ?? generatedId;
  const revealed = visible && !disabled;
  const toggleLabel = `${revealed ? "Sembunyikan" : "Tampilkan"} ${passwordLabel}`;

  return (
    <div className="relative w-full min-w-0">
      <Input
        {...props}
        id={inputId}
        type={revealed ? "text" : "password"}
        disabled={disabled}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cn("pr-11", className)}
      />
      <button
        type="button"
        aria-label={toggleLabel}
        aria-controls={inputId}
        title={toggleLabel}
        disabled={disabled}
        className="absolute inset-y-px right-px flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setVisible((current) => !current)}
      >
        {revealed ? (
          <EyeOff className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export { PasswordInput };
