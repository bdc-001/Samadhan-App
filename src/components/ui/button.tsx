import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-transparent text-[14px] leading-5 font-semibold whitespace-nowrap transition-[background,border-color,color] duration-[var(--duration-fast)] outline-none select-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] disabled:border-[var(--line)] disabled:bg-[var(--surface-muted)] disabled:text-[var(--disabled-text)]",
        primary:
          "bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-hover)] active:bg-[var(--primary-active)] disabled:border-[var(--line)] disabled:bg-[var(--surface-muted)] disabled:text-[var(--disabled-text)]",
        secondary:
          "border-[var(--line-control)] bg-[var(--surface)] text-[var(--secondary)] hover:bg-[var(--secondary-soft)] active:bg-[var(--secondary-soft)] disabled:border-[var(--line)] disabled:bg-[var(--surface-muted)] disabled:text-[var(--disabled-text)]",
        outline:
          "border-[var(--line-control)] bg-[var(--surface)] text-[var(--secondary)] hover:bg-[var(--secondary-soft)] disabled:border-[var(--line)] disabled:bg-[var(--surface-muted)] disabled:text-[var(--disabled-text)]",
        tertiary:
          "bg-transparent text-[var(--primary)] hover:bg-[var(--primary-soft)] active:bg-[var(--primary-soft)] disabled:bg-transparent disabled:text-[var(--disabled-text)]",
        ghost:
          "bg-transparent text-[var(--primary)] hover:bg-[var(--primary-soft)] disabled:text-[var(--disabled-text)]",
        destructive:
          "bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)] active:bg-[var(--danger-hover)] disabled:bg-[var(--surface-muted)] disabled:text-[var(--disabled-text)]",
        danger:
          "bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)] disabled:bg-[var(--surface-muted)] disabled:text-[var(--disabled-text)]",
        link: "bg-transparent text-[var(--primary)] underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-[var(--control-md)] px-4",
        md: "min-h-[var(--control-md)] px-4",
        sm: "min-h-[var(--control-sm)] px-3 text-[13px]",
        lg: "min-h-[var(--control-lg)] px-5 text-[16px]",
        xs: "min-h-[var(--control-sm)] px-3 text-[13px]",
        icon: "size-10 min-h-10 min-w-10 px-0",
        "icon-sm": "size-10 min-h-10 min-w-10 px-0",
        "icon-xs": "size-8 min-h-8 min-w-8 px-0",
        "icon-lg": "size-12 min-h-12 min-w-12 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
