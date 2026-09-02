"use client";
import { Square, ChevronsUpDown } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import "../asset/chat.css";
import { useChatContext } from "../context/index.js";
import { saveMemoryConfig } from "../lib/index.js";

export function InputArea({
  inputValue,
  isLoading,
  onEnter,
  onInput,
  onAbort,
  onSubmit,
}) {
  const [isModelsShowed, setIsModelsShowed] = useState(false);
  const { model, setModel, modelsList, setModelsList, memoryConfig } =
    useChatContext();
  const handleOpenModelsList = () => {
    if (isModelsShowed) {
      setIsModelsShowed(false);
      return;
    }
    setIsModelsShowed(true);
  };
  const handleCloseModelsList = () => {
    setIsModelsShowed(false);
  };

  // 点击模型事件
  const handleClickModel = (id) => {
    // 存储当前模型整体数据
    setModel(modelsList.find((m) => m.id === id));

    handleCloseModelsList();

    // 持久化存储当前模型的id
    saveMemoryConfig({
      ...memoryConfig.current,
      lastModelId: id,
    });
  };

  return (
    <div className="relative w-full h-full">
      <textarea
        onKeyDown={(e) => onEnter(e)}
        className="w-full h-full px-5 py-3 
                   rounded-2xl shadow-[0_0_2px_white] resize-none border-none
                   bg-[#141414] duration-100 transition-all ease-linear
                   focus:outline-none focus:shadow-[0_0_0_1.5px_#F5F7FF] focus:border-none
                    "
        name="input"
        value={inputValue}
        placeholder="请输入你的需求吧"
        onChange={(e) => onInput(e.target.value)}
      ></textarea>
      {/* 功能按钮区域 */}
      <div
        className="absolute bottom-[10%] right-[3%] 
                        flex justify-center items-center gap-8"
      >
        {/* 终止回复按钮 */}
        {isLoading ? (
          <div
            onClick={() => onAbort()}
            className="rounded-[10px] bg-[#242424] p-2"
          >
            <Square className="cursor-pointer hover:scale-125 hover:text-[#ff1e00df] duration-100 ease-linear transition-all"></Square>
          </div>
        ) : (
          <div
            tabIndex={0}
            onBlur={() => handleCloseModelsList()}
            className="relative flex-center"
          >
            {/* 当前模型 */}
            <div
              onClick={() => handleOpenModelsList()}
              className="flex px-4 pl-6 py-2  gap-2 rounded-xl bg-[#black] overflow-hidden cursor-pointer
                          group transition-short hover:bg-[#242424] hover:text-[#ff3329]"
            >
              <p className="group-hover:scale-110 text-center transition-short">
                {model?.label}
              </p>
              <ChevronsUpDown className="group-hover:scale-110 transition-short scale-70"></ChevronsUpDown>
            </div>
            {/* 模型列表 */}

            <div
              className={`absolute bottom-[130%] right-0
                            rounded-xl bg-[#141414] shadow-[0_0_0_1px_#343434] overflow-hidden
                            transition-short origin-bottom
                            ${isModelsShowed ? "opacity-100 scale-y-100" : "opacity-0 scale-y-0"}
                 `}
            >
              {modelsList?.map((m) => (
                <div
                  key={m.id}
                  onClick={() => handleClickModel(m.id)}
                  className="px-8 py-2 transition-short hover:bg-[#f02e24] cursor-pointer"
                >
                  <p className="w-40 text-center">{m.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 输入提交按钮 */}
        <button
          className={`
                      w-auto h-auto py-1.5 px-4
                      rounded-md bg-[#3171f2] cursor-pointer
                      transition-all duration-150 ease-linear
                      disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-[#79a6ff] 
                      ${
                        inputValue?.trim() !== "" &&
                        "hover:bg-[#79a6ff] hover:text-[black] active:bg-[#3171f2] active:text-[white] active:scale-90"
                      }
                      `}
          disabled={isLoading || inputValue?.trim() === ""}
          onClick={() => onSubmit()}
        >
          <span>{isLoading ? "Loading" : "Enter"}</span>
        </button>
      </div>
    </div>
  );
}
