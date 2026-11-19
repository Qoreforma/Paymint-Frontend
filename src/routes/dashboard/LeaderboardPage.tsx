import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Trophy,
  Medal,
  Crown,
  Flame,
  Clock,
  RefreshCw,
  TrendingUp,
  Layers,
  Sparkles,
  Info,
} from "lucide-react";
import BackButton from "@/components/Authentication/BackButton";
import Loader from "@/components/Loader";
import EmptyState from "@/components/dashboard/EmptyState";
import { cn, formatAmount } from "@/lib/utils";
import {
  getLeaderboardData,
  LeaderboardResponseData,
  StandingsItem,
} from "@/lib/api/dashboard-apis/leaderboardApi";

export const LeaderboardPage: React.FC = () => {
  const [selectedLeague, setSelectedLeague] = useState<string | undefined>(undefined);
  const [selectedCategory, setSelectedCategory] = useState<string>("overall");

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

  // Client-side ticking countdown
  const [countdown, setCountdown] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    if (!data?.season?.endsAt) return;

    const calculateTimeLeft = () => {
      const difference = new Date(data.season!.endsAt).getTime() - Date.now();
      if (difference <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
      }
      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    };

    setCountdown(calculateTimeLeft());
    const interval = setInterval(() => {
      setCountdown(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(interval);
  }, [data?.season?.endsAt]);

  if (isLoading) {
    return (
      <div className="w-full max-w-[860px] mx-auto py-12 flex flex-col items-center justify-center">
        <Loader className="w-full h-full" />
        <p className="text-slate-400 text-sm mt-3 animate-pulse">Loading league standings...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full max-w-[860px] mx-auto">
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

  // System disabled state
  if (data.state === "disabled") {
    return (
      <div className="w-full max-w-[860px] mx-auto">
        <div className="flex items-center mb-6 mt-2 md:hidden fixed top-2 w-full max-w-[360px] mx-auto right-0 left-0 z-10 backdrop-blur-[2px] px-5">
          <BackButton icon href="/dashboard" />
          <p className="text-[#667085] font-medium text-xl w-full text-center mr-6">Leaderboard</p>
        </div>
        <h1 className="text-[var(--aqua)] text-2xl font-bold mb-6 max-md:hidden">League Leaderboard</h1>
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-lg mx-auto shadow-sm my-12">
          <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-200">
            <Clock className="w-8 h-8 text-amber-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-2">Leaderboard Offline</h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            The league rewards program is temporarily offline for maintenance. Keep transacting to build your activity history for upcoming events!
          </p>
          <BackButton icon href="/dashboard" className="inline-block" />
        </div>
      </div>
    );
  }

  // No active season state
  if (data.state === "no_active_season") {
    return (
      <div className="w-full max-w-[860px] mx-auto">
        <div className="flex items-center mb-6 mt-2 md:hidden fixed top-2 w-full max-w-[360px] mx-auto right-0 left-0 z-10 backdrop-blur-[2px] px-5">
          <BackButton icon href="/dashboard" />
          <p className="text-[#667085] font-medium text-xl w-full text-center mr-6">Leaderboard</p>
        </div>
        <h1 className="text-[var(--aqua)] text-2xl font-bold mb-6 max-md:hidden">League Leaderboard</h1>
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-lg mx-auto shadow-sm my-12">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-200">
            <Trophy className="w-8 h-8 text-blue-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-2">No Active Season</h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            The next seasonal sprint will begin shortly. Your transaction volume and activity will automatically place you into your qualifying league when the new season launches!
          </p>
          <BackButton icon href="/dashboard" className="inline-block" />
        </div>
      </div>
    );
  }

  const { season, userState, navigation, standings } = data;
  const isBrowsingOtherLeague = userState.viewingLeague !== userState.myLeague;
  const activeLeagueObj = navigation.activeLeagues.find(
    (l) => l.leagueKey === userState.viewingLeague
  );

  return (
    <div className="w-full max-w-[860px] mx-auto pb-16">
      {/* Mobile Top Header */}
      <div className="flex items-center mb-6 mt-2 md:hidden fixed top-2 w-full max-w-[360px] mx-auto right-0 left-0 z-10 backdrop-blur-[2px] px-5">
        <BackButton icon href="/dashboard" />
        <p className="text-[#667085] font-medium text-xl w-full text-center mr-6">Leaderboard</p>
      </div>

      {/* Desktop Top Header */}
      <div className="flex items-center justify-between mb-6 max-md:hidden">
        <div>
          <h1 className="text-[var(--aqua)] text-2xl font-bold flex items-center gap-2">
            <Trophy className="size-6 text-amber-500" />
            League Leaderboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Compete across qualifying transactions to climb leagues and win seasonal cash & spin wheel bonuses.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition shadow-xs"
          title="Refresh rankings"
        >
          <RefreshCw className={cn("size-3.5", isFetching && "animate-spin text-blue-600")} />
          <span>{isFetching ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* State Banners */}
      {data.state === "recalculating" && (
        <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3 text-amber-800 text-sm shadow-xs">
          <Flame className="size-5 text-amber-600 shrink-0 animate-pulse" />
          <p className="flex-1">
            <strong>Rankings Recalculating:</strong> Score engine is updating standings with latest transactions. Final points will reflect shortly.
          </p>
        </div>
      )}

      {data.state === "closed" && (
        <div className="mb-5 p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3 text-blue-900 text-sm shadow-xs">
          <Clock className="size-5 text-blue-600 shrink-0" />
          <p className="flex-1">
            <strong>Season Ended:</strong> Verification is underway. Final rankings and awards will be confirmed soon.
          </p>
        </div>
      )}

      {/* Season Countdown Hero Card */}
      {season && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 md:p-6 mb-6 shadow-md border border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30 uppercase tracking-wider">
                  {data.state === "closed" ? "Season Closed" : "Active Season"}
                </span>
                <span className="text-xs text-slate-300">
                  {new Date(season.startsAt).toLocaleDateString()} – {new Date(season.endsAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">{season.title}</h2>
              <p className="text-xs text-slate-300 mt-1 max-w-md">
                Earn points on airtime, data, bills, and card transactions. Top rankers in each league win rewards.
              </p>
            </div>

            {/* Countdown Box */}
            {data.state === "active" && (
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 shrink-0">
                <p className="text-[10px] text-slate-300 font-medium uppercase tracking-wider mb-1.5 text-center">
                  Time Remaining
                </p>
                <div className="flex items-center gap-2 text-center">
                  <div className="bg-black/30 rounded-lg px-2 py-1 min-w-[36px]">
                    <div className="text-sm md:text-base font-bold font-mono text-white">{countdown.days}</div>
                    <div className="text-[9px] text-slate-400 uppercase">Days</div>
                  </div>
                  <span className="text-slate-400 font-bold">:</span>
                  <div className="bg-black/30 rounded-lg px-2 py-1 min-w-[36px]">
                    <div className="text-sm md:text-base font-bold font-mono text-white">
                      {String(countdown.hours).padStart(2, "0")}
                    </div>
                    <div className="text-[9px] text-slate-400 uppercase">Hrs</div>
                  </div>
                  <span className="text-slate-400 font-bold">:</span>
                  <div className="bg-black/30 rounded-lg px-2 py-1 min-w-[36px]">
                    <div className="text-sm md:text-base font-bold font-mono text-white">
                      {String(countdown.minutes).padStart(2, "0")}
                    </div>
                    <div className="text-[9px] text-slate-400 uppercase">Min</div>
                  </div>
                  <span className="text-slate-400 font-bold">:</span>
                  <div className="bg-black/30 rounded-lg px-2 py-1 min-w-[36px]">
                    <div className="text-sm md:text-base font-bold font-mono text-emerald-400">
                      {String(countdown.seconds).padStart(2, "0")}
                    </div>
                    <div className="text-[9px] text-slate-400 uppercase">Sec</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* User Hero Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 mb-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="size-12 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Trophy className="size-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Your Standing</span>
                {userState.percentileLabel && (
                  <span className="px-2 py-0.5 text-[11px] font-bold bg-blue-50 text-blue-700 rounded-full border border-blue-200">
                    {userState.percentileLabel}
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold text-slate-900 capitalize">
                {userState.myLeague} League
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <div className="text-xs text-slate-400 font-medium">Your Current Rank</div>
              <div className="text-2xl font-black text-slate-900 font-mono">
                {userState.rank ? `#${userState.rank}` : "Unranked"}
              </div>
            </div>
          </div>
        </div>

        {/* User Key Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
          <div className="bg-slate-50/70 rounded-xl p-3 border border-slate-100">
            <span className="text-[11px] text-slate-500 font-medium block mb-0.5">Points Earned</span>
            <span className="text-base md:text-lg font-bold text-slate-900 font-mono">
              {userState.points.toLocaleString()} <span className="text-xs font-normal text-slate-500">pts</span>
            </span>
          </div>

          <div className="bg-slate-50/70 rounded-xl p-3 border border-slate-100">
            <span className="text-[11px] text-slate-500 font-medium block mb-0.5">Qualifying Volume</span>
            <span className="text-base md:text-lg font-bold text-slate-900 font-mono">
              {formatAmount(userState.volume)}
            </span>
          </div>

          <div className="bg-slate-50/70 rounded-xl p-3 border border-slate-100">
            <span className="text-[11px] text-slate-500 font-medium block mb-0.5">Transactions</span>
            <span className="text-base md:text-lg font-bold text-slate-900 font-mono">
              {userState.txnCount}
            </span>
          </div>

          <div className="bg-slate-50/70 rounded-xl p-3 border border-slate-100">
            <span className="text-[11px] text-slate-500 font-medium block mb-0.5">Climb to Next Rank</span>
            {userState.pointsToNextRank && userState.pointsToNextRank > 0 ? (
              <span className="text-xs md:text-sm font-semibold text-emerald-600 flex items-center gap-1">
                <TrendingUp className="size-3.5 shrink-0" />
                +{userState.pointsToNextRank} pts needed
              </span>
            ) : (
              <span className="text-xs font-medium text-slate-400">
                {userState.rank === 1 ? "Leading Rank #1!" : "Transact to rank up"}
              </span>
            )}
          </div>
        </div>

        {/* Viewing Another League Banner */}
        {isBrowsingOtherLeague && (
          <div className="mt-4 p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg flex items-center justify-between text-xs text-blue-900">
            <span>
              Currently viewing <strong>{activeLeagueObj?.displayName || userState.viewingLeague}</strong> standings. Your assigned league is <strong>{userState.myLeague}</strong>.
            </span>
            <button
              onClick={() => setSelectedLeague(undefined)}
              className="ml-2 font-bold text-blue-700 hover:underline cursor-pointer shrink-0"
            >
              Back to My League
            </button>
          </div>
        )}
      </div>

      {/* Navigation Controls: League Switcher Tabs */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Leagues</span>
          <span className="text-xs text-slate-400">Switch league to view standings</span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {navigation.activeLeagues.map((league) => {
            const isSelected =
              (selectedLeague && selectedLeague === league.leagueKey) ||
              (!selectedLeague && userState.viewingLeague === league.leagueKey);

            return (
              <button
                key={league.leagueKey}
                onClick={() => setSelectedLeague(league.leagueKey)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 border",
                  isSelected
                    ? "bg-[var(--brand,#0B45C8)] text-white border-transparent shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                )}
              >
                <span>{league.displayName}</span>
                {league.minVolume > 0 && (
                  <span
                    className={cn(
                      "text-[10px] px-1.5 py-0.2 rounded-md font-normal",
                      isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                    )}
                  >
                    Min ₦{(league.minVolume / 1000).toFixed(0)}k
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Pills Filter */}
      {navigation.activeCategories && navigation.activeCategories.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Categories</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedCategory("overall")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer border",
                selectedCategory === "overall"
                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              )}
            >
              Overall (All Activity)
            </button>
            {navigation.activeCategories.map((cat) => {
              const isCatSelected = selectedCategory === cat.categoryKey;
              return (
                <button
                  key={cat.categoryKey}
                  onClick={() => setSelectedCategory(cat.categoryKey)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer border",
                    isCatSelected
                      ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  )}
                >
                  {cat.displayName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Standings Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden mb-8">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h4 className="text-sm font-bold text-slate-800">
              {activeLeagueObj?.displayName || userState.viewingLeague} Standings
            </h4>
            <p className="text-xs text-slate-500">
              {selectedCategory === "overall"
                ? "Combined ranking across all categories"
                : `Filtered by ${
                    navigation.activeCategories.find((c) => c.categoryKey === selectedCategory)?.displayName ||
                    selectedCategory
                  }`}
            </p>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Top {standings.length} participants
          </span>
        </div>

        {standings.length === 0 ? (
          <div className="py-12 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400">
              <Trophy className="size-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">No participants ranked yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Be the first to score points in this category! Complete qualifying airtime, data, or bill transactions to enter the rankings.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {standings.map((item: StandingsItem) => {
              return (
                <div
                  key={`${item.rank}-${item.displayName}`}
                  className={cn(
                    "px-4 md:px-5 py-3 flex items-center justify-between gap-3 transition",
                    item.isCurrentUser
                      ? "bg-blue-50/60 border-l-4 border-l-[var(--brand,#0B45C8)]"
                      : "hover:bg-slate-50/70"
                  )}
                >
                  {/* Left: Rank + Avatar + Name */}
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Rank Badge */}
                    <div className="w-8 shrink-0 flex items-center justify-center">
                      {item.rank === 1 ? (
                        <div className="size-7 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 shadow-xs">
                          <Crown className="size-4 text-amber-600 fill-amber-500" />
                        </div>
                      ) : item.rank === 2 ? (
                        <div className="size-7 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-700 shadow-xs">
                          <Medal className="size-4 text-slate-600 fill-slate-400" />
                        </div>
                      ) : item.rank === 3 ? (
                        <div className="size-7 rounded-full bg-orange-100 border border-orange-300 flex items-center justify-center text-orange-800 shadow-xs">
                          <Medal className="size-4 text-orange-700 fill-orange-500" />
                        </div>
                      ) : (
                        <span className="text-xs font-bold font-mono text-slate-500">#{item.rank}</span>
                      )}
                    </div>

                    {/* Initials Avatar */}
                    <div
                      className="size-9 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 select-none shadow-xs"
                      style={{ backgroundColor: item.avatar?.color || "#3B82F6" }}
                    >
                      {item.avatar?.initials || "??"}
                    </div>

                    {/* Masked Name & You Badge */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {item.displayName}
                        </span>
                        {item.isCurrentUser && (
                          <span className="px-1.5 py-0.2 bg-[var(--brand,#0B45C8)] text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
                            You
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono block">
                        Vol: {formatAmount(item.volume)}
                      </span>
                    </div>
                  </div>

                  {/* Right: Points */}
                  <div className="text-right shrink-0">
                    <span className="text-sm md:text-base font-bold text-slate-900 font-mono block">
                      {item.points.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">points</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Educational Guide Card: How It Works */}
      <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-5 md:p-6 text-slate-700">
        <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Info className="size-4 text-blue-600" />
          How League Leaderboards Work
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80">
            <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-amber-500" />
              1. Earn Points
            </div>
            <p className="text-slate-500 leading-relaxed">
              Every completed transaction across airtime, data bundles, electricity, and cable bills awards points.
            </p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80">
            <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
              <Layers className="size-3.5 text-blue-500" />
              2. Advance Leagues
            </div>
            <p className="text-slate-500 leading-relaxed">
              Your trading volume determines your league tier. Higher tiers feature bigger reward pools and prestige.
            </p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80">
            <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
              <Trophy className="size-3.5 text-emerald-500" />
              3. Seasonal Payouts
            </div>
            <p className="text-slate-500 leading-relaxed">
              When the season closes and standings are verified, top rankers are awarded wallet bonus credits and spin tickets.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
