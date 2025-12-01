// apps/web/app/app/chat/page.tsx
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import Link from "next/link";

import {
  fetchMe,
  type MeResponse,
  type ChatMessage,
  sendChat,
} from "@/lib/api";

interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  lastModel?: string;
  createdAt: string;
}

export default function ChatPage() {
  const router = useRouter();

  const [me, setMe] = useState<MeResponse | null>(null);
  const [token, setToken] = useState<string>("");
  const [loadingUser, setLoadingUser] = useState(true);
  const [userError, setUserError] = useState<string | null>(null);

  const [chats, setChats] = useState<ChatThread[]>(() => {
    const now = new Date().toISOString();
    return [
      {
        id: "chat-1",
        title: "New chat",
        messages: [
          {
            role: "assistant",
            content:
              "Hi, I'm G-Intellect. You can chat with me now. Later I'll be fully connected to your files, ELie search, and specialized medical tools.",
          },
        ],
        lastModel: "local-demo",
        createdAt: now,
      },
    ];
  });

  const [activeChatId, setActiveChatId] = useState<string>("chat-1");
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // ---------- Auth / Me ----------

  useEffect(() => {
    async function load() {
      const stored =
        typeof window !== "undefined"
          ? window.localStorage.getItem("access_token")
          : null;

      if (!stored) {
        router.push("/auth/login" as Route);
        return;
      }

      setToken(stored);

      try {
        const meResp = await fetchMe(stored);
        setMe(meResp);
        setLoadingUser(false);
      } catch (err) {
        console.error(err);
        setUserError("Session invalid. Redirecting to sign in…");
        setLoadingUser(false);
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("access_token");
        }
        setTimeout(() => router.push("/auth/login" as Route), 1500);
      }
    }

    load();
  }, [router]);

  const activeChat =
    chats.find((c) => c.id === activeChatId) ?? chats[0] ?? null;

  function makeChatTitleFromMessages(messages: ChatMessage[]): string {
    const firstUser = messages.find((m) => m.role === "user");
    if (!firstUser) return "New chat";
    const trimmed = firstUser.content.trim().replace(/\s+/g, " ");
    if (trimmed.length <= 40) return trimmed || "New chat";
    return trimmed.slice(0, 37) + "...";
  }

  function handleNewChat() {
    const id = `chat-${Date.now()}`;
    const now = new Date().toISOString();
    const newChat: ChatThread = {
      id,
      title: "New chat",
      messages: [
        {
          role: "assistant",
          content:
            "Hi, I'm G-Intellect. You can chat with me now. This is a new conversation.",
        },
      ],
      lastModel: "local-demo",
      createdAt: now,
    };
    setChats((prev) => [newChat, ...prev]);
    setActiveChatId(id);
    setInputValue("");
    setChatError(null);
  }

  function handleDeleteChat(id: string) {
    setChats((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const now = new Date().toISOString();
        const fresh: ChatThread = {
          id: "chat-1",
          title: "New chat",
          messages: [
            {
              role: "assistant",
              content:
                "Hi, I'm G-Intellect. You can chat with me now. This is a new conversation.",
            },
          ],
          lastModel: "local-demo",
          createdAt: now,
        };
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (id === activeChatId) {
        setActiveChatId(remaining[0].id);
      }
      return remaining;
    });
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!activeChat || !token) return;

    const text = inputValue.trim();
    if (!text) return;

    setSending(true);
    setChatError(null);

    const userMessage: ChatMessage = { role: "user", content: text };
    const newMessages = [...activeChat.messages, userMessage];

    // optimistic update
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id ? { ...c, messages: newMessages } : c
      )
    );
    setInputValue("");

    try {
      const resp = await sendChat(newMessages, token);
      setChats((prev) =>
        prev.map((c) =>
          c.id === activeChat.id
            ? {
                ...c,
                messages: resp.messages,
                lastModel: resp.model,
                title:
                  c.title === "New chat"
                    ? makeChatTitleFromMessages(resp.messages)
                    : c.title,
              }
            : c
        )
      );
    } catch (err: any) {
      console.error(err);
      setChatError(err.message ?? "Chat failed.");
    } finally {
      setSending(false);
    }
  }

  function getLastUserMessage(chat: ChatThread | null): string | null {
    if (!chat) return null;
    for (let i = chat.messages.length - 1; i >= 0; i--) {
      if (chat.messages[i].role === "user") {
        return chat.messages[i].content;
      }
    }
    return null;
  }

  function openMedicalFromChat(mode: "research" | "case") {
    const lastUser = getLastUserMessage(activeChat);
    const params = new URLSearchParams();
    params.set("mode", mode);
    if (lastUser) {
      if (mode === "research") {
        params.set("query", lastUser);
      } else {
        params.set("chief", lastUser);
      }
    }
    router.push((`/app/medical?${params.toString()}`) as Route);
  }

  function modelLabel(model?: string) {
    if (!model) return "General chat";
    if (model === "medical.search") return "Medical research tool";
    if (model === "medical.case") return "Medical case simulation tool";
    if (model === "local-demo") return "Local demo brain (offline mode)";
    if (model === "local-fallback")
      return "Local fallback after cloud error (quota / network)";
    return `Model: ${model}`;
  }

  if (loadingUser && !me) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-sm text-gray-500">Loading your workspace…</p>
      </main>
    );
  }

  if (userError && !me) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-sm text-red-600">{userError}</p>
      </main>
    );
  }

  const lastUserMessage = getLastUserMessage(activeChat);

  return (
    <main className="min-h-screen bg-slate-50 flex">
      {/* Sidebar with chats */}
      <aside className="w-64 border-r bg-white flex flex-col">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-700">
            G-Intellect · Chats
          </span>
          <button
            onClick={handleNewChat}
            className="text-[11px] rounded-md border px-2 py-1 hover:bg-slate-50"
          >
            + New chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`flex items-center justify-between px-3 py-2 text-xs cursor-pointer border-b last:border-b-0 ${
                chat.id === activeChatId ? "bg-slate-100" : "hover:bg-slate-50"
              }`}
              onClick={() => setActiveChatId(chat.id)}
            >
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium text-gray-700">
                  {chat.title}
                </p>
                <p className="truncate text-[10px] text-gray-400">
                  {new Date(chat.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                className="ml-2 text-[10px] text-red-500 hover:text-red-700"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteChat(chat.id);
                }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main chat area */}
      <section className="flex-1 flex flex-col">
        <header className="flex items-center justify-between px-6 py-4 border-b bg-white">
          <div className="flex items-center gap-3">
            <Link
              href={"/app" as Route}
              className="text-xs text-gray-500 hover:underline"
            >
              ← Back to dashboard
            </Link>
            <div>
              <h1 className="text-lg font-semibold">G-Intellect · Chat</h1>
              <p className="text-[11px] text-gray-500">
                Unified brain for general chat, ELie search, and medical tools.
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 text-xs text-gray-600">
            {me && <span>{me.email}</span>}
            {activeChat?.lastModel && (
              <span className="text-[10px] text-gray-400">
                {modelLabel(activeChat.lastModel)}
              </span>
            )}
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {activeChat?.messages.map((m, idx) => {
            const isUser = m.role === "user";
            return (
              <div
                key={idx}
                className={`flex ${
                  isUser ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[75%] rounded-lg px-3 py-2 text-xs whitespace-pre-wrap ${
                    isUser
                      ? "bg-blue-600 text-white"
                      : "bg-white border text-gray-800"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })}
          {!activeChat?.messages.length && (
            <p className="text-xs text-gray-400">
              Start typing below to begin a conversation.
            </p>
          )}
        </div>

        {/* Input + medical buttons */}
        <div className="border-t bg-white p-3 space-y-2">
          {lastUserMessage && (
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => openMedicalFromChat("research")}
                className="rounded-full border px-3 py-1 text-[11px] text-gray-700 hover:bg-slate-50"
              >
                Open in Medical Lab · Research
              </button>
              <button
                type="button"
                onClick={() => openMedicalFromChat("case")}
                className="rounded-full border px-3 py-1 text-[11px] text-gray-700 hover:bg-slate-50"
              >
                Open in Medical Lab · Case
              </button>
            </div>
          )}

          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              className="flex-1 rounded-full border px-3 py-2 text-xs outline-none bg-slate-50 focus:bg-white"
              placeholder="Ask G-Intellect anything… (e.g. 'Explain diabetes in simple terms', 'clinical trial about aspirin', 'simulate a case of chest pain')"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <button
              type="submit"
              disabled={sending || !inputValue.trim()}
              className="rounded-full bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {sending ? "Sending…" : "Send"}
            </button>
          </form>

          {chatError && (
            <p className="text-[11px] text-red-600">{chatError}</p>
          )}
        </div>
      </section>
    </main>
  );
}
