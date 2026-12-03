import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useEmblaCarousel from "embla-carousel-react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  BannerCtaActionType,
  BannerPlacement,
  dismissBanner,
  getBanners,
  TBanner,
  trackBannerClick,
  trackBannerImpression,
} from "@/lib/api/dashboard-apis/banners";

interface BannerSlotProps {
  placement: BannerPlacement;
  variant?: "default" | "compact";
  className?: string;
}

const SESSION_STORAGE_KEY = "paymint_banner_session_seen";

const ACTION_ROUTE_MAP: Partial<Record<BannerCtaActionType, string>> = {
  airtime: "/dashboard/services/airtime",
  data: "/dashboard/services/data",
  electricity: "/dashboard/services/electricity",
  cable_tv: "/dashboard/services/cable",
  betting: "/dashboard/services/betting",
  epin: "/dashboard/services/epin",
  smm: "/dashboard/services/smm",
  airtime_cash: "/dashboard/services/airtime-cash",
  wallet_fund: "/dashboard/add-funds",
  wallet_transfer: "/dashboard/transfer-funds",
  wallet_withdraw: "/dashboard/withdraw-funds",
  transactions: "/dashboard/history",
  referral: "/dashboard/affiliate",
  kyc: "/dashboard/settings/kyc",
  leaderboard: "/dashboard/leaderboard",
  rewards: "/dashboard/affiliate",
};

const TYPE_LABEL_MAP: Record<TBanner["type"], string> = {
  promotional: "Promo",
  announcement: "Announcement",
  service_update: "Service Update",
  educational: "Guide",
  feature_highlight: "New Feature",
  referral: "Referral",
  cashback: "Cashback",
};

function readSessionSeen(): Record<string, number> {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function markSessionSeen(bannerId: string): void {
  try {
    const map = readSessionSeen();
    if (!map[bannerId]) {
      map[bannerId] = Date.now();
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage errors
  }
}

const BannerCard: React.FC<{
  banner: TBanner;
  variant: "default" | "compact";
  onClick: (banner: TBanner) => void;
  onDismiss: (banner: TBanner) => void;
}> = ({ banner, variant, onClick, onDismiss }) => {
  const isClickable = banner.cta?.actionType && banner.cta.actionType !== "none";
  const isOverlay = banner.displayMode === "text_overlay";
  const isCompact = variant === "compact";
  const isServiceAlert =
    banner.type === "service_update" || banner.priority === "critical";

  const heightClass = isCompact
    ? "min-h-[116px] sm:min-h-[132px]"
    : "min-h-[168px] sm:min-h-[210px] md:min-h-[230px]";

  const imageHeightClass = isCompact
    ? "h-[116px] sm:h-[132px]"
    : "h-[168px] sm:h-[210px] md:h-[230px]";

  return (
    <div
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={() => isClickable && onClick(banner)}
      onKeyDown={(e) => {
        if (
          isClickable &&
          e.target === e.currentTarget &&
          (e.key === "Enter" || e.key === " ")
        ) {
          e.preventDefault();
          onClick(banner);
        }
      }}
      className={`relative w-full rounded-2xl overflow-hidden border transition-shadow ${
        isServiceAlert
          ? "border-amber-300/80 shadow-sm"
          : "border-slate-200/90 shadow-xs hover:shadow-md"
      } ${isClickable ? "cursor-pointer group" : ""}`}
      style={{
        backgroundColor: banner.themeColor || "#1C3FB5",
      }}
    >
      {banner.isDismissible && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss(banner);
          }}
          onKeyDown={(e) => e.stopPropagation()}
          aria-label="Dismiss banner"
          className="absolute top-3 right-3 z-20 size-7 rounded-full bg-slate-900/55 hover:bg-slate-900/80 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
        >
          <X className="size-3.5" />
        </button>
      )}

      {!isOverlay && banner.imageUrl ? (
        <picture className="block w-full">
          {banner.mobileImageUrl && (
            <source media="(max-width: 767px)" srcSet={banner.mobileImageUrl} />
          )}
          <img
            src={banner.imageUrl}
            alt={banner.heading || banner.title}
            className={`w-full ${imageHeightClass} object-cover transition-transform duration-300 ${
              isClickable ? "group-hover:scale-[1.01]" : ""
            }`}
            loading="lazy"
          />
        </picture>
      ) : (
        <div className={`relative w-full ${heightClass} flex items-center`}>
          {banner.imageUrl && (
            <>
              <picture className="absolute inset-0 w-full h-full">
                {banner.mobileImageUrl && (
                  <source
                    media="(max-width: 767px)"
                    srcSet={banner.mobileImageUrl}
                  />
                )}
                <img
                  src={banner.imageUrl}
                  alt={banner.heading || banner.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </picture>
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/60 to-slate-900/20" />
            </>
          )}

          {!banner.imageUrl && (
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/40 pointer-events-none" />
          )}

          <div
            className={`relative z-10 w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isCompact ? "p-4 sm:p-5 pr-11" : "p-5 sm:p-7 pr-12"
            }`}
          >
            <div className="max-w-xl text-white">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-white/15 backdrop-blur-xs px-2.5 py-0.5 rounded-full mb-2">
                {isServiceAlert ? (
                  <AlertTriangle className="size-3 text-amber-300" />
                ) : banner.type === "announcement" ? (
                  <Megaphone className="size-3" />
                ) : (
                  <Sparkles className="size-3" />
                )}
                <span>{TYPE_LABEL_MAP[banner.type] || "Update"}</span>
              </div>

              {banner.heading && (
                <h3
                  className={`font-display font-semibold tracking-tight text-white leading-snug ${
                    isCompact ? "text-sm sm:text-base" : "text-lg sm:text-xl"
                  }`}
                >
                  {banner.heading}
                </h3>
              )}

              {banner.description && (
                <p
                  className={`text-white/85 mt-1 leading-relaxed line-clamp-2 ${
                    isCompact ? "text-xs" : "text-xs sm:text-sm"
                  }`}
                >
                  {banner.description}
                </p>
              )}
            </div>

            {isClickable && (
              <span
                className={`inline-flex items-center gap-1.5 bg-white text-slate-900 font-semibold rounded-full shadow-xs w-fit shrink-0 group-hover:bg-slate-100 transition-colors ${
                  isCompact ? "px-4 py-1.5 text-xs" : "px-5 py-2.5 text-xs sm:text-sm"
                }`}
              >
                {banner.cta?.text || "Explore"}
                <ChevronRight className="size-3.5" />
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const BannerSlot: React.FC<BannerSlotProps> = ({
  placement,
  variant = "default",
  className = "",
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const trackedImpressionsRef = useRef<Set<string>>(new Set());

  const { data: rawBanners = [] } = useQuery<TBanner[], Error>({
    queryKey: ["banners", placement],
    queryFn: () => getBanners(placement),
    staleTime: 60_000,
    retry: 1,
  });

  // Filter out dismissed banners and banners already seen in an earlier session view
  const [sessionMountTime] = useState(() => Date.now());
  const visibleBanners = useMemo(() => {
    const seenMap = readSessionSeen();
    return rawBanners.filter((banner) => {
      if (dismissedIds.includes(banner._id)) return false;
      if (banner.frequency === "once_per_session") {
        const seenAt = seenMap[banner._id];
        if (seenAt && sessionMountTime - seenAt > 1500) {
          return false;
        }
      }
      return true;
    });
  }, [rawBanners, dismissedIds, sessionMountTime]);

  // Separate critical / service update notices so they stay pinned above the promo carousel
  const pinnedAlerts = useMemo(
    () =>
      visibleBanners.filter(
        (b) => b.priority === "critical" || b.type === "service_update",
      ),
    [visibleBanners],
  );

  const carouselBanners = useMemo(
    () =>
      visibleBanners.filter(
        (b) => b.priority !== "critical" && b.type !== "service_update",
      ),
    [visibleBanners],
  );

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: carouselBanners.length > 1,
    align: "start",
  });

  const recordImpression = useCallback((banner?: TBanner) => {
    if (!banner) return;
    if (banner.frequency === "once_per_session") {
      markSessionSeen(banner._id);
    }
    if (!trackedImpressionsRef.current.has(banner._id)) {
      trackedImpressionsRef.current.add(banner._id);
      void trackBannerImpression(banner._id);
    }
  }, []);

  // Track pinned alerts immediately when visible
  useEffect(() => {
    pinnedAlerts.forEach((alert) => recordImpression(alert));
  }, [pinnedAlerts, recordImpression]);

  // Track active carousel slide + listen for slide changes
  useEffect(() => {
    if (!emblaApi) return;

    const onSelect = () => {
      const idx = emblaApi.selectedScrollSnap();
      setSelectedIndex(idx);
      recordImpression(carouselBanners[idx]);
    };

    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, carouselBanners, recordImpression]);

  // Track single-banner case even if embla isn't needed for multi-slide
  useEffect(() => {
    if (carouselBanners.length === 1) {
      recordImpression(carouselBanners[0]);
    }
  }, [carouselBanners, recordImpression]);

  // Re-sync carousel when slides are added/dismissed
  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.reInit();
    setSelectedIndex(0);
  }, [emblaApi, carouselBanners.length]);

  // Auto-rotate carousel every 5.5s when > 1 slide
  useEffect(() => {
    if (!emblaApi || carouselBanners.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      emblaApi.scrollNext();
    }, 5500);
    return () => window.clearInterval(timer);
  }, [emblaApi, carouselBanners.length, isPaused]);

  const handleBannerClick = useCallback(
    (banner: TBanner) => {
      const actionType = banner.cta?.actionType || "none";
      if (actionType === "none") return;

      void trackBannerClick(banner._id);

      if (actionType === "external_url") {
        const url = banner.cta?.actionValue?.trim();
        if (url && /^https?:\/\//i.test(url)) {
          window.open(url, "_blank", "noopener,noreferrer");
        }
        return;
      }

      if (actionType === "internal_route") {
        const route = banner.cta?.actionValue?.trim();
        if (route && route.startsWith("/")) {
          navigate(route);
        }
        return;
      }

      const targetRoute = ACTION_ROUTE_MAP[actionType];
      if (targetRoute) {
        navigate(targetRoute);
      }
    },
    [navigate],
  );

  const handleDismiss = useCallback(
    async (banner: TBanner) => {
      setDismissedIds((prev) => [...prev, banner._id]);
      if (banner.frequency === "once_per_session") {
        markSessionSeen(banner._id);
      }
      try {
        await dismissBanner(banner._id);
        queryClient.invalidateQueries({ queryKey: ["banners"] });
      } catch {
        // Already hidden optimistically
      }
    },
    [queryClient],
  );

  if (visibleBanners.length === 0) {
    return null;
  }

  return (
    <div className={`w-full flex flex-col gap-3 ${className}`}>
      {/* Pinned Critical / Service Update Notices */}
      {pinnedAlerts.map((alert) => (
        <BannerCard
          key={alert._id}
          banner={alert}
          variant={variant}
          onClick={handleBannerClick}
          onDismiss={handleDismiss}
        />
      ))}

      {/* Promotional / Informational Carousel */}
      {carouselBanners.length > 0 && (
        <div
          className="relative w-full"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
        >
          <div className="overflow-hidden rounded-2xl" ref={emblaRef}>
            <div className="flex">
              {carouselBanners.map((banner) => (
                <div key={banner._id} className="min-w-0 flex-[0_0_100%]">
                  <BannerCard
                    banner={banner}
                    variant={variant}
                    onClick={handleBannerClick}
                    onDismiss={handleDismiss}
                  />
                </div>
              ))}
            </div>
          </div>

          {carouselBanners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => emblaApi?.scrollPrev()}
                aria-label="Previous banner"
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full bg-white/85 hover:bg-white text-slate-800 shadow-sm items-center justify-center transition-all cursor-pointer"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => emblaApi?.scrollNext()}
                aria-label="Next banner"
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full bg-white/85 hover:bg-white text-slate-800 shadow-sm items-center justify-center transition-all cursor-pointer"
              >
                <ChevronRight className="size-4" />
              </button>

              <div className="flex items-center justify-center gap-1.5 mt-2.5">
                {carouselBanners.map((b, idx) => (
                  <button
                    key={b._id}
                    type="button"
                    aria-label={`Go to banner ${idx + 1}`}
                    onClick={() => emblaApi?.scrollTo(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === selectedIndex
                        ? "w-5 bg-[#1C3FB5]"
                        : "w-1.5 bg-slate-300 hover:bg-slate-400"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default BannerSlot;
