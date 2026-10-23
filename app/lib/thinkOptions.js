export const THINK_OPTIONS = [
    { value: 1, label: "Low", hint: "最快，省积分" },
    { value: 2, label: "Medium", hint: "默认，速度与质量平衡" },
    { value: 3, label: "High", hint: "最慢，复杂问题更准" },
];

const DEFAULT_THINK = THINK_OPTIONS[1];

export function thinkLabel(level) {
    return (
        THINK_OPTIONS.find((o) => o.value === level)?.label ??
        DEFAULT_THINK.label
    );
}
