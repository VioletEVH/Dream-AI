export function PageHeader({ title, subtitle, action, className = "" }) {
    return (
        <div className={`flex items-center gap-6 ${className}`}>
            <div
                className="w-fit px-10 py-3 rounded-xl
                           bg-raised text-raised-fg text-xl text-center
                           whitespace-nowrap"
            >
                {title}
            </div>

            {subtitle && <p className="text-sm text-fg-subtle">{subtitle}</p>}

            {action && <div className="ml-auto">{action}</div>}
        </div>
    );
}
