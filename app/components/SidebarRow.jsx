export function SidebarRow({
    icon: Icon,
    text,
    isSelected,
    isDisabled = false,
    onSelected,
    classCustome = "",
}) {
    return (
        <div
            onClick={isDisabled ? undefined : onSelected}
            aria-disabled={isDisabled || undefined}
            className={`flex w-full justify-start items-center gap-4 px-4 py-1.5
                rounded-md overflow-hidden transition-short
                ${
                    isDisabled
                        ? "opacity-40 cursor-not-allowed"
                        : `cursor-pointer active:bg-raised ${
                              isSelected
                                  ? "bg-accent"
                                  : "bg-transparent hover:bg-accent"
                          }`
                }
                ${classCustome}`}
        >
            {Icon && <Icon className="shrink-0" />}

            <p
                className={`truncate ${isSelected ? "text-on-accent" : "text-fg"}`}
            >
                {text}
            </p>
        </div>
    );
}
