"use client";
import "../../asset/chat.css";
import { useEffect, useState } from "react";
import { PROVIDERS } from "../../lib/index.js";
import { ModelBrand, ModelCard } from "../../components/index.js";
import { Brain, ArrowUp, ArrowDown } from "lucide-react";
export default function ModelsPage() {
  // ===== 模型厂商 =====
  const [modelsOrigin, setModelsOrigin] = useState(PROVIDERS[0].id);

  // ========== 推导数据 ==========
  // ===== 模型列表 =====
  const deferModelsList = PROVIDERS.find((p) => p.id === modelsOrigin);

  // ========== 事件函数 ==========
  // ===== 选择厂商 =====
  const handleSelectOrigin = (id) => {
    setModelsOrigin(id);
  };
  return (
    <div className="w-full h-full flex flex-col gap-8 pl-[5%] pt-[10%] bg-black">
      {/* 模型来源厂商 */}
      <div className="w-full flex justify-start items-center gap-8 ">
        <h1 className="text-[#F5F7FF] text-2xl">模型来源:</h1>
        {/* 模型来源标签 */}
        <div className="flex justify-center items-center gap-6">
          {PROVIDERS.map((m) => (
            <div key={m.id} onClick={() => handleSelectOrigin(m.id)}>
              <ModelBrand
                name={m.name}
                className={`${m.id === modelsOrigin && "text-[#0d7eff]! bg-[#181818]! shadow-[0_0_1px_2px_#0d52ff]!"}`}
              ></ModelBrand>
            </div>
          ))}
        </div>
      </div>

      {/* 模型列表 */}
      <div className="flex w-full flex-1 min-h-0 min-w-0 gap-8">
        {deferModelsList?.models.map((m) => (
          <ModelCard
            key={m.id}
            message={m.message}
            label={m.label}
            upLoad="$1"
            downLoad="$5"
          ></ModelCard>
        ))}
      </div>
    </div>
  );
}
