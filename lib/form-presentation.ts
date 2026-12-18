// Presentation-only metadata. Do not add native constraints or replace schemas.
export function fieldAccessibility(id: string, error: unknown, required = false) {
  return {
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? id+"-error" : undefined,
    "aria-required": required || undefined,
  };
}
export function focusFirstInvalidField(root: Pick<HTMLElement,"querySelector"> | null) {
  const invalid = root?.querySelector<HTMLElement>('[aria-invalid="true"]:not([disabled]):not([aria-disabled="true"])');
  invalid?.focus();
}
