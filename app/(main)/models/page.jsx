"use client";
import { useState } from "react";
import { PROVIDERS } from "../../lib/index.js";
import {
    ModelBrand,
    ModelRow,
    ModelRowHeader,
} from "../../components/index.js";

export default function ModelsPage() {
    // ===== 当前选中的厂商 =====
    const [providerId, setProviderId] = useState(PROVIDERS[0].id);

    const current = PROVIDERS.find((p) => p.id === providerId) ?? PROVIDERS[0];

    const models = current?.models ?? [];

    return (
        <div className="w-full h-full overflow-y-auto scrollbar-hide bg-bg text-fg">
            <div
                className="w-full max-w-4xl mx-auto px-6 sm:px-8 pt-20 pb-16
                            flex flex-col gap-6"
            >
                {/* ---------------- 页头 ---------------- */}
                <div className="flex flex-col gap-1.5">
                    <h1 className="text-2xl">模型广场</h1>

                    <p className="text-sm text-fg-subtle">
                        输入与输出的数字是每 1000 token 消耗的积分。
                    </p>
                </div>

                {/* ---------------- 厂商切换 ---------------- */}
                <ModelBrand
                    providers={PROVIDERS}
                    value={providerId}
                    onChange={setProviderId}
                />

                {/* ---------------- 模型列表 ---------------- */}
                <div className="flex flex-col">
                    <ModelRowHeader />

                    {models.map((m) => (
                        <ModelRow key={m.id} model={m} />
                    ))}

                    {/* 空态 */}
                    {models.length === 0 && (
                        <p className="py-10 text-center text-sm text-fg-subtle">
                            这个厂商暂时没有开放的模型。
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
