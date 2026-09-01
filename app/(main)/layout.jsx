"use client";
import { ChatProvider } from "../context/index.js";
import { MainLayoutShell } from "../components/index.js";
export default function MainLayout({ children }) {
  return (
    <ChatProvider>
      <MainLayoutShell>{children}</MainLayoutShell>
    </ChatProvider>
  );
}
