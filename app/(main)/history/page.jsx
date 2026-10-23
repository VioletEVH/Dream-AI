"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Inbox, SearchX, LoaderCircle, Check } from "lucide-react";
import { useChatContext } from "../../context/index.js";
import {
    getSessionsHistory,
    getSessions,
    updateSessionsRecordTime,
    deleteSessionsRecord,
    historySortConfig,
    HISTORY_PAGE_SIZE,
    HISTORY_SEARCH_DEBOUNCE,
} from "../../lib/index.js";
import {
    HistoryCard,
    Pagination,
    PrimaryTaost,
    ConfirmDialog,
} from "../../components/index.js";
import { useAsyncApi } from "../../hooks/index.js";

export default function HistoryPage() {
    const router = useRouter();

    const {
        sessionsId,
        setSessions,
        setSessionsId,
        setSessionsRecord,
        setOperationNotice,
    } = useChatContext();

    const [keywordInput, setKeywordInput] = useState("");
    const [keyword, setKeyword] = useState("");

    const [sort, setSort] = useState(historySortConfig[0].id);
    const [page, setPage] = useState(1);

    const [result, setResult] = useState({
        rows: [],
        total: 0,
        page: 1,
        limit: HISTORY_PAGE_SIZE,
        totalPages: 0,
    });

    const [loading, setLoading] = useState(true);

    const [loaded, setLoaded] = useState(false);

    const [deleteConfirm, setDeleteConfirm] = useState({
        show: false,
        id: null,
        alert: "",
        message: "",
    });

    const [refreshKey, setRefreshKey] = useState(0);

    const requestSeq = useRef(0);
    const { execute, reqStatus, cancelExecute } = useAsyncApi();

    // ========== 派生值 ==========

    const isSearching = keyword.length > 0;

    // ========== 事件函数 ==========

    const handleKeywordChange = (e) => {
        setKeywordInput(e.target.value);
    };

    // 清空搜索
    const handleClearKeyword = () => {
        setKeywordInput("");
    };

    const handleSelectSort = (id) => {
        if (id === sort) return; // 点当前项不发请求
        setSort(id);
        setPage(1);
    };

    // 翻页
    const handleChangePage = (target) => {
        setPage(target);
    };

    const handleOpenSession = async (id) => {
        const { success, data, message } = await getSessions(id);

        if (!success) {
            setOperationNotice({ visible: true, message, success });
            return;
        }

        updateSessionsRecordTime(id);

        setSessions(Array.isArray(data) ? data : []);
        setSessionsId(id);
        router.push("/chat");
    };

    const handleConfirmDelete = (e, id) => {
        e.stopPropagation();
        e.preventDefault();
        setDeleteConfirm((prev) => ({
            id: id,
            show: true,
            alert: "Alert",
            message: "删除后该对话的全部消息将无法恢复，确认删除？",
        }));
    };

    const handleCancelDelete = () => {
        setDeleteConfirm({ show: false, id: null });
    };

    const handleDelete = async () => {
        const targetId = deleteConfirm.id;

        if (!targetId) return;

        const { success, message } = await execute({
            task: (signal) =>
                deleteSessionsRecord({ sessionId: targetId, signal }),
        });

        setDeleteConfirm({
            show: false,
            id: null,
            alert: success ? <Check></Check> : <X></X>,
            message: message,
        });
        setOperationNotice({ visible: true, message, success });

        if (!success) return;

        setSessionsRecord((prev) =>
            Array.isArray(prev) ? prev.filter((p) => p.id !== targetId) : [],
        );

        if (targetId === sessionsId) {
            setSessionsId(null);
            setSessions([]);
        }

        if (result.rows.length === 1 && page > 1) {
            setPage((p) => p - 1);
        } else {
            setRefreshKey((k) => k + 1);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            setKeyword(keywordInput.trim());
            setPage(1);
        }, HISTORY_SEARCH_DEBOUNCE);

        return () => clearTimeout(timer);
    }, [keywordInput]);

    useEffect(() => {
        const fetchHistory = async () => {
            // 领一个号，并记下来
            const seq = ++requestSeq.current;

            setLoading(true);

            const { success, data, message } = await getSessionsHistory({
                page,
                limit: HISTORY_PAGE_SIZE,
                keyword,
                sort,
            });

            if (seq !== requestSeq.current) return;

            setLoading(false);
            setLoaded(true);

            if (!success) {
                setOperationNotice({ visible: true, message, success });
                return;
            }

            setResult({
                rows: Array.isArray(data?.rows) ? data.rows : [],
                total: data?.total ?? 0,
                page: data?.page ?? 1,
                limit: data?.limit ?? HISTORY_PAGE_SIZE,
                totalPages: data?.totalPages ?? 0,
            });

            if (data?.sort && data.sort !== sort) setSort(data.sort);
        };

        fetchHistory();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, keyword, refreshKey]);

    // ========== 渲染 ==========
    return (
        <div className="w-full min-h-full pt-20 pb-12 bg-bg">
            <div className="w-full flex flex-col gap-8 px-8">
                {/* ========== 标题 ========== */}
                <div className="flex items-center gap-6">
                    <div className="w-fit px-10 py-3 bg-raised rounded-xl text-xl text-center text-raised-fg">
                        历史对话
                    </div>
                    {/* 总数 */}
                    {loaded && (
                        <p className="text-sm text-fg-subtle">
                            共 {result.total} 条记录
                        </p>
                    )}
                </div>

                {/* ========== 工具栏：搜索 + 排序 ========== */}
                <div className="flex flex-wrap items-center gap-4 pl-2">
                    {/* ===== 搜索框 ===== */}
                    <div
                        className="group relative flex items-center
                                   w-72 h-10 px-3 gap-2
                                   rounded-xl bg-surface
                                   shadow-[0_0_0_2px_var(--color-surface-3)] transition-short
                                   focus-within:shadow-[0_0_0_2px_var(--color-accent)]"
                    >
                        <Search className="w-4 h-4 shrink-0 text-fg-subtle" />
                        <input
                            value={keywordInput}
                            onChange={handleKeywordChange}
                            placeholder="搜索对话标题"
                            className="flex-1 min-w-0 bg-transparent outline-none
                                       text-sm text-fg placeholder:text-fg-faint"
                        />

                        {keywordInput && (
                            <X
                                onClick={handleClearKeyword}
                                className="w-4 h-4 shrink-0 cursor-pointer text-fg-subtle
                                           transition-short hover:text-danger"
                            />
                        )}
                    </div>

                    {/* ===== 排序 ===== */}

                    <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:gap-2 items-center ">
                        {historySortConfig.map(({ id, label, icon: Icon }) => (
                            <div
                                key={id}
                                onClick={() => handleSelectSort(id)}
                                className={`flex items-center gap-2 h-10 px-4 rounded-xl whitespace-nowrap
                                            cursor-pointer select-none text-xs lg:text-sm transition-short
                                            ${
                                                sort === id
                                                    ? "bg-accent text-on-accent shadow-[0_0_0_1px_var(--color-accent-hover)]"
                                                    : "bg-surface text-fg-muted shadow-[0_0_0_2px_var(--color-surface-3)] hover:text-fg"
                                            }`}
                            >
                                <Icon className="w-4 h-4" />
                                {label}
                            </div>
                        ))}
                    </div>

                    {loading && loaded && (
                        <LoaderCircle className="w-4 h-4 animate-spin text-accent-hover" />
                    )}
                </div>

                {/* ========== 列表区域 ========== */}

                {!loaded ? (
                    /* ===== 首屏骨架 ===== */

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 items-start gap-5 pl-2">
                        {Array.from({ length: 6 }, (_, i) => (
                            <div
                                key={i}
                                className="h-40 rounded-2xl bg-surface animate-pulse"
                            />
                        ))}
                    </div>
                ) : result.rows.length === 0 ? (
                    /* ===== 空状态 ===== */

                    <div className="flex-center flex-col gap-4 w-full py-24 text-fg-faint">
                        {isSearching ? (
                            <>
                                <SearchX className="w-12 h-12" />
                                <p className="text-sm">
                                    没有标题包含「{keyword}」的对话
                                </p>
                                <p
                                    onClick={handleClearKeyword}
                                    className="text-sm text-accent-hover cursor-pointer hover:underline"
                                >
                                    清空搜索条件
                                </p>
                            </>
                        ) : (
                            <>
                                <Inbox className="w-12 h-12" />
                                <p className="text-sm">还没有任何对话记录</p>
                                <p
                                    onClick={() => router.push("/chat")}
                                    className="text-sm text-accent-hover cursor-pointer hover:underline"
                                >
                                    去开始第一个对话
                                </p>
                            </>
                        )}
                    </div>
                ) : (
                    /* ===== 卡片网格 ===== */
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 items-start gap-5 pl-2">
                            {result.rows.map((row) => (
                                <HistoryCard
                                    key={row.id}
                                    title={row.title}
                                    messageCount={row.messageCount}
                                    lastModel={row.lastModel}
                                    createdAt={row.createdAt}
                                    updatedAt={row.updatedAt}
                                    isActive={row.id === sessionsId}
                                    onOpen={() => handleOpenSession(row.id)}
                                    onDelete={(e) =>
                                        handleConfirmDelete(e, row.id)
                                    }
                                />
                            ))}
                        </div>

                        <Pagination
                            page={result.page}
                            totalPages={result.totalPages}
                            total={result.total}
                            onChange={handleChangePage}
                            className="pl-2 pt-2"
                        />
                    </>
                )}
            </div>

            {/* ========== 删除确认弹窗 ========== */}

            <ConfirmDialog
                open={deleteConfirm.show}
                status={reqStatus.status}
                title={deleteConfirm.alert}
                message={deleteConfirm.message}
                tone="danger"
                onConfirm={handleDelete}
                onClose={handleCancelDelete}
                onAbort={handleCancelDelete}
            ></ConfirmDialog>
        </div>
    );
}
