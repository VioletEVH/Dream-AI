import { Square } from "lucide-react";
import "../asset/chat.css";
export function InputArea({
  inputValue,
  isLoading,
  onEnter,
  onInput,
  onAbort,
  onSubmit,
}) {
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
        {isLoading && (
          <div
            onClick={() => onAbort()}
            className="rounded-[10px] bg-[#242424] p-2"
          >
            <Square className="cursor-pointer hover:scale-125 hover:text-[#ff1e00df] duration-100 ease-linear transition-all"></Square>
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
