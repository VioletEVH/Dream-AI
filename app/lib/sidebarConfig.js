import {
  Plus,
  RotateCcwClock,
  Leaf,
  Box,
  SunMoon,
  WalletCards,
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
  },
];

export const funcConfig = [
  {
    id: "create-api",
    label: "创建API",
    icon: Leaf,
  },
  {
    id: "models-ground",
    label: "模型广场",
    icon: Box,
    href: "/models",
  },
  {
    id: "toggle-theme",
    label: "切换明亮主题",
    icon: SunMoon,
  },
  {
    id: "score-consumption",
    label: "积分消耗",
    icon: WalletCards,
  },
];
