import { useMemo, useState } from "react";
import { Brain, MessageCircle, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { ConversationThread, MemoryItem } from "../types/pame";

interface MemoryAndHistoryViewProps {
  section: "memory" | "history";
  memories: MemoryItem[];
  onAddMemory: (fact: string, category: MemoryItem["category"]) => void;
  onDeleteMemory: (id: string) => void;
  onSummarizeActiveChat: () => Promise<void>;
  isSummarizing: boolean;
  rememberContextConsent: boolean;
  onToggleContextConsent: () => void;
  threads: ConversationThread[];
  activeThreadId: string;
  onOpenThread: (id: string) => void;
  onDeleteThread: (id: string) => void;
  onClearAllThreads: () => void;
}

export function MemoryAndHistoryView({
  section,
  memories,
  onAddMemory,
  onDeleteMemory,
  onSummarizeActiveChat,
  isSummarizing,
  rememberContextConsent,
  onToggleContextConsent,
  threads,
  activeThreadId,
  onOpenThread,
  onDeleteThread,
  onClearAllThreads,
}: MemoryAndHistoryViewProps) {
  const [newFact, setNewFact] = useState("");
  const [newCategory, setNewCategory] = useState<MemoryItem["category"]>("preference");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [threads, searchQuery]);

  if (section === "memory") {
    return (
      <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-6 overflow-y-auto h-full">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">Long-Term Memory Vault</h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Stored locally on your device. PAME only remembers preferences and project notes with your consent.
            </p>
          </div>
          <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={rememberContextConsent}
              onChange={onToggleContextConsent}
              className="w-4 h-4 accent-violet-500"
            />
            <span>Use approved memories in AI replies</span>
          </label>
        </div>

        {/* Add Memory + Summarize Current Chat */}
        <div className="p-5 rounded-2xl bg-[#0D0D15] border border-white/[0.08] space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFact.trim()) return;
              onAddMemory(newFact.trim(), newCategory);
              setNewFact("");
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={newFact}
              onChange={(e) => setNewFact(e.target.value)}
              placeholder="Add a personal preference or project note..."
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#131320] border border-white/[0.08] text-sm text-white placeholder:text-zinc-500"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as MemoryItem["category"])}
              aria-label="Memory category"
              className="min-h-[44px] px-3 rounded-xl bg-[#131320] border border-white/[0.08] text-xs text-zinc-200"
            >
              <option value="preference">Preference</option>
              <option value="project">Project</option>
              <option value="routine">Routine</option>
              <option value="note">Note</option>
            </select>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Save Memory</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
            <p className="text-xs text-zinc-400">
              Want PAME to extract key facts from the current conversation?
            </p>
            <button
              type="button"
              disabled={isSummarizing}
              onClick={onSummarizeActiveChat}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-violet-600/30 disabled:opacity-50 text-xs font-semibold text-zinc-200 inline-flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              <span>{isSummarizing ? "Summarizing..." : "Summarize Active Chat"}</span>
            </button>
          </div>
        </div>

        {/* Stored Memories List */}
        <div className="space-y-2.5">
          {memories.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#0B0B12] border border-white/[0.06] text-center">
              <Brain className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
              <p className="text-sm text-zinc-400">No long-term memories stored yet.</p>
            </div>
          ) : (
            memories.map((mem) => (
              <div
                key={mem.id}
                className="p-4 rounded-2xl bg-[#0C0C14] border border-white/[0.08] flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm text-zinc-100">{mem.fact}</p>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    {mem.category} · {new Date(mem.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteMemory(mem.id)}
                  aria-label="Delete memory"
                  className="p-2.5 rounded-xl text-zinc-500 hover:text-red-400 hover:bg-white/[0.05] shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Conversation History & Search Screen
  return (
    <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-6 overflow-y-auto h-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Conversation History &amp; Search</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Search past chats locally by keyword, reopen older sessions, or delete history anytime.
          </p>
        </div>
        {threads.length > 0 && (
          <button
            type="button"
            onClick={onClearAllThreads}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/50 border border-red-500/30 text-xs font-semibold text-red-300"
          >
            Clear All History
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search conversations by keyword (English, Hinglish, Bodo...)..."
          className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#0D0D15] border border-white/[0.08] focus:border-violet-500 focus:outline-none text-sm text-white placeholder:text-zinc-500"
        />
      </div>

      <div className="space-y-3">
        {filteredThreads.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#0B0B12] border border-white/[0.06] text-center">
            <MessageCircle className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
            <p className="text-sm text-zinc-400">
              {searchQuery ? "No conversations matched your search." : "No saved conversations yet."}
            </p>
          </div>
        ) : (
          filteredThreads.map((thread) => {
            const isActive = thread.id === activeThreadId;
            const lastMsg = thread.messages[thread.messages.length - 1];
            return (
              <div
                key={thread.id}
                className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isActive
                    ? "bg-violet-950/20 border-violet-500/50"
                    : "bg-[#0C0C14] border-white/[0.08]"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="font-semibold text-white truncate">{thread.title}</span>
                    {isActive && <span className="text-violet-300 shrink-0">· Current</span>}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1 truncate">
                    {lastMsg ? lastMsg.text : "Empty conversation"}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                    {thread.messages.length} messages · Updated{" "}
                    {new Date(thread.updatedAt).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenThread(thread.id)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
                  >
                    Open Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteThread(thread.id)}
                    aria-label={`Delete ${thread.title}`}
                    className="p-2.5 rounded-xl text-zinc-500 hover:text-red-400 hover:bg-white/[0.05]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
