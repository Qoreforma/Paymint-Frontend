import React, { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Trophy,
  Crown,
  Medal,
  Clock,
  RefreshCw,
  SlidersHorizontal,
  Lock,
  Check,
  ExternalLink,
  Flame,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import BackButton from "@/components/Authentication/BackButton";
import Loader from "@/components/Loader";
import EmptyState from "@/components/dashboard/EmptyState";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  getLeaderboardData,
  LeaderboardResponseData,
  StandingsItem,
  LeagueNavigation,
} from "@/lib/api/dashboard-apis/leaderboardApi";

const HOW_IT_WORKS_URL = "https://paymint.com.ng/leagues";

const LEAGUE_THEMES: Record<
  string,
  {
    gradient: string;
    ring: string;
    glow: string;
    badgeBg: string;
    text: string;
    border: string;
  }
> = {
  bronze: {
    gradient: "from-amber-600 via-orange-700 to-amber-800",
    ring: "ring-amber-400/70",
    glow: "shadow-[0_0_20px_rgba(217,119,6,0.35)]",
    badgeBg: "bg-amber-50 text-amber-800 border-amber-200",
    text: "text-amber-700",
    border: "border-amber-400",
  },
  silver: {
    gradient: "from-slate-400 via-slate-500 to-slate-600",
    ring: "ring-slate-400/70",
    glow: "shadow-[0_0_20px_rgba(100,116,139,0.35)]",
    badgeBg: "bg-slate-100 text-slate-700 border-slate-300",
    text: "text-slate-700",
    border: "border-slate-400",
  },
  gold: {
    gradient: "from-yellow-400 via-amber-500 to-yellow-600",
    ring: "ring-yellow-400/80",
    glow: "shadow-[0_0_22px_rgba(234,179,8,0.45)]",
    badgeBg: "bg-yellow-50 text-yellow-800 border-yellow-300",
    text: "text-amber-600",
    border: "border-yellow-400",
  },
  platinum: {
    gradient: "from-cyan-500 via-sky-600 to-blue-700",
    ring: "ring-cyan-400/80",
    glow: "shadow-[0_0_22px_rgba(6,182,212,0.4)]",
    badgeBg: "bg-cyan-50 text-cyan-800 border-cyan-200",
    text: "text-cyan-700",
    border: "border-cyan-400",
  },
  diamond: {
    gradient: "from-indigo-500 via-blue-600 to-violet-700",
    ring: "ring-indigo-400/80",
    glow: "shadow-[0_0_24px_rgba(99,102,241,0.45)]",
    badgeBg: "bg-indigo-50 text-indigo-800 border-indigo-200",
    text: "text-indigo-700",
    border: "border-indigo-400",
  },
};

const getLeagueTheme = (leagueKey?: string) => {
  const key = (leagueKey || "").toLowerCase();
  return (
    LEAGUE_THEMES[key] || {
      gradient: "from-[var(--brand,#0B45C8)] to-indigo-700",
      ring: "ring-blue-400/70",
      glow: "shadow-[0_0_20px_rgba(11,69,200,0.35)]",
      badgeBg: "bg-blue-50 text-blue-800 border-blue-200",
      text: "text-[var(--brand,#0B45C8)]",
      border: "border-blue-500",
    }
  );
};

const formatCompactTimeLeft = (endsAt?: string) => {
  if (!endsAt) return "";
  const diff = new Date(endsAt).getTime() - Date.now();
  if (diff <= 0) return "Ended";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
};

export const LeaderboardPage: React.FC = () => {
  const [selectedLeague, setSelectedLeague] = useState<string | undefined>(undefined);
  const [selectedCategory, setSelectedCategory] = useState<string>("overall");
  const [filterOpen, setFilterOpen] = useState(false);
  const [timeLeftLabel, setTimeLeftLabel] = useState("");

  const {
    data,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useQuery<LeaderboardResponseData>({
    queryKey: ["leaderboard", selectedLeague, selectedCategory],
    queryFn: () =>
      getLeaderboardData({
        league: selectedLeague,
        category: selectedCategory,
      }),
    refetchInterval: 30_000,
    staleTime: 15_000,
  });

  useEffect(() => {
    if (!data?.season?.endsAt) return;
    setTimeLeftLabel(formatCompactTimeLeft(data.season.endsAt));
    const timer = setInterval(() => {
      setTimeLeftLabel(formatCompactTimeLeft(data.season?.endsAt));
    }, 30_000);
    return () => clearInterval(timer);
  }, [data?.season?.endsAt]);

  const sortedLeagues = useMemo(() => {
    const list = data?.navigation?.activeLeagues || [];
    return [...list].sort((a, b) => a.minVolume - b.minVolume);
  }, [data?.navigation?.activeLeagues]);

  if (isLoading) {
    return (
      <div className="w-full max-w-[780px] mx-auto py-16 flex flex-col items-center justify-center">
        <Loader className="w-full h-full" />
        <p className="text-slate-400 text-sm mt-3 animate-pulse">Loading leaderboard...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full max-w-[780px] mx-auto">
        <EmptyState
          text="Unable to load leaderboard. Please check your connection and try again."
          showBackBtn
        />
        <div className="flex justify-center mt-4">
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-[var(--brand)] text-white text-sm rounded-lg hover:opacity-90 transition font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (data.state === "disabled") {
    return (
      <div className="w-full max-w-[780px] mx-auto">
        <div className="flex items-center mb-6 mt-2 md:hidden fixed top-2 w-full max-w-[360px] mx-auto right-0 left-0 z-10 backdrop-blur-[2px] px-5">
          <BackButton icon href="/dashboard" />
          <p className="text-[#667085] font-medium text-xl w-full text-center mr-6">Leaderboard</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md mx-auto shadow-xs my-12">
          <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-200">
            <Clock className="w-7 h-7 text-amber-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-2">Leaderboard Offline</h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            The leaderboard is temporarily paused for maintenance. Keep transacting as usual!
          </p>
          <BackButton icon href="/dashboard" className="inline-block" />
        </div>
      </div>
    );
  }

  if (data.state === "no_active_season") {
    return (
      <div className="w-full max-w-[780px] mx-auto">
        <div className="flex items-center mb-6 mt-2 md:hidden fixed top-2 w-full max-w-[360px] mx-auto right-0 left-0 z-10 backdrop-blur-[2px] px-5">
          <BackButton icon href="/dashboard" />
          <p className="text-[#667085] font-medium text-xl w-full text-center mr-6">Leaderboard</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md mx-auto shadow-xs my-12">
          <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-200">
            <Trophy className="w-7 h-7 text-[var(--brand,#0B45C8)]" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-2">No Active Season</h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            A new season will begin shortly. Your transactions will automatically place you into your league once it starts.
          </p>
          <div className="flex items-center justify-center gap-3">
            <BackButton icon href="/dashboard" className="inline-block" />
            <a
              href={HOW_IT_WORKS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[var(--brand,#0B45C8)] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition"
            >
              How it works
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  const { season, userState, navigation, standings } = data;
  const myLeagueKey = (userState.myLeague || "").toLowerCase();
  const viewingLeagueKey = (userState.viewingLeague || myLeagueKey || sortedLeagues[0]?.leagueKey || "").toLowerCase();

  const myLeagueIndex = sortedLeagues.findIndex((l) => l.leagueKey.toLowerCase() === myLeagueKey);
  const effectiveUnlockedMaxIndex = myLeagueIndex >= 0 ? myLeagueIndex : 0;

  const viewingLeagueObj = sortedLeagues.find((l) => l.leagueKey.toLowerCase() === viewingLeagueKey);
  const viewingTheme = getLeagueTheme(viewingLeagueKey);
  const isBrowsingOtherLeague =
    myLeagueKey !== "unranked" && viewingLeagueKey !== myLeagueKey;

  const activeCategoryName =
    selectedCategory === "overall"
      ? "Overall"
      : navigation.activeCategories.find((c) => c.categoryKey === selectedCategory)?.displayName ||
        selectedCategory;

  const hasCustomFilter = selectedCategory !== "overall" || Boolean(selectedLeague);

  const showPodium = standings.length >= 3;
  const podiumFirst = standings[0];
  const podiumSecond = standings[1];
  const podiumThird = standings[2];
  const listStandings = showPodium ? standings.slice(3) : standings;

  const userInStandings = standings.some((s) => s.isCurrentUser);

  return (
    <div className="w-full max-w-[780px] mx-auto pb-16">
      {/* Mobile Top Header */}
      <div className="flex items-center justify-between mb-4 mt-2 md:hidden fixed top-2 w-full max-w-[380px] mx-auto right-0 left-0 z-20 backdrop-blur-[2px] px-4">
        <BackButton icon href="/dashboard" />
        <p className="text-[#667085] font-semibold text-lg">Leaderboard</p>
        <a
          href={HOW_IT_WORKS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-[var(--brand,#0B45C8)] flex items-center gap-1"
        >
          How it works
          <ExternalLink className="size-3" />
        </a>
      </div>

      {/* Compact Desktop Header */}
      <div className="flex items-center justify-between mb-5 max-md:hidden">
        <h1 className="text-slate-900 text-2xl font-bold tracking-tight flex items-center gap-2">
          Leaderboard
        </h1>
        <div className="flex items-center gap-2">
          <a
            href={HOW_IT_WORKS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--brand,#0B45C8)] bg-blue-50/80 border border-blue-200/80 rounded-lg hover:bg-blue-100/70 transition"
          >
            <span>How ranking works</span>
            <ExternalLink className="size-3.5" />
          </a>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition"
            title="Refresh rankings"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin text-blue-600")} />
            <span>{isFetching ? "Updating..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* State Notice (Only when recalculating or closed) */}
      {data.state === "recalculating" && (
        <div className="mb-4 px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2.5 text-amber-800 text-xs">
          <Flame className="size-4 text-amber-600 shrink-0 animate-pulse" />
          <span>Rankings are updating with recent transactions.</span>
        </div>
      )}

      {data.state === "closed" && (
        <div className="mb-4 px-3.5 py-2.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-2.5 text-blue-900 text-xs">
          <Clock className="size-4 text-blue-600 shrink-0" />
          <span>Season ended — final verification is underway.</span>
        </div>
      )}

      {/* Main League Progression & Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 md:p-6 mb-5 shadow-xs">
        {/* Straight-Line League Badges (Unlocked -> Current Highlight -> Locked) */}
        {sortedLeagues.length > 0 && (
          <div className="flex items-center justify-center gap-3 sm:gap-5 overflow-x-auto py-2 px-1 scrollbar-none mb-4">
            {sortedLeagues.map((league: LeagueNavigation, idx: number) => {
              const key = league.leagueKey.toLowerCase();
              const isCurrentUserLeague = key === myLeagueKey;
              const isUnlocked = idx <= effectiveUnlockedMaxIndex;
              const isViewing = key === viewingLeagueKey;
              const theme = getLeagueTheme(key);
              const shortLabel = league.displayName.replace(/\s+League$/i, "");

              return (
                <button
                  key={league.leagueKey}
                  type="button"
                  onClick={() => setSelectedLeague(league.leagueKey)}
                  title={
                    isUnlocked
                      ? `${league.displayName}${isCurrentUserLeague ? " (Your Current League)" : ""}`
                      : `${league.displayName} (Locked — Min ₦${league.minVolume.toLocaleString()})`
                  }
                  className={cn(
                    "group flex flex-col items-center gap-1.5 shrink-0 transition-all cursor-pointer focus:outline-none px-2 py-1.5 rounded-xl",
                    isCurrentUserLeague &&
                      "bg-blue-50/90 ring-2 ring-[var(--brand,#0B45C8)] shadow-[0_0_18px_rgba(11,69,200,0.22)]",
                    !isCurrentUserLeague && isViewing && "bg-slate-100 ring-1 ring-slate-300",
                    !isCurrentUserLeague && !isViewing && "hover:bg-slate-50"
                  )}
                >
                  <div
                    className={cn(
                      "relative size-12 sm:size-14 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105",
                      isUnlocked
                        ? cn("bg-gradient-to-br text-white shadow-sm", theme.gradient, isCurrentUserLeague && theme.glow)
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                    )}
                  >
                    {isUnlocked ? (
                      <Shield className="size-6 sm:size-7 fill-white/20 stroke-[2]" />
                    ) : (
                      <Lock className="size-5 sm:size-6 text-slate-400" />
                    )}

                    {/* Active indicator dot for user's current league */}
                    {isCurrentUserLeague && (
                      <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-[var(--brand,#0B45C8)] text-white text-[9px] font-bold uppercase tracking-wide shadow-xs border-2 border-white">
                        You
                      </span>
                    )}
                  </div>

                  <span
                    className={cn(
                      "text-[11px] font-semibold tracking-tight",
                      isCurrentUserLeague
                        ? "text-[var(--brand,#0B45C8)] font-bold"
                        : isUnlocked
                        ? "text-slate-700"
                        : "text-slate-400"
                    )}
                  >
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Big Centered Current/Viewing League Title + Subtle Time Left + Filter Button */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {viewingLeagueObj?.displayName || `${viewingLeagueKey} League`}
            </h2>
            {!isUnlockedView(sortedLeagues, viewingLeagueKey, effectiveUnlockedMaxIndex) && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                <Lock className="size-3" />
                Locked
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-2.5 mt-1.5 flex-wrap">
            {season && (
              <span className="text-xs font-semibold text-slate-500">
                {data.state === "closed" ? "Season closed" : timeLeftLabel || "Active"}
              </span>
            )}

            {userState.rank && !isBrowsingOtherLeague && (
              <>
                <span className="text-slate-300">•</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border",
                    viewingTheme.badgeBg
                  )}
                >
                  Your Rank #{userState.rank} · {userState.points.toLocaleString()} pts
                </span>
              </>
            )}

            {isBrowsingOtherLeague && (
              <>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedLeague(undefined)}
                  className="text-xs font-bold text-[var(--brand,#0B45C8)] hover:underline cursor-pointer"
                >
                  Back to your {myLeagueKey} league
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Leaderboard Rankings Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        {/* Standings Toolbar with Filter Icon */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/60">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="size-4 text-amber-500 shrink-0" />
            <span className="text-sm font-bold text-slate-800 truncate">
              {activeCategoryName} Rankings
            </span>
            {hasCustomFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("overall");
                  setSelectedLeague(undefined);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[var(--brand,#0B45C8)] text-[11px] font-semibold hover:bg-blue-100 cursor-pointer shrink-0"
                title="Reset filters"
              >
                <span>Reset</span>
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Filter Icon Popover */}
          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer shrink-0",
                  hasCustomFilter
                    ? "bg-[var(--brand,#0B45C8)] text-white border-transparent shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                )}
                aria-label="Filter leaderboard by category or league"
              >
                <SlidersHorizontal className="size-3.5" />
                <span>Filter</span>
              </button>
            </PopoverTrigger>

            <PopoverContent
              align="end"
              className="w-72 sm:w-80 bg-white border border-slate-200 rounded-2xl p-4 shadow-xl"
            >
              <div className="space-y-4">
                {/* Category Filter */}
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Filter by Category
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory("overall");
                        setFilterOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer",
                        selectedCategory === "overall"
                          ? "bg-slate-900 text-white"
                          : "text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      <span>Overall (All Activity)</span>
                      {selectedCategory === "overall" && <Check className="size-3.5" />}
                    </button>

                    {navigation.activeCategories.map((cat) => {
                      const active = selectedCategory === cat.categoryKey;
                      return (
                        <button
                          key={cat.categoryKey}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.categoryKey);
                            setFilterOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer",
                            active
                              ? "bg-slate-900 text-white"
                              : "text-slate-700 hover:bg-slate-100"
                          )}
                        >
                          <span className="truncate">{cat.displayName}</span>
                          {active && <Check className="size-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* League Filter */}
                {sortedLeagues.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Filter by League
                    </div>
                    <div className="space-y-1">
                      {sortedLeagues.map((league, idx) => {
                        const key = league.leagueKey.toLowerCase();
                        const isMyLeague = key === myLeagueKey;
                        const isViewing = key === viewingLeagueKey;
                        const isUnlocked = idx <= effectiveUnlockedMaxIndex;

                        return (
                          <button
                            key={league.leagueKey}
                            type="button"
                            onClick={() => {
                              setSelectedLeague(league.leagueKey);
                              setFilterOpen(false);
                            }}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer",
                              isViewing
                                ? "bg-blue-50 text-[var(--brand,#0B45C8)] font-bold border border-blue-200"
                                : "text-slate-700 hover:bg-slate-100"
                            )}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {!isUnlocked && <Lock className="size-3 text-slate-400 shrink-0" />}
                              <span className="truncate">{league.displayName}</span>
                              {isMyLeague && (
                                <span className="px-1.5 py-0.2 rounded-full bg-[var(--brand,#0B45C8)] text-white text-[9px] font-bold uppercase">
                                  Current
                                </span>
                              )}
                            </div>
                            {isViewing && <Check className="size-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Standings Content */}
        {standings.length === 0 ? (
          <div className="py-14 px-4 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400">
              <Trophy className="size-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">No rankings yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Complete a qualifying transaction to take the #1 spot in this league.
            </p>
          </div>
        ) : (
          <div>
            {/* Top 3 Podium (when 3 or more ranked users exist) */}
            {showPodium && (
              <div className="px-4 sm:px-6 pt-6 pb-5 bg-gradient-to-b from-slate-50/90 to-white border-b border-slate-100">
                <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end max-w-xl mx-auto">
                  {/* #2 Silver */}
                  <PodiumCard item={podiumSecond} place={2} />
                  {/* #1 Gold (Elevated Center) */}
                  <PodiumCard item={podiumFirst} place={1} />
                  {/* #3 Bronze */}
                  <PodiumCard item={podiumThird} place={3} />
                </div>
              </div>
            )}

            {/* Ranked Rows (#4+ when podium shown, or #1+ when <3 users) */}
            <div className="divide-y divide-slate-100">
              {listStandings.map((item: StandingsItem) => (
                <div
                  key={`${item.rank}-${item.displayName}`}
                  className={cn(
                    "px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 transition",
                    item.isCurrentUser
                      ? "bg-blue-50/80 border-l-4 border-l-[var(--brand,#0B45C8)]"
                      : "hover:bg-slate-50/70"
                  )}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Rank Number / Medal */}
                    <div className="w-8 shrink-0 flex items-center justify-center">
                      {item.rank === 1 ? (
                        <div className="size-8 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center">
                          <Crown className="size-4 text-amber-600 fill-amber-500" />
                        </div>
                      ) : item.rank === 2 ? (
                        <div className="size-8 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center">
                          <Medal className="size-4 text-slate-600 fill-slate-400" />
                        </div>
                      ) : item.rank === 3 ? (
                        <div className="size-8 rounded-full bg-orange-100 border border-orange-300 flex items-center justify-center">
                          <Medal className="size-4 text-orange-700 fill-orange-500" />
                        </div>
                      ) : (
                        <span className="text-sm font-bold font-mono text-slate-500">
                          {String(item.rank).padStart(2, "0")}
                        </span>
                      )}
                    </div>

                    {/* Avatar */}
                    <div
                      className="size-10 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 select-none shadow-xs"
                      style={{ backgroundColor: item.avatar?.color || "#0B45C8" }}
                    >
                      {item.avatar?.initials || "U"}
                    </div>

                    {/* Name + You Badge */}
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                        {item.displayName}
                      </span>
                      {item.isCurrentUser && (
                        <span className="px-2 py-0.5 bg-[var(--brand,#0B45C8)] text-white text-[10px] font-bold rounded-full uppercase tracking-wider shrink-0">
                          You
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Points */}
                  <div className="text-right shrink-0">
                    <span className="text-base sm:text-lg font-extrabold text-slate-900 font-mono">
                      {item.points.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400 ml-1">PTS</span>
                  </div>
                </div>
              ))}
            </div>

            {/* If user is ranked below Top-N, show their current position bar at bottom */}
            {!userInStandings && userState.rank && !isBrowsingOtherLeague && (
              <div className="px-4 sm:px-6 py-3.5 bg-blue-50/90 border-t-2 border-blue-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-extrabold font-mono text-[var(--brand,#0B45C8)]">
                    #{userState.rank}
                  </span>
                  <span className="text-sm font-bold text-slate-900">Your Position</span>
                  {userState.pointsToNextRank && userState.pointsToNextRank > 0 && (
                    <span className="text-xs text-slate-500 hidden sm:inline">
                      (+{userState.pointsToNextRank} pts to next rank)
                    </span>
                  )}
                </div>
                <span className="text-sm font-extrabold font-mono text-[var(--brand,#0B45C8)]">
                  {userState.points.toLocaleString()} PTS
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Subtle Bottom Landing Link for Mobile Visibility */}
      <div className="mt-4 flex items-center justify-center md:hidden">
        <a
          href={HOW_IT_WORKS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[var(--brand,#0B45C8)]"
        >
          <Sparkles className="size-3.5 text-amber-500" />
          <span>See how PayMint Leagues & Ranking work</span>
          <ExternalLink className="size-3" />
        </a>
      </div>
    </div>
  );
};

function isUnlockedView(
  sortedLeagues: LeagueNavigation[],
  viewingKey: string,
  unlockedMaxIdx: number
): boolean {
  const idx = sortedLeagues.findIndex((l) => l.leagueKey.toLowerCase() === viewingKey);
  if (idx === -1) return true;
  return idx <= unlockedMaxIdx;
}

const PodiumCard: React.FC<{ item: StandingsItem; place: 1 | 2 | 3 }> = ({ item, place }) => {
  const isFirst = place === 1;
  const ringClass =
    place === 1
      ? "ring-4 ring-amber-400"
      : place === 2
      ? "ring-3 ring-slate-300"
      : "ring-3 ring-orange-300";

  const badgeBg =
    place === 1
      ? "bg-amber-400 text-amber-950"
      : place === 2
      ? "bg-slate-300 text-slate-800"
      : "bg-orange-300 text-orange-950";

  return (
    <div
      className={cn(
        "flex flex-col items-center text-center rounded-2xl px-2 py-3 transition",
        isFirst ? "bg-amber-50/70 border border-amber-200/80 pb-4 -mt-2 shadow-xs" : "bg-slate-50/70 border border-slate-100",
        item.isCurrentUser && "ring-2 ring-[var(--brand,#0B45C8)]"
      )}
    >
      {/* Crown / Rank Pill */}
      <div className="mb-1.5 flex items-center justify-center h-5">
        {isFirst ? (
          <Crown className="size-5 text-amber-500 fill-amber-400" />
        ) : (
          <span className="text-[11px] font-bold text-slate-400">#{place}</span>
        )}
      </div>

      {/* Avatar */}
      <div className="relative mb-2">
        <div
          className={cn(
            "rounded-full flex items-center justify-center text-white font-bold select-none shadow-sm",
            isFirst ? "size-14 sm:size-16 text-base" : "size-11 sm:size-12 text-xs",
            ringClass
          )}
          style={{ backgroundColor: item.avatar?.color || "#0B45C8" }}
        >
          {item.avatar?.initials || "U"}
        </div>
        <span
          className={cn(
            "absolute -bottom-1.5 left-1/2 -translate-x-1/2 size-5 rounded-full text-[10px] font-black flex items-center justify-center border-2 border-white shadow-xs",
            badgeBg
          )}
        >
          {place}
        </span>
      </div>

      {/* Name */}
      <div className="w-full px-1 mt-1">
        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
          {item.displayName}
        </p>
        {item.isCurrentUser && (
          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded-full bg-[var(--brand,#0B45C8)] text-white text-[9px] font-bold uppercase">
            You
          </span>
        )}
      </div>

      {/* Points */}
      <div className="mt-1.5">
        <span className={cn("font-extrabold font-mono text-slate-900", isFirst ? "text-base" : "text-sm")}>
          {item.points.toLocaleString()}
        </span>
        <span className="text-[10px] font-semibold text-slate-400 ml-0.5">pts</span>
      </div>
    </div>
  );
};

export default LeaderboardPage;
