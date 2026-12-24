import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Download,
  Loader2,
  QrCode,
  Save,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { StatusBanner } from '@/components/common/StatusBanner';
import { adminApi } from '@/services/api';
import type { EventStatus } from '@/types/game';

export const AdminSettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminApi.getSettings(),
  });

  const [eventName, setEventName] = useState('CAMPUS QUEST');
  const [eventDescription, setEventDescription] = useState('');
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [eventStatus, setEventStatus] = useState<EventStatus>('live');
  const [leaderboardEnabled, setLeaderboardEnabled] = useState(true);
  const [maxAttempts, setMaxAttempts] = useState(15);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Global reset modal
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [resetting, setResetting] = useState(false);

  const productionUrl =
    (import.meta.env.VITE_APP_URL as string) ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://campus-quest-ljcca.vercel.app');

  useEffect(() => {
    if (data?.settings) {
      setEventName(data.settings.event_name);
      setEventDescription(data.settings.event_description);
      setRegistrationOpen(data.settings.registration_open);
      setEventStatus(data.settings.event_status);
      setLeaderboardEnabled(data.settings.leaderboard_enabled);
      setMaxAttempts(data.settings.max_attempts_per_minute ?? 15);
    }
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await adminApi.mutateSettings({
        action: 'update',
        eventName,
        eventDescription,
        registrationOpen,
        eventStatus,
        leaderboardEnabled,
        maxAttemptsPerMinute: maxAttempts,
      });
      setFeedback({ type: 'success', text: 'Event settings updated successfully.' });
      await queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save event settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleGlobalReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetting(true);
    setFeedback(null);
    try {
      await adminApi.mutateSettings({
        action: 'reset_event',
        confirmText: confirmPhrase.trim(),
      });
      setResetOpen(false);
      setConfirmPhrase('');
      setFeedback({
        type: 'success',
        text: 'Global event reset complete. All player sessions and progress have been cleared.',
      });
      await queryClient.invalidateQueries();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Event reset failed.',
      });
    } finally {
      setResetting(false);
    }
  };

  const handleDownloadQrSvg = () => {
    const svg = qrWrapperRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campus-quest-ljcca-qr.svg';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-cream">Event Settings & QR Code</h1>
        <p className="mt-1 text-xs sm:text-sm text-cream/65">
          Control registration, live event state, rate limits, production QR code, and safe event
          resets.
        </p>
      </div>

      {feedback && (
        <StatusBanner
          variant={feedback.type}
          message={feedback.text}
          action={
            <button type="button" onClick={() => setFeedback(null)} className="text-xs underline">
              Dismiss
            </button>
          }
        />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Form */}
        <form onSubmit={handleSave} className="quest-card space-y-5 p-6 lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-gold">
            <Settings className="h-4 w-4" />
            <span>General & Live Controls</span>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-cream/75">Event Name</label>
            <input
              type="text"
              required
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              className="quest-input"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-cream/75">
              Event Description (Shown on Landing Page)
            </label>
            <textarea
              rows={3}
              value={eventDescription}
              onChange={(e) => setEventDescription(e.target.value)}
              className="quest-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-cream/75">Event Status</label>
              <select
                value={eventStatus}
                onChange={(e) => setEventStatus(e.target.value as EventStatus)}
                className="quest-input"
              >
                <option value="upcoming">Upcoming (Not Started)</option>
                <option value="live">Live (Active Hunt)</option>
                <option value="paused">Paused (Temporary Hold)</option>
                <option value="ended">Ended (Event Closed)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-cream/75">
                Max Attempts / Minute (Rate Limit)
              </label>
              <input
                type="number"
                min={3}
                max={120}
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(Number(e.target.value))}
                className="quest-input"
              />
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex items-center justify-between rounded-xl border border-cream/10 bg-navy-900/70 p-3.5 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-cream">Student Registration Open</div>
                <div className="text-xs text-cream/55">
                  Allow new students to scan the QR code and register
                </div>
              </div>
              <input
                type="checkbox"
                checked={registrationOpen}
                onChange={(e) => setRegistrationOpen(e.target.checked)}
                className="h-5 w-5 accent-emerald"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-cream/10 bg-navy-900/70 p-3.5 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-cream">Public Leaderboard Visible</div>
                <div className="text-xs text-cream/55">
                  Show live rankings on the public /leaderboard page
                </div>
              </div>
              <input
                type="checkbox"
                checked={leaderboardEnabled}
                onChange={(e) => setLeaderboardEnabled(e.target.checked)}
                className="h-5 w-5 accent-gold"
              />
            </label>
          </div>

          <button type="submit" disabled={saving} className="quest-btn-primary w-full py-3">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Save Event Settings
              </>
            )}
          </button>
        </form>

        {/* Production QR Code + Danger Zone */}
        <div className="space-y-6 lg:col-span-5">
          <div className="quest-card p-6 text-center">
            <div className="flex items-center justify-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-gold">
              <QrCode className="h-4 w-4" />
              <span>Common Event QR Code</span>
            </div>
            <p className="mt-1.5 text-xs text-cream/65">
              Print this QR code on Funday posters. Students scan it to open the production URL.
            </p>

            <div
              ref={qrWrapperRef}
              className="mx-auto mt-5 inline-flex max-w-full rounded-2xl border-4 border-gold bg-white p-3 sm:p-4 shadow-gold-glow"
            >
              <QRCodeSVG
                value={productionUrl}
                size={170}
                level="H"
                fgColor="#111827"
                bgColor="#FFFFFF"
              />
            </div>

            <div className="mt-3 break-all rounded-xl bg-navy-900 px-3 py-2 font-mono text-[11px] text-emerald">
              {productionUrl}
            </div>

            <button
              type="button"
              onClick={handleDownloadQrSvg}
              className="quest-btn-secondary mt-4 w-full py-2.5 text-xs"
            >
              <Download className="h-4 w-4" />
              Download Printable QR (SVG)
            </button>
          </div>

          {/* Danger Zone: Global Event Reset */}
          <div className="quest-card border-rose-500/35 bg-rose-950/20 p-6">
            <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-rose-400">
              <ShieldAlert className="h-4 w-4" />
              <span>Danger Zone</span>
            </div>
            <h3 className="mt-2 font-heading text-lg font-bold text-cream">Reset Entire Event</h3>
            <p className="mt-1 text-xs text-cream/70 leading-relaxed">
              Clears all registered students, game progress, stage completions, and attempt logs.
              Questions, checkpoints, and stages remain intact.
            </p>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-heading font-semibold text-white hover:bg-rose-500"
            >
              <AlertTriangle className="h-4 w-4" />
              Reset Event Data
            </button>
          </div>
        </div>
      </div>

      {/* Strong Confirmation Modal for Global Reset */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleGlobalReset}
            className="quest-card w-full max-w-md border-rose-500/50 p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-rose-400">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="font-heading text-lg font-bold text-cream">
                Confirm Global Event Reset
              </h2>
            </div>
            <p className="text-xs text-cream/75 leading-relaxed">
              This will permanently erase every student session, leaderboard entry, and stage
              completion. To confirm, type{' '}
              <strong className="font-mono text-rose-300">RESET CAMPUS QUEST</strong> below.
            </p>
            <input
              type="text"
              required
              value={confirmPhrase}
              onChange={(e) => setConfirmPhrase(e.target.value)}
              placeholder="Type RESET CAMPUS QUEST"
              className="quest-input font-mono text-sm"
            />
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setResetOpen(false);
                  setConfirmPhrase('');
                }}
                className="quest-btn-secondary py-2 px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetting || confirmPhrase.trim() !== 'RESET CAMPUS QUEST'}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-heading font-semibold text-white disabled:opacity-40"
              >
                {resetting ? 'Resetting...' : 'Confirm Reset'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
