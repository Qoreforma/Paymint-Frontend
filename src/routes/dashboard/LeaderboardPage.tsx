import React, { useState, useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Trophy,
  Crown,
  Clock,
  RefreshCw,
  SlidersHorizontal,
  Lock,
  Check,
  ExternalLink,
  Flame,
  Shield,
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
    badgeBg: string;
    dot: string;
  }
> = {
  bronze: {
    gradient: "from-amber-600 via-orange-700 to-amber-800",
    badgeBg: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-600",
  },
  silver: {
    gradient: "from-slate-400 via-slate-500 to-slate-600",
    badgeBg: "bg-slate-100 text-slate-700 border-slate-300",
    dot: "bg-slate-500",
  },
  gold: {
    gradient: "from-yellow-400 via-amber-500 to-yellow-600",
    badgeBg: "bg-yellow-50 text-yellow-800 border-yellow-300",
    dot: "bg-amber-500",
  },
  platinum: {
    gradient: "from-cyan-500 via-sky-600 to-blue-700",
    badgeBg: "bg-cyan-50 text-cyan-800 border-cyan-200",
    dot: "bg-cyan-600",
  },
  diamond: {
    gradient: "from-indigo-500 via-blue-600 to-violet-700",
    badgeBg: "bg-indigo-50 text-indigo-800 border-indigo-200",
    dot: "bg-indigo-600",
  },
};

const getLeagueTheme = (leagueKey?: string) => {
  const key = (leagueKey || "").toLowerCase();
  return (
    LEAGUE_THEMES[key] || {
      gradient: "from-[var(--brand,#0B45C8)] to-indigo-700",
      badgeBg: "bg-blue-50 text-blue-800 border-blue-200",
      dot: "bg-[var(--brand,#0B45C8)]",
    }
  );
};

const formatCompactNaira = (amount: number) => {
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000;
    return `₦${Number.isInteger(val) ? val : val.toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    const val = amount / 1_000;
    return `₦${Number.isInteger(val) ? val : val.toFixed(1)}k`;
  }
  return `₦${amount.toLocaleString()}`;
};

const formatCountdownText = (endsAt?: string) => {
  if (!endsAt) return "";
  const diff = new Date(endsAt).getTime() - Date.now();
  if (diff <= 0) return "Season ended";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  if (days > 0) return `Ends in ${days}d ${hours}h`;
  if (hours > 0) return `Ends in ${hours}h ${mins}m`;
  return `Ends in ${Math.max(1, mins)}m`;
};

export const LeaderboardPage: React.FC = () => {
  const [selectedLeague, setSelectedLeague] = useState<string | undefined>(undefined);
  const [selectedCategory, setSelectedCategory] = useState<string>("overall");
  const [filterOpen, setFilterOpen] = useState(false);
  const [countdownLabel, setCountdownLabel] = useState("");
  const [isMyRowVisible, setIsMyRowVisible] = useState(true);
  const myRowRef = useRef<HTMLDivElement | null>(null);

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
    setCountdownLabel(formatCountdownText(data.season.endsAt));
    const timer = setInterval(() => {
      setCountdownLabel(formatCountdownText(data.season?.endsAt));
    }, 30_000);
    return () => clearInterval(timer);
  }, [data?.season?.endsAt]);

  const sortedLeagues = useMemo(() => {
    const list = data?.navigation?.activeLeagues || [];
    return [...list].sort((a, b) => a.minVolume - b.minVolume);
  }, [data?.navigation?.activeLeagues]);

  const hasMyRowInDom =
    (data?.standings || []).some((s) => s.isCurrentUser) ||
    (data?.surroundingStandings || []).some((s) => s.isCurrentUser);
  const currentViewingLeague = data?.userState?.viewingLeague;

  const earlyRawMyLeague = (data?.userState?.myLeague || "").toLowerCase();
  const earlyCurrentLeagueKey =
    !earlyRawMyLeague || earlyRawMyLeague === "unranked"
      ? (sortedLeagues[0]?.leagueKey || "bronze").toLowerCase()
      : earlyRawMyLeague;
  const earlyViewingLeagueKey = (
    data?.userState?.viewingLeague ||
    earlyCurrentLeagueKey ||
    sortedLeagues[0]?.leagueKey ||
    "bronze"
  ).toLowerCase();
  const earlyActiveCat =
    selectedCategory === "overall"
      ? null
      : (data?.navigation?.activeCategories || []).find((c) => c.categoryKey === selectedCategory);
  const earlyIsViewingMyLeague =
    earlyViewingLeagueKey === earlyCurrentLeagueKey ||
    earlyActiveCat?.rewardScope === "platform_wide";

  const showFloatingRankBar = Boolean(
    data &&
    data.state !== "disabled" &&
    data.state !== "no_active_season" &&
    data.userState?.rank &&
    earlyIsViewingMyLeague &&
    (!hasMyRowInDom || !isMyRowVisible)
  );

  useEffect(() => {
    const el = myRowRef.current;
    if (!hasMyRowInDom || !el || typeof IntersectionObserver === "undefined") {
      setIsMyRowVisible(false);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsMyRowVisible(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMyRowInDom, data?.standings, data?.surroundingStandings, currentViewingLeague, selectedCategory]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("paymint:leaderboard-bar", { detail: { visible: showFloatingRankBar } })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("paymint:leaderboard-bar", { detail: { visible: false } })
      );
    };
  }, [showFloatingRankBar]);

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
      <div className="w-full max-w-[780px] mx-auto -mx-1 md:mx-auto">
        <MobileHeaderBar />
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md mx-auto shadow-xs my-8">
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
      <div className="w-full max-w-[780px] mx-auto -mx-1 md:mx-auto">
        <MobileHeaderBar />
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md mx-auto shadow-xs my-8">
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
              How ranking works
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  const { season, userState, navigation, standings, surroundingStandings } = data;
  const rawMyLeague = (userState.myLeague || "").toLowerCase();
  const isUnranked = !rawMyLeague || rawMyLeague === "unranked";
  const currentLeagueKey = isUnranked
    ? (sortedLeagues[0]?.leagueKey || "bronze").toLowerCase()
    : rawMyLeague;

  const viewingLeagueKey = (
    userState.viewingLeague || currentLeagueKey || sortedLeagues[0]?.leagueKey || "bronze"
  ).toLowerCase();

  const currentLeagueIdx = Math.max(
    0,
    sortedLeagues.findIndex((l) => l.leagueKey.toLowerCase() === currentLeagueKey)
  );
  const currentLeagueObj = sortedLeagues[currentLeagueIdx];
  const nextLeagueObj =
    currentLeagueIdx + 1 < sortedLeagues.length ? sortedLeagues[currentLeagueIdx + 1] : null;

  const currentTheme = getLeagueTheme(currentLeagueKey);

  // Real volume progress toward next league tier
  let segmentProgressPct = 0;
  let remainingToNextVolume = 0;
  if (currentLeagueObj && nextLeagueObj) {
    const startVol = currentLeagueObj.minVolume || 0;
    const targetVol = nextLeagueObj.minVolume;
    const span = Math.max(1, targetVol - startVol);
    segmentProgressPct = Math.min(100, Math.max(0, ((userState.volume - startVol) / span) * 100));
    remainingToNextVolume = Math.max(0, targetVol - userState.volume);
  }

  // Track leagues: show up to 4 visible nodes centered around current league if there are many, or all if <= 5
  const trackLeagues = sortedLeagues;

  const activeCategoryObj =
    selectedCategory === "overall"
      ? null
      : navigation.activeCategories.find((c) => c.categoryKey === selectedCategory);
  const activeCategoryName = activeCategoryObj?.displayName || "Overall";
  const activeRankBy: "points" | "volume" | "count" =
    activeCategoryObj?.rankBy === "volume" || activeCategoryObj?.rankBy === "count"
      ? activeCategoryObj.rankBy
      : "points";
  const hasCategoryFilter = selectedCategory !== "overall";

  const showPodium = standings.length >= 3;
  const podiumFirst = standings[0];
  const podiumSecond = standings[1];
  const podiumThird = standings[2];
  const listStandings = showPodium ? standings.slice(3) : standings;

  return (
    <div className="w-full max-w-[780px] -mx-1 md:mx-auto pb-8">
      {/* Mobile In-Flow Sticky Header (covers parent pt-5 so scrolled content never peeks above) */}
      <MobileHeaderBar onRefresh={() => refetch()} isFetching={isFetching} />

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

      {/* Compact League Status & Progress Track Card (Non-clickable progression display) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 mb-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "size-11 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shrink-0 shadow-xs",
              currentTheme.gradient
            )}
          >
            <Shield className="size-6 fill-white/20" />
          </div>
          <div className="flex flex-col items-start gap-1 min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {currentLeagueObj?.displayName || "Bronze League"}
            </h2>
            {season && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 text-xs font-bold">
                <Clock className="size-3.5 text-amber-600" />
                <span>{data.state === "closed" ? "Season ended" : countdownLabel || "Active"}</span>
              </div>
            )}
          </div>
        </div>

        <p className="mt-3 w-full text-xs text-slate-500 leading-relaxed">
          {isUnranked
            ? "Transact to enter this season's rankings (resets each season)"
            : nextLeagueObj
              ? `Spend ${formatCompactNaira(remainingToNextVolume)} more this season to unlock ${nextLeagueObj.displayName.replace(/\s+League$/i, "")}`
              : "Highest league unlocked for this season"}
        </p>

        {/* Connected Progress Track (equal columns, fits 360px mobile with zero cutoff) */}
        {trackLeagues.length > 0 && (
          <div className="relative mt-5 w-full">
            {/* Single track line from center of first circle to center of last circle */}
            {trackLeagues.length > 1 && (
              <div
                className={cn(
                  "absolute top-3 h-1 bg-slate-200 rounded-full overflow-hidden",
                  trackLeagues.length === 3 && "left-[16.667%] right-[16.667%]"
                )}
                style={
                  trackLeagues.length !== 3
                    ? {
                      left: `${100 / (2 * trackLeagues.length)}%`,
                      right: `${100 / (2 * trackLeagues.length)}%`,
                    }
                    : undefined
                }
              >
                <div
                  className="h-full bg-[var(--brand,#0B45C8)] transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        0,
                        ((currentLeagueIdx + segmentProgressPct / 100) /
                          Math.max(1, trackLeagues.length - 1)) *
                        100
                      )
                    )}%`,
                  }}
                />
              </div>
            )}

            <div
              className={cn(
                "relative z-10 w-full text-center grid",
                trackLeagues.length === 3 && "grid-cols-3"
              )}
              style={
                trackLeagues.length !== 3
                  ? { gridTemplateColumns: `repeat(${trackLeagues.length}, minmax(0, 1fr))` }
                  : undefined
              }
            >
              {trackLeagues.map((league: LeagueNavigation, idx: number) => {
                const isPast = idx < currentLeagueIdx;
                const isCurrent = idx === currentLeagueIdx;
                const isNext = idx === currentLeagueIdx + 1;
                const isLocked = idx > currentLeagueIdx;
                const shortName = league.displayName.replace(/\s+League$/i, "");

                return (
                  <div key={league.leagueKey} className="flex flex-col items-center px-0.5">
                    {/* Node Circle */}
                    <div
                      className={cn(
                        "size-6 rounded-full flex items-center justify-center border-2 transition-all",
                        isCurrent
                          ? "bg-[var(--brand,#0B45C8)] border-blue-200 ring-4 ring-blue-100 text-white"
                          : isPast
                            ? "bg-[var(--brand,#0B45C8)] border-[var(--brand,#0B45C8)] text-white"
                            : "bg-white border-slate-300 text-slate-400"
                      )}
                    >
                      {isLocked ? (
                        <Lock className="size-3" />
                      ) : isPast ? (
                        <Check className="size-3 stroke-[3]" />
                      ) : (
                        <span className="size-2 rounded-full bg-white" />
                      )}
                    </div>

                    {/* League Name & Real Unlock Rule */}
                    <span
                      className={cn(
                        "mt-2 text-[11px] sm:text-xs font-bold leading-tight",
                        isCurrent
                          ? "text-[var(--brand,#0B45C8)]"
                          : isPast
                            ? "text-slate-700"
                            : "text-slate-400"
                      )}
                    >
                      {shortName}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] mt-0.5 leading-tight",
                        isCurrent
                          ? "text-slate-600 font-semibold"
                          : isNext
                            ? "text-slate-500 font-medium"
                            : "text-slate-400"
                      )}
                    >
                      {isCurrent
                        ? isUnranked
                          ? "Starting tier"
                          : "You're here"
                        : isPast
                          ? "Unlocked"
                          : `Min ${formatCompactNaira(league.minVolume)}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Single Place to Switch Leagues + Inline Actions on Desktop */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
        {sortedLeagues.length > 0 ? (
          <div
            className={cn(
              "grid gap-2 w-full sm:flex sm:flex-wrap sm:w-auto",
              sortedLeagues.length <= 3 ? "grid-cols-3" : "grid-cols-3"
            )}
          >
            {sortedLeagues.map((league) => {
              const key = league.leagueKey.toLowerCase();
              const isViewing = key === viewingLeagueKey;
              const isMine = !isUnranked && key === currentLeagueKey;
              const shortName = league.displayName.replace(/\s+League$/i, "");

              return (
                <button
                  key={league.leagueKey}
                  type="button"
                  onClick={() => setSelectedLeague(league.leagueKey)}
                  className={cn(
                    "px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer inline-flex items-center justify-center gap-1.5 border",
                    isViewing
                      ? "bg-[var(--brand,#0B45C8)] text-white border-transparent shadow-xs"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  )}
                >
                  <span>{shortName}</span>
                  {isMine && (
                    <span
                      className={cn(
                        "px-1.5 py-0.2 rounded-full text-[9px] font-bold uppercase",
                        isViewing
                          ? "bg-white/20 text-white"
                          : "bg-blue-50 text-[var(--brand,#0B45C8)]"
                      )}
                    >
                      You
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        <div className="hidden md:flex items-center gap-2 shrink-0">
          <a
            href={HOW_IT_WORKS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--brand,#0B45C8)] bg-blue-50/90 border border-blue-200/80 rounded-xl hover:bg-blue-100/70 transition"
          >
            <span>How ranking works</span>
            <ExternalLink className="size-3.5" />
          </a>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer transition"
            title="Refresh rankings"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin text-blue-600")} />
            <span>{isFetching ? "Updating..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Main Rankings Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        {/* Standings Toolbar with Category-Only Filter */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/60">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="size-4 text-amber-500 shrink-0" />
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-800 truncate block">
                {hasCategoryFilter ? activeCategoryName : "Overall Standings"}
              </span>
              {hasCategoryFilter && (
                <span className="text-[11px] text-slate-400 font-medium block">
                  {activeRankBy === "volume"
                    ? "Ranked by spend volume"
                    : activeRankBy === "count"
                      ? "Ranked by transaction count"
                      : "Ranked by points"}
                </span>
              )}
            </div>
            {hasCategoryFilter && (
              <button
                type="button"
                onClick={() => setSelectedCategory("overall")}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[var(--brand,#0B45C8)] border border-blue-200 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer shrink-0"
                title="Clear category filter"
              >
                <span className="truncate max-w-[140px]">{activeCategoryName}</span>
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Category Filter Icon Popover */}
          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer shrink-0",
                  hasCategoryFilter
                    ? "bg-[var(--brand,#0B45C8)] text-white border-transparent shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                )}
                aria-label="Filter leaderboard by category"
              >
                <SlidersHorizontal className="size-3.5" />
                <span>Filter</span>
              </button>
            </PopoverTrigger>

            <PopoverContent
              align="end"
              className="w-72 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xl"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
                Category
              </div>
              <div className="max-h-60 overflow-y-auto space-y-1 pr-0.5">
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
            {/* Top 3 Podium */}
            {showPodium && (
              <div className="px-2.5 sm:px-6 pt-4 sm:pt-7 pb-3.5 sm:pb-5 bg-gradient-to-b from-slate-50/90 to-white border-b border-slate-100">
                <div className="grid grid-cols-3 gap-1.5 sm:gap-4 items-end max-w-xl mx-auto">
                  <PodiumCard item={podiumSecond} place={2} rankBy={activeRankBy} rowRef={podiumSecond.isCurrentUser ? myRowRef : undefined} />
                  <PodiumCard item={podiumFirst} place={1} rankBy={activeRankBy} rowRef={podiumFirst.isCurrentUser ? myRowRef : undefined} />
                  <PodiumCard item={podiumThird} place={3} rankBy={activeRankBy} rowRef={podiumThird.isCurrentUser ? myRowRef : undefined} />
                </div>
              </div>
            )}

            {/* Ranked Rows (#4+ when podium shown, or #1+ when <3 users) */}
            <div className="divide-y divide-slate-100">
              {listStandings.map((item: StandingsItem) => (
                <RankRow
                  key={`${item.rank}-${item.displayName}`}
                  item={item}
                  rankBy={activeRankBy}
                  rowRef={item.isCurrentUser ? myRowRef : undefined}
                />
              ))}
            </div>

            {/* Gap Divider + Surrounding Ranks (#29, #30 You, #31) when user is ranked below Top-N */}
            {surroundingStandings && surroundingStandings.length > 0 && (
              <div>
                <div className="py-2 bg-slate-50/70 border-y border-slate-100 flex items-center justify-center gap-1.5 text-slate-400">
                  <span className="size-1.5 rounded-full bg-slate-300" />
                  <span className="size-1.5 rounded-full bg-slate-300" />
                  <span className="size-1.5 rounded-full bg-slate-300" />
                </div>
                <div className="divide-y divide-slate-100">
                  {surroundingStandings.map((item: StandingsItem) => (
                    <RankRow
                      key={`sur-${item.rank}-${item.displayName}`}
                      item={item}
                      rankBy={activeRankBy}
                      rowRef={item.isCurrentUser ? myRowRef : undefined}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fixed Bottom Rank Bar (only visible when user's row is out of view on screen) */}
      {showFloatingRankBar && (
        <div className="fixed bottom-4 left-4 right-4 md:left-[288px] md:right-20 z-30 pointer-events-none">
          <div className="max-w-[780px] mx-auto pointer-events-auto bg-blue-50/95 backdrop-blur-md text-slate-900 rounded-2xl px-4 py-3 shadow-lg border border-blue-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="px-2.5 py-1 rounded-lg bg-[var(--brand,#0B45C8)] text-white text-xs font-extrabold font-mono shrink-0">
                #{userState.rank}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  Your position
                </p>
                {activeRankBy === "points" &&
                  userState.rank &&
                  userState.rank > 1 &&
                  userState.pointsToNextRank &&
                  userState.pointsToNextRank > 0 ? (
                  <p className="text-[11px] font-medium text-blue-800">
                    {userState.pointsToNextRank.toLocaleString()} pts to pass #{userState.rank - 1}
                  </p>
                ) : (
                  <p className="text-[11px] text-emerald-700 font-semibold">
                    {userState.rank === 1 ? "Leading the table" : "Active rank"}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right shrink-0">
              {activeRankBy === "volume" ? (
                <>
                  <span className="text-sm sm:text-base font-extrabold font-mono text-slate-900">
                    ₦{(userState.volume || 0).toLocaleString()}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 block">
                    {userState.points.toLocaleString()} PTS
                  </span>
                </>
              ) : activeRankBy === "count" ? (
                <>
                  <span className="text-sm sm:text-base font-extrabold font-mono text-slate-900">
                    {(userState.txnCount || 0).toLocaleString()}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 ml-1">TXNS</span>
                </>
              ) : (
                <>
                  <span className="text-sm sm:text-base font-extrabold font-mono text-slate-900">
                    {userState.points.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 ml-1">PTS</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const MobileHeaderBar: React.FC<{ onRefresh?: () => void; isFetching?: boolean }> = ({
  onRefresh,
  isFetching,
}) => (
  <div className="md:hidden sticky top-0 z-30 -mx-4 -mt-5 px-4 pt-4 pb-3 mb-4 bg-[#F9FAFB] border-b border-slate-200/80 flex items-center justify-between gap-2">
    <div className="flex items-center gap-2.5">
      <BackButton icon href="/dashboard" />
      <span className="text-slate-900 font-bold text-lg tracking-tight">Leaderboard</span>
    </div>
    <div className="flex items-center gap-2">
      <a
        href={HOW_IT_WORKS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[var(--brand,#0B45C8)] text-[11px] font-semibold border border-blue-200"
      >
        <span>Rules</span>
        <ExternalLink className="size-3" />
      </a>
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"
          aria-label="Refresh leaderboard"
        >
          <RefreshCw className={cn("size-3.5", isFetching && "animate-spin text-blue-600")} />
        </button>
      )}
    </div>
  </div>
);

const formatPrimaryMetric = (
  item: StandingsItem,
  rankBy: "points" | "volume" | "count"
): { value: string; unit: string; subtext?: string } => {
  if (rankBy === "volume") {
    return {
      value: `₦${(item.volume || 0).toLocaleString()}`,
      unit: "",
      subtext: `${item.points.toLocaleString()} pts`,
    };
  }
  if (rankBy === "count") {
    const count = item.txnCount ?? 0;
    return {
      value: count.toLocaleString(),
      unit: count === 1 ? "TXN" : "TXNS",
      subtext: `${item.points.toLocaleString()} pts`,
    };
  }
  return {
    value: item.points.toLocaleString(),
    unit: "PTS",
  };
};

const RankRow: React.FC<{
  item: StandingsItem;
  rankBy: "points" | "volume" | "count";
  rowRef?: React.Ref<HTMLDivElement>;
}> = ({
  item,
  rankBy,
  rowRef,
}) => {
    const metric = formatPrimaryMetric(item, rankBy);
    return (
      <div
        ref={rowRef}
        className={cn(
          "px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 transition",
          item.isCurrentUser
            ? "bg-blue-50/80 shadow-[inset_4px_0_0_var(--brand,#0B45C8)]"
            : "hover:bg-slate-50/70"
        )}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-8 shrink-0 flex items-center justify-center">
            <span className="text-sm font-bold font-mono text-slate-500">
              {String(item.rank).padStart(2, "0")}
            </span>
          </div>

          <div
            className="size-10 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 select-none shadow-xs"
            style={{ backgroundColor: item.avatar?.color || "#0B45C8" }}
          >
            {item.avatar?.initials || "U"}
          </div>

          <div className="min-w-0 flex items-center gap-2">
            {item.isCurrentUser ? (
              <>
                <span className="sm:hidden text-sm font-bold text-[var(--brand,#0B45C8)]">
                  You
                </span>
                <span className="hidden sm:inline text-base font-semibold text-slate-900 truncate">
                  {item.displayName}
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 bg-[var(--brand,#0B45C8)] text-white text-[10px] font-bold rounded-full uppercase tracking-wider shrink-0">
                  You
                </span>
              </>
            ) : (
              <span className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                {item.displayName}
              </span>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <div>
            <span className="text-base sm:text-lg font-extrabold text-slate-900 font-mono">
              {metric.value}
            </span>
            {metric.unit && (
              <span className="text-[11px] font-semibold text-slate-400 ml-1">{metric.unit}</span>
            )}
          </div>
          {metric.subtext && (
            <span className="text-[10px] font-medium text-slate-400 block">{metric.subtext}</span>
          )}
        </div>
      </div>
    );
  };

const PodiumCard: React.FC<{
  item: StandingsItem;
  place: 1 | 2 | 3;
  rankBy: "points" | "volume" | "count";
  rowRef?: React.Ref<HTMLDivElement>;
}> = ({ item, place, rankBy, rowRef }) => {
  const isFirst = place === 1;
  const metric = formatPrimaryMetric(item, rankBy);
  const ringClass =
    place === 1
      ? "ring-2 sm:ring-4 ring-amber-400"
      : place === 2
        ? "ring-2 sm:ring-3 ring-slate-400"
        : "ring-2 sm:ring-3 ring-orange-500/80";

  const badgeBg =
    place === 1
      ? "bg-amber-400 text-amber-950"
      : place === 2
        ? "bg-slate-300 text-slate-900"
        : "bg-orange-600 text-white";

  const cardSurface =
    place === 1
      ? "bg-amber-50/80 border-amber-300/90 pb-3 sm:pb-4 -mt-1 sm:-mt-2 shadow-sm"
      : place === 2
        ? "bg-white border-slate-300 shadow-xs"
        : "bg-orange-50/40 border-orange-400/90 shadow-xs";

  return (
    <div
      ref={rowRef}
      className={cn(
        "flex flex-col items-center text-center rounded-xl sm:rounded-2xl border px-1.5 py-2.5 sm:px-2 sm:py-3.5 transition",
        cardSurface,
        item.isCurrentUser && "ring-2 ring-[var(--brand,#0B45C8)]"
      )}
    >
      {/* Crown only on #1; omit empty spacer on #2 and #3 */}
      {isFirst && (
        <div className="mb-1 sm:mb-1.5 flex items-center justify-center h-4 sm:h-5">
          <Crown className="size-4 sm:size-5 text-amber-500 fill-amber-400" />
        </div>
      )}

      {/* Avatar with rank badge */}
      <div className="relative mb-1.5 sm:mb-2.5">
        <div
          className={cn(
            "rounded-full flex items-center justify-center text-white font-bold select-none shadow-sm",
            isFirst ? "size-11 sm:size-16 text-sm sm:text-base" : "size-9 sm:size-12 text-[11px] sm:text-xs",
            ringClass
          )}
          style={{ backgroundColor: item.avatar?.color || "#0B45C8" }}
        >
          {item.avatar?.initials || "U"}
        </div>
        <span
          className={cn(
            "absolute -bottom-1 sm:-bottom-1.5 left-1/2 -translate-x-1/2 size-4 sm:size-5 rounded-full text-[9px] sm:text-[10px] font-black flex items-center justify-center border-2 border-white shadow-xs",
            badgeBg
          )}
        >
          {place}
        </span>
      </div>

      {/* Name */}
      <div className="w-full px-0.5 sm:px-1 mt-0.5">
        <p className="text-[11px] sm:text-sm font-bold text-slate-900 truncate">
          {item.displayName}
        </p>
        {item.isCurrentUser && (
          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded-full bg-[var(--brand,#0B45C8)] text-white text-[9px] font-bold uppercase">
            You
          </span>
        )}
      </div>

      {/* Ranked Metric */}
      <div className="mt-1 sm:mt-1.5">
        <span className={cn("font-extrabold font-mono text-slate-900", isFirst ? "text-base" : "text-sm")}>
          {metric.value}
        </span>
        {metric.unit && (
          <span className="text-[10px] font-semibold text-slate-400 ml-0.5 lowercase">{metric.unit}</span>
        )}
        {metric.subtext && (
          <span className="block text-[10px] text-slate-400">{metric.subtext}</span>
        )}
      </div>
    </div>
  );
};

export default LeaderboardPage;
