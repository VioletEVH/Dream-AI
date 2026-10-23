import { useState, useRef, useEffect, useCallback } from "react";
import { GetSuccessMessage } from "../lib/index.js";
import { CODES, isRetryable } from "../shared/index.js";
export function useAsyncApi() {
    const requestRef = useRef({
        controller: null,
        timeoutId: null,
    });
    const [reqStatus, setReqStatus] = useState({
        status: "idle", // 'loading', 'success','error','timeout','manual'
        data: null,
        error: null,
        successMessage: null,
        canRetry: true,
    });
    const statusMap = {
        timeout: "请求已超时",
        replace: "上一次请求已取消",
        manual: "请求已取消",
        success: "请求成功",
        TypeError: "网络连接失败，请检查网络",
        OtherError: "未知错误，请稍后重试",
    };
    // 最大重试次数
    const MAX_RETRIES = 3;

    // 为每个实例添加唯一的保存重试次数的变量
    const retryCountRef = useRef(0);

    // 为每个实例添加唯一的保存取消请求的变量
    const abortControllerRef = useRef(null);

    // 取消原因ref,判定取消请求的错误类型返回具体的message
    const abortReasonRef = useRef(null);

    // 上一次的任务。retry() 靠它重放，不用调用方再传一遍参数
    const lastTaskRef = useRef(null);

    // 请求 api

    const execute = async ({ task, timeout = 30000 }) => {
        if (typeof task !== "function") {
            throw new TypeError("execute 需要 { task } 是一个函数");
        }

        // 存下来给 retry 重放
        lastTaskRef.current = { task, timeout };

        // 先处理上一次：明确标记这次 abort 的原因是"被替换"
        if (requestRef.current.controller) {
            abortReasonRef.current = "replace";
            requestRef.current.controller.abort();
        }
        clearTimeout(requestRef.current.timeoutId);

        // 再重置本次的原因（关键：不能让上次的值漏过来）
        abortReasonRef.current = null;

        // 更新加载状态
        setReqStatus({
            status: "loading",
            data: null,
            error: null,
            successMessage: null,
            canRetry: true,
        });

        /* // 先检查上一次的请求句柄，并清空上一次请求
    requestRef.current.controller?.abort();
    clearTimeout(requestRef.current.timeoutId || null);
    if (requestRef.current.controller) abortReasonRef.current = "replace";
    console.log("已取消上次请求", requestRef.current.controller);*/

        // 标记：后续回调更改状态时的判断根据
        const controller = new AbortController();
        controller.symbol = crypto.randomUUID();

        // 创建每个请求自己的闭包变量
        // 超时回调：用定时器保存每个请求自己的闭包变量
        let timeoutId = setTimeout(() => {
            // 更新请求状态
            abortReasonRef.current = "timeout";

            // 超时取消请求
            controller.abort();

            // 清空定时器
            clearTimeout(timeoutId);
        }, timeout);

        // 标记最新变量：用ref保存最新请求的判断根据
        // 每一次的异步回调需要判断当前的controller是否是最新的controller才可以更改后续状态
        abortControllerRef.current = controller;

        // 保存更新当前请求的句柄
        // 当后续开始新请求，就会成为上一次请求的定位
        requestRef.current = {
            controller,
            timeoutId,
        };
        console.log("已创建新的请求:", controller);
        try {
            const result = await task(controller.signal);

            // 不是最新那次请求，没有改状态的资格
            if (controller !== abortControllerRef.current) return result;

            // 被取消了。原因问自己，不是问错误对象
            if (abortReasonRef.current) {
                setReqStatus({
                    status:
                        abortReasonRef.current === "timeout"
                            ? "timeout"
                            : "manual",
                    data: null,
                    error: statusMap[abortReasonRef.current],
                    successMessage: null,
                    canRetry: true,
                });
                return result;
            }

            // 走 storage 的契约
            if (result?.success === false) {
                setReqStatus({
                    status: "error",
                    data: null,
                    error: result.message,
                    successMessage: null,
                    canRetry: isRetryable(result.code),
                });
                return result;
            }

            setReqStatus({
                status: "success",
                data: result,
                error: null,
                successMessage: GetSuccessMessage(result),
                canRetry: false,
            });
            retryCountRef.current = 0;
            return result;
        } catch (err) {
            // 自身内部错误
            return {
                success: false,
                code: err.code ?? CODES.SERVER_ERROR,
                message: err.message ?? "服务器内部错误",
            };
        } finally {
            console.log(controller, "已进入finally块");
            if (controller === abortControllerRef.current) {
                console.log(controller, "finally 正在修改请求状态 !");
                requestRef.current = { controller: null, timeoutId: null };
                console.log(controller, "最新的请求已结束,请求句柄已清除");
            } else {
                console.log(controller, "已无权修改请求状态");
            }
        }
    };
    // 重试请求

    const retry = async () => {
        if (!lastTaskRef.current) return null;

        if (retryCountRef.current < MAX_RETRIES) {
            // 更新重试请求次数
            retryCountRef.current++;

            // 更新最新状态
            setReqStatus(() => ({
                status: "loading",
                error: `正在重试：${retryCountRef.current} / ${MAX_RETRIES} `,
                canRetry: true,
            }));

            // 指数退避
            const delay = Math.pow(2, retryCountRef.current) * 1000;
            await new Promise((resolve) => setTimeout(() => resolve(), delay));

            // 同execute返回请求结果
            return execute(lastTaskRef.current);
        }
        setReqStatus((prev) => ({
            ...prev,
            error: `${prev.error}, 已达到最大重试次数, 请稍后尝试`,
        }));
        retryCountRef.current = 0;
        return null;
    };

    const cancelExecute = () => {
        // 修改请求状态
        abortReasonRef.current = "manual";

        // 取消还在进行的请求
        requestRef.current.controller?.abort();

        // 清除还在进行的请求的定时回调
        clearTimeout(requestRef.current.timeoutId || null);

        // 重置重试次数
        retryCountRef.current = 0;

        // 重置请求存储句柄
        requestRef.current = { controller: null, timeoutId: null };
    };

    useEffect(() => {
        // 组件卸载/反复渲染创建时，当前实例会被清除，但是请求已经发出
        // 当即将清除当前实例时，终止发出的请求
        return () => {
            abortReasonRef.current = "manual";
            requestRef.current.controller?.abort();
            clearTimeout(requestRef.current.timeoutId || null);
            abortControllerRef.current = null;
            retryCountRef.current = 0;
            requestRef.current = { controller: null, timeoutId: null };
        };
    }, []);

    return { execute, reqStatus, cancelExecute, retry };
}
