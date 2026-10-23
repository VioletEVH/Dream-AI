import {
    Clock,
    WalletCards,
    CircleQuestionMark,
    Brain,
    BookUp,
    BookDown,
} from "lucide-react";
import { relativeTime } from "./relativeTime.js";

function formatLogTime(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
}

export function scoreLogColumns() {
    return [
        {
            key: "created_at",
            label: "时间",
            icon: Clock,
            width: "18%",
            align: "left",
            tone: "subtle",

            render: (row) => (
                <span title={relativeTime(row.created_at)}>
                    {formatLogTime(row.created_at)}
                </span>
            ),
        },
        {
            key: "delta",
            label: "积分收支",
            icon: WalletCards,
            width: "14%",

            tone: (row) => (Number(row.delta) < 0 ? "negative" : "positive"),

            render: (row) => {
                const delta = Number(row.delta ?? 0);
                return `${delta > 0 ? "+" : ""}${delta}`;
            },
        },
        {
            key: "reason",
            label: "原因",
            icon: CircleQuestionMark,
            width: "20%",
            tone: "muted",
            render: (row) => row.reason ?? "—",
        },
        {
            key: "model",
            label: "模型",
            icon: Brain,
            width: "22%",
            tone: "model",

            render: (row) => row.meta?.model ?? "—",
        },
        {
            key: "prompt_tokens",
            label: "输入",
            icon: BookUp,
            width: "13%",
            tone: "tokenIn",

            render: (row) => row.meta?.prompt_tokens ?? "—",
        },
        {
            key: "completion_tokens",
            label: "输出",
            icon: BookDown,
            width: "13%",
            tone: "tokenOut",
            render: (row) => row.meta?.completion_tokens ?? "—",
        },
    ];
}
