import { UserRoundPen, LockKeyhole, MailPen, PencilRuler } from "lucide-react";
export const formConfig = {
    // 注册配置
    REGISTER_CONFIG: [
        {
            id: "userName",
            label: "用户名",
            type: "text",
            key: "regist-userName",
            Icon: UserRoundPen,
        },
        {
            id: "password",
            value: "",
            label: "密码",
            type: "password",
            key: "regist-password",
            Icon: LockKeyhole,
        },
        {
            id: "ensurePassword",
            value: "",
            label: "确认密码",
            type: "password",
            key: "regist-ensurePassword",
            Icon: PencilRuler,
        },
        {
            id: "email",
            value: "",
            label: "邮箱",
            type: "email",
            key: "regist-email",
            Icon: MailPen,
        },
    ],

    // 登录配置
    LOGIN_CONFIG: [
        {
            id: "userName",
            label: "用户名",
            type: "text",
            key: "login-userName",
            Icon: UserRoundPen,
        },
        {
            id: "password",
            value: "",
            label: "密码",
            type: "password",
            key: "login-password",
            Icon: LockKeyhole,
        },
    ],
};
