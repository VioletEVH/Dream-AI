"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { API } from "../../shared/index.js";
import { formConfig, login } from "../../lib/index.js";
import { MobileAuthLog, ConfirmDialog } from "../../components/index.js";
import { useAsyncApi } from "../../hooks/useAsyncApi.jsx";

export default function Auth() {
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

    const deferConfig = isLogin
        ? config.login.inputFiled
        : config.register.inputFiled;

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
    const handleSubmitForm = async (e) => {
        e.preventDefault();
        try {
            // 打开加载弹窗
            setIsOverLaied(true);

            // 请求路由
            /* ★ (signal) 这个参数必须声明并往下传。
               漏掉不会报错，只会让超时和取消静默失效。 */
            const { success, message } = await execute({
                task: (signal) => login({ body: form, signal }),
            });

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
        setForm({ userName: "", password: "", ensurePassword: "", email: "" });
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
        <form
            className="w-full h-full flex-center sm:px-[25%]"
            onSubmit={
                isLogin
                    ? (e) => handleSubmitForm(e, config.login.url, 30000)
                    : (e) => handleSubmitForm(e, config.register.url, 30000)
            }
        >
            <MobileAuthLog
                config={deferConfig}
                form={form}
                isLogin={isLogin}
                onChanged={handleSetFormInformation}
                onToggle={handleToggleLogPerform}
            ></MobileAuthLog>
            <ConfirmDialog
                open={isOverlaied}
                status={reqStatus.status}
                title={reqStatus.status}
                message={createOverlayMessage()}
                confirmText="commit"
                cancelText="cancel"
                canRetry={false}
                autoCloseDelay={false}
                onConfirm={handleCloseOverlay}
                onClose={handleCloseOverlay}
            ></ConfirmDialog>
        </form>
    );
}
