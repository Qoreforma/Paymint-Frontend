import api from "../axios";

export type BannerType =
  | "promotional"
  | "announcement"
  | "service_update"
  | "educational"
  | "feature_highlight"
  | "referral"
  | "cashback";

export type BannerPriority = "low" | "normal" | "high" | "critical";

export type BannerDisplayMode = "image_only" | "text_overlay";

export type BannerFrequency =
  | "always"
  | "once_per_session"
  | "once_per_user"
  | "daily";

export type BannerCtaActionType =
  | "none"
  | "internal_route"
  | "external_url"
  | "airtime"
  | "data"
  | "electricity"
  | "cable_tv"
  | "betting"
  | "epin"
  | "smm"
  | "airtime_cash"
  | "wallet_fund"
  | "wallet_transfer"
  | "wallet_withdraw"
  | "transactions"
  | "referral"
  | "kyc"
  | "leaderboard"
  | "rewards";

export type BannerPlacement =
  | "dashboard"
  | "wallet"
  | "transactions"
  | "airtime"
  | "data"
  | "electricity"
  | "cable_tv"
  | "betting"
  | "epin"
  | "smm"
  | "airtime_cash"
  | "referral"
  | "rewards";

export interface TBanner {
  _id: string;
  title: string;
  heading?: string | null;
  description?: string | null;
  type: BannerType;
  displayMode: BannerDisplayMode;
  imageUrl?: string | null;
  mobileImageUrl?: string | null;
  themeColor?: string;
  cta: {
    text?: string | null;
    actionType: BannerCtaActionType;
    actionValue?: string | null;
  };
  placements: BannerPlacement[];
  priority: BannerPriority;
  displayOrder: number;
  frequency: BannerFrequency;
  isDismissible: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export const getBanners = async (
  placement?: BannerPlacement,
): Promise<TBanner[]> => {
  const res = await api.get("/reference/banners", {
    params: placement ? { placement } : undefined,
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
};

export const trackBannerImpression = async (bannerId: string): Promise<void> => {
  try {
    await api.post(`/reference/banners/${bannerId}/impression`);
  } catch {
    // Non-blocking telemetry
  }
};

export const trackBannerClick = async (bannerId: string): Promise<void> => {
  try {
    await api.post(`/reference/banners/${bannerId}/click`);
  } catch {
    // Non-blocking telemetry
  }
};

export const dismissBanner = async (bannerId: string): Promise<void> => {
  await api.post(`/reference/banners/${bannerId}/dismiss`);
};
