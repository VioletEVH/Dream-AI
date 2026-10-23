export function MobileInputFiled({ id, value, type, label, Icon, onChanged }) {
    return (
        <div
            className="w-full min-w-1/2 flex justify-start items-center gap-2 pl-4 py-2 rounded-2xl
                        bg-surface
                        focus-within:ring-2 focus-within:ring-accent transition-short"
        >
            <Icon className="scale-90"></Icon>
            <input
                onChange={(e) => onChanged(e)}
                className="outline-none flex-1 pl-2"
                value={value}
                id={`${id}`}
                type={type}
                placeholder={label}
            />
        </div>
    );
}
