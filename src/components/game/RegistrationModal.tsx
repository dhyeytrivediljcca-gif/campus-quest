import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Compass, Loader2, Sparkles, User, X } from 'lucide-react';
import { ApiError, playerApi } from '@/services/api';
import { setPlayerSession } from '@/utils/session';

interface RegistrationModalProps {
  open: boolean;
  onClose: () => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await playerApi.register(trimmed);
      setPlayerSession(res.sessionToken, res.player.name);
      onClose();
      navigate('/game');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Could not connect to the game server. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', duration: 0.38 }}
            className="quest-card relative w-full max-w-md overflow-hidden border-gold/30 p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gold/15 blur-2xl" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-cream/60 hover:bg-navy-700 hover:text-cream"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-widest text-gold">
              <Compass className="h-4 w-4" />
              <span>Explorer Registration</span>
            </div>

            <h2 className="mt-2 font-heading text-2xl font-bold text-cream">
              Enter Your Explorer Name
            </h2>
            <p className="mt-1.5 text-sm text-cream/70 leading-relaxed">
              Use your full name (or name + roll number) so your progress and final leaderboard rank
              are uniquely yours.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="player-name-input"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-cream/70"
                >
                  Student Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                  <input
                    id="player-name-input"
                    type="text"
                    autoFocus
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Aarav Patel (BCA-42)"
                    className="quest-input pl-10"
                    disabled={submitting}
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <div className="rounded-xl border border-cream/10 bg-navy-900/70 p-3 text-xs text-cream/65">
                <div className="flex items-center gap-1.5 font-semibold text-emerald">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Timer starts on the server</span>
                </div>
                <p className="mt-1">
                  Refreshing the page will keep your progress safe. Complete all checkpoints to
                  claim the fastest time!
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="quest-btn-primary w-full py-3.5 text-base"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Creating Session...
                  </>
                ) : (
                  <>
                    Begin Treasure Hunt
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
