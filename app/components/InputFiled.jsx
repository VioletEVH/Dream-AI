export function InputFiled({ id, value, type, label, onChanged }) {
    return (
        <div className="flex gap-4 justify-start">
            <label
                className="primary-label min-w-12 text-xs lg:text-md whitespace-nowrap"
                htmlFor={`${id}`}
            >
                {label}
            </label>
            <input
                onChange={(e) => onChanged(e)}
                className="primary-input min-w-1/2"
                value={value}
                id={`${id}`}
                type={type}
            />
        </div>
    );
}
