"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  HeartHandshake,
  History,
  MapPin,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useKundali } from "@/contexts/KundaliContext";
import {
  filterCuratedLocations,
  isValidMatchingId,
  toEventLocationPayload,
  type CuratedEventLocation,
} from "@/features/chat/curated-locations";
import { ApiError } from "@/lib/api/client";
import { chatApi } from "@/lib/api/services";
import type { ChatResponseStyle, ChatSessionSummary } from "@/lib/api/types";
import { Button, ButtonLink } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/Card";
import { Badge, EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";
import { cn } from "@/lib/utils";

interface ChatTurn {
  id: string;
  role: "oracle" | "user";
  text: string;
  timestamp: string;
  streaming?: boolean;
}

const QUICK_PROMPTS = [
  "Summarize my Lagna, Moon sign, and key planetary strengths",
  "What does my chart indicate for career growth right now?",
  "Tell me about relationship compatibility indicators in my chart",
  "Explain my current Mahadasha & Antardasha timing",
];

const MATCH_QUICK_PROMPTS = [
  "Analyze our emotional and communication compatibility in this match",
  "What are the main relationship strengths and cautions in this match report?",
  "How do our active Dasha cycles interact for partnership harmony?",
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function parseStreamChunk(rawData: string): { text?: string; warning?: string; done?: boolean } {
  const trimmed = rawData.trim();
  if (!trimmed || trimmed === "[DONE]") {
    return { done: true };
  }
  try {
    const parsed = JSON.parse(trimmed) as { text?: unknown; warning?: unknown };
    return {
      text: typeof parsed.text === "string" ? parsed.text : undefined,
      warning: typeof parsed.warning === "string" ? parsed.warning : undefined,
    };
  } catch {
    return { text: rawData };
  }
}

export function ChatWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawMatchingParam = searchParams.get("matching_id");
  const urlSessionParam = searchParams.get("session_id")?.trim() || null;
  const hasUrlMatchingParam = rawMatchingParam !== null && rawMatchingParam.trim().length > 0;
  const validUrlMatchingId = isValidMatchingId(rawMatchingParam) ? rawMatchingParam.trim() : null;
  const malformedUrlMatchingId = hasUrlMatchingParam && validUrlMatchingId === null;

  const { user } = useAuth();
  const { kundalis, activeKundali, selectKundali, hydrated: kundaliHydrated } = useKundali();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionMode, setSessionMode] = useState<"ordinary" | "matching">("ordinary");
  const [responseStyle, setResponseStyle] = useState<ChatResponseStyle>("plain_english");
  const [updatingStyle, setUpdatingStyle] = useState(false);
  const [startingSession, setStartingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [missingKundali, setMissingKundali] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [sessionsList, setSessionsList] = useState<ChatSessionSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [resumingSession, setResumingSession] = useState(false);

  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  // Optional Event Location selector (Phases 7)
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<CuratedEventLocation | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  const filteredLocations = filterCuratedLocations(locationQuery);

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function loadSessionHistory(): Promise<ChatSessionSummary[]> {
    if (!user) return [];
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await chatApi.listSessions({ limit: 25, offset: 0 });
      setSessionsList(res.sessions);
      return res.sessions;
    } catch (err) {
      setHistoryError(
        err instanceof ApiError ? err.message : "Could not load past chat sessions right now.",
      );
      return [];
    } finally {
      setHistoryLoading(false);
    }
  }

  async function resumeSession(targetSessionId: string): Promise<boolean> {
    abortRef.current?.abort();
    setResumingSession(true);
    setSessionError(null);
    setStreamError(null);
    setMissingKundali(false);
    try {
      const detail = await chatApi.getSession(targetSessionId, { limit: 100, offset: 0 });
      const sess = detail.session;
      setSessionId(sess.session_id);
      setSessionMode(sess.matching_id ? "matching" : "ordinary");
      setResponseStyle(sess.response_style ?? "plain_english");
      const hydratedTurns: ChatTurn[] = detail.messages.map((m) => ({
        id: `hist-${sess.session_id}-${m.seq}`,
        role: m.role === "user" ? "user" : "oracle",
        text: m.content,
        timestamp: m.created_at
          ? new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : nowTimeLabel(),
      }));
      setTurns(
        hydratedTurns.length > 0
          ? hydratedTurns
          : [
              {
                id: `oracle-welcome-${sess.session_id}`,
                role: "oracle",
                text: "Session restored cleanly. Continue asking whenever you are ready.",
                timestamp: nowTimeLabel(),
              },
            ],
      );
      setHistoryOpen(false);
      const nextUrl = sess.matching_id
        ? `/chat?matching_id=${encodeURIComponent(sess.matching_id)}&session_id=${encodeURIComponent(sess.session_id)}`
        : `/chat?session_id=${encodeURIComponent(sess.session_id)}`;
      router.replace(nextUrl);
      return true;
    } catch (err) {
      setSessionError(
        err instanceof ApiError ? err.message : "Could not resume selected chat session.",
      );
      return false;
    } finally {
      setResumingSession(false);
    }
  }

  async function handleStyleChange(nextStyle: ChatResponseStyle) {
    if (nextStyle === responseStyle || streaming || updatingStyle) return;
    if (!sessionId) {
      setResponseStyle(nextStyle);
      return;
    }
    setUpdatingStyle(true);
    setStreamError(null);
    try {
      const res = await chatApi.updateSessionStyle(sessionId, nextStyle);
      const saved = res.session.response_style ?? nextStyle;
      setResponseStyle(saved);
      setSessionsList((prev) =>
        prev.map((item) =>
          item.session_id === sessionId ? { ...item, response_style: saved } : item,
        ),
      );
    } catch (err) {
      setStreamError(
        err instanceof ApiError ? err.message : "Unable to update conversation style right now.",
      );
    } finally {
      setUpdatingStyle(false);
    }
  }

  async function initSession(
    kundaliId?: string | null,
    matchingId?: string | null,
    styleOverride?: ChatResponseStyle,
  ): Promise<string | null> {
    abortRef.current?.abort();

    if (malformedUrlMatchingId && matchingId !== null) {
      setSessionId(null);
      setTurns([]);
      setSessionError(
        "The provided compatibility match identifier is invalid. Leave match context to continue with your personal Kundali.",
      );
      return null;
    }

    const effectiveMatchingId = matchingId === null ? null : (matchingId ?? validUrlMatchingId);
    const chosenStyle = styleOverride ?? responseStyle;
    setStartingSession(true);
    setSessionError(null);
    setMissingKundali(false);
    setStreamError(null);

    const newSessionId = `nv_${crypto.randomUUID()}`;
    try {
      const res = await chatApi.startSession({
        session_id: newSessionId,
        kundali_id: kundaliId ?? undefined,
        matching_id: effectiveMatchingId ?? undefined,
        response_style: chosenStyle,
      });
      const activeMode = effectiveMatchingId ? "matching" : "ordinary";
      const persistedStyle = (res.session.response_style as ChatResponseStyle | undefined) ?? chosenStyle;
      setSessionMode(activeMode);
      setResponseStyle(persistedStyle);
      setSessionId(res.session.session_id);
      setTurns([
        {
          id: `oracle-welcome-${newSessionId}`,
          role: "oracle",
          text: effectiveMatchingId
            ? `Compatibility consultation active (Match #${effectiveMatchingId}). Ask about harmony, relationship dynamics, Nadi/Bhakut factors, or timing.`
            : activeKundali
              ? `Your natal chart for ${activeKundali.name} (${activeKundali.lagna || "Sidereal"} Ascendant) is pinned to this session. Ask about planetary placements, Dasha periods, career, or relationships.`
              : "Your astrological identity snapshot is aligned to this session. How may the cosmos illuminate your question today?",
          timestamp: nowTimeLabel(),
        },
      ]);
      const nextUrl = effectiveMatchingId
        ? `/chat?matching_id=${encodeURIComponent(effectiveMatchingId)}&session_id=${encodeURIComponent(res.session.session_id)}`
        : `/chat?session_id=${encodeURIComponent(res.session.session_id)}`;
      router.replace(nextUrl);
      void loadSessionHistory();
      return res.session.session_id;
    } catch (err) {
      setSessionId(null);
      setTurns([]);
      if (effectiveMatchingId && err instanceof ApiError && (err.status === 403 || err.status === 404)) {
        setSessionError(
          "Compatibility record access denied or not found for your account. Leave match context to consult on your personal chart instead.",
        );
      } else if (err instanceof ApiError && err.status === 404) {
        setMissingKundali(true);
        setSessionError(
          "No Kundali / identity snapshot is registered yet for your account. Create a Kundali first to initialize the AI Astrologer.",
        );
      } else if (err instanceof ApiError && err.status === 409) {
        setSessionError(
          "Multiple Kundalis exist for your account. Select which chart to consult from the selector above.",
        );
      } else {
        setSessionError(
          err instanceof ApiError ? err.message : "Could not initialize AI Astrologer session.",
        );
      }
      return null;
    } finally {
      setStartingSession(false);
    }
  }

  useEffect(() => {
    if (!user || !kundaliHydrated) return;
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      void loadSessionHistory();
      if (urlSessionParam) {
        const resumed = await resumeSession(urlSessionParam);
        if (resumed || cancelled) return;
      }
      if (!cancelled) {
        await initSession(activeKundali?.id ?? null, validUrlMatchingId, "plain_english");
      }
    });
    return () => {
      cancelled = true;
    };
    // Re-initialize chat session cleanly when user, hydration state, active Kundali, or matching context changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, kundaliHydrated, activeKundali?.id, validUrlMatchingId, malformedUrlMatchingId]);

  function handleLeaveMatchContext() {
    abortRef.current?.abort();
    setSessionId(null);
    setTurns([]);
    setSessionMode("ordinary");
    setSessionError(null);
    router.replace("/chat");
  }

  async function submitMessage(messageText: string) {
    const clean = messageText.trim();
    if (!clean || streaming || startingSession || malformedUrlMatchingId) return;

    const activeSessionId =
      sessionId ?? (await initSession(activeKundali?.id ?? null, validUrlMatchingId));
    if (!activeSessionId) return;

    setDraft("");
    setStreamError(null);
    const turnUuid = crypto.randomUUID();
    const userTurnId = `user-${turnUuid}`;
    const oracleTurnId = `oracle-${turnUuid}`;

    setTurns((prev) => [
      ...prev,
      { id: userTurnId, role: "user", text: clean, timestamp: nowTimeLabel() },
      { id: oracleTurnId, role: "oracle", text: "", timestamp: nowTimeLabel(), streaming: true },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    try {
      const stream = chatApi.streamMessage(
        {
          session_id: activeSessionId,
          message: clean,
          event_location: selectedLocation
            ? toEventLocationPayload(selectedLocation)
            : undefined,
        },
        { signal: controller.signal },
      );

      for await (const evt of stream) {
        const parsed = parseStreamChunk(evt.data);
        if (parsed.warning) {
          setStreamError("Session concurrency notice — you may retry your last message.");
        }
        if (parsed.text) {
          setTurns((prev) =>
            prev.map((t) =>
              t.id === oracleTurnId ? { ...t, text: t.text + parsed.text } : t,
            ),
          );
        }
        if (parsed.done) break;
      }

        setTurns((prev) =>
        prev.map((t) =>
          t.id === oracleTurnId
            ? {
                ...t,
                streaming: false,
                text: t.text || "Consultation complete. Ask a follow-up whenever you are ready.",
              }
            : t,
        ),
      );
      void loadSessionHistory();
    } catch (err) {
      if (controller.signal.aborted) {
        setTurns((prev) =>
          prev.map((t) =>
            t.id === oracleTurnId
              ? { ...t, streaming: false, text: t.text || "(Response cancelled)" }
              : t,
          ),
        );
      } else {
        setStreamError(
          err instanceof ApiError ? err.message : "Streaming interrupted before completion.",
        );
        setTurns((prev) =>
          prev
            .filter((t) => t.id !== oracleTurnId || t.text.trim().length > 0)
            .map((t) => (t.id === oracleTurnId ? { ...t, streaming: false } : t)),
        );
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitMessage(draft);
  }

  const activePromptChips =
    sessionMode === "matching" || validUrlMatchingId ? MATCH_QUICK_PROMPTS : QUICK_PROMPTS;

  return (
    <div className="mx-auto flex max-w-4xl flex-col px-6 pt-6 sm:px-8 lg:px-10">
      {/* Stitch Consult the Oracle Header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
            {sessionMode === "matching" || validUrlMatchingId
              ? "Compatibility Consultation • Isolated Match Context"
              : "Celestial Guidance • Real-Time Stream"}
          </p>
          <h2 className="mt-1 font-serif text-3xl text-foreground sm:text-4xl">
            Consult the Oracle
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Chat Response Style Selector (Plain English default vs With Astrology) */}
          <div
            role="group"
            aria-label="Response presentation style"
            className="inline-flex items-center rounded-full border border-border-subtle bg-surface p-0.5 text-[11px]"
          >
            {(
              [
                { value: "plain_english", label: "Plain English" },
                { value: "with_astrology", label: "With Astrology" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={streaming || updatingStyle || startingSession}
                onClick={() => void handleStyleChange(opt.value)}
                className={cn(
                  "rounded-full px-3 py-1 font-medium transition-colors disabled:opacity-50",
                  responseStyle === opt.value
                    ? "bg-gold text-on-gold"
                    : "text-foreground-variant hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const next = !historyOpen;
              setHistoryOpen(next);
              if (next) void loadSessionHistory();
            }}
          >
            <History size={13} /> History{sessionsList.length > 0 ? ` (${sessionsList.length})` : ""}
          </Button>

          {kundalis.length > 0 && activeKundali ? (
            <select
              id="chat-kundali-select"
              name="chat-kundali"
              aria-label="Chart for chat session"
              value={activeKundali.id}
              onChange={(e) => selectKundali(e.target.value)}
              disabled={streaming || startingSession}
              className="rounded-full border border-gold/30 bg-surface px-4 py-2 text-xs text-foreground focus:border-gold focus:outline-none [color-scheme:dark]"
            >
              {kundalis.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          ) : null}

          <Button
            variant="ghost"
            size="sm"
            loading={startingSession}
            disabled={streaming || malformedUrlMatchingId}
            onClick={() => void initSession(activeKundali?.id ?? null, validUrlMatchingId)}
          >
            <RefreshCw size={13} /> New Session
          </Button>
        </div>
      </div>

      {/* Persistent Backend Session History Drawer */}
      {historyOpen ? (
        <div
          role="region"
          aria-label="Saved Chat History"
          className="mb-5 rounded-3xl border border-border-starlight bg-surface/90 p-4 sm:p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare size={15} className="text-gold" />
              <h3 className="font-serif text-base text-foreground">Past Consultations</h3>
            </div>
            <button
              type="button"
              aria-label="Close session history"
              onClick={() => setHistoryOpen(false)}
              className="rounded-full p-1 text-muted hover:text-foreground"
            >
              <X size={15} />
            </button>
          </div>

          {historyLoading ? (
            <LoadingState label="Loading saved sessions..." />
          ) : historyError ? (
            <div className="space-y-2">
              <ErrorBanner message={historyError} />
              <Button variant="ghost" size="sm" onClick={() => void loadSessionHistory()}>
                Retry History
              </Button>
            </div>
          ) : sessionsList.length === 0 ? (
            <p className="text-xs text-muted">
              No saved conversations yet. Send your first message below to save history automatically.
            </p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {sessionsList.map((item) => {
                const active = item.session_id === sessionId;
                return (
                  <button
                    key={item.session_id}
                    type="button"
                    disabled={resumingSession || streaming}
                    onClick={() => void resumeSession(item.session_id)}
                    className={cn(
                      "w-full rounded-2xl border px-3.5 py-2.5 text-left transition-colors",
                      active
                        ? "border-gold/50 bg-gold/10"
                        : "border-border-subtle bg-surface-elevated/50 hover:border-gold/30 hover:bg-surface-elevated",
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-foreground">
                        {item.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={item.response_style === "with_astrology" ? "periwinkle" : "neutral"}>
                          {item.response_style === "with_astrology" ? "With Astrology" : "Plain English"}
                        </Badge>
                        {item.matching_id ? <Badge tone="gold">Match</Badge> : null}
                      </div>
                    </div>
                    {item.last_message_preview ? (
                      <p className="mt-1 truncate text-[11px] text-muted">
                        {item.last_message_preview}
                      </p>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Compatibility Match Context Banner (Phase 6) */}
      {(validUrlMatchingId || malformedUrlMatchingId) ? (
        <div
          role="region"
          aria-label="Compatibility Match Context"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/35 bg-gold/10 px-4 py-3 text-xs"
        >
          <div className="flex items-center gap-2.5">
            <HeartHandshake size={16} className="shrink-0 text-gold" />
            <div>
              <p className="break-all font-semibold text-foreground">
                {validUrlMatchingId
                  ? `Compatibility Match Context Active (${validUrlMatchingId})`
                  : "Invalid Match Reference"}
              </p>
              <p className="text-[11px] text-foreground-variant">
                Server-verified matching context is isolated from ordinary single-chart chat.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline-gold"
            size="sm"
            disabled={streaming}
            onClick={handleLeaveMatchContext}
          >
            Leave Match Context
          </Button>
        </div>
      ) : null}

      {startingSession ? (
        <LoadingState label="Aligning your identity snapshot with the Oracle..." />
      ) : missingKundali ? (
        <EmptyState
          title="Birth Chart Required Before Consultation"
          description={sessionError ?? "Create your Kundali so the Oracle can read your real planetary placements and dashas."}
          action={
            <ButtonLink href="/kundali?tab=manage" variant="gold">
              Create Kundali
            </ButtonLink>
          }
        />
      ) : (
        <div className="flex min-h-[calc(100vh-16rem)] flex-col justify-between">
          <div>
            {sessionError ? (
              <ErrorBanner
                message={sessionError}
                className="mb-6"
                action={
                  hasUrlMatchingParam ? (
                    <Button
                      variant="gold"
                      size="sm"
                      onClick={handleLeaveMatchContext}
                    >
                      Switch to Personal Chart
                    </Button>
                  ) : (
                    <Button
                      variant="gold"
                      size="sm"
                      onClick={() => void initSession(activeKundali?.id ?? null, null)}
                    >
                      Retry Connection
                    </Button>
                  )
                }
              />
            ) : null}

            {/* Stitch Dialogue Stream */}
            <div className="space-y-6 pb-8">
              {turns.length === 0 ? (
                <div className="flex items-start gap-3 sm:gap-4">
                  <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-primary-container text-gold">
                    <Sparkles size={17} />
                  </span>
                  <div className="min-w-0 max-w-2xl flex-1">
                    <GlassCard className="rounded-3xl rounded-tl-md p-5 sm:p-6">
                      <p className="font-serif text-base leading-relaxed text-foreground-variant sm:text-[17px]">
                        The Oracle consultation workspace is ready. Once the backend orchestrator is
                        connected, click Retry Connection above to initialize your pinned session and
                        stream responses in real time.
                      </p>
                    </GlassCard>
                    <p className="mt-2 pl-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                      Oracle • Disconnected
                    </p>
                  </div>
                </div>
              ) : (
                turns.map((turn) =>
                  turn.role === "oracle" ? (
                    <div key={turn.id} className="flex items-start gap-3 sm:gap-4">
                      <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-primary-container text-gold">
                        <Sparkles size={17} />
                      </span>
                      <div className="min-w-0 max-w-2xl flex-1">
                        <GlassCard className="rounded-3xl rounded-tl-md p-5 sm:p-6">
                          <p className="font-serif text-base leading-relaxed text-foreground whitespace-pre-wrap sm:text-[17px]">
                            {turn.text || (turn.streaming ? "Reading the celestial alignment..." : "")}
                            {turn.streaming ? (
                              <span className="ml-1 inline-block h-4 w-1.5 animate-pulse bg-gold align-middle" />
                            ) : null}
                          </p>
                        </GlassCard>
                        <p className="mt-2 pl-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                          Oracle • {turn.timestamp}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div key={turn.id} className="flex items-start justify-end gap-3 sm:gap-4">
                      <div className="min-w-0 max-w-xl">
                        <div className="rounded-3xl rounded-tr-md border border-border-starlight bg-surface-elevated/90 px-5 py-4 text-sm leading-relaxed text-foreground">
                          {turn.text}
                        </div>
                        <p className="mt-2 pr-2 text-right text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                          You • {turn.timestamp}
                        </p>
                      </div>
                      <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-highest text-periwinkle">
                        <User size={16} />
                      </span>
                    </div>
                  ),
                )
              )}
              <div ref={bottomAnchorRef} />
            </div>

            {streamError ? <ErrorBanner message={streamError} className="mb-4" /> : null}
          </div>

          {/* Stitch Floating Glass Composer + Event Location Pill + Quick Prompt Chips */}
          <div className="sticky bottom-20 z-20 space-y-2.5 pt-2 pb-4 lg:bottom-4">
            {/* Optional Event Location Picker Popover (Phase 7) */}
            {locationPickerOpen ? (
              <div className="glass-card rounded-2xl border border-border-starlight p-3 shadow-xl">
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-periwinkle">
                    Event Timing Location (Optional)
                  </span>
                  <button
                    type="button"
                    aria-label="Close location selector"
                    onClick={() => setLocationPickerOpen(false)}
                    className="rounded-full p-1 text-muted hover:text-foreground"
                  >
                    <X size={14} />
                  </button>
                </div>
                <input
                  id="event-location-search"
                  name="event-location-search"
                  type="search"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="Filter curated cities or IANA timezone (e.g. Mumbai, London)..."
                  aria-label="Search curated event city"
                  className="mb-2 w-full rounded-xl border border-border-subtle bg-surface-lowest px-3 py-2 text-xs text-foreground placeholder:text-muted focus:border-gold focus:outline-none"
                />
                <div className="max-h-44 overflow-y-auto space-y-1">
                  {filteredLocations.length === 0 ? (
                    <p className="px-2 py-2 text-xs text-muted">
                      No matching curated city. Clear filter or mention your city directly in chat.
                    </p>
                  ) : (
                    filteredLocations.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          setSelectedLocation(loc);
                          setLocationPickerOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors",
                          selectedLocation?.id === loc.id
                            ? "bg-gold/15 text-gold"
                            : "text-foreground-variant hover:bg-surface-elevated hover:text-foreground",
                        )}
                      >
                        <span className="font-medium">{loc.label}</span>
                        <span className="font-mono text-[10px] text-muted">{loc.timezone}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : null}

            {/* Event Location Pill + Quick Prompts */}
            <div className="scrollbar-none flex items-center gap-2 overflow-x-auto pb-1">
              <div className="flex shrink-0 items-center gap-1 rounded-full border border-border-subtle bg-surface/90 px-3 py-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setLocationPickerOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-periwinkle hover:text-gold"
                >
                  <MapPin size={12} />
                  {selectedLocation
                    ? `${selectedLocation.label} • ${selectedLocation.timezone}`
                    : "Event Location (Optional)"}
                </button>
                {selectedLocation ? (
                  <button
                    type="button"
                    aria-label="Clear event location"
                    onClick={() => setSelectedLocation(null)}
                    className="ml-1 rounded-full p-0.5 text-muted hover:text-error"
                  >
                    <X size={12} />
                  </button>
                ) : null}
              </div>

              {activePromptChips.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={streaming || startingSession || malformedUrlMatchingId}
                  onClick={() => void submitMessage(q)}
                  className={cn(
                    "shrink-0 rounded-full border border-border-subtle bg-surface/85 px-3.5 py-1.5 text-[11px] font-medium text-foreground-variant backdrop-blur transition-colors hover:border-gold/40 hover:text-gold disabled:opacity-45",
                  )}
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="glass-card flex items-center gap-3 rounded-full p-2 pl-5 glow-starlight focus-within:ring-2 focus-within:ring-gold/60"
            >
              <input
                id="chat-message-input"
                name="message"
                type="text"
                autoComplete="off"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={streaming || malformedUrlMatchingId}
                placeholder={
                  sessionMode === "matching"
                    ? "Ask the Oracle about this compatibility match..."
                    : "Speak your query to the cosmos..."
                }
                aria-label="Ask the AI astrologer"
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none disabled:opacity-60"
              />

              {streaming ? (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => abortRef.current?.abort()}
                >
                  <Square size={12} fill="currentColor" /> Stop
                </Button>
              ) : (
                <button
                  type="submit"
                  disabled={startingSession || malformedUrlMatchingId || !draft.trim()}
                  aria-label="Send message"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold text-on-gold glow-gold transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send size={16} />
                </button>
              )}
            </form>

            {sessionId ? (
              <div className="flex justify-center">
                <Badge tone="neutral">
                  {sessionMode === "matching" ? "Match Session Pinned" : "Session Pinned"} •{" "}
                  {sessionId.slice(0, 12)}
                </Badge>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
