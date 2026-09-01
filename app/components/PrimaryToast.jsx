"use client";
import { useState } from "react";
import { X } from "lucide-react";
export function PrimaryTaost({ visible, message, onSured, onAborted }) {
  return (
    visible && (
      <div className="absolute w-1/4 h-1/5 top-1/2 left-1/2 -translate-1/2 z-19">
        <div className="relative w-full h-full flex justify-center items-center shadow-[0_0_1px_1px_#343434] bg-[#181818] rounded-2xl">
          <p className="text-[18px] leading-8 tracking-wide">{message}</p>
          <div
            onClick={onSured}
            className="absolute bottom-1/20 right-1/20 px-4 py-1 rounded-md bg-[#0d52ff] text-[#F5F7FF] cursor-pointer
               transition-all duration-100 ease-linear hover:scale-110 hover:bg-[#51fc73] hover:text-[black] active:scale-95"
          >
            Yes
          </div>
          <div
            onClick={onAborted}
            className="absolute top-1/80 right-1/90 px-4 py-2 rounded-md cursor-pointer text-[#F5F7FF]
                          transition-all duration-100 ease-linear hover:bg-[#ea4343]  active:scale-85"
          >
            <X></X>
          </div>
        </div>
      </div>
    )
  );
}
