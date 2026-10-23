import { ChatProvider, ThemeProvider } from "../context/index.js";
import { MainLayoutShell } from "../components/index.js";
import { getCurrentUser } from "../server/lib/index.js";

export default async function MainLayout({ children }) {
    // 从cookie取出用户信息
    const user = await getCurrentUser();

    return (
        <ThemeProvider>
            <ChatProvider>
                <MainLayoutShell user={user}>{children}</MainLayoutShell>
            </ChatProvider>
        </ThemeProvider>
    );
}
