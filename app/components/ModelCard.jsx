"use client";
import { Brain, ArrowUp, ArrowDown } from "lucide-react";
export function ModelCard({ label, message, upLoad, downLoad }) {
  return (
    <div
      className="flex flex-col w-72 h-42 px-4 py-4 shadow-[0_0_0_2px_#181818] rounded-3xl bg-[#141414]
            transition-short hover:translate-x-0.5 hover:-translate-y-1"
    >
      {/* 模型信息 */}
      <div className="w-full h-full flex">
        {/* 模型图标 */}
        <div className="w-1/3 h-full flex-center">
          <Brain className="w-full h-full scale-60 object-fill"></Brain>
        </div>
        {/* 模型信息 */}
        <div className="flex-1 flex flex-col justify-start items-center gap-3 pt-4">
          {/* 模型名称 */}
          <p className="text-md">{label}</p>

          {/* 计费详细 */}
          <div className="flex-center gap-4">
            <div className="flex-center">
              <ArrowUp className="scale-80 text-[#3df68a]"></ArrowUp>
              <span>{upLoad}</span>
            </div>
            <div className="flex-center ">
              <ArrowDown className="scale-80 text-[#fa4040]"></ArrowDown>
              <span>{downLoad}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 模型描述 */}
      <p className="w-full h-full flex-1 text-xs ">{message}</p>
    </div>
  );
}
