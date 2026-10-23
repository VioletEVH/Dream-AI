import {
    Plus,
    RotateCcwClock,
    Leaf,
    Box,
    SunMoon,
    WalletCards,
    BookText,
    BadgeJapaneseYen,
} from "lucide-react";
export const newTalkAndRecord = [
    {
        id: "plus",
        icon: Plus,
        label: "新会话",
        href: "/chat",
    },
    /*{
      id: "trophy",
      icon: Trophy,
      text: "对话分析",
    }*/ {
        id: "history",
        icon: RotateCcwClock,
        label: "历史对话",

        href: "/history",
    },
];

export const SIDEBAR_KIND = {
    LINK: "link",
    ACTION: "action",
    SOON: "soon",
};

export const funcConfig = [
    {
        id: "create-api",
        label: "创建API",
        icon: Leaf,
        kind: SIDEBAR_KIND.SOON,
    },
    /*{
        id: "use-document",
        label: "使用文档",
        icon: BookText,
        kind: SIDEBAR_KIND.SOON,
    },*/
    {
        id: "subscribe",
        label: "充值订阅",
        icon: BadgeJapaneseYen,
        kind: SIDEBAR_KIND.LINK,
        href: "/subscribe",
    },
    {
        id: "models-ground",
        label: "模型广场",
        icon: Box,
        kind: SIDEBAR_KIND.LINK,
        href: "/models",
    },

    {
        id: "score-consumption",
        label: "积分查询",
        icon: WalletCards,
        kind: SIDEBAR_KIND.LINK,
        href: "/score",
    },
    {
        id: "toggle-theme",
        label: "切换暗亮主题",
        icon: SunMoon,
        kind: SIDEBAR_KIND.ACTION,
    },
];
export const mobileFuncConfig = [
    {
        id: "use-document",
        label: "使用文档",
        icon: BookText,
        kind: SIDEBAR_KIND.SOON,
    },
    {
        id: "models-ground",
        label: "模型广场",
        icon: Box,
        kind: SIDEBAR_KIND.LINK,
        href: "/models",
    },

    {
        id: "score-consumption",
        label: "积分查询",
        icon: WalletCards,
        kind: SIDEBAR_KIND.LINK,
        href: "/score",
    },
];
