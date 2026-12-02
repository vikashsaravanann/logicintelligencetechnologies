import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * LIT button system. Variants: primary (default), secondary (outline), tertiary,
 * ghost, text (link), icon, destructive. States: hover, focus-visible, active,
 * disabled, loading (via `loading` prop). Dimensions never change between states.
 */
const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45D9D2] active:translate-y-px disabled:pointer-events-none disabled:opacity-50 shrink-0 data-[loading=true]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-[#121826] text-white font-bold hover:bg-[#1E293B] shadow-sm",
        primary: "bg-[#121826] text-white font-bold hover:bg-[#1E293B] shadow-sm",
        destructive: "bg-[#B42339] text-white hover:bg-[#CC2D45]",
        outline: "border border-[#CBD5E1] bg-white text-[#121826] hover:bg-[#F8FAFC]",
        secondary: "border border-[#CBD5E1] bg-white text-[#121826] hover:bg-[#F8FAFC]",
        tertiary: "border border-[#1565C0]/30 text-[#1565C0] hover:bg-[#EFF6FF]",
        ghost: "text-[#334155] hover:bg-[#F1F5F9] hover:text-[#121826]",
        link: "text-[#1565C0] underline-offset-4 hover:underline",
        text: "text-[#1565C0] underline-offset-4 hover:underline",
        pill: "border border-[#CBD5E1] bg-white text-[#121826] hover:bg-[#F8FAFC]",
        accent: "bg-[#1565C0] text-white hover:bg-[#1E40AF]",
      },
      size: {
        default: "h-11 min-h-[44px] min-w-[44px] px-5 rounded-[10px] text-sm",
        sm: "h-10 min-h-[40px] rounded-[10px] px-4 text-[13px]",
        lg: "h-[52px] rounded-[10px] px-7 text-[15px]",
        icon: "h-11 w-11 min-h-[44px] rounded-full",
        pill: "h-9 min-h-9 min-w-[4.5rem] sm:min-w-[6.75rem] px-3 sm:px-5 rounded-full text-[10px] font-bold uppercase tracking-[0.16em]",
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
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size }), className)}
        ref={ref}
        data-loading={loading || undefined}
        aria-busy={loading || undefined}
        disabled={asChild ? undefined : disabled || loading}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
            {loading && (
              <span
                aria-hidden
                className="absolute h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
            )}
          </>
        )}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
