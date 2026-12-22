"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { ConversationView } from "@/components/chat/chat-screen";
import { createClient } from "@/lib/supabase/client";
import { loadChatPanel, type ChatPanelData } from "@/lib/chat/actions";
import type { ActionResult } from "@/lib/action-result";

// "Chat with …" from a record (a plan, a Medication form): the chat opens in a panel on the right and the person stays
// where they are (Irene, 22/12/2026: "lo que no me gusta es que desaparezca donde estoy"). One piece for every role; the
// conversation is the same as in Chats (docs/base-chat.md).

/** The button that opens the chat and, once open, its panel. `open` answers the id of the conversation in `ok`. */
export function ChatButton({ open, children }: { open: () => Promise<ActionResult>; children: React.ReactNode }) {
  const [chatId, setChatId] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  return (
    <>
      <Button type="button" variant="outline" disabled={pending} onClick={() => run(open, (id) => setChatId(id))}>
        <MessageCircle className="size-4" strokeWidth={1.75} /> {children}
      </Button>
      <FormError message={error} />
      {chatId && <ChatPanel key={chatId} conversationId={chatId} onClose={() => setChatId(null)} />}
    </>
  );
}

// Not a modal window: the page behind stays readable and can be scrolled while writing.
function ChatPanel({ conversationId, onClose }: { conversationId: string; onClose: () => void }) {
  const [data, setData] = useState<ChatPanelData | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const load = useCallback(
    () =>
      loadChatPanel(conversationId).then((r) => {
        if ("error" in r) setFailed(r.error);
        else setData(r.data);
      }),
    [conversationId],
  );

  // The messages come when it opens and every time something changes in the chat (Realtime, like the Chats screen).
  useEffect(() => {
    void load();
    const supabase = createClient();
    let wait: ReturnType<typeof setTimeout> | null = null;
    const channel = supabase
      .channel(`chat-panel-${conversationId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages", filter: `conversation_id=eq.${conversationId}` }, () => {
        if (wait) clearTimeout(wait);
        wait = setTimeout(() => void load(), 250);
      })
      .subscribe();
    return () => {
      if (wait) clearTimeout(wait);
      void supabase.removeChannel(channel);
    };
  }, [conversationId, load]);

  // It is drawn at the end of the page, so nothing of the screen that opened it covers it.
  return createPortal(
    <aside
      aria-label="Chat"
      className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-nq-line bg-white text-nq-ink shadow-xl sm:w-[420px]"
    >
      {data ? (
        <ConversationView
          conversation={data.conversation}
          myId={data.myId}
          myName={data.myName}
          myRole={data.myRole}
          dates={data.dates}
          people={[]}
          serviceName={data.serviceName}
          parentMode={data.parentMode}
          onClose={onClose}
          onChanged={() => void load()}
        />
      ) : (
        <div className="m-auto space-y-3 px-6 text-center text-sm text-nq-ink3">
          <p>{failed ?? "Opening the chat..."}</p>
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      )}
    </aside>,
    document.body,
  );
}
