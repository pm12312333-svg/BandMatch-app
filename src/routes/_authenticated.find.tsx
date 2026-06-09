
  useEffect(() => {
    fetchResults();
  }, [activeSearchTab, selectedExperience, selectedInstrument, selectedGenre]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchResults();
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedInstrument("");
    setSelectedGenre("");
    setSelectedExperience("");
    fetchResults();
  };

  const initiateChat = async (targetUserId: string) => {
    if (!user) return;
    if (user.id === targetUserId) {
      toast.error("You cannot message yourself!");
      return;
    }

    try {
      setLoading(true);
      const { data: participations, error: partError } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", user.id);

      if (partError) throw partError;
      const myConvIds = participations.map((p) => p.conversation_id);

      if (myConvIds.length > 0) {
        const { data: sharedParticipants, error: sharedError } = await supabase
          .from("conversation_participants")
          .select("conversation_id")
          .in("conversation_id", myConvIds)
          .eq("user_id", targetUserId);

        if (sharedError) throw sharedError;

        if (sharedParticipants && sharedParticipants.length > 0) {
          navigate({
            to: "/chat",
            search: { conversationId: sharedParticipants[0].conversation_id } as any
          });
          return;
        }
      }

      const { data: newConv, error: convError } = await supabase
        .from("conversations")
        .insert({})
        .select()
        .single();

      if (convError) throw convError;

      await supabase.from("conversation_participants").insert([
        { conversation_id: newConv.id, user_id: user.id },
        { conversation_id: newConv.id, user_id: targetUserId }
      ]);

      navigate({
        to: "/chat",
        search: { conversationId: newConv.id } as any
      });
      toast.success("Conversation initialized!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to start conversation.");
    } finally {
      setLoading(false);
    }
  };

  const addMockMusiciansToState = () => {
    setMusicians([
      { id: "m1", user_id: "001", display_name: "Milo Thorp", bio: "Indie rock drummer looking to form a dream pop trio.", instruments: ["Drums"], genres: ["Indie", "Dream Pop"], experience_level: "advanced", location: "Bangkok" },
      { id: "m2", user_id: "002", display_name: "Elena Rostova", bio: "Ambient keyboard player obsessed with synth layers.", instruments: ["Keys", "Synths"], genres: ["Electronic", "Ambient"], experience_level: "professional", location: "Online / Remote" }
    ]);
  };

  const addMockListingsToState = () => {
    setPosts([
      { id: "post1", title: "Sunday Psych Jam", description: "Casual jam seeking psychedelic bass player.", post_type: "jam_session", instruments_needed: ["Bass"], genres: ["Psychedelic"], location: "Downtown", profile: { display_name: "Elena Rostova" } }
    ]);
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-8 pb-20">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Find Musicians</h1>
        <p className="text-sm text-muted-foreground">Discover and connect with active local players</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
        <button
          type="button"
          onClick={() => setActiveSearchTab("musicians")}
          className={`py-2 text-sm font-medium rounded-md transition-colors ${
            activeSearchTab === "musicians" ? "bg-background text-foreground shadow" : "text-muted-foreground hover:bg-background/20"
          }`}
        >
          Musicians
        </button>
        <button
          type="button"
          onClick={() => setActiveSearchTab("posts")}
          className={`py-2 text-sm font-medium rounded-md transition-colors ${
            activeSearchTab === "posts" ? "bg-background text-foreground shadow" : "text-muted-foreground hover:bg-background/20"
          }`}
        >
          Board Listings
        </button>
      </div>

      <form onSubmit={handleSearchSubmit} className="mb-6 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={activeSearchTab === "musicians" ? "Search stage names, bio tags..." : "Search board topics..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-11"
          />
        </div>
        <Button type="submit" className="h-11">Search</Button>
      </form>

      <div className="mb-6 rounded-xl border border-border/50 bg-card p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          <span className="flex items-center gap-1.5"><SlidersHorizontal className="h-3 w-3" /> Filters</span>
          <button type="button" onClick={clearFilters} className="text-primary hover:underline">Reset</button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <select
            value={selectedInstrument}
            onChange={(e) => setSelectedInstrument(e.target.value)}
            className="rounded-md border border-input bg-background py-1.5 px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">Instrument</option>
            <option value="Guitar">Guitar</option>
            <option value="Drums">Drums</option>
            <option value="Vocals">Vocals</option>
            <option value="Bass">Bass</option>
            <option value="Keys">Keys</option>
          </select>

          <select
            value={selectedGenre}
            onChange={(e) => setSelectedGenre(e.target.value)}
            className="rounded-md border border-input bg-background py-1.5 px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">Genre</option>
            <option value="Rock">Rock</option>
            <option value="Indie">Indie</option>
            <option value="Jazz">Jazz</option>
            <option value="Electronic">Electronic</option>
            <option value="Metal">Metal</option>
          </select>

          {activeSearchTab === "musicians" ? (
            <select
              value={selectedExperience}
              onChange={(e) => setSelectedExperience(e.target.value)}
              className="rounded-md border border-input bg-background py-1.5 px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">Experience</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="professional">Professional</option>
            </select>
          ) : (
            <div className="text-muted-foreground text-[10px] flex items-center justify-center border border-dashed rounded bg-muted/25">
              Active Board
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : activeSearchTab === "musicians" ? (
        <div className="space-y-4">
          {musicians.length === 0 ? (
            <NoResultsFound onAddMockData={addMockMusiciansToState} />
          ) : (
            musicians.map((m) => (
              <div key={m.id} className="rounded-xl border border-border/50 bg-card p-5 shadow-sm space-y-3 hover:border-primary/20 transition-all">
                <div className="flex items-start gap-3">
                  <div className="h-11 w-11 rounded-full overflow-hidden border border-border bg-muted flex items-center justify-center">
                    {m.avatar_url ? (
                      <img src={m.avatar_url} alt={m.display_name} className="h-full w-full object-cover" />
                    ) : (
                      <UserIcon className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground text-sm leading-tight">{m.display_name}</h3>
                    {m.location && (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                        <MapPin className="h-3 w-3" /> {m.location}
                      </span>
                    )}
                  </div>
                  <Button size="sm" onClick={() => initiateChat(m.user_id)} className="h-8 gap-1.5 text-xs">
                    Message
                  </Button>
                </div>

                {m.bio && <p className="text-xs text-muted-foreground line-clamp-2">{m.bio}</p>}

                <div className="flex flex-wrap gap-1 pt-1.5 border-t border-border/40">
                  {m.experience_level && (
                    <span className="rounded bg-primary/10 px-2 py-0.5 text-[9px] font-semibold text-primary capitalize">
                      {m.experience_level}
                    </span>
                  )}
                  {m.instruments?.map((inst: string) => (
                    <span key={inst} className="rounded bg-secondary px-2 py-0.5 text-[9px] font-medium text-secondary-foreground">
                      {inst}
                    </span>
                  ))}
                  {m.genres?.map((g: string) => (
                    <span key={g} className="rounded bg-accent/10 px-2 py-0.5 text-[9px] font-medium text-accent">
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {posts.length === 0 ? (
            <NoResultsFound onAddMockData={addMockListingsToState} />
          ) : (
            posts.map((p) => (
              <div key={p.id} className="rounded-xl border border-border/50 bg-card p-5 shadow-sm space-y-3 hover:border-primary/20 transition-all">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded bg-accent/10 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-accent uppercase">
                    {p.post_type?.replace(/_/g, " ")}
                  </span>
                  {p.location && (
                    <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                      <MapPin className="h-3 w-3" /> {p.location}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-bold text-foreground text-sm">{p.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{p.description}</p>
                </div>

                <div className="flex flex-wrap gap-1 pt-1 border-t border-border/40">
                  {p.instruments_needed?.map((inst: string) => (
                    <span key={inst} className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-medium text-primary">
                      {inst}
                    </span>
                  ))}
                  {p.genres?.map((g: string) => (
                    <span key={g} className="rounded bg-secondary px-1.5 py-0.5 text-[9px] font-medium text-secondary-foreground">
                      {g}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-foreground">By {p.profile?.display_name}</span>
                  </div>
                  <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5" onClick={() => initiateChat(p.user_id)}>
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

function NoResultsFound({ onAddMockData }: { onAddMockData: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center rounded-xl border border-dashed border-border bg-card/40">
      <Sparkles className="h-7 w-7 text-primary/70 animate-pulse mb-2.5" />
      <h3 className="font-semibold text-foreground text-sm">No Match Found</h3>
      <p className="text-xs text-muted-foreground mt-1 max-w-xs mb-4">
        Try modifying your filters, or load sample musicians for sandbox testing.
      </p>
      <Button size="sm" variant="outline" onClick={onAddMockData} className="text-xs">
        Load Sandbox Musician Demos
      </Button>
    </div>
  );
}
