import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, FileText, Film, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/create")({
  component: CreatePage,
});

const VIDEO_PRESETS = [
  {
    name: "Acoustic Warm-Loop",
    url: "https://player.vimeo.com/external/371433846.sd.mp4?s=236da2f3c054354269f1122758ca9776b327b04e&profile_id=165&oauth2_token_id=57447761",
    thumbnail: "https://images.unsplash.com/photo-1510915228340-29c85a43dcfe?w=150&auto=format&fit=crop"
  },
  {
    name: "Bass Improvisation Tone",
    url: "https://player.vimeo.com/external/435674703.sd.mp4?s=7fdfb1525af124b6f00dc8df6f881bdf963c6c19&profile_id=165&oauth2_token_id=57447761",
    thumbnail: "https://images.unsplash.com/photo-1487180142328-0c4e37023af5?w=150&auto=format&fit=crop"
  },
  {
    name: "Cinematic Synth Beats",
    url: "https://player.vimeo.com/external/538571059.sd.mp4?s=d0f0c08799bc9066666eb996590fa4d1a5b81c49&profile_id=165&oauth2_token_id=57447761",
    thumbnail: "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=150&auto=format&fit=crop"
  }
];

function CreatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"post" | "short">("post");
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [postType, setPostType] = useState<"looking_for_members" | "jam_session" | "collaboration">("looking_for_members");
  const [postLocation, setPostLocation] = useState("");
  const [postInstruments, setPostInstruments] = useState<string[]>([]);
  const [tempInst, setTempInst] = useState("");
  const [postGenres, setPostGenres] = useState<string[]>([]);
  const [tempGenre, setTempGenre] = useState("");

  const [caption, setCaption] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [shortGenres, setShortGenres] = useState<string[]>([]);
  const [tempShortGenre, setTempShortGenre] = useState("");

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim()) {
      toast.error("Please provide a title");
      return;
    }

    try {
      setSubmitting(true);
      const { error } = await supabase.from("posts").insert({
        user_id: user.id,
        title,
        description,
        post_type: postType,
        instruments_needed: postInstruments,
        genres: postGenres,
        location: postLocation,
        status: "active",
      });

      if (error) throw error;
      toast.success("Active listing created!");
      navigate({ to: "/" });
    } catch (err) {
      console.error(err);
      toast.error("Failed to post board listing.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateShort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!videoUrl.trim()) {
      toast.error("Provide or select a video loop URL");
      return;
    }

    try {
      setSubmitting(true);
      const { error } = await supabase.from("shorts").insert({
        user_id: user.id,
        video_url: videoUrl,
        thumbnail_url: thumbnailUrl || "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop",
        caption,
        genres: shortGenres,
        likes_count: 0,
        comments_count: 0,
      });

      if (error) throw error;
      toast.success("Short published successfully!");
      navigate({ to: "/" });
    } catch (err) {
      console.error(err);
      toast.error("Failed to publish video.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-8 pb-20">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Create & Share</h1>
        <p className="text-sm text-muted-foreground">Collaborate with local musicians</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
        <button
          type="button"
          onClick={() => setActiveTab("post")}
          className={`flex items-center justify-center gap-2 rounded-md py-2.5 text-sm font-medium transition-colors ${
            activeTab === "post" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:bg-background/30"
          }`}
        >
          <FileText className="h-4 w-4" /> Board Listing
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("short")}
          className={`flex items-center justify-center gap-2 rounded-md py-2.5 text-sm font-medium transition-colors ${
            activeTab === "short" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:bg-background/30"
          }`}
        >
          <Film className="h-4 w-4" /> Music Clip
        </button>
      </div>

      {activeTab === "post" ? (
        <form onSubmit={handleCreatePost} className="space-y-6 rounded-xl border border-border/50 bg-card p-6">
          <div className="space-y-1">
            <Label htmlFor="postType">Listing Purpose</Label>
            <select
              id="postType"
              value={postType}
              onChange={(e) => setPostType(e.target.value as any)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="looking_for_members">Forming a Band</option>
              <option value="jam_session">Casual Session / Jamming</option>
              <option value="collaboration">Studio / Recording Collab</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="title">Listing Title</Label>
            <Input id="title" placeholder="e.g. Lead Guitarist Needed for Indie Trio" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="space-y-1">
            <Label htmlFor="description">Details</Label>
            <textarea
              id="description"
              placeholder="Outline project direction, practice schedules, or genre inspirations..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="postLocation">Location</Label>
            <Input id="postLocation" placeholder="e.g. Bangkok (or 'Online')" value={postLocation} onChange={(e) => setPostLocation(e.target.value)} />
          </div>

          <div className="space-y-1">
            <Label>Instruments Needed</Label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Guitar"
                value={tempInst}
                onChange={(e) => setTempInst(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (tempInst.trim() && !postInstruments.includes(tempInst.trim())) {
                      setPostInstruments([...postInstruments, tempInst.trim()]);
                      setTempInst("");
                    }
                  }
                }}
              />
              <Button type="button" size="sm" onClick={() => {
                if (tempInst.trim() && !postInstruments.includes(tempInst.trim())) {
                  setPostInstruments([...postInstruments, tempInst.trim()]);
                  setTempInst("");
                }
              }}>Add</Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {postInstruments.map((inst) => (
                <span key={inst} className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">
                  {inst}
                  <button type="button" onClick={() => setPostInstruments(postInstruments.filter((i) => i !== inst))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <Button type="submit" className="w-full h-11" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Post to Board"}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleCreateShort} className="space-y-6 rounded-xl border border-border/50 bg-card p-6">
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-muted-foreground">Select Instrumental Demo Clip</Label>
            <div className="grid grid-cols-3 gap-2">
              {VIDEO_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setVideoUrl(p.url);
                    setThumbnailUrl(p.thumbnail);
                    toast.success(`Selected Loop: ${p.name}`);
                  }}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-center transition ${
                    videoUrl === p.url ? "border-primary bg-primary/10" : "border-border/50 bg-background"
                  }`}
                >
                  <div className="h-10 w-full overflow-hidden rounded bg-muted">
                    <img src={p.thumbnail} alt="" className="h-full w-full object-cover" />
                  </div>
                  <span className="text-[10px] leading-tight truncate w-full">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="videoUrl">Or Paste Custom Video Link (.mp4)</Label>
            <Input id="videoUrl" placeholder="https://domain.com/loop.mp4" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
          </div>

          <div className="space-y-1">
            <Label htmlFor="caption">Caption</Label>
            <textarea
              id="caption"
              placeholder="Show off your skills! Details on tuning, tempo, or chords..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none"
            />
          </div>

          <Button type="submit" className="w-full h-11" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Publish Video Short"}
          </Button>
        </form>
      )}
    </div>
  );
}
