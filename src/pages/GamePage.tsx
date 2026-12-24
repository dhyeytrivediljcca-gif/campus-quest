import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Compass,
  DoorOpen,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Loader2,
  LockOpen,
  MapPin,
  RefreshCw,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { PlayerNavbar } from '@/components/common/PlayerNavbar';
import { StatusBanner } from '@/components/common/StatusBanner';
import { StageProgressBar } from '@/components/game/StageProgressBar';
import { RegistrationModal } from '@/components/game/RegistrationModal';
import { CampusMap } from '@/components/map/CampusMap';
import { ApiError, playerApi } from '@/services/api';
import type { MapCheckpointPin } from '@/types/map';
import { formatDuration } from '@/utils/format';
import { clearPlayerSession, getPlayerSessionToken } from '@/utils/session';

export const GamePage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [answerInput, setAnswerInput] = useState('');
  const [clueCodeInput, setClueCodeInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [answerFeedback, setAnswerFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [clueFeedback, setClueFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [submittingClue, setSubmittingClue] = useState(false);
  const [unlockToast, setUnlockToast] = useState<string | null>(null);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [elapsedTicker, setElapsedTicker] = useState(0);

  const sessionToken = getPlayerSessionToken();

  const {
    data: gameState,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['player-game-state', sessionToken],
    queryFn: () => playerApi.getGameState(),
    retry: 2,
    refetchOnWindowFocus: true,
  });

  // Live visual elapsed timer computed from server-recorded startedAt
  useEffect(() => {
    if (!gameState?.progress?.startedAt || gameState.progress.status === 'completed') return;
    const startMs = new Date(gameState.progress.startedAt).getTime();
    const update = () => {
      setElapsedTicker(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [gameState?.progress?.startedAt, gameState?.progress?.status]);

  // Redirect automatically to /completed when hunt finishes
  useEffect(() => {
    if (gameState?.authenticated && gameState.progress?.status === 'completed') {
      navigate('/completed', { replace: true });
    }
  }, [gameState, navigate]);

  // Reset form inputs when stage changes
  useEffect(() => {
    setAnswerInput('');
    setClueCodeInput('');
    setShowHint(false);
    setAnswerFeedback(null);
    setClueFeedback(null);
  }, [gameState?.currentStage?.id]);

  const mapPins: MapCheckpointPin[] = useMemo(() => {
    const pins: MapCheckpointPin[] = [];
    for (const item of gameState?.completedCheckpoints ?? []) {
      if (item.checkpoint) {
        pins.push({
          id: `done-${item.stageId}`,
          label: `Stage ${item.stageNumber}: ${item.checkpoint.name}`,
          floor: item.checkpoint.floor,
          x: item.checkpoint.map_position?.x ?? 9,
          y: item.checkpoint.map_position?.y ?? 14,
          roomId: item.checkpoint.map_position?.roomId,
          state: 'completed',
        });
      }
    }
    if (gameState?.revealedCheckpoint) {
      const cp = gameState.revealedCheckpoint;
      pins.push({
        id: `active-${cp.id}`,
        label: `Target: ${cp.name}`,
        description: cp.description,
        floor: cp.floor,
        x: cp.mapPosition?.x ?? 9,
        y: cp.mapPosition?.y ?? 14,
        roomId: cp.mapPosition?.roomId,
        state: 'active',
      });
    }
    return pins;
  }, [gameState?.completedCheckpoints, gameState?.revealedCheckpoint]);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameState?.currentStage?.id || !answerInput.trim()) return;

    setSubmittingAnswer(true);
    setAnswerFeedback(null);
    try {
      const res = await playerApi.submitAnswer(gameState.currentStage.id, answerInput.trim());
      if (res.correct) {
        setAnswerFeedback({ type: 'success', text: res.message });
        await queryClient.invalidateQueries({ queryKey: ['player-game-state'] });
      } else {
        setAnswerFeedback({ type: 'error', text: res.message });
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Network error while verifying answer. Please retry.';
      setAnswerFeedback({ type: 'error', text: msg });
      if (err instanceof ApiError && err.code === 'STAGE_MISMATCH') {
        await refetch();
      }
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleVerifyClue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameState?.currentStage?.id || !clueCodeInput.trim()) return;

    setSubmittingClue(true);
    setClueFeedback(null);
    try {
      const res = await playerApi.verifyClue(gameState.currentStage.id, clueCodeInput.trim());
      if (res.valid) {
        if (res.completed) {
          await queryClient.invalidateQueries({ queryKey: ['player-game-state'] });
          navigate('/completed', { replace: true });
          return;
        }
        setUnlockToast(res.message);
        window.setTimeout(() => setUnlockToast(null), 4500);
        await queryClient.invalidateQueries({ queryKey: ['player-game-state'] });
      } else {
        setClueFeedback({ type: 'error', text: res.message });
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Network error while verifying code. Please retry.';
      setClueFeedback({ type: 'error', text: msg });
      if (err instanceof ApiError && err.code === 'STAGE_MISMATCH') {
        await refetch();
      }
    } finally {
      setSubmittingClue(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-navy text-cream">
        <PlayerNavbar />
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-24 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-gold" />
          <p className="mt-4 font-heading text-lg font-semibold text-cream">
            Restoring your expedition...
          </p>
          <p className="mt-1 text-sm text-cream/60">Syncing stage progress from server</p>
        </div>
      </div>
    );
  }

  // No session or invalid session
  if (!sessionToken || !gameState?.authenticated) {
    const isBlocked = gameState?.code === 'PLAYER_BLOCKED';
    return (
      <div className="min-h-screen bg-navy bg-quest-radial text-cream">
        <PlayerNavbar />
        <div className="mx-auto max-w-xl px-4 py-16">
          <div className="quest-card p-7 text-center">
            <Compass className="mx-auto h-12 w-12 text-gold" />
            <h1 className="mt-4 font-heading text-2xl font-bold text-cream">
              {isBlocked ? 'Participation Paused' : 'Start Your Campus Quest'}
            </h1>
            <p className="mt-2 text-sm text-cream/70 leading-relaxed">
              {isBlocked
                ? gameState?.error
                : error instanceof ApiError
                  ? error.message
                  : 'Register with your name to launch your personal treasure hunt session and start the timer.'}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {!isBlocked && (
                <button
                  type="button"
                  onClick={() => setRegisterModalOpen(true)}
                  className="quest-btn-primary"
                >
                  Enter Name & Start Hunt
                </button>
              )}
              {sessionToken && (
                <button
                  type="button"
                  onClick={() => {
                    clearPlayerSession();
                    refetch();
                  }}
                  className="quest-btn-secondary"
                >
                  Reset Local Session
                </button>
              )}
            </div>
          </div>
        </div>
        <RegistrationModal open={registerModalOpen} onClose={() => setRegisterModalOpen(false)} />
      </div>
    );
  }

  const { player, progress, currentStage, revealedCheckpoint, eventSettings } = gameState;
  const isPaused = eventSettings?.event_status === 'paused';
  const isEnded = eventSettings?.event_status === 'ended';

  return (
    <div className="min-h-screen bg-navy bg-quest-radial text-cream pb-12 sm:pb-16">
      <PlayerNavbar />

      <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-4 sm:pt-6 space-y-4 sm:space-y-5">
        {/* Stage Unlock Toast */}
        <AnimatePresence>
          {unlockToast && (
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="rounded-2xl border border-emerald/50 bg-emerald/15 p-4 shadow-emerald-glow"
            >
              <div className="flex items-center gap-3">
                <LockOpen className="h-6 w-6 text-emerald shrink-0" />
                <div>
                  <p className="font-heading text-sm font-bold text-emerald">STAGE UNLOCKED</p>
                  <p className="text-sm text-cream">{unlockToast}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <StatusBanner
            variant="error"
            title="Connection Issue"
            message="Could not refresh latest state. Check your mobile data/Wi-Fi and retry."
            action={
              <button
                type="button"
                onClick={() => refetch()}
                className="quest-btn-secondary py-2 px-3 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            }
          />
        )}

        {isPaused && (
          <StatusBanner
            variant="warning"
            title="Event Paused"
            message="Organizers have paused the treasure hunt. Submissions are temporarily disabled."
          />
        )}

        {isEnded && (
          <StatusBanner
            variant="info"
            title="Event Ended"
            message="The treasure hunt has concluded. View the final leaderboard to see official rankings."
          />
        )}

        {/* Player Status Header */}
        <div className="quest-card flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] sm:text-xs uppercase tracking-wider text-cream/55">
                Active Explorer
              </div>
              <div className="truncate font-heading text-base sm:text-lg font-bold text-cream">
                {player?.name}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="rounded-xl border border-cream/10 bg-navy-900/90 px-3 py-1.5 sm:px-3.5 sm:py-2 text-right">
              <div className="flex items-center justify-end gap-1 text-[10px] sm:text-[11px] uppercase tracking-wider text-cream/55">
                <Clock className="h-3 w-3 text-gold" />
                <span>Elapsed</span>
              </div>
              <div className="font-heading text-sm sm:text-base font-bold tabular-nums text-gold">
                {formatDuration(elapsedTicker)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => refetch()}
              title="Sync progress"
              aria-label="Sync game progress"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-cream/15 bg-navy-900/80 text-cream/70 hover:border-gold/40 hover:text-gold transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Multi-Stage Progress Tracker */}
        {progress && (
          <StageProgressBar
            totalStages={progress.totalStages}
            currentStageNumber={progress.currentStageNumber}
            completedCount={progress.completedCount}
            isCompleted={progress.status === 'completed'}
          />
        )}

        {/* Active Stage Card */}
        {currentStage ? (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left / Top Column: Question + Answer / Code Flow */}
            <div className="space-y-5 lg:col-span-6">
              {/* Step 1: Question Card */}
              <motion.div
                key={currentStage.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="quest-card p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-heading font-semibold text-gold">
                    <Sparkles className="h-3.5 w-3.5" />
                    Stage {currentStage.stageNumber}
                  </span>
                  {currentStage.question?.difficulty && (
                    <span className="rounded-full border border-cream/15 bg-navy-900 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-cream/70">
                      {currentStage.question.difficulty}
                    </span>
                  )}
                </div>

                <h2 className="mt-3 font-heading text-xl font-bold text-cream sm:text-2xl">
                  {currentStage.title}
                </h2>
                {currentStage.description && (
                  <p className="mt-1 text-xs sm:text-sm text-cream/65">{currentStage.description}</p>
                )}

                {currentStage.question ? (
                  <div className="mt-5 rounded-2xl border border-cream/10 bg-navy-900/80 p-4 sm:p-5">
                    <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-emerald">
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>{currentStage.question.title}</span>
                    </div>
                    <p className="mt-2.5 text-base font-medium leading-relaxed text-cream">
                      {currentStage.question.questionText}
                    </p>

                    {currentStage.question.hint && (
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() => setShowHint((v) => !v)}
                          className="inline-flex items-center gap-1.5 text-xs font-heading font-semibold text-gold hover:underline"
                        >
                          <Lightbulb className="h-3.5 w-3.5" />
                          {showHint ? 'Hide Hint' : 'Need a Hint?'}
                        </button>
                        {showHint && (
                          <div className="mt-2 rounded-xl border border-gold/25 bg-gold/10 p-3 text-xs text-cream/85 leading-relaxed">
                            {currentStage.question.hint}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-gold/30 bg-gold/10 p-4 text-sm text-gold">
                    No question assigned to this stage yet. Please notify an organizer.
                  </div>
                )}

                {/* Answer Submission Form (Step 2) */}
                {!progress?.answerVerified ? (
                  <form onSubmit={handleSubmitAnswer} className="mt-5 space-y-3">
                    <label
                      htmlFor="stage-answer"
                      className="block text-xs font-heading font-semibold uppercase tracking-wider text-cream/70"
                    >
                      Step 1: Submit Your Answer
                    </label>
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <input
                        id="stage-answer"
                        type="text"
                        value={answerInput}
                        onChange={(e) => setAnswerInput(e.target.value)}
                        placeholder="Type your answer..."
                        className="quest-input flex-1"
                        disabled={submittingAnswer || isPaused || isEnded}
                      />
                      <button
                        type="submit"
                        disabled={submittingAnswer || !answerInput.trim() || isPaused || isEnded}
                        className="quest-btn-primary shrink-0 px-5"
                      >
                        {submittingAnswer ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Send className="h-4 w-4" />
                            Verify
                          </>
                        )}
                      </button>
                    </div>

                    {answerFeedback && (
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm ${
                          answerFeedback.type === 'success'
                            ? 'border-emerald/40 bg-emerald/10 text-emerald-light'
                            : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                        }`}
                      >
                        {answerFeedback.text}
                      </div>
                    )}
                  </form>
                ) : (
                  <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald/40 bg-emerald/10 px-4 py-3 text-sm text-emerald-light">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald" />
                    <span>
                      Answer verified! Now head to the revealed checkpoint below and enter the
                      paper chit code.
                    </span>
                  </div>
                )}
              </motion.div>

              {/* Step 4 & 5: Physical Checkpoint Secret Code Card (shown once answer is verified) */}
              {progress?.answerVerified && (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="quest-card border-gold/35 p-5 sm:p-6"
                >
                  <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-widest text-gold">
                    <KeyRound className="h-4 w-4" />
                    <span>Step 2: Physical Checkpoint Verification</span>
                  </div>

                  {revealedCheckpoint && (
                    <div className="mt-3 rounded-2xl border border-gold/25 bg-navy-900/90 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald">
                            {revealedCheckpoint.floor === 'ground' ? 'Ground Floor' : 'First Floor'}
                          </div>
                          <h3 className="mt-0.5 font-heading text-lg font-bold text-cream">
                            {revealedCheckpoint.name}
                          </h3>
                        </div>
                        <MapPin className="h-5 w-5 text-gold shrink-0" />
                      </div>
                      {revealedCheckpoint.description && (
                        <p className="mt-1.5 text-xs sm:text-sm text-cream/75 leading-relaxed">
                          {revealedCheckpoint.description}
                        </p>
                      )}
                      {revealedCheckpoint.navigationInstructions && (
                        <div className="mt-3 rounded-xl border border-cream/10 bg-navy-800/80 p-3 text-xs text-cream/80">
                          <span className="font-heading font-semibold text-gold">Directions: </span>
                          {revealedCheckpoint.navigationInstructions}
                        </div>
                      )}
                      {(() => {
                        const rid = revealedCheckpoint.mapPosition?.roomId ?? '';
                        const cname = revealedCheckpoint.name.toLowerCase();
                        const interiorLink =
                          rid.includes('lab-18') || cname.includes('lab 18')
                            ? { to: '/labs/lab-18', label: 'Enter Lab 18 Interior & View Clue Desk' }
                            : rid.includes('lab-19') || cname.includes('lab 19')
                              ? { to: '/labs/lab-19', label: 'Enter Lab 19 Interior & View Clue Desk' }
                              : rid.includes('class-15') || cname.includes('class 15')
                                ? {
                                    to: '/classrooms/class-15',
                                    label: 'Enter Class 15 Interior & View Clue Bench',
                                  }
                                : rid.includes('class-16') || cname.includes('class 16')
                                  ? {
                                      to: '/classrooms/class-16',
                                      label: 'Enter Class 16 Interior & View Clue Bench',
                                    }
                                  : rid.includes('class-17') || cname.includes('class 17')
                                    ? {
                                        to: '/classrooms/class-17',
                                        label: 'Enter Class 17 Interior & View Clue Bench',
                                      }
                                    : null;
                        return interiorLink ? (
                          <Link
                            to={interiorLink.to}
                            className="quest-btn-secondary mt-3 w-full py-2 px-3 text-xs"
                          >
                            <DoorOpen className="h-3.5 w-3.5 text-emerald" />
                            {interiorLink.label}
                          </Link>
                        ) : null;
                      })()}
                    </div>
                  )}

                  <form onSubmit={handleVerifyClue} className="mt-4 space-y-3">
                    <label
                      htmlFor="chit-code"
                      className="block text-xs font-heading font-semibold uppercase tracking-wider text-cream/75"
                    >
                      Enter Secret Code from Paper Chit
                    </label>
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <input
                        id="chit-code"
                        type="text"
                        autoCapitalize="characters"
                        value={clueCodeInput}
                        onChange={(e) => setClueCodeInput(e.target.value.toUpperCase())}
                        placeholder="e.g., LJ-LIB-42"
                        className="quest-input flex-1 font-mono uppercase tracking-wider"
                        disabled={submittingClue || isPaused || isEnded}
                      />
                      <button
                        type="submit"
                        disabled={submittingClue || !clueCodeInput.trim() || isPaused || isEnded}
                        className="quest-btn-emerald shrink-0 px-5"
                      >
                        {submittingClue ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <LockOpen className="h-4 w-4" />
                            Unlock Next
                          </>
                        )}
                      </button>
                    </div>

                    {clueFeedback && (
                      <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-rose-200">
                        {clueFeedback.text}
                      </div>
                    )}
                  </form>
                </motion.div>
              )}
            </div>

            {/* Right Column: Interactive 2.5D College Map */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gold" />
                  <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-cream">
                    Interactive Campus Map
                  </h3>
                </div>
                <span className="text-xs text-cream/60">
                  {progress?.answerVerified
                    ? 'Checkpoint pinned in Gold'
                    : 'Solve question to reveal target pin'}
                </span>
              </div>

              <CampusMap
                initialFloor={revealedCheckpoint?.floor ?? 'ground'}
                pins={mapPins}
                highlightedRoomId={revealedCheckpoint?.mapPosition?.roomId}
                heightClass="h-[70svh] min-h-[410px] max-h-[540px] sm:h-[520px]"
              />
            </div>
          </div>
        ) : (
          <StatusBanner
            variant="warning"
            title="Stage Unavailable"
            message="No active stage is currently assigned. Please contact an organizer at the help desk."
          />
        )}
      </main>
    </div>
  );
};
