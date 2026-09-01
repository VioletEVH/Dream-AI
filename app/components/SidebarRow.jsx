export function SidebarRow({
  id,
  icon: Icon,
  text,
  isSelected,
  onSelected,
  classCustome,
}) {
  return (
    <div
      onClick={onSelected}
      className={`
                  flex w-full justify-start items-center gap-4 px-4 py-1.5 rounded-md cursor-pointer overflow-hidden
                  transition-all duration-100 ease-linear
                   active:bg-[black]
                  ${isSelected ? "bg-[#0d52ff] hover:bg-[#0d52ff]" : "bg-transparent hover:bg-[#0d52ff]"}
                  ${classCustome}`}
    >
      {Icon && <Icon></Icon>}
      <p className="truncate text-[#F5F7FF]">{text}</p>
    </div>
  );
}
