"use client";
export function ModelBrand({ name, className }) {
  return (
    <div
      className={`
                px-4 py-1 rounded-3xl shadow-[0_0_0_2px_#F5F7FF] text-xl text-white text-center cursor-pointer
                transition-short active:shadow-[0_0_2px_2px_#0d52ff]
                hover:text-[#0d7eff] hover:shadow-[0_0_1px_2px_#0d52ff] hover:bg-[#181818]
                ${className}
      `}
    >
      <span>{name}</span>
    </div>
  );
}
