import { Square } from "lucide-react";
export function InputArea({
  inputValue,
  status,
  onEnter,
  onInput,
  onAbort,
  onSubmit,
}) {
  return (
    <div
      className={`w-full sm:w-4/5 md:w-3/4 lg:w-2/3 xl:w-1/2
                   h-12 sm:h-20 md:h-24 lg:h-28 
                   transition-all duration-150 ease-linear `}
    >
      <div className="relative w-full h-full">
        <textarea
          onKeyDown={(e) => onEnter(e)}
          className="w-full h-full
                   rounded-md shadow-[0_0_2px_white] resize-none
                   px-4 py-2
                   focus:outline-none focus:ring-white focus:ring-1
                    "
          name="input"
          value={inputValue}
          maxLength="100"
          placeholder="请输入你的需求吧"
          onChange={(e) => onInput(e.target.value)}
        ></textarea>
        {/* 功能按钮区域 */}
        <div
          className="absolute bottom-[10%] right-[3%] 
                        flex justify-center items-center gap-8"
        >
          {/* 终止回复按钮 */}
          {status === "loading" && (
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
                        "hover:bg-[#79a6ff] hover:text-[black]active:bg-[#3171f2] active:text-[white] active:scale-90"
                      }
                      `}
            disabled={status === "loading" || inputValue?.trim() === ""}
            onClick={() => onSubmit()}
          >
            <span>{status === "loading" ? "Loading" : "Enter"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
