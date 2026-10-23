/* eslint-disable react-hooks/rules-of-hooks */
import { useState, useRef, useEffect } from "react";
import { loadSessions, loadUserConfig } from "../../lib";
export function x() {
    const willBorthTaskRef = useRef(null);

    // 对话读写控制器
    const isHydrated = useRef(false);

    // 当前对话信息
    const [task, setTask] = useState({
        id: null,
        title: "新会话",
        session: [],
        time: null,
    });

    // 全部对话信息
    const [totalTasks, setTotalTasks] = useState([]);

    // 对话记录
    const [sessionRecord, setSessionRecord] = useState([]);

    // 初始化恢复对话数据
    useEffect(() => {
        // 全部的任务对话
        const { success, sessions } = loadSessions();
        if (success) {
            // 读取
            // 如果是新对话/过期，创建新的对话信息
            const index = sessions.findIndex(
                (s) => (s.id = willBorthTaskRef.current),
            );
            setTask(
                index === -1
                    ? { id: null, title: "", time: null, session: [] }
                    : sessions[index],
            );

            // 更新全部的对话信息
            setTotalTasks(sessions);
        }
    }, []);

    // 初始化恢复用户数据
    useEffect(() => {
        // 读取用户数据
        const user = loadUserConfig();

        // 新用户/未登录
        if (
            !user ||
            (user.laestSessionId &&
                new Date().getItem() - user.laestSessionTime < user.maxAge)
        ) {
            // 导航到首页
            // ...

            // 为可能诞生的任务提前创建id
            willBorthTaskRef.current = crypto.randomUUID();

            return;
        }

        // 用户数据有效，读取最后一次对话的目标id
        willBorthTaskRef.current = user.laestSessionId;
    }, []);

    // 更新渲染侧边对话记录
    useEffect(() => {
        // 根据时间降序排序
        const sort = [...totalTasks].sort((a, b) => b.time - a.time);

        // 重新提交渲染
        setSessionRecord(sort.slice(0, 6));
    }, [totalTasks, totalTasks.length]);
    return (
        <div>
            {sessionRecord.map((s) => (
                <div key={s.id}>{s.title}</div>
            ))}
        </div>
    );
}
