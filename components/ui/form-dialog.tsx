"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "cn";
import { DialogContent, DialogHeader, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function FormDialogContent({className,busy=false,showCloseButton=true,onInteractOutside,onEscapeKeyDown,...props}:ComponentProps<typeof DialogContent>&{busy?:boolean}) {
  return <DialogContent {...props}
    showCloseButton={showCloseButton&&!busy}
    onInteractOutside={event=>{onInteractOutside?.(event);event.preventDefault();}}
    onEscapeKeyDown={event=>{onEscapeKeyDown?.(event);if(busy)event.preventDefault();}}
    className={cn("flex max-h-[calc(100dvh-2rem)] min-h-0 min-w-0 flex-col gap-0 overflow-hidden p-0",className)}/>;
}
export function FormDialogHeader({className,...props}:ComponentProps<typeof DialogHeader>) {
  return <DialogHeader className={cn("shrink-0 border-b px-4 py-4 pr-14 text-left sm:px-6 sm:pr-14",className)} {...props}/>;
}
export function FormDialogBody({className,...props}:ComponentProps<"div">) {
  return <div data-slot="form-dialog-body" className={cn("min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6",className)} {...props}/>;
}
export function FormDialogFooter({className,...props}:ComponentProps<typeof DialogFooter>) {
  return <DialogFooter className={cn("shrink-0 border-t bg-popover px-4 py-3 sm:px-6",className)} {...props}/>;
}
export function FormLabel({children,required=false,...props}:ComponentProps<typeof Label>&{required?:boolean}) {
  return <Label {...props}>{children}{required&&<span className="text-destructive" aria-hidden="true">*</span>}</Label>;
}
export function FormFieldError({id,children}:{id:string;children:ReactNode}) {
  if(!children)return null;
  return <p id={id+"-error"} role="alert" className="break-words text-xs font-medium text-destructive">{children}</p>;
}

export function FormReferenceStatus({loading,error,onRetry}:{loading:boolean;error:boolean;onRetry:()=>void}) {
  if(loading)return <p role="status" className="rounded-lg border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">Memuat pilihan form...</p>;
  if(error)return <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-status-danger px-3 py-2 text-xs text-status-danger-foreground">
    <span>Gagal memuat pilihan form.</span><Button type="button" size="sm" variant="outline" onClick={onRetry}>Coba lagi</Button>
  </div>;
  return null;
}
