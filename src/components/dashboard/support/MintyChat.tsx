import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import useSupportStore from "@/stores/useSupportStore";
import { useSupportSocket } from "@/hooks/useSupportSocket";
import {
  checkActiveTicket,
  openSupportTicket,
  fetchSupportMessages,
} from "@/lib/api/dashboard-apis/supportApi";
import { uploadToImageKit } from "@/lib/api/dashboard-apis/settingsApis";
import type { SupportMessage, TopicChip } from "@/types/support";
import { TOPIC_CHIPS } from "@/types/support";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function generateTempId() {
  return `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const TypingDots = () => (
  <div className="flex items-center gap-1 px-4 py-3">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className="w-2 h-2 rounded-full bg-brand animate-bounce"
        style={{ animationDelay: `${i * 0.15}s` }}
      />
    ))}
  </div>
);

const MintyAvatar = ({ size = 32 }: { size?: number }) => (
  <div
    className="shrink-0 rounded-full bg-brand flex items-center justify-center font-display font-bold text-white select-none"
    style={{ width: size, height: size, fontSize: size * 0.4 }}
  >
    M
  </div>
);

const EscalationBanner = () => {
  const { ticketStatus, escalationInfo } = useSupportStore();

  if (ticketStatus === "queued") {
    return (
      <div className="mx-3 mb-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm flex items-center gap-2.5">
        <span className="text-base shrink-0">🧑‍💼</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-amber-900 font-display text-xs">
            Connecting you to an agent…
          </p>
          <p className="text-amber-700 text-[11px] mt-0.5">
            Please hold on, an agent will assist you shortly.
          </p>
        </div>
      </div>
    );
  }

  if (ticketStatus === "active" && escalationInfo?.agentName) {
    return (
      <div className="mx-3 mb-2 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm">
        <p className="font-semibold text-green-800 font-display">
          ✅ {escalationInfo.agentName} has joined the chat
        </p>
        <p className="text-green-700 mt-0.5">You're now chatting with a live agent.</p>
      </div>
    );
  }

  return null;
};

interface BubbleProps {
  message: SupportMessage;
  onAction?: (label: string, metadata: SupportMessage["metadata"]) => void;
  onResolveFeedback?: (confirmed: boolean) => void;
  awaitingFeedback?: boolean;
  feedbackDone?: boolean;
}

const Bubble = ({
  message,
  onAction,
  onResolveFeedback,
  awaitingFeedback,
  feedbackDone,
}: BubbleProps) => {
  const isUser = message.sender === "user";
  const isSystem = message.sender === "system" || message.type === "system";

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="text-xs text-slate bg-slate/10 rounded-full px-3 py-1">
          {message.text}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex gap-2 ${isUser ? "flex-row-reverse" : "flex-row"} items-end mb-3`}>
      {!isUser && <MintyAvatar size={28} />}

      <div className={`flex flex-col max-w-[75%] ${isUser ? "items-end" : "items-start"}`}>
        {/* Sender label */}
        {!isUser && (
          <span className="text-[11px] font-semibold text-slate mb-1 ml-1">
            {message.senderName ?? "Minty"}
          </span>
        )}

        {/* Bubble */}
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
            isUser
              ? "bg-brand text-white rounded-br-sm"
              : message.pending
              ? "bg-gray-100 text-gray-400 rounded-bl-sm"
              : "bg-white text-[#101928] border border-gray-100 rounded-bl-sm"
          }`}
        >
          {message.mediaUrl && (
            <a
              href={message.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (message.mediaUrl?.startsWith("blob:")) e.preventDefault();
              }}
              className="block mb-1.5 overflow-hidden rounded-xl"
            >
              <img
                src={message.mediaUrl}
                alt="Attachment"
                className="max-h-52 w-full object-cover rounded-xl border border-black/10"
              />
            </a>
          )}
          {message.text && !(message.mediaUrl && message.text === "[Image]") && (
            <p className="whitespace-pre-wrap break-words">{message.text}</p>
          )}
        </div>

        {/* Action button (NAVIGATE / OPEN_TAB) */}
        {message.type === "action" &&
          message.metadata?.action !== "RESOLVE_CONFIRMATION" &&
          message.metadata?.buttonLabel && (
            <button
              onClick={() => onAction?.(message.metadata!.buttonLabel!, message.metadata)}
              className="mt-2 text-sm font-semibold text-brand border border-brand rounded-full px-4 py-1.5 hover:bg-brand hover:text-white transition-colors duration-150"
            >
              {message.metadata.buttonLabel}
            </button>
          )}

        {/* Resolve confirmation pills */}
        {message.type === "action" &&
          message.metadata?.action === "RESOLVE_CONFIRMATION" && (
            <div className="mt-2 flex gap-2">
              {feedbackDone ? (
                <span className="text-xs text-slate italic">Feedback sent ✓</span>
              ) : (
                <>
                  <button
                    disabled={!awaitingFeedback}
                    onClick={() => onResolveFeedback?.(true)}
                    className="text-sm font-semibold bg-money-in text-white rounded-full px-4 py-1.5 hover:opacity-90 transition-opacity disabled:opacity-40"
                  >
                    Yes, resolved ✓
                  </button>
                  <button
                    disabled={!awaitingFeedback}
                    onClick={() => onResolveFeedback?.(false)}
                    className="text-sm font-semibold border border-signal-red text-signal-red rounded-full px-4 py-1.5 hover:bg-signal-red hover:text-white transition-colors disabled:opacity-40"
                  >
                    No, still need help
                  </button>
                </>
              )}
            </div>
          )}

        {/* Timestamp */}
        <span className="text-[10px] text-slate/60 mt-1 mx-1">
          {formatTime(message.createdAt)}
        </span>
      </div>
    </div>
  );
};

// ─── Welcome screen ───────────────────────────────────────────────────────────

interface WelcomeScreenProps {
  onChipSelect: (chip: TopicChip) => void;
  loading: boolean;
}

const WelcomeScreen = ({ onChipSelect, loading }: WelcomeScreenProps) => (
  <div className="flex flex-col items-center justify-center flex-1 px-6 py-8 text-center gap-4">
    {/* Avatar */}
    <div className="w-16 h-16 rounded-full bg-brand flex items-center justify-center shadow-lg shadow-brand/30">
      <span className="text-2xl font-bold text-white font-display">M</span>
    </div>
    <div>
      <h2 className="text-lg font-bold font-display text-[#101928]">Hey there! 👋</h2>
      <p className="text-sm text-slate mt-1 leading-relaxed">
        I'm <strong>Minty</strong>, Paymint's AI support assistant.
        <br />
        What can I help you with today?
      </p>
    </div>

    {/* Topic chips */}
    <div className="grid grid-cols-2 gap-2 w-full mt-2">
      {TOPIC_CHIPS.map((chip) => (
        <button
          key={chip.label}
          disabled={loading}
          onClick={() => onChipSelect(chip)}
          className="flex flex-col items-start gap-1 rounded-2xl border border-gray-200 bg-white hover:border-brand hover:bg-blue-50 transition-colors duration-150 px-4 py-3 text-left disabled:opacity-50 shadow-sm"
        >
          <span className="text-xl">{chip.emoji}</span>
          <span className="text-sm font-semibold text-[#101928] font-display leading-tight">
            {chip.label}
          </span>
        </button>
      ))}
    </div>
  </div>
);

// ─── Main MintyChat component ─────────────────────────────────────────────────

const MintyChat = () => {
  const { accessToken } = useAuth();
  const {
    isOpen,
    ticket,
    messages,
    isTyping,
    typingSender,
    awaitingResolveFeedback,
    rateLimited,
    ticketStatus,
    setOpen,
    setTicket,
    setMessages,
    appendMessage,
    replaceOptimisticMessage,
    removeMessage,
    setAwaitingResolveFeedback,
  } = useSupportStore();

  const { joinTicket, sendMessage, sendResolveFeedback } = useSupportSocket();

  const [inputText, setInputText] = useState("");
  const [initialising, setInitialising] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [copiedTicket, setCopiedTicket] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopyTicketNumber = () => {
    if (ticket?.ticketNumber) {
      navigator.clipboard.writeText(ticket.ticketNumber);
      setCopiedTicket(true);
      setTimeout(() => setCopiedTicket(false), 2000);
    }
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const prevMessageCountRef = useRef(0);

  // ── Scroll to bottom on new messages ──────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, isOpen]);

  // ── Track unread when chat is closed ──────────────────────────────────────
  useEffect(() => {
    if (!isOpen && messages.length > prevMessageCountRef.current) {
      setUnreadCount((c) => c + (messages.length - prevMessageCountRef.current));
    }
    prevMessageCountRef.current = messages.length;
  }, [messages.length, isOpen]);

  // ── Clear unread when opened ───────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) setUnreadCount(0);
  }, [isOpen]);

  // ── On open: check active ticket ─────────────────────────────────────────
  useEffect(() => {
    if (!isOpen || !accessToken) return;
    if (ticket) return; // already have a ticket, don't re-check

    const initChat = async () => {
      setInitialising(true);
      try {
        const res = await checkActiveTicket();
        if (res.data) {
          setTicket(res.data);
          joinTicket(res.data._id);
          // Load message history
          const msgRes = await fetchSupportMessages({ ticketId: res.data._id });
          setMessages(msgRes.data.messages);
        }
      } catch (err) {
        console.error("[MintyChat] Failed to check active ticket:", err);
      } finally {
        setInitialising(false);
      }
    };

    initChat();
  }, [isOpen, accessToken]); // intentionally stable refs excluded

  // ── Open ticket when user selects a topic chip ────────────────────────────
  const handleChipSelect = useCallback(
    async (chip: TopicChip) => {
      setInitialising(true);
      try {
        const res = await openSupportTicket({
          category: chip.category,
          initialMessage: chip.initialMessage,
        });
        setTicket(res.data.ticket);
        joinTicket(res.data.ticket._id);

        // Show greeting from server as a bot message
        if (res.data.greetingMessage) {
          appendMessage({
            _id: generateTempId(),
            ticketId: res.data.ticket._id,
            sender: "bot",
            senderName: "Minty",
            text: res.data.greetingMessage,
            type: "text",
            createdAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error("[MintyChat] Failed to open ticket:", err);
      } finally {
        setInitialising(false);
      }
    },
    [joinTicket, appendMessage, setTicket]
  );

  const clearSelectedImage = useCallback(() => {
    setSelectedImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setSelectedImageFile(null);
    setImageError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  useEffect(() => {
    return () => {
      if (selectedImagePreview) {
        URL.revokeObjectURL(selectedImagePreview);
      }
    };
  }, [selectedImagePreview]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageError(null);
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setImageError("Only JPG, PNG, or WEBP images are supported.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageError("Image must be 5MB or smaller.");
      e.target.value = "";
      return;
    }

    setSelectedImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setSelectedImageFile(file);
  };

  // ── Send a text and/or image message ──────────────────────────────────────
  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if ((!text && !selectedImageFile) || !ticket || rateLimited || uploadingImage) {
      return;
    }

    const tempId = generateTempId();
    const imageFileToSend = selectedImageFile;
    const localPreview = selectedImagePreview;

    const optimistic: SupportMessage = {
      _id: tempId,
      ticketId: ticket._id,
      sender: "user",
      text: text || "[Image]",
      type: imageFileToSend ? "image" : "text",
      mediaUrl: localPreview || undefined,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    appendMessage(optimistic);
    setInputText("");
    setImageError(null);

    if (imageFileToSend) {
      setSelectedImageFile(null);
      setSelectedImagePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }

    try {
      let uploadedUrl: string | undefined;
      if (imageFileToSend) {
        setUploadingImage(true);
        const uploaded = await uploadToImageKit(imageFileToSend);
        uploadedUrl = uploaded.url;
      }

      await sendMessage(ticket._id, text, {
        type: uploadedUrl ? "image" : "text",
        mediaUrl: uploadedUrl,
      });

      if (localPreview) {
        URL.revokeObjectURL(localPreview);
      }

      replaceOptimisticMessage(tempId, {
        ...optimistic,
        mediaUrl: uploadedUrl || optimistic.mediaUrl,
        pending: false,
      });
    } catch (err) {
      console.error("[MintyChat] Failed to send message:", err);
      removeMessage(tempId);
      if (text) {
        setInputText(text);
      }
      if (imageFileToSend) {
        setSelectedImageFile(imageFileToSend);
        setSelectedImagePreview((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(imageFileToSend);
        });
        setImageError("Failed to send image. Please try again.");
      } else {
        setImageError("Failed to send message. Please try again.");
      }
    } finally {
      setUploadingImage(false);
    }
  }, [
    inputText,
    selectedImageFile,
    selectedImagePreview,
    ticket,
    rateLimited,
    uploadingImage,
    appendMessage,
    sendMessage,
    replaceOptimisticMessage,
    removeMessage,
  ]);

  // ── Handle Enter key ──────────────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Handle action button presses (NAVIGATE / OPEN_TAB) ───────────────────
  const handleAction = useCallback(
    (_label: string, metadata: SupportMessage["metadata"]) => {
      if (!metadata) return;

      if (metadata.action === "NAVIGATE") {
        // Web doesn't have the same native routing as the mobile app.
        // Map well-known screens to frontend routes.
        const routeMap: Record<string, string> = {
          KycVerificationScreen: "/dashboard/settings",
          SecurityScreen: "/dashboard/settings",
          FundWalletScreen: "/dashboard/add-funds",
          TransferScreen: "/dashboard/transfer",
          ReferralScreen: "/dashboard/referrals",
          SpinWheelScreen: "/dashboard/rewards",
        };
        const route = routeMap[metadata.screen ?? ""];
        if (route) {
          window.location.href = route;
        }
      } else if (metadata.action === "OPEN_TAB") {
        const tabRoutes: Record<string, string> = {
          home: "/dashboard",
          history: "/dashboard/history",
          referrals: "/dashboard/referrals",
          settings: "/dashboard/settings",
        };
        const route = tabRoutes[metadata.tab ?? ""];
        if (route) window.location.href = route;
      }
    },
    []
  );

  // ── Handle resolve feedback ───────────────────────────────────────────────
  const handleResolveFeedback = useCallback(
    async (confirmed: boolean) => {
      if (!ticket) return;
      try {
        await sendResolveFeedback(ticket._id, confirmed);
        setFeedbackDone(true);
        setAwaitingResolveFeedback(false);
      } catch (err) {
        console.error("[MintyChat] resolve feedback error:", err);
      }
    },
    [ticket, sendResolveFeedback, setAwaitingResolveFeedback]
  );

  const [liftForFloatingBar, setLiftForFloatingBar] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ visible?: boolean }>;
      setLiftForFloatingBar(Boolean(custom.detail?.visible));
    };
    window.addEventListener("paymint:leaderboard-bar", handler);
    return () => window.removeEventListener("paymint:leaderboard-bar", handler);
  }, []);

  const isClosed = ticketStatus === "closed" || ticketStatus === "resolved";
  const showWelcome = !ticket && !initialising;
  const canSend = !!ticket && !isClosed && !rateLimited;

  return (
    <>
      {/* ── Floating trigger button ─────────────────────────────────────── */}
      <button
        id="minty-chat-trigger"
        aria-label="Open Minty support chat"
        onClick={() => setOpen(!isOpen)}
        className={`fixed right-4 md:right-6 z-50 w-14 h-14 rounded-full bg-brand text-white shadow-xl shadow-brand/40 flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-200 ${
          liftForFloatingBar ? "bottom-24 md:bottom-6" : "bottom-6"
        }`}
        style={{ boxShadow: "0 8px 32px rgba(11,69,200,0.35)" }}
      >
        {isOpen ? (
          /* Close X */
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          /* Chat icon */
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z" />
          </svg>
        )}

        {/* Unread badge */}
        {!isOpen && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* ── Chat drawer ─────────────────────────────────────────────────── */}
      <div
        className={`fixed bottom-20 sm:bottom-24 right-4 sm:right-6 z-50 w-[380px] max-w-[calc(100vw-32px)] sm:max-w-[calc(100vw-48px)] h-[540px] max-h-[calc(100dvh-120px)] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-gray-100 transition-all duration-300 ${
          isOpen
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
        style={{
          boxShadow: "0 24px 80px rgba(11,69,200,0.18), 0 4px 16px rgba(0,0,0,0.08)",
        }}
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 bg-brand text-white shrink-0">
          <MintyAvatar size={38} />
          <div className="flex-1 min-w-0">
            <p className="font-bold font-display text-sm leading-tight">Minty</p>
            <p className="text-xs text-white/70 truncate">
              {ticketStatus === "active"
                ? `Agent: ${useSupportStore.getState().escalationInfo?.agentName ?? "Live Agent"}`
                : ticketStatus === "queued"
                ? "Connecting to agent…"
                : "Paymint AI Assistant"}
            </p>
          </div>
          {/* Ticket number & copy button */}
          {ticket && (
            <button
              type="button"
              onClick={handleCopyTicketNumber}
              className="flex items-center gap-1.5 text-[10px] bg-white/20 hover:bg-white/30 text-white rounded-full px-2.5 py-1 font-mono shrink-0 transition-colors cursor-pointer"
              title="Click to copy ticket reference"
            >
              <span>{ticket.ticketNumber}</span>
              {copiedTicket ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-300">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-75">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>
          )}
          {/* Header Close Button */}
          <button
            onClick={() => setOpen(false)}
            aria-label="Close chat"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors shrink-0"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Escalation banner */}
        {isOpen && (
          <div className="shrink-0 pt-2">
            <EscalationBanner />
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-3 py-3 hide-scrollbar">
          {initialising && (
            <div className="flex justify-center items-center h-full">
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-2.5 h-2.5 rounded-full bg-brand/40 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}

          {!initialising && showWelcome && (
            <WelcomeScreen onChipSelect={handleChipSelect} loading={initialising} />
          )}

          {!initialising && !showWelcome && (
            <>
              {messages.map((msg) => (
                <Bubble
                  key={msg._id}
                  message={msg}
                  onAction={handleAction}
                  onResolveFeedback={handleResolveFeedback}
                  awaitingFeedback={awaitingResolveFeedback}
                  feedbackDone={feedbackDone}
                />
              ))}

              {/* Typing indicator */}
              {isTyping && (
                <div className="flex gap-2 items-end mb-3">
                  <MintyAvatar size={28} />
                  <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm shadow-sm">
                    <TypingDots />
                    {typingSender && (
                      <p className="text-[10px] text-slate px-4 pb-2 -mt-1">
                        {typingSender} is typing…
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Closed notice */}
              {isClosed && (
                <div className="flex flex-col items-center gap-2 my-4 px-3">
                  <span className="text-xs text-slate bg-gray-100 rounded-full px-4 py-1.5 font-medium">
                    This support session has ended
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      useSupportStore.getState().reset();
                      setFeedbackDone(false);
                    }}
                    className="text-xs font-semibold text-brand hover:underline flex items-center gap-1 mt-1 cursor-pointer"
                  >
                    <span>Need help with something else? Start a new chat</span>
                    <span>→</span>
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Rate limit warning */}
        {rateLimited && (
          <div className="px-4 py-2 bg-amber-50 border-t border-amber-100 text-xs text-amber-700 text-center">
            You're sending messages too fast. Please wait a moment 🙏
          </div>
        )}

        {/* Image upload error */}
        {imageError && (
          <div className="px-4 py-1.5 bg-red-50 border-t border-red-100 text-xs text-red-600 flex items-center justify-between">
            <span>{imageError}</span>
            <button
              type="button"
              onClick={() => setImageError(null)}
              className="text-red-500 font-semibold ml-2"
            >
              ✕
            </button>
          </div>
        )}

        {/* Selected image preview */}
        {selectedImagePreview && (
          <div className="px-3 py-2 border-t border-gray-100 bg-gray-50 flex items-center gap-3">
            <div className="relative">
              <img
                src={selectedImagePreview}
                alt="Selected upload"
                className="w-14 h-14 object-cover rounded-xl border border-gray-200"
              />
              <button
                type="button"
                onClick={clearSelectedImage}
                aria-label="Remove image"
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-800 text-white text-[10px] flex items-center justify-center shadow-sm cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="text-xs text-slate min-w-0 flex-1">
              <p className="font-medium text-[#101928] truncate">
                {selectedImageFile?.name}
              </p>
              <p className="text-[11px] text-slate/70">
                Add an optional caption or tap send
              </p>
            </div>
          </div>
        )}

        {/* Input area */}
        <div className="shrink-0 border-t border-gray-100 px-3 py-3 flex items-end gap-2 bg-white">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            className="hidden"
            onChange={handleImageSelect}
            disabled={!canSend || uploadingImage}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!canSend || uploadingImage}
            aria-label="Attach image"
            title="Attach screenshot or image"
            className="w-10 h-10 shrink-0 rounded-full bg-gray-100 hover:bg-gray-200 text-slate-600 flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </button>
          <textarea
            ref={inputRef}
            id="minty-chat-input"
            rows={1}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 100)}px`;
            }}
            onKeyDown={handleKeyDown}
            disabled={!canSend || uploadingImage}
            placeholder={
              isClosed
                ? "This chat is closed"
                : !ticket
                ? "Select a topic above to start"
                : rateLimited
                ? "Please wait…"
                : uploadingImage
                ? "Uploading image…"
                : "Type a message…"
            }
            className="flex-1 resize-none bg-gray-50 rounded-2xl px-4 py-2.5 text-sm text-[#101928] outline-none border border-gray-200 focus:border-brand transition-colors disabled:opacity-50 disabled:cursor-not-allowed leading-relaxed"
            style={{ maxHeight: 100 }}
          />
          <button
            id="minty-chat-send"
            onClick={handleSend}
            disabled={(!inputText.trim() && !selectedImageFile) || !canSend || uploadingImage}
            aria-label="Send message"
            className="w-10 h-10 shrink-0 rounded-full bg-brand text-white flex items-center justify-center hover:opacity-90 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
};

export default MintyChat;
