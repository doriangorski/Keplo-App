import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_0_12px_rgba(240,192,64,0.12)]",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-[var(--surface-bright)] bg-transparent text-[var(--on-surface)] hover:bg-[var(--surface-high)] hover:text-[var(--on-surface)]",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-[var(--surface-high)] hover:text-[var(--on-surface)] text-[var(--on-surface-variant)]",
        link: "text-primary underline-offset-4 hover:underline",
        accent: "bg-[var(--keplo-accent)] text-primary-foreground hover:bg-[var(--keplo-accent-hover)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_16px_rgba(240,192,64,0.2)] font-semibold",
        blue: "bg-[var(--keplo-btn-blue)] text-white hover:bg-[var(--keplo-btn-blue-hover)] border border-[var(--keplo-btn-blue)]",
        dark: "bg-[var(--keplo-btn-dark)] text-white hover:bg-[var(--keplo-btn-dark-hover)] border border-[var(--keplo-btn-dark)]",
        success: "bg-[var(--keplo-btn-success)] text-white hover:bg-[var(--keplo-btn-success-hover)] border border-[var(--keplo-btn-success)]",
        purple: "bg-[var(--keplo-btn-purple)] text-white hover:bg-[var(--keplo-btn-purple-hover)] border border-[var(--keplo-btn-purple)]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
