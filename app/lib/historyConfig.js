import { Clock, CalendarPlus, MessagesSquare, ArrowDownAZ } from "lucide-react";

export const historySortConfig = [
    { id: "recent", label: "最近使用", icon: Clock },
    { id: "created", label: "创建时间", icon: CalendarPlus },
    { id: "messages", label: "消息最多", icon: MessagesSquare },
    { id: "title", label: "标题排序", icon: ArrowDownAZ },
];

export const HISTORY_PAGE_SIZE = 12;

export const HISTORY_SEARCH_DEBOUNCE = 300;
