// app/manifest.ts
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        // 身份

        id: "/dream-ai",
        name: "Dream AI", // 安装弹窗、应用列表里的全名
        short_name: "Dream AI", // 桌面图标下面的名字，超过约 12 个字符会被截断
        description: "AI 对话与 Agent 平台",
        lang: "zh-CN",

        // 启动行为
        start_url: "/chat",
        scope: "/",

        // standalone 没有地址栏、没有前进后退，只有系统状态栏
        // fullscreen  同时盖掉系统状态栏
        // minimal-ui  保留一个极简的刷新/返回条
        // browser  默认普通网页
        // orientation  横竖屏锁定
        display: "standalone",

        // 颜色

        background_color: "#141414",
        theme_color: "#101010",

        // 图标

        icons: [
            {
                // 桌面图标
                src: "/icons/icon-192.png?v=4",
                sizes: "192x192",
                type: "image/png",
                purpose: "any",
            },
            {
                // 启动闪屏图
                src: "/icons/icon-512.png?v=4",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
            },
        ],

        //长按图标弹出的快捷入口

        shortcuts: [
            { name: "新对话", short_name: "新对话", url: "/chat" },
            { name: "历史对话", short_name: "历史", url: "/history" },
            { name: "模型广场", short_name: "模型", url: "/models" },
        ],

        // 告诉浏览器别推荐应用商店里的原生版本
        prefer_related_applications: false,
    };
}
