"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { ChartLine, ChartPie, Receipt } from "lucide-react";

import { useChatContext } from "../../context/index.js";
import { useThemeColors, pickChartColor } from "../../hooks/useThemeColors.jsx";
import {
    DataTable,
    EmptyState,
    PageHeader,
    Pagination,
    StatCard,
} from "../../components/index.js";
import {
    getScoreData,
    getScoreHistory,
    buildScoreStats,
    buildTodayPanel,
    subscribeLabel,
    scoreLogColumns,
    TREND_RANGES,
    DEFAULT_TREND_DAYS,
} from "../../lib/index.js";

const LOG_PAGE_SIZE = 8;

export default function ScorePage() {
    const { setOperationNotice } = useChatContext();

    // ===== 真正的状态 =====
    const [overview, setOverview] = useState(null); // 概览 + 趋势原始数据
    const [overviewLoading, setOverviewLoading] = useState(true);
    const [days, setDays] = useState(DEFAULT_TREND_DAYS);

    const [log, setLog] = useState(null); // 分页流水
    const [logLoading, setLogLoading] = useState(true);
    const [page, setPage] = useState(1);

    const overviewSeq = useRef(0);
    const logSeq = useRef(0);

    const themeColors = useThemeColors();

    const stats = useMemo(
        () => buildScoreStats(overview?.scoreLog),
        [overview],
    );

    const panel = useMemo(() => {
        const score = overview?.score;
        return buildTodayPanel({
            balance: score?.balance ?? 0,
            subscribe: subscribeLabel(score?.subscribe),
            todayConsume: stats.todayConsume,
            todayTalkCount: stats.todayTalkCount,
            favoriteModel: stats.favoriteModel,
            deviceCount: 1,

            expiredAt: score?.subscribeExpired
                ? new Date(score.subscribeExpired).toLocaleDateString("zh-CN")
                : "无",
        });
    }, [overview, stats]);

    const columns = useMemo(() => scoreLogColumns(), []);

    // ===== 取数：概览 + 趋势 =====
    const fetchOverview = useCallback(
        async (targetDays) => {
            const seq = ++overviewSeq.current;
            setOverviewLoading(true);

            const { success, message, data } = await getScoreData(targetDays);

            if (seq !== overviewSeq.current) return;

            if (!success) {
                setOverviewLoading(false);
                setOperationNotice({
                    visible: true,
                    message,
                    success,
                });
                return;
            }

            setOverview(data);
            setOverviewLoading(false);
        },
        [setOperationNotice],
    );

    // ===== 取数：分页流水 =====
    const fetchLog = useCallback(async (targetPage) => {
        const seq = ++logSeq.current;
        setLogLoading(true);

        const { success, data } = await getScoreHistory(
            targetPage,
            LOG_PAGE_SIZE,
        );

        if (seq !== logSeq.current) return;

        if (success) setLog(data);
        setLogLoading(false);
    }, []);

    useEffect(() => {
        fetchOverview(days);
    }, [days, fetchOverview]);

    useEffect(() => {
        fetchLog(page);
    }, [page, fetchLog]);

    const totalPages = log?.totalPages ?? 0;
    const rows = log?.result ?? [];

    const firstLoad = overview === null && overviewLoading;

    return (
        <div className="w-full h-full overflow-y-auto scrollbar-hide bg-bg text-fg">
            <div className="w-full max-w-7xl mx-auto px-8 pt-20 pb-10 flex flex-col gap-10">
                {/* ==================== 今日面板 ==================== */}
                <section className="flex flex-col gap-5">
                    <PageHeader
                        title="今日面板速览"
                        subtitle={
                            firstLoad
                                ? "正在读取账户数据"
                                : `共 ${stats.pie.length} 个模型产生过消耗`
                        }
                    />

                    <div
                        className="grid gap-4"
                        style={{
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(180px, 1fr))",
                        }}
                    >
                        {firstLoad
                            ? Array.from({ length: 7 }, (_, i) => (
                                  <div
                                      key={`panel-skeleton-${i}`}
                                      className="h-[88px] rounded-2xl bg-surface card-ring animate-pulse"
                                  />
                              ))
                            : panel.map((item) => (
                                  <StatCard
                                      key={item.key}
                                      label={item.label}
                                      value={item.value}
                                      tone={item.tone}
                                  />
                              ))}
                    </div>
                </section>

                {/* ==================== 趋势图表 ==================== */}
                <section className="flex flex-col gap-5">
                    <PageHeader
                        title="模型使用趋势"
                        action={
                            <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-2">
                                {TREND_RANGES.map((range) => (
                                    <button
                                        key={range.days}
                                        type="button"
                                        onClick={() => setDays(range.days)}
                                        aria-pressed={days === range.days}
                                        className={`px-3 py-1.5 text-xs rounded-lg cursor-pointer transition-short
                                            ${
                                                days === range.days
                                                    ? "bg-accent text-on-accent"
                                                    : "text-fg-muted hover:text-fg hover:bg-surface-3"
                                            }`}
                                    >
                                        {range.label}
                                    </button>
                                ))}
                            </div>
                        }
                    />

                    <div
                        className={`grid gap-6 transition-default
                            ${overviewLoading && !firstLoad ? "opacity-50 pointer-events-none" : ""}`}
                        style={{
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(380px, 1fr))",
                        }}
                    >
                        {/* ---------- 折线图 ---------- */}
                        <ChartCard icon={ChartLine} title="每日积分消耗">
                            {firstLoad ? (
                                <ChartSkeleton />
                            ) : stats.chart.length === 0 ? (
                                <EmptyState
                                    icon={ChartLine}
                                    title="这段时间还没有消耗记录"
                                    description="换一个时间范围，或者先去聊两句"
                                />
                            ) : (
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={stats.chart}>
                                        <CartesianGrid
                                            stroke={themeColors.grid}
                                            strokeDasharray="3 3"
                                            vertical={false}
                                        />
                                        <XAxis
                                            dataKey="date"
                                            stroke={themeColors.axis}
                                            tick={{ fontSize: 12 }}
                                        />
                                        <YAxis
                                            stroke={themeColors.axis}
                                            tick={{ fontSize: 12 }}
                                            width={40}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor:
                                                    themeColors.tooltipBg,
                                                border: `1px solid ${themeColors.tooltipBorder}`,
                                                borderRadius: "10px",
                                            }}
                                            labelStyle={{
                                                color: themeColors.text,
                                            }}
                                            formatter={(value, name) => [
                                                `${value} 积分`,
                                                name,
                                            ]}
                                        />
                                        <Legend
                                            wrapperStyle={{ fontSize: 12 }}
                                        />
                                        {stats.models.map((model, index) => (
                                            <Line
                                                key={model}
                                                type="monotone"
                                                dataKey={model}
                                                stroke={pickChartColor(
                                                    themeColors.chart,
                                                    index,
                                                )}
                                                strokeWidth={2}
                                                dot={false}
                                                activeDot={{ r: 4 }}
                                            />
                                        ))}
                                    </LineChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        {/* ---------- 饼图 ---------- */}
                        <ChartCard icon={ChartPie} title="模型消耗占比">
                            {firstLoad ? (
                                <ChartSkeleton />
                            ) : stats.pie.length === 0 ? (
                                <EmptyState
                                    icon={ChartPie}
                                    title="暂无占比可算"
                                    description="有消耗记录之后这里会显示各模型的分布"
                                />
                            ) : (
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={stats.pie}
                                            dataKey="consume"
                                            nameKey="model"
                                            cx="50%"
                                            cy="50%"
                                            outerRadius="70%"
                                            innerRadius="45%"
                                            paddingAngle={2}
                                            labelLine={false}
                                        >
                                            {stats.pie.map((item, index) => (
                                                <Cell
                                                    key={item.model}
                                                    fill={pickChartColor(
                                                        themeColors.chart,
                                                        index,
                                                    )}
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor:
                                                    themeColors.tooltipBg,
                                                border: `1px solid ${themeColors.tooltipBorder}`,
                                                borderRadius: "10px",
                                            }}
                                            labelStyle={{
                                                color: themeColors.text,
                                            }}
                                            formatter={(value) => [
                                                `${value} 积分`,
                                                "消耗",
                                            ]}
                                        />
                                        <Legend
                                            wrapperStyle={{ fontSize: 12 }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>
                    </div>
                </section>

                {/* ==================== 流水表 ==================== */}
                <section className="flex flex-col gap-5 pb-6">
                    <PageHeader
                        title="积分数据详情"
                        subtitle={
                            log ? `共 ${log.total} 条流水` : "正在读取流水"
                        }
                    />

                    <DataTable
                        columns={columns}
                        rows={rows}
                        rowKey={(row) => row.id}
                        loading={logLoading}
                        skeletonRows={LOG_PAGE_SIZE}
                        empty={
                            <EmptyState
                                icon={Receipt}
                                title="还没有积分流水"
                                description="发起一次对话之后，这里会记录每次扣费的明细"
                            />
                        }
                    />

                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        total={log?.total ?? 0}
                        onChange={setPage}
                    />
                </section>
            </div>
        </div>
    );
}

// 图表外壳

function ChartCard({ icon: Icon, title, children }) {
    return (
        <div className="flex flex-col gap-4 p-5 rounded-2xl bg-surface card-ring">
            <div className="flex items-center gap-2 text-sm text-fg-muted">
                {Icon && <Icon className="w-4 h-4" />}
                <span>{title}</span>
            </div>
            <div className="h-[300px] flex-center">{children}</div>
        </div>
    );
}

// 图表骨架屏
function ChartSkeleton() {
    const bars = [40, 65, 35, 80, 55, 70, 45];
    return (
        <div className="w-full h-full flex items-end justify-between gap-3 px-2 pb-6">
            {bars.map((h, i) => (
                <div
                    key={i}
                    className="flex-1 rounded-t bg-surface-3 animate-pulse"
                    style={{ height: `${h}%` }}
                />
            ))}
        </div>
    );
}
