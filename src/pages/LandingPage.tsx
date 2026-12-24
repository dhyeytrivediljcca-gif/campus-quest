import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Footprints,
  KeyRound,
  MapPin,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { PlayerNavbar } from '@/components/common/PlayerNavbar';
import { RegistrationModal } from '@/components/game/RegistrationModal';
import { StatusBanner } from '@/components/common/StatusBanner';
import { playerApi } from '@/services/api';
import { isLocalSandboxActive, isSupabaseConfigured } from '@/services/supabase';
import { getCachedPlayerName, getPlayerSessionToken } from '@/utils/session';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [registerOpen, setRegisterOpen] = useState(false);

  const existingToken = getPlayerSessionToken();
  const cachedName = getCachedPlayerName();

  const { data: gameState } = useQuery({
    queryKey: ['landing-game-state', existingToken],
    queryFn: () => playerApi.getGameState(),
    enabled: isSupabaseConfigured || isLocalSandboxActive,
    retry: 1,
  });

  const eventStatus = gameState?.eventSettings?.event_status ?? 'live';
  const hasValidActiveSession = Boolean(existingToken && gameState?.authenticated);

  const handleStartClick = () => {
    if (hasValidActiveSession) {
      if (gameState?.progress?.status === 'completed') {
        navigate('/completed');
      } else {
        navigate('/game');
      }
      return;
    }
    setRegisterOpen(true);
  };

  const steps = [
    {
      num: '01',
      title: 'Solve the Riddle',
      desc: 'Read the stage question on your phone and submit the right answer to unlock your destination.',
      icon: Sparkles,
      accent: 'text-gold',
    },
    {
      num: '02',
      title: 'Navigate LJCCA',
      desc: 'Follow the highlighted 2.5D college map across Ground & First Floor landmarks to reach the spot.',
      icon: MapPin,
      accent: 'text-emerald',
    },
    {
      num: '03',
      title: 'Find the Paper Chit',
      desc: 'Search the physical location for the hidden CAMPUS QUEST chit containing a unique secret code.',
      icon: KeyRound,
      accent: 'text-gold',
    },
    {
      num: '04',
      title: 'Claim the Treasure',
      desc: 'Verify the secret code to unlock the next stage. Finish all checkpoints fastest to top the board!',
      icon: Trophy,
      accent: 'text-emerald',
    },
  ];

  const rules = [
    'Play individually on your own smartphone — every student gets an independent session.',
    'Answering a question reveals the location, NOT the next stage. You must physically visit the checkpoint and enter the chit code.',
    'Do not remove, hide, or tamper with paper chits placed at checkpoints — leave them for fellow explorers.',
    'Your total time is recorded securely on the server from start to final treasure verification.',
  ];

  return (
    <div className="min-h-screen bg-navy bg-quest-radial text-cream">
      <PlayerNavbar />

      <main className="mx-auto max-w-6xl px-3 sm:px-4 pb-12 sm:pb-16 pt-5 sm:pt-12">
        {!isSupabaseConfigured && !isLocalSandboxActive && (
          <div className="mb-6">
            <StatusBanner
              variant="warning"
              title="Backend Configuration Pending"
              message="Connect your Supabase URL and Anon Key in .env to enable live player registration, server validation, and leaderboard sync."
            />
          </div>
        )}

        {isLocalSandboxActive && (
          <div className="mb-6">
            <StatusBanner
              variant="info"
              title="Local Dev Sandbox Active"
              message="Running locally with dummy seed data. Register with any name to test the full hunt, or visit /admin/login (admin@ljcca.edu.in / admin123)."
            />
          </div>
        )}

        {eventStatus === 'paused' && (
          <div className="mb-6">
            <StatusBanner
              variant="warning"
              title="Event Temporarily Paused"
              message="Organizers have paused the hunt briefly. Hang tight — your progress is safely preserved."
            />
          </div>
        )}

        {eventStatus === 'ended' && (
          <div className="mb-6">
            <StatusBanner
              variant="info"
              title="Event Concluded"
              message="This Funday treasure hunt has wrapped up. Check the final rankings on the leaderboard!"
            />
          </div>
        )}

        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-cream/10 bg-navy-800/80 bg-quest-grid bg-[length:28px_28px] p-5 sm:p-10 lg:p-12 shadow-card-elevated">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-emerald/10 blur-3xl" />

          <div className="relative z-10 max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3 py-1 text-[11px] sm:text-xs font-heading font-semibold uppercase tracking-[0.1em] sm:tracking-[0.16em] text-gold"
            >
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>L J College of Computer Applications • Funday</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="mt-4 sm:mt-5 font-heading text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-cream"
            >
              CAMPUS <span className="text-gold">QUEST</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="mt-1.5 sm:mt-2 font-heading text-xs sm:text-base font-semibold uppercase tracking-[0.14em] sm:tracking-[0.24em] text-emerald"
            >
              THE HUNT BEGINS HERE.
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.15 }}
              className="mt-5 max-w-2xl text-sm leading-relaxed text-cream/75 sm:text-lg"
            >
              {gameState?.eventSettings?.event_description ||
                'Decode riddles, explore real locations across LJCCA Ahmedabad using our interactive 2.5D college map, discover hidden paper chits, and race against the clock to unlock the final treasure.'}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleStartClick}
                className="quest-btn-primary px-7 py-4 text-base sm:text-lg"
              >
                {hasValidActiveSession ? (
                  <>
                    <Play className="h-5 w-5 fill-current" />
                    Resume Hunt ({gameState?.player?.name || cachedName})
                  </>
                ) : (
                  <>
                    <Zap className="h-5 w-5" />
                    START YOUR HUNT
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </motion.button>

              <Link to="/leaderboard" className="quest-btn-secondary px-6 py-4 text-sm sm:text-base">
                <Trophy className="h-4 w-4 text-gold" />
                Live Leaderboard
              </Link>

              <Link to="/map" className="quest-btn-secondary px-5 py-4 text-sm sm:text-base">
                <MapPin className="h-4 w-4 text-emerald" />
                Campus Map
              </Link>
            </motion.div>
          </div>
        </section>

        {/* How the Physical Hunt Works */}
        <section className="mt-12">
          <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-widest text-gold">
            <Footprints className="h-4 w-4" />
            <span>How It Works</span>
          </div>
          <h2 className="mt-1.5 font-heading text-2xl font-bold text-cream sm:text-3xl">
            From Riddle to Physical Checkpoint
          </h2>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.06 }}
                  className="quest-card flex flex-col justify-between p-5 hover:border-gold/30 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-xs font-bold tracking-widest text-cream/40">
                        STEP {step.num}
                      </span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 border border-cream/10">
                        <Icon className={`h-4 w-4 ${step.accent}`} />
                      </div>
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-bold text-cream">{step.title}</h3>
                    <p className="mt-2 text-xs sm:text-sm leading-relaxed text-cream/70">
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Rules & Fair Play */}
        <section className="mt-12 grid gap-6 lg:grid-cols-5">
          <div className="quest-card p-6 sm:p-7 lg:col-span-3">
            <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-widest text-emerald">
              <ShieldCheck className="h-4 w-4" />
              <span>Official Hunt Rules</span>
            </div>
            <h2 className="mt-1.5 font-heading text-2xl font-bold text-cream">
              Before You Begin
            </h2>
            <ul className="mt-5 space-y-3.5">
              {rules.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-cream/80 leading-relaxed">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[11px] font-heading font-bold text-gold">
                    {idx + 1}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="quest-card flex flex-col justify-between border-gold/25 bg-gradient-to-br from-navy-800 to-navy-900 p-6 sm:p-7 lg:col-span-2">
            <div>
              <span className="inline-block rounded-lg bg-gold/15 px-2.5 py-1 text-[11px] font-heading font-semibold uppercase tracking-wider text-gold">
                4 Checkpoints • 1 Final Treasure
              </span>
              <h3 className="mt-4 font-heading text-xl font-bold text-cream">
                Ready to race the campus?
              </h3>
              <p className="mt-2 text-sm text-cream/70 leading-relaxed">
                Keep mobile data or college Wi-Fi active. If your browser refreshes, simply reopen
                the link to continue right where you left off.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleStartClick}
                className="quest-btn-primary w-full py-3"
              >
                {hasValidActiveSession ? 'Continue Your Quest' : 'Register & Start Now'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to="/admin/login"
                className="text-center text-xs text-cream/45 hover:text-cream/75 transition-colors pt-1"
              >
                Organizer / Admin Portal →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <RegistrationModal open={registerOpen} onClose={() => setRegisterOpen(false)} />
    </div>
  );
};
