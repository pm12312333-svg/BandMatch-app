import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Save, User as UserIcon, X, LogOut, Music, MapPin, Disc } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<"beginner" | "intermediate" | "advanced" | "professional" | "">("");
  const [instruments, setInstruments] = useState<string[]>([]);
  const [newInstrument, setNewInstrument] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [newGenre, setNewGenre] = useState("");
  
  const [instagram, setInstagram] = useState("");
  const [youtube, setYoutube] = useState("");
  const [spotify, setSpotify] = useState("");

  useEffect(() => {
    if (!user) return;

    async function loadProfile() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setDisplayName(data.display_name || "");
          setAvatarUrl(data.avatar_url || "");
          setBio(data.bio || "");
          setLocation(data.location || "");
          setExperienceLevel(data.experience_level || "");
          setInstruments(data.instruments || []);
          setGenres(data.genres || []);
          
          const socials = (data.social_links as Record<string, string>) || {};
          setInstagram(socials.instagram || "");
          setYoutube(socials.youtube || "");
          setSpotify(socials.spotify || "");
        } else {
          const defaultName = user.email?.split("@")[0] || "Musician";
          setDisplayName(defaultName);
        }
      } catch (err) {
        console.error("Error loading profile:", err);
        toast.error("Failed to load profile details.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);
      const social_links = { instagram, youtube, spotify };

      const { error } = await supabase.from("profiles").upsert({
        user_id: user.id,
        display_name: displayName,
        avatar_url: avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(displayName || user.id)}`,
        bio,
        location,
        experience_level: experienceLevel || null,
        instruments,
        genres,
        social_links,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;
      toast.success("Profile updated successfully!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const addInstrument = () => {
    if (newInstrument.trim() && !instruments.includes(newInstrument.trim())) {
      setInstruments([...instruments, newInstrument.trim()]);
      setNewInstrument("");
    }
  };

  const addGenre = () => {
    if (newGenre.trim() && !genres.includes(newGenre.trim())) {
      setGenres([...genres, newGenre.trim()]);
      setNewGenre("");
    }
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("Signed out successfully");
    } catch (err) {
      toast.error("Error signing out");
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8 pb-20">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
          <p className="text-sm text-muted-foreground">Manage your identity and setups</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleLogout} className="gap-2 text-destructive border-destructive/20 hover:bg-destructive/10">
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-col items-center gap-4 rounded-xl border border-border/50 bg-card p-6 shadow-sm">
          <div className="relative h-20 w-20 overflow-hidden rounded-full border border-border/50 bg-muted flex items-center justify-center">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              <UserIcon className="h-10 w-10 text-muted-foreground" />
            )}
          </div>
          <div className="w-full space-y-1.5">
            <Label htmlFor="avatarUrl">Avatar Image URL</Label>
            <Input
              id="avatarUrl"
              placeholder="https://images.unsplash.com/photo-..."
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              className="text-xs"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-border/50 bg-card p-6">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <UserIcon className="h-4 w-4 text-primary" /> Basic Information
          </h2>
          
          <div className="space-y-1">
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Name or Band Name"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="bio">About / Bio</Label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell other musicians about your genre influences, projects, or gear..."
              className="min-h-[90px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="location">Location</Label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="location"
                value={location}
                placeholder="e.g. Bangkok, Thailand"
                onChange={(e) => setLocation(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-border/50 bg-card p-6">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Music className="h-4 w-4 text-primary" /> Musical Identity
          </h2>

          <div className="space-y-1">
            <Label htmlFor="experience">Experience Level</Label>
            <select
              id="experience"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as any)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">Select Level...</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="professional">Professional</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label>Instruments</Label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Guitar, Synths, Bass"
                value={newInstrument}
                onChange={(e) => setNewInstrument(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addInstrument())}
              />
              <Button type="button" onClick={addInstrument} size="sm">Add</Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {instruments.map((inst) => (
                <span key={inst} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {inst}
                  <button type="button" onClick={() => setInstruments(instruments.filter((i) => i !== inst))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Preferred Genres</Label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Dream Pop, Rock, Soul"
                value={newGenre}
                onChange={(e) => setNewGenre(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addGenre())}
              />
              <Button type="button" onClick={addGenre} size="sm">Add</Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {genres.map((g) => (
                <span key={g} className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent">
                  {g}
                  <button type="button" onClick={() => setGenres(genres.filter((item) => item !== g))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-border/50 bg-card p-6">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Disc className="h-4 w-4 text-primary" /> Artist Portfolios
          </h2>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="instagram">Instagram Username</Label>
              <Input id="instagram" placeholder="username" value={instagram} onChange={(e) => setInstagram(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="youtube">YouTube Channel URL</Label>
              <Input id="youtube" placeholder="https://youtube.com/@..." value={youtube} onChange={(e) => setYoutube(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="spotify">Spotify Artist Link</Label>
              <Input id="spotify" placeholder="https://open.spotify.com/artist/..." value={spotify} onChange={(e) => setSpotify(e.target.value)} />
            </div>
          </div>
        </div>

        <Button type="submit" className="w-full h-11 text-sm font-semibold" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save Changes
        </Button>
      </form>
    </div>
  );
}
