import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, Send, ArrowLeft, MessageSquare, User as UserIcon } from "lucide-react";

interface ChatSearch {
  conversationId?: string;
}

export const Route = createFileRoute("/_authenticated/chat")({
  component: ChatPage,
  validateSearch: (search: Record<string, unknown>): ChatSearch => {
    return {
      conversationId: search.conversationId ? String(search.conversationId) : undefined,
    };
  },
});

function ChatPage() {
  const { user } = useAuth();
  const search = useSearch({ from: "/_authenticated/chat" });
  const navigate = useNavigate();
  const activeConvId = search.conversationId;

  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [activePartner, setActivePartner] = useState<any>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchInbox = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const { data: participations, error } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", user.id);

      if (error) throw error;
      const myConvIds = participations.map((p) => p.conversation_id);

      if (myConvIds.length === 0) {
        setConversations([]);
        setLoading(false);
        return;
      }

      const { data: participants, error: pError } = await supabase
        .from("conversation_participants")
        .select("conversation_id, user_id")
        .in("conversation_id", myConvIds)
        .neq("user_id", user.id);

      if (pError) throw pError;

      const targetUserIds = participants.map((p) => p.user_id);

      const { data: profiles, error: profError } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .in("user_id", targetUserIds);

      if (profError) throw profError;

      const profilesMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);

      const inboxList = [];
      for (const p of participants) {
        const otherProfile = profilesMap.get(p.user_id) || {
          display_name: "Collaborator",
          avatar_url: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${p.user_id}`
        };

        const { data: latestMsg } = await supabase
          .from("messages")
          .select("content, created_at")
          .eq("conversation_id", p.conversation_id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        inboxList.push({
          conversation_id: p.conversation_id,
          partnerUserId: p.user_id,
          partnerName: otherProfile.display_name,
          partnerAvatar: otherProfile.avatar_url,
          lastMessage: latestMsg?.content || "No messages yet.",
          lastMessageTime: latestMsg?.created_at ? new Date(latestMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""
        });
      }

      setConversations(inboxList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    if (!activeConvId) return;
    try {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", activeConvId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchInbox();
  }, [user, activeConvId]);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      setActivePartner(null);
      return;
    }

    fetchMessages();

    const activeConv = conversations.find((c) => c.conversation_id === activeConvId);
    if (activeConv) {
      setActivePartner({
        name: activeConv.partnerName,
        avatar: activeConv.partnerAvatar,
      });
    }

    const channel = supabase
      .channel(`chat-room-${activeConvId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${activeConvId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeConvId, conversations]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeConvId || !newMessage.trim()) return;

    try {
      setSending(true);
      const temp = newMessage;
      setNewMessage("");

      const { error } = await supabase.from("messages").insert({
        conversation_id: activeConvId,
        sender_id: user.id,
        content: temp,
      });

      if (error) {
        setNewMessage(temp);
        throw error;
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  if (loading && conversations.length === 0) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg h-[calc(100vh-4rem)] flex flex-col bg-background pb-2">
      <div className="border-b border-border/50 bg-card p-4 flex items-center justify-between">
        {activeConvId ? (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => navigate({ to: "/chat", search: { conversationId: undefined } as any })} className="p-1">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="h-8 w-8 rounded-full overflow-hidden border border-border flex items-center justify-center">
              {activePartner?.avatar ? (
                <img src={activePartner.avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                <UserIcon className="h-4 w-4" />
              )}
            </div>
            <span className="font-semibold text-sm">{activePartner?.name || "Conversations"}</span>
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-bold">Inbox</h1>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-hidden relative">
        {!activeConvId ? (
          <div className="h-full overflow-y-auto p-4 space-y-2">
            {conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-center p-6 border border-dashed rounded-xl">
                <MessageSquare className="h-8 w-8 text-muted-foreground/60 mb-2" />
                <p className="text-xs text-muted-foreground">Find musicians nearby to start a collaboration chat.</p>
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.conversation_id}
                  onClick={() => navigate({ to: "/chat", search: { conversationId: c.conversation_id } as any })}
                  className="w-full flex items-center gap-3 p-3.5 rounded-xl border bg-card text-left transition hover:bg-muted/30"
                >
                  <div className="h-10 w-10 rounded-full overflow-hidden bg-muted flex items-center justify-center shrink-0">
                    <img src={c.partnerAvatar} alt="" className="h-full w-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <h4 className="font-bold text-sm truncate">{c.partnerName}</h4>
                      <span className="text-[10px] text-muted-foreground">{c.lastMessageTime}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{c.lastMessage}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col bg-background/50">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => {
                const isMe = m.sender_id === user?.id;
                return (
                  <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[75%] rounded-xl px-3 py-2 text-xs leading-relaxed ${isMe ? "bg-primary text-primary-foreground" : "bg-card border"}`}>
                      <p>{m.content}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={scrollRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-2 border-t bg-card flex gap-2">
              <Input placeholder="Message..." value={newMessage} onChange={(e) => setNewMessage(e.target.value)} disabled={sending} className="flex-1" />
              <Button type="submit" size="icon" disabled={sending || !newMessage.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
