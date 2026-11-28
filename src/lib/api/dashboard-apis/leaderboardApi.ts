import api from "../axios";

export interface AvatarData {
  initials: string;
  color: string;
}

export interface StandingsItem {
  rank: number;
  displayName: string;
  avatar: AvatarData;
  points: number;
  volume: number;
  txnCount?: number;
  isCurrentUser: boolean;
}

export interface LeagueNavigation {
  leagueKey: string;
  displayName: string;
  minVolume: number;
  maxVolume: number | null;
}

export interface CategoryNavigation {
  categoryKey: string;
  displayName: string;
  parentCategoryKey: string | null;
  rankBy: string;
  rewardScope: string;
}

export interface LeaderboardSeasonInfo {
  key: string;
  title: string;
  startsAt: string;
  endsAt: string;
  secondsRemaining: number;
}

export interface UserLeaderboardState {
  myLeague: string;
  viewingLeague: string;
  rank: number | null;
  points: number;
  volume: number;
  txnCount: number;
  topPercent: number | null;
  percentileLabel: string | null;
  pointsToNextRank: number | null;
}

export interface LeaderboardResponseData {
  enabled: boolean;
  state: "disabled" | "no_active_season" | "active" | "recalculating" | "closed";
  message?: string;
  updatedAt: string;
  season: LeaderboardSeasonInfo | null;
  userState: UserLeaderboardState;
  navigation: {
    activeLeagues: LeagueNavigation[];
    activeCategories: CategoryNavigation[];
  };
  standings: StandingsItem[];
  surroundingStandings?: StandingsItem[];
}

export interface FetchLeaderboardParams {
  league?: string;
  category?: string;
  limit?: number;
}

/**
 * Fetch the client leagues leaderboard data.
 * GET /api/v1/leagues/leaderboard
 */
export const getLeaderboardData = async (
  params?: FetchLeaderboardParams
): Promise<LeaderboardResponseData> => {
  const response = await api.get("/leagues/leaderboard", {
    params: {
      ...(params?.league ? { league: params.league } : {}),
      ...(params?.category && params.category !== "overall" ? { category: params.category } : {}),
      ...(params?.limit ? { limit: params.limit } : {}),
    },
  });
  return response.data?.data;
};
