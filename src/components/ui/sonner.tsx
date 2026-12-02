"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"
import { useTheme } from "@/shared/lib/theme"

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      offset={{ top: "calc(var(--safe-top) + 16px)", right: 16 }}
      mobileOffset={{ top: "calc(var(--safe-top) + 8px)", left: 16, right: 16 }}
      toastOptions={{
        classNames: {
          toast: "cn-toast",
          actionButton: "!min-h-10 !px-3 sm:!min-h-0",
          cancelButton: "!min-h-10 !px-3 sm:!min-h-0",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
