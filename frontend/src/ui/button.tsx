import * as React from 'react'

type ButtonVariant = 'default' | 'glass'
type ButtonSize = 'default' | 'sm' | 'pill' | 'round'

const variantClasses: Record<ButtonVariant, string> = {
    default:     'bg-foreground text-primary-foreground hover:bg-foreground/90 active:bg-foreground/80',
    glass:       'bg-white/10 text-foreground backdrop-blur-lg shadow-[inset_0_0_0_1px_oklch(1_0_0/0.08)] hover:bg-white/18 active:bg-white/22',
}

const sizeClasses: Record<ButtonSize, string> = {
    default: 'h-11 px-5 text-[15px]',
    sm:      'h-9 px-3.5 text-sm gap-1.5',
    pill:    'h-11 px-4 sm:px-5 text-[15px]',
    round:   'relative size-[46px] shrink-0',
}

export const buttonClasses = (variant: ButtonVariant = 'default', size: ButtonSize = 'default', className = '') =>
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold ' +
    'transition-[color,background-color,border-color,box-shadow,scale] duration-150 pressable ' +
    'disabled:pointer-events-none disabled:opacity-55 cursor-pointer ' +
    `${variantClasses[variant]} ${sizeClasses[size]} ${className}`

interface ButtonProps extends React.ComponentProps<'button'> {
    variant?: ButtonVariant
    size?: ButtonSize
}

function Button({ className = '', variant = 'default', size = 'default', ...props }: ButtonProps) {
    return <button className={buttonClasses(variant, size, className)} {...props} />
}

export { Button }
