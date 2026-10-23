// app/layout.tsx
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { themeInitScript } from "./lib/themeInitScript.js";

import { ServiceWorkerRegister } from "./components/ServiceWorkerRegister.jsx";

export const metadata: Metadata = {
    title: "Dream AI",
    description: "AI 对话与 Agent 平台",

    // 装成 app 之后，很多地方显示的是 applicationName 而不是 title
    applicationName: "Dream AI",

    // 关掉移动端浏览器的"自动识别"。

    formatDetection: {
        telephone: false,
        date: false,
        address: false,
        email: false,
    },

    // iOS 专用开关

    appleWebApp: {
        capable: true,
        title: "Dream AI",
        statusBarStyle: "black-translucent",
    },
};
// 手机上布局正不正常
// Next 要求视口相关的配置单独导出成 viewport
// 最终会变成 <meta name="viewport"> 和 <meta name="theme-color">
export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    // 允许双指缩放
    maximumScale: 5,
    viewportFit: "cover",

    // 防止软键盘顶掉输入框
    interactiveWidget: "resizes-content",

    // standalone 模式下系统状态栏的底色。
    themeColor: "#101010",
};

export default function RootLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    return (
        <html
            lang="zh-CN"
            className="h-full antialiased"
            // 必须一个防闪白设置
            suppressHydrationWarning
        >
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
            </head>
            <body className="h-full overflow-hidden flex flex-col bg-bg text-fg">
                <ServiceWorkerRegister />
                {children}
            </body>
        </html>
    );
}
