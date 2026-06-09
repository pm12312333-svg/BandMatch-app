import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Heart, MessageSquare, Share2, Plus, MapPin, User as UserIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/")({
  component: FeedPage,
});

function FeedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeFeedTab, setActiveFeedTab] = useState<"shorts" | "listings">("shorts");
  const [loading, setLoading] = useState(true);

  const [shorts, setShorts] = useState<any[]>([]);
  const [currentShortIdx, setCurrentShortIdx] = useState(0);
  const [likedShorts, setLikedShorts] = useState<Record<string, boolean>>({});
  const [posts, setPosts] = useState<any[]>([]);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const fetchShorts = async () => {
    try {
      const { data, error } = await supabase
        .from("shorts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      let result = data || [];
      
      if (result.length === 0) {
        result = [
          {
            id: "seed-short-1",
            video_url: "https://player.vimeo.com/external/371433846.sd.mp4?s=236da2f3c054354269f1122758ca9776b327b04e&profile_id=165&oauth2_token_id=57447761",
            caption: "Late night acoustic improvisations in DADGAD tuning. Let me know if you want to collaborate on some lyrics! 🎸✨",
            likes_count: 42,
            comments_count: 8,
            genres: ["Acoustic", "Indie Folk"],
            user_id: "seed-user-1",
            profile: {
              display_name: "Lukas Wilde",
              avatar_url: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop"
            }
          },
          {
            id: "seed-short-2",
            video_url: "https://player.vimeo.com/external/435674703.sd.mp4?s=7fdfb1525af124b6f00dc8df6f881bdf963c6c19&profile_id=165&oauth2_token_id=57447761",
            caption: "Testing some sub bass tones with a synth envelope pedal. Need an alternative rock producer. 🔊🤘",
            likes_count: 112,
            comments_count: 14,
            genres: ["Alternative", "Prog-Rock"],
            user_id: "seed-user-2",
            profile: {
              display_name: "Jason Cole",
              avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop"
            }
          }
        ];
      } else {
        const creatorIds = result.map((s) => s.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, display_name, avatar_url")
          .in("user_id", creatorIds);

        const profilesMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);
        result = result.map((s) => ({
          ...s,
          profile: profilesMap.get(s.user_id) || {
            display_name: "Musician",
            avatar_url: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${s.user_id}`
          }
        }));
      }

      setShorts(result);

      if (user) {
        const shortIds = result.map((s) => s.id);
        const { data: myLikes } = await supabase
          .from("shorts_likes")
          .select("short_id")
          .eq("user_id", user.id)
          .in("short_id", shortIds);

        if (myLikes) {
          const likesMap: Record<string, boolean> = {};
          myLikes.forEach((l) => {
            likesMap[l.short_id] = true;
          });
          setLikedShorts(likesMap);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchListings = async () => {
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) throw error;

      let result = data || [];

      if (result.length === 0) {
        result = [
          {
            id: "seed-post-1",
            title: "Synth Producer / Keys wanted for Dream Pop project",
            description: "We are an indie duo building a dreamy synth-heavy record. Influences: Beach House, Cocteau Twins, Men I Trust. Already have 5 demo outlines written.",
            post_type: "looking_for_members",
            instruments_needed: ["Keys", "Synths", "Synthesizers"],
            genres: ["Dream Pop", "Indie Rock", "Shoegaze"],
            location: "Bangkok / Online",
            user_id: "seed-user-3",
            profile: {
              display_name: "Elena Rostova",
              avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop"
            }
          },
          {
            id: "seed-post-2",
            title: "Funky Bass player wanted for casual jam sessions",
            description: "Just looking to have fun jamming on weekends. We play classic James Brown, Prince, Stevie Wonder, and Vulfpeck grooves.",
            post_type: "jam_session",
            instruments_needed: ["Bass"],
            genres: ["Funk", "Soul", "Neo-Soul"],
            location: "Central District",
            user_id: "seed-user-1",
            profile: {
              display_name: "Lukas Wilde",
              avatar_url: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop"
            }
          }
        ];
      } else {
        const creatorIds = result.map((p) => p.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, display_name, avatar_url")
          .in("user_id", creatorIds);

        const profilesMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);
        result = result.map((post) => ({
          ...post,
          profile: profilesMap.get(post.user_id) || {
            display_name: "BandMatch Poster",
            avatar_url: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${post.user_id}`
          }
        }));
      }

      setPosts(result);
    } catch (err) {
      console.error(err);
    }
  };

  const loadAllData = async () => {
    try {
      setLoading(true);
      await Promise.all([fetchShorts(), fetchListings()]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [user]);

  useEffect(() => {
    if (activeFeedTab !== "shorts" || shorts.length === 0) return;

    shorts.forEach((s, idx) => {
      const vid = videoRefs.current[s.id];
      if (vid) {
        if (idx === currentShortIdx) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      }
    });
  }, [currentShortIdx, activeFeedTab, shorts]);

  const handleLikeShort = async (shortId: string, currentLikeCount: number) => {
    if (!user) {
      toast.error("Please login to like videos!");
      return;
    }

    const isLiked = likedShorts[shortId];
    
    setLikedShorts((prev) => ({ ...prev, [shortId]: !isLiked }));
    setShorts((prev) =>
      prev.map((s) =>
        s.id === shortId
          ? { ...s, likes_count: isLiked ? Math.max(0, s.likes_count - 1) : s.likes_count + 1 }
          : s
      )
    );

    try {
      if (isLiked) {
        await supabase.from("shorts_likes").delete().eq("short_id", shortId).eq("user_id", user.id);
        const { error: rpcError } = await supabase.rpc("decrement_shorts_likes", { short_id_param: shortId });
        if (rpcError) {
          await supabase.from("shorts").update({ likes_count: Math.max(0, currentLikeCount - 1) }).eq("id", shortId);
        }
      } else {
        await supabase.from("shorts_likes").insert({ short_id: shortId, user_id: user.id });
        const { error: rpcError } = await supabase.rpc("increment_shorts_likes", { short_id_param: shortId });
        if (rpcError) {
          await supabase.from("shorts").update({ likes_count: currentLikeCount + 1 }).eq("id", shortId);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleShareShort = () => {
    navigator.clipboard.writeText(window.location.origin);
    toast.success("Link copied to clipboard! 🚀");
  };

  const startChatFromListing = async (targetUserId: string) => {
    if (!user) return;
    if (user.id === targetUserId) {
      toast.error("You cannot message yourself!");
      return;
    }

    try {
      setLoading(true);
      const { data: participations } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", user.id);

      const convIds = participations?.map((p) => p.conversation_id) || [];

      if (convIds.length > 0) {
        const { data: shared } = await supabase
          .from("conversation_participants")
          .select("conversation_id")
          .in("conversation_id", convIds)
          .eq("user_id", targetUserId);

        if (shared && shared.length > 0) {
          navigate({ to: "/chat", search: { conversationId: shared[0].conversation_id } as any });
          return;
        }
      }

      const { data: newConv } = await supabase.from("conversations").insert({}).select().single();
      if (newConv) {
        await supabase.from("conversation_participants").insert([
          { conversation_id: newConv.id, user_id: user.id },
          { conversation_id: newConv.id, user_id: targetUserId }
        ]);
        navigate({ to: "/chat", search: { conversationId: newConv.id } as any });
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to start conversation.");
    } finally {
      setLoading(false);
    }
  };

  const currentShort = shorts[currentShortIdx];

  return (
    <div className="mx-auto max-w-lg h-[calc(100vh-4rem)] flex flex-col bg-background select-none">
      <div className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl px-4 py-3 flex items-center justify-between">
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setActiveFeedTab("shorts")}
            className={`text-lg font-bold transition-all relative ${
              activeFeedTab === "shorts" ? "text-primary scale-105" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Shorts Feed
            {activeFeedTab === "shorts" && (
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-primary rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveFeedTab("listings")}
            className={`text-lg font-bold transition-all relative ${
              activeFeedTab === "listings" ? "text-primary scale-105" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Band Board
            {activeFeedTab === "listings" && (
              <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-primary rounded-full" />
            )}
          </button>
        </div>
        <Button size="icon" variant="outline" className="h-9 w-9 rounded-full" onClick={() => navigate({ to: "/create" })}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : activeFeedTab === "shorts" ? (
        <div className="flex-1 relative bg-black rounded-b-2xl overflow-hidden flex flex-col justify-center">
          {currentShort ? (
            <div className="relative h-full w-full flex items-center">
              <video
                ref={(el) => {
                  videoRefs.current[currentShort.id] = el;
                }}
                src={currentShort.video_url}
                loop
                muted
                playsInline
                className="h-full w-full object-cover"
                onClick={(e) => {
                  const vid = e.currentTarget;
                  if (vid.paused) {
                    vid.play().catch(() => {});
                  } else {
                    vid.pause();
                  }
                }}
              />

              <div className="absolute right-4 bottom-24 flex flex-col items-center gap-5 z-20">
                <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-primary bg-muted flex items-center justify-center shadow-lg">
                  <img src={currentShort.profile?.avatar_url} alt="" className="h-full w-full object-cover" />
                </div>

                <button
                  type="button"
                  onClick={() => handleLikeShort(currentShort.id, currentShort.likes_count)}
                  className="flex flex-col items-center gap-1 group"
                >
                  <div className={`p-2.5 rounded-full backdrop-blur-md transition-transform active:scale-95 shadow-md ${
                    likedShorts[currentShort.id] ? "bg-primary/20 text-primary" : "bg-black/40 text-foreground group-hover:bg-black/60"
                  }`}>
                    <Heart className={`h-5 w-5 ${likedShorts[currentShort.id] ? "fill-primary" : ""}`} />
                  </div>
                  <span className="text-[10px] font-bold text-white drop-shadow">{currentShort.likes_count}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toast.info("Comments section feature is launching soon! 🚀")}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="p-2.5 rounded-full backdrop-blur-md bg-black/40 text-foreground hover:bg-black/60 active:scale-95 shadow-md">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold text-white drop-shadow">{currentShort.comments_count}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareShort}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="p-2.5 rounded-full backdrop-blur-md bg-black/40 text-foreground hover:bg-black/60 active:scale-95 shadow-md">
                    <Share2 className="h-5 w-5" />
                  </div>
                  <span className="text-[9px] font-bold text-white drop-shadow">Share</span>
                </button>
              </div>

              <div className="absolute bottom-4 left-4 right-16 z-20 p-4 rounded-xl bg-gradient-to-t from-black/80 via-black/40 to-transparent space-y-2">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold text-white">@{currentShort.profile?.display_name}</h3>
                </div>
                <p className="text-xs text-slate-100 leading-snug line-clamp-2">{currentShort.caption}</p>
                <div className="flex flex-wrap gap-1">
                  {currentShort.genres?.map((g: string) => (
                    <span key={g} className="text-[9px] font-semibold text-slate-300 bg-white/10 px-1.5 py-0.5 rounded">
                      #{g}
                    </span>
                  ))}
                </div>
              </div>

              {shorts.length > 1 && (
                <div className="absolute top-1/2 left-2 right-2 -translate-y-1/2 flex justify-between pointer-events-none z-20">
                  <button
                    type="button"
                    disabled={currentShortIdx === 0}
                    onClick={() => setCurrentShortIdx((p) => p - 1)}
                    className={`h-8 w-8 rounded-full bg-black/40 text-white flex items-center justify-center pointer-events-auto backdrop-blur-sm transition ${
                      currentShortIdx === 0 ? "opacity-30 cursor-not-allowed" : "hover:bg-black/60"
                    }`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={currentShortIdx === shorts.length - 1}
                    onClick={() => setCurrentShortIdx((p) => p + 1)}
                    className={`h-8 w-8 rounded-full bg-black/40 text-white flex items-center justify-center pointer-events-auto backdrop-blur-sm transition ${
                      currentShortIdx === shorts.length - 1 ? "opacity-30 cursor-not-allowed" : "hover:bg-black/60"
                    }`}
                  >
                    ↓
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-sm text-muted-foreground">
              No music video clips uploaded yet.
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {posts.length === 0 ? (
            <div className="text-center py-12 text-sm text-muted-foreground">
              No listings active on the board.
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="rounded-xl border border-border/50 bg-card p-5 shadow-sm space-y-3 hover:border-primary/25 transition-all">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded bg-accent/15 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-accent uppercase">
                    {post.post_type?.replace(/_/g, " ")}
                  </span>
                  {post.location && (
                    <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                      <MapPin className="h-3 w-3" /> {post.location}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-bold text-foreground text-sm">{post.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-3 leading-relaxed">{post.description}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-border/30">
                  {post.instruments_needed?.map((inst: string) => (
                    <span key={inst} className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-medium text-primary">
                      {inst}
                    </span>
                  ))}
                  {post.genres?.map((g: string) => (
                    <span key={g} className="rounded-full bg-secondary px-2 py-0.5 text-[9px] font-medium text-secondary-foreground">
                      {g}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full overflow-hidden bg-muted flex items-center justify-center border border-border/50">
                      {post.profile?.avatar_url ? (
                        <img src={post.profile.avatar_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <UserIcon className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-foreground">{post.profile?.display_name}</span>
                  </div>
                  <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5" onClick={() => startChatFromListing(post.user_id)}>
                    Message
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
