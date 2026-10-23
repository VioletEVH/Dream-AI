"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { API } from "../shared/index.js";
import { formConfig } from "../lib/index.js";
import { InputFiled, LoadingOverlay } from "./index.js";
import { useAsyncApi } from "../hooks/useAsyncApi.jsx";

export function Auth({ isShowed, onClose }) {
    // 导入路由组件
    const router = useRouter();

    // 登录/注册切换
    const [isLogin, setIsLogin] = useState(true);

    // 表单数据
    const [form, setForm] = useState({
        userName: "",
        password: "",
    });

    // 是否接触
    const [touch, setTouch] = useState({});

    const [isOverlaied, setIsOverLaied] = useState(false);

    // 配置
    const config = {
        register: {
            url: API.REGISTER,
            inputFiled: formConfig.REGISTER_CONFIG,
        },
        login: {
            url: API.LOGIN,
            inputFiled: formConfig.LOGIN_CONFIG,
        },
    };
    // 请求状态
    const { execute, reqStatus } = useAsyncApi();

    // 切换表单
    const handleToggleLogPerform = () => {
        setIsLogin(!isLogin);
        setTouch({});
        resetForm();
    };

    // 收集数据
    const handleSetFormInformation = (e) => {
        // 解构获得点击组件的数据
        const { id, value } = e.target;

        // 填充进set
        setForm((prev) => ({
            ...prev,
            [id]: value,
        }));
        setTouch((prev) => ({
            ...prev,
            [id]: true,
        }));
    };

    // 提交表单数据
    const handleSubmitForm = async (e, url, timeout) => {
        e.preventDefault();
        try {
            // 打开加载弹窗
            setIsOverLaied(true);

            // 请求路由
            const { success } = await execute(
                url,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(form),
                },
                timeout,
            );

            // 成功弹窗及更新用户ui
            if (success) {
                resetForm();
            }
        } catch (err) {
            console.error(err);
        }
    };
    // 重置输入框
    const resetForm = () => {
        setForm({});
    };
    // 弹窗message
    const createOverlayMessage = () => {
        return reqStatus.status === "loading"
            ? "请等待"
            : reqStatus.status === "success"
              ? reqStatus.successMessage
              : reqStatus.error;
    };

    // 关闭弹窗
    const handleCloseOverlay = () => {
        if (isOverlaied) {
            setIsOverLaied(false);
        }
        if (reqStatus.status === "success") {
            onClose();
            window.location.href = "/chat";
        }
    };

    // 数据监听
    useEffect(() => {
        // 正则验证
        console.log(form);
        console.log(touch);
    }, [form, touch]);
    useEffect(() => {
        if (reqStatus.status) {
        }
    }, [reqStatus.status]);
    return (
        isShowed && (
            <form
                className="w-full h-full flex-center"
                onSubmit={
                    isLogin
                        ? (e) => handleSubmitForm(e, config.login.url, 30000)
                        : (e) => handleSubmitForm(e, config.register.url, 30000)
                }
            >
                {/* 切换容器 */}
                <div
                    className={`relative w-[80%] sm:w-1/2 lg:w-1/3 min-h-[30%] bg-bg card-ring-strong rounded-md text-fg transition-short
            `}
                >
                    {/* 关闭页面按钮 */}
                    <div
                        onClick={onClose}
                        className="group absolute top-2 right-2 px-4 py-1 rounded-sm cursor-pointer
                    transition-short hover:bg-danger hover:scale-110"
                    >
                        <X className="group-hover:text-fg scale-90"></X>
                    </div>
                    {/* 加载界面 */}

                    <div className="w-[60%] h-1/3">
                        <LoadingOverlay
                            visible={isOverlaied}
                            title={reqStatus.status}
                            message={createOverlayMessage()}
                            isSuccess={reqStatus.status === "success"}
                            isLoading={reqStatus.status === "loading"}
                            onClose={handleCloseOverlay}
                            onAbort={handleCloseOverlay}
                        ></LoadingOverlay>
                    </div>
                    <div className="w-full flex flex-col gap-8 px-4 py-6">
                        {/* 提示文字 */}
                        <div className="w-full flex-center text-xl text-fg">
                            {isLogin ? (
                                <p>Dream AI</p>
                            ) : (
                                <div className="w-fit flex-center gap-2 ">
                                    {/* 注册描述文字 */}
                                    <span className="text-danger">*</span>
                                    <span>注册账户</span>
                                    <span className="text-danger">*</span>
                                </div>
                            )}
                        </div>
                        {/* 表单输入区域 */}
                        <div className="w-full relative flex flex-col gap-6 sm:pl-6 lg:pl-8">
                            {(isLogin
                                ? config.login.inputFiled
                                : config.register.inputFiled
                            ).map((r) => (
                                <div key={r.key}>
                                    <InputFiled
                                        value={form[r.id]}
                                        id={r.id}
                                        label={r.label}
                                        type={r.type}
                                        onChanged={handleSetFormInformation}
                                    ></InputFiled>
                                </div>
                            ))}
                        </div>
                        {/* 操作区域 */}
                        <div className="w-full grid grid-cols-[40%_30%_1fr] items-center">
                            <p
                                className="w-full flex justify-start text-xs lg:text-sm lg:justify-center text-fg-subtle cursor-pointer whitespace-nowrap
                                            transition-short hover:text-fg active:scale-90"
                                onClick={
                                    isLogin ? undefined : handleToggleLogPerform
                                }
                            >
                                {isLogin ? "忘记密码" : "已有帐户,立即登录"}
                            </p>
                            <div className="w-full flex-center">
                                <button
                                    type="submit"
                                    className="w-fit px-4 py-1 sm:px-6 bg-accent text-on-accent rounded-sm cursor-pointer
                                                transition-short hover:bg-accent-hover hover:scale-120 active:scale-90"
                                >
                                    {isLogin ? "Login" : "Logup"}
                                </button>
                            </div>
                            {isLogin && (
                                <p
                                    onClick={() => handleToggleLogPerform()}
                                    className="w-full flex justify-end text-xs lg:text-sm lg:justify-center text-fg-subtle cursor-pointer transition-short hover:text-fg active:scale-90 "
                                >
                                    注册
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </form>
        )
    );
}
