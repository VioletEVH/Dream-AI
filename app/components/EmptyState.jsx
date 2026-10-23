export function EmptyState({ icon: Icon, title, description, action }) {
    return (
        <div className="flex-center flex-col gap-3 w-full py-12 text-fg-faint">
            {Icon && <Icon className="w-12 h-12" />}
            {title && <p className="text-sm text-fg-muted">{title}</p>}
            {description && <p className="text-xs">{description}</p>}

            {action && (
                <button
                    type="button"
                    onClick={action.onClick}
                    className="mt-1 text-sm text-accent-hover cursor-pointer hover:underline"
                >
                    {action.label}
                </button>
            )}
        </div>
    );
}
