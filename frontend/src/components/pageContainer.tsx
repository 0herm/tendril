export default function PageContainer({ children, className = '', padTop = true }: {
    children: React.ReactNode
    className?: string
    padTop?: boolean
}) {
    return (
        <div
            className={`w-full px-gx ${className}`}
            style={padTop ? { paddingTop: 'calc(var(--spacing-hh) + 1.25rem)' } : undefined}
        >
            {children}
        </div>
    )
}
