import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

interface LocalDb {
  players: Array<{
    id: string;
    name: string;
    normalized_name: string;
    session_token_hash: string;
    player_status: 'active' | 'completed' | 'blocked';
    is_blocked: boolean;
    created_at: string;
    updated_at: string;
  }>;
  questions: Array<{
    id: string;
    title: string;
    question_text: string;
    accepted_answers: string[];
    hint: string | null;
    difficulty: 'easy' | 'medium' | 'hard';
    is_active: boolean;
    is_published: boolean;
    created_at: string;
    updated_at: string;
  }>;
  checkpoints: Array<{
    id: string;
    name: string;
    description: string;
    floor: 'ground' | 'first';
    map_position: { x: number; y: number; roomId?: string };
    navigation_instructions: string;
    secret_code_hash: string;
    secret_code_masked: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  }>;
  game_stages: Array<{
    id: string;
    stage_number: number;
    title: string;
    description: string;
    question_id: string | null;
    checkpoint_id: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  }>;
  game_progress: Array<{
    id: string;
    player_id: string;
    current_stage_id: string | null;
    current_stage_number: number;
    answer_verified: boolean;
    answer_verified_at: string | null;
    status: 'in_progress' | 'completed';
    started_at: string;
    completed_at: string | null;
    elapsed_seconds: number | null;
    updated_at: string;
  }>;
  stage_completions: Array<{
    id: string;
    player_id: string;
    stage_id: string;
    stage_number: number;
    stage_started_at: string;
    answer_verified_at: string | null;
    checkpoint_verified_at: string | null;
    completed_at: string;
  }>;
  attempt_logs: Array<{
    id: string;
    player_id: string;
    stage_id: string | null;
    attempt_type: 'answer' | 'clue';
    is_correct: boolean;
    created_at: string;
  }>;
  event_settings: {
    id: number;
    event_name: string;
    event_description: string;
    registration_open: boolean;
    event_status: 'upcoming' | 'live' | 'paused' | 'ended';
    leaderboard_enabled: boolean;
    max_attempts_per_minute: number;
    updated_at: string;
  };
  admin_activity_logs: Array<{
    id: string;
    admin_user_id: string | null;
    admin_email: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    details: Record<string, unknown>;
    created_at: string;
  }>;
}

const PEPPER = 'campus-quest-local-dev-pepper';
const LOCAL_ADMIN_TOKEN = 'local-dev-admin-session-token';

function sha256(val: string): string {
  return crypto.createHash('sha256').update(val).digest('hex');
}

function hashCode(raw: string): string {
  const norm = raw.trim().replace(/\s+/g, '').toUpperCase();
  return sha256(`${PEPPER}:clue:${norm}`);
}

function hashSession(token: string): string {
  return sha256(`${PEPPER}:session:${token}`);
}

function maskCode(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, '').toUpperCase();
  if (clean.length <= 2) return '**';
  if (clean.length <= 4) return `${clean[0]}${'*'.repeat(clean.length - 2)}${clean[clean.length - 1]}`;
  return `${clean.slice(0, 2)}${'*'.repeat(clean.length - 4)}${clean.slice(-2)}`;
}

function normalizeText(v: string): string {
  return v.trim().replace(/\s+/g, ' ').toLowerCase();
}

function createInitialDb(): LocalDb {
  const now = Date.now();
  const iso = (offsetMin = 0) => new Date(now - offsetMin * 60_000).toISOString();

  const q1 = '11111111-1111-4111-8111-000000000001';
  const q2 = '11111111-1111-4111-8111-000000000002';
  const q3 = '11111111-1111-4111-8111-000000000003';
  const q4 = '11111111-1111-4111-8111-000000000004';

  const c1 = '22222222-2222-4222-8222-000000000001';
  const c2 = '22222222-2222-4222-8222-000000000002';
  const c3 = '22222222-2222-4222-8222-000000000003';
  const c4 = '22222222-2222-4222-8222-000000000004';

  const s1 = '33333333-3333-4333-8333-000000000001';
  const s2 = '33333333-3333-4333-8333-000000000002';
  const s3 = '33333333-3333-4333-8333-000000000003';
  const s4 = '33333333-3333-4333-8333-000000000004';

  const p1 = '44444444-4444-4444-8444-000000000001';
  const p2 = '44444444-4444-4444-8444-000000000002';
  const p3 = '44444444-4444-4444-8444-000000000003';
  const p4 = '44444444-4444-4444-8444-000000000004';
  const p5 = '44444444-4444-4444-8444-000000000005';
  const p6 = '44444444-4444-4444-8444-000000000006';

  return {
    event_settings: {
      id: 1,
      event_name: 'CAMPUS QUEST',
      event_description:
        'THE HUNT BEGINS HERE — L J College of Computer Applications (LJCCA), Ahmedabad',
      registration_open: true,
      event_status: 'live',
      leaderboard_enabled: true,
      max_attempts_per_minute: 15,
      updated_at: iso(50),
    },
    questions: [
      {
        id: q1,
        title: 'The Silent Archive',
        question_text:
          'I hold thousands of pages, silent minds, and knowledge on shelves in the left-hand corner of the Ground Floor. Where should you look?',
        accepted_answers: ['library', 'the library', 'ljcca library'],
        hint: 'Look at the left-hand corner of the Ground Floor map. (Local Demo Answer: library)',
        difficulty: 'easy',
        is_active: true,
        is_published: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: q2,
        title: 'Across the Open Space',
        question_text:
          'Walk across the Large Open Space toward the right-hand side of the Ground Floor. Which national open university office sits there?',
        accepted_answers: ['ignou', 'ignou office'],
        hint: 'Check the right-hand wing opposite the Library. (Local Demo Answer: ignou office)',
        difficulty: 'easy',
        is_active: true,
        is_published: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: q3,
        title: 'Beyond the Two 90° Turns',
        question_text:
          'Climb the Central Staircase, take two consecutive 90-degree turns on the mid-landing, climb the Second Staircase into the elevated Inner Corridor. Which computer lab sits first on your left?',
        accepted_answers: ['lab 18', 'lab18', '18'],
        hint: 'Look at the left-hand side of the elevated Inner Corridor on the map. (Local Demo Answer: lab 18)',
        difficulty: 'medium',
        is_active: true,
        is_published: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: q4,
        title: 'The Final Treasure Room',
        question_text:
          'Across from the labs in the Inner Corridor, past the Staff Room and Classes 15 and 16, stands the last classroom on the right. Name it to reveal the final treasure!',
        accepted_answers: ['class 17', 'class17', '17'],
        hint: 'Check the farthest classroom on the right-hand side of the Inner Corridor. (Local Demo Answer: class 17)',
        difficulty: 'medium',
        is_active: true,
        is_published: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
    ],
    checkpoints: [
      {
        id: c1,
        name: 'Library — Left Corner',
        description: 'Ground Floor left-hand corner Library entrance desk.',
        floor: 'ground',
        map_position: { x: 2.4, y: 14.5, roomId: 'gf-library' },
        navigation_instructions:
          'Walk from the main foyer toward the left-hand corner Library entrance. (Local Demo Chit Code: TEST-LIB-101)',
        secret_code_hash: hashCode('TEST-LIB-101'),
        secret_code_masked: maskCode('TEST-LIB-101'),
        is_active: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: c2,
        name: 'IGNOU Office — Right Wing',
        description: 'Ground Floor right-hand side outside the IGNOU Office.',
        floor: 'ground',
        map_position: { x: 16.0, y: 4.4, roomId: 'gf-ignou-office' },
        navigation_instructions:
          'Cross the Large Open Space toward the right-hand side IGNOU Office window. (Local Demo Chit Code: TEST-IGN-202)',
        secret_code_hash: hashCode('TEST-IGN-202'),
        secret_code_masked: maskCode('TEST-IGN-202'),
        is_active: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: c3,
        name: 'Lab 18 — Elevated Inner Corridor',
        description: 'Inner Corridor left-hand side outside Computer Lab 18.',
        floor: 'ground',
        map_position: { x: 6.4, y: 10.2, roomId: 'gf-lab-18' },
        navigation_instructions:
          'Take the Central Staircase up, make two 90° turns on the landing, climb the Second Staircase, and enter Lab 18 wing. (Local Demo Chit Code: TEST-L18-303)',
        secret_code_hash: hashCode('TEST-L18-303'),
        secret_code_masked: maskCode('TEST-L18-303'),
        is_active: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: c4,
        name: 'Class 17 — Final Treasure',
        description: 'Inner Corridor right-hand side at Classroom 17.',
        floor: 'ground',
        map_position: { x: 11.9, y: 14.42, roomId: 'gf-class-17' },
        navigation_instructions:
          'Walk past Staff Room, Class 15, and Class 16 down the Inner Corridor to reach Class 17. (Local Demo Chit Code: TEST-C17-404)',
        secret_code_hash: hashCode('TEST-C17-404'),
        secret_code_masked: maskCode('TEST-C17-404'),
        is_active: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
    ],
    game_stages: [
      {
        id: s1,
        stage_number: 1,
        title: 'The Silent Archive',
        description: 'Solve the first riddle and find the Library chit.',
        question_id: q1,
        checkpoint_id: c1,
        is_active: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: s2,
        stage_number: 2,
        title: 'Across the Open Space',
        description: 'Cross the central hall toward the right wing.',
        question_id: q2,
        checkpoint_id: c2,
        is_active: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: s3,
        stage_number: 3,
        title: 'Through the Two Turns',
        description: 'Climb the dog-leg staircase into the elevated Inner Corridor.',
        question_id: q3,
        checkpoint_id: c3,
        is_active: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
      {
        id: s4,
        stage_number: 4,
        title: 'The Final Treasure',
        description: 'Unlock the last classroom in the Inner Corridor.',
        question_id: q4,
        checkpoint_id: c4,
        is_active: true,
        created_at: iso(60),
        updated_at: iso(60),
      },
    ],
    players: [
      {
        id: p1,
        name: 'Aarav Shah (BCA-104)',
        normalized_name: 'aarav shah (bca-104)',
        session_token_hash: sha256('seed-p1'),
        player_status: 'completed',
        is_blocked: false,
        created_at: iso(45),
        updated_at: iso(33),
      },
      {
        id: p2,
        name: 'Diya Patel (BCA-219)',
        normalized_name: 'diya patel (bca-219)',
        session_token_hash: sha256('seed-p2'),
        player_status: 'completed',
        is_blocked: false,
        created_at: iso(42),
        updated_at: iso(27),
      },
      {
        id: p3,
        name: 'Kabir Mehta (MCA-012)',
        normalized_name: 'kabir mehta (mca-012)',
        session_token_hash: sha256('seed-p3'),
        player_status: 'completed',
        is_blocked: false,
        created_at: iso(38),
        updated_at: iso(20),
      },
      {
        id: p4,
        name: 'Riya Joshi (BCA-088)',
        normalized_name: 'riya joshi (bca-088)',
        session_token_hash: sha256('seed-p4'),
        player_status: 'active',
        is_blocked: false,
        created_at: iso(19),
        updated_at: iso(3),
      },
      {
        id: p5,
        name: 'Vivaan Desai (BCA-145)',
        normalized_name: 'vivaan desai (bca-145)',
        session_token_hash: sha256('seed-p5'),
        player_status: 'active',
        is_blocked: false,
        created_at: iso(12),
        updated_at: iso(2),
      },
      {
        id: p6,
        name: 'Neha Trivedi (BCA-031)',
        normalized_name: 'neha trivedi (bca-031)',
        session_token_hash: sha256('seed-p6'),
        player_status: 'blocked',
        is_blocked: true,
        created_at: iso(25),
        updated_at: iso(20),
      },
    ],
    game_progress: [
      {
        id: crypto.randomUUID(),
        player_id: p1,
        current_stage_id: s4,
        current_stage_number: 4,
        answer_verified: true,
        answer_verified_at: iso(34),
        status: 'completed',
        started_at: iso(45),
        completed_at: iso(33),
        elapsed_seconds: 702,
        updated_at: iso(33),
      },
      {
        id: crypto.randomUUID(),
        player_id: p2,
        current_stage_id: s4,
        current_stage_number: 4,
        answer_verified: true,
        answer_verified_at: iso(28),
        status: 'completed',
        started_at: iso(42),
        completed_at: iso(27),
        elapsed_seconds: 858,
        updated_at: iso(27),
      },
      {
        id: crypto.randomUUID(),
        player_id: p3,
        current_stage_id: s4,
        current_stage_number: 4,
        answer_verified: true,
        answer_verified_at: iso(21),
        status: 'completed',
        started_at: iso(38),
        completed_at: iso(20),
        elapsed_seconds: 1085,
        updated_at: iso(20),
      },
      {
        id: crypto.randomUUID(),
        player_id: p4,
        current_stage_id: s3,
        current_stage_number: 3,
        answer_verified: true,
        answer_verified_at: iso(3),
        status: 'in_progress',
        started_at: iso(19),
        completed_at: null,
        elapsed_seconds: null,
        updated_at: iso(3),
      },
      {
        id: crypto.randomUUID(),
        player_id: p5,
        current_stage_id: s2,
        current_stage_number: 2,
        answer_verified: false,
        answer_verified_at: null,
        status: 'in_progress',
        started_at: iso(12),
        completed_at: null,
        elapsed_seconds: null,
        updated_at: iso(6),
      },
      {
        id: crypto.randomUUID(),
        player_id: p6,
        current_stage_id: s1,
        current_stage_number: 1,
        answer_verified: false,
        answer_verified_at: null,
        status: 'in_progress',
        started_at: iso(25),
        completed_at: null,
        elapsed_seconds: null,
        updated_at: iso(25),
      },
    ],
    stage_completions: [
      { id: crypto.randomUUID(), player_id: p1, stage_id: s1, stage_number: 1, stage_started_at: iso(45), answer_verified_at: iso(44), checkpoint_verified_at: iso(42), completed_at: iso(42) },
      { id: crypto.randomUUID(), player_id: p1, stage_id: s2, stage_number: 2, stage_started_at: iso(42), answer_verified_at: iso(41), checkpoint_verified_at: iso(39), completed_at: iso(39) },
      { id: crypto.randomUUID(), player_id: p1, stage_id: s3, stage_number: 3, stage_started_at: iso(39), answer_verified_at: iso(37), checkpoint_verified_at: iso(35), completed_at: iso(35) },
      { id: crypto.randomUUID(), player_id: p1, stage_id: s4, stage_number: 4, stage_started_at: iso(35), answer_verified_at: iso(34), checkpoint_verified_at: iso(33), completed_at: iso(33) },
      { id: crypto.randomUUID(), player_id: p2, stage_id: s1, stage_number: 1, stage_started_at: iso(42), answer_verified_at: iso(40), checkpoint_verified_at: iso(38), completed_at: iso(38) },
      { id: crypto.randomUUID(), player_id: p2, stage_id: s2, stage_number: 2, stage_started_at: iso(38), answer_verified_at: iso(36), checkpoint_verified_at: iso(34), completed_at: iso(34) },
      { id: crypto.randomUUID(), player_id: p2, stage_id: s3, stage_number: 3, stage_started_at: iso(34), answer_verified_at: iso(31), checkpoint_verified_at: iso(30), completed_at: iso(30) },
      { id: crypto.randomUUID(), player_id: p2, stage_id: s4, stage_number: 4, stage_started_at: iso(30), answer_verified_at: iso(28), checkpoint_verified_at: iso(27), completed_at: iso(27) },
      { id: crypto.randomUUID(), player_id: p3, stage_id: s1, stage_number: 1, stage_started_at: iso(38), answer_verified_at: iso(36), checkpoint_verified_at: iso(33), completed_at: iso(33) },
      { id: crypto.randomUUID(), player_id: p3, stage_id: s2, stage_number: 2, stage_started_at: iso(33), answer_verified_at: iso(30), checkpoint_verified_at: iso(28), completed_at: iso(28) },
      { id: crypto.randomUUID(), player_id: p3, stage_id: s3, stage_number: 3, stage_started_at: iso(28), answer_verified_at: iso(25), checkpoint_verified_at: iso(23), completed_at: iso(23) },
      { id: crypto.randomUUID(), player_id: p3, stage_id: s4, stage_number: 4, stage_started_at: iso(23), answer_verified_at: iso(21), checkpoint_verified_at: iso(20), completed_at: iso(20) },
      { id: crypto.randomUUID(), player_id: p4, stage_id: s1, stage_number: 1, stage_started_at: iso(19), answer_verified_at: iso(16), checkpoint_verified_at: iso(13), completed_at: iso(13) },
      { id: crypto.randomUUID(), player_id: p4, stage_id: s2, stage_number: 2, stage_started_at: iso(13), answer_verified_at: iso(10), checkpoint_verified_at: iso(7), completed_at: iso(7) },
      { id: crypto.randomUUID(), player_id: p5, stage_id: s1, stage_number: 1, stage_started_at: iso(12), answer_verified_at: iso(9), checkpoint_verified_at: iso(6), completed_at: iso(6) },
    ],
    attempt_logs: [
      { id: crypto.randomUUID(), player_id: p1, stage_id: s1, attempt_type: 'answer', is_correct: true, created_at: iso(44) },
      { id: crypto.randomUUID(), player_id: p1, stage_id: s1, attempt_type: 'clue', is_correct: true, created_at: iso(42) },
      { id: crypto.randomUUID(), player_id: p1, stage_id: s3, attempt_type: 'answer', is_correct: false, created_at: iso(38) },
      { id: crypto.randomUUID(), player_id: p2, stage_id: s1, attempt_type: 'clue', is_correct: false, created_at: iso(39) },
      { id: crypto.randomUUID(), player_id: p3, stage_id: s2, attempt_type: 'answer', is_correct: false, created_at: iso(31) },
      { id: crypto.randomUUID(), player_id: p4, stage_id: s3, attempt_type: 'answer', is_correct: false, created_at: iso(5) },
      { id: crypto.randomUUID(), player_id: p5, stage_id: s2, attempt_type: 'answer', is_correct: false, created_at: iso(2) },
    ],
    admin_activity_logs: [
      {
        id: crypto.randomUUID(),
        admin_user_id: 'local-admin-1',
        admin_email: 'admin@ljcca.edu.in',
        action: 'EVENT_STARTED',
        entity_type: 'event_settings',
        entity_id: '1',
        details: { eventStatus: 'live', mode: 'local-dev' },
        created_at: iso(48),
      },
      {
        id: crypto.randomUUID(),
        admin_user_id: 'local-admin-1',
        admin_email: 'admin@ljcca.edu.in',
        action: 'STUDENT_BLOCKED',
        entity_type: 'player',
        entity_id: p6,
        details: { reason: 'Demo blocked account' },
        created_at: iso(20),
      },
    ],
  };
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function sendJson(res: ServerResponse, data: unknown, status = 200) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

export function localDevSandboxPlugin(): Plugin {
  const dbPath = path.resolve(process.cwd(), '.local-dev-db.json');

  const loadDb = (): LocalDb => {
    try {
      if (fs.existsSync(dbPath)) {
        return JSON.parse(fs.readFileSync(dbPath, 'utf8')) as LocalDb;
      }
    } catch {
      // Recreate if corrupted
    }
    const seeded = createInitialDb();
    fs.writeFileSync(dbPath, JSON.stringify(seeded, null, 2));
    return seeded;
  };

  const saveDb = (db: LocalDb) => {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  };

  return {
    name: 'campus-quest-local-dev-sandbox',
    configureServer(server) {
      server.middlewares.use('/__local_api', async (req, res, next) => {
        if (!req.url) return next();

        const reqUrl = new URL(req.url, 'http://localhost');
        const fnName = reqUrl.pathname.replace(/^\/+/, '');
        const method = req.method || 'GET';
        const body = method === 'POST' ? await readJsonBody(req) : {};
        const db = loadDb();

        const requireLocalPlayer = () => {
          const token = String(req.headers['x-player-token'] || '').trim();
          if (!token || token.length < 16) return null;
          const tokenHash = hashSession(token);
          return db.players.find((p) => p.session_token_hash === tokenHash) || null;
        };

        const isLocalAdmin = () => {
          const auth = String(req.headers.authorization || '');
          return auth === `Bearer ${LOCAL_ADMIN_TOKEN}`;
        };

        const addAdminLog = (
          action: string,
          entityType: string,
          entityId: string | null,
          details: Record<string, unknown> = {}
        ) => {
          db.admin_activity_logs.unshift({
            id: crypto.randomUUID(),
            admin_user_id: 'local-admin-1',
            admin_email: 'admin@ljcca.edu.in',
            action,
            entity_type: entityType,
            entity_id: entityId,
            details,
            created_at: new Date().toISOString(),
          });
        };

        // 1. Local Admin Login
        if (fnName === 'local-admin-login' && method === 'POST') {
          const email = String(body.email || '').trim().toLowerCase();
          const password = String(body.password || '');
          if (email === 'admin@ljcca.edu.in' && password === 'admin123') {
            return sendJson(res, {
              accessToken: LOCAL_ADMIN_TOKEN,
              admin: {
                adminUserId: 'local-admin-1',
                authUserId: 'local-auth-1',
                email: 'admin@ljcca.edu.in',
                displayName: 'Local Dev Admin (LJCCA)',
                role: 'super_admin',
              },
            });
          }
          return sendJson(
            res,
            { error: 'Invalid local dev credentials. Use admin@ljcca.edu.in / admin123.' },
            401
          );
        }

        // 2. register-player
        if (fnName === 'register-player' && method === 'POST') {
          const rawName = typeof body.name === 'string' ? body.name.trim() : '';
          if (rawName.length < 2 || rawName.length > 60) {
            return sendJson(res, { error: 'Please enter your full name (2-60 characters).' }, 400);
          }
          if (!db.event_settings.registration_open) {
            return sendJson(res, { error: 'Student registration is currently closed.' }, 403);
          }
          if (db.event_settings.event_status !== 'live') {
            return sendJson(res, { error: `Event is currently ${db.event_settings.event_status}.` }, 403);
          }

          const norm = normalizeText(rawName);
          if (db.players.some((p) => p.normalized_name === norm)) {
            return sendJson(
              res,
              {
                error:
                  'This name is already registered. Please add your surname or roll number (e.g., "Aarav Sharma 104").',
              },
              409
            );
          }

          const firstStage = db.game_stages
            .filter((s) => s.is_active)
            .sort((a, b) => a.stage_number - b.stage_number)[0];

          if (!firstStage) {
            return sendJson(res, { error: 'No active stages configured yet.' }, 503);
          }

          const sessionToken = crypto.randomBytes(32).toString('hex');
          const nowIso = new Date().toISOString();
          const playerId = crypto.randomUUID();

          db.players.push({
            id: playerId,
            name: rawName,
            normalized_name: norm,
            session_token_hash: hashSession(sessionToken),
            player_status: 'active',
            is_blocked: false,
            created_at: nowIso,
            updated_at: nowIso,
          });

          db.game_progress.push({
            id: crypto.randomUUID(),
            player_id: playerId,
            current_stage_id: firstStage.id,
            current_stage_number: firstStage.stage_number,
            answer_verified: false,
            answer_verified_at: null,
            status: 'in_progress',
            started_at: nowIso,
            completed_at: null,
            elapsed_seconds: null,
            updated_at: nowIso,
          });

          saveDb(db);
          return sendJson(
            res,
            {
              sessionToken,
              player: {
                id: playerId,
                name: rawName,
                currentStageNumber: firstStage.stage_number,
                startedAt: nowIso,
              },
            },
            201
          );
        }

        // 3. get-game-state
        if (fnName === 'get-game-state') {
          const hasToken = Boolean(req.headers['x-player-token']);
          if (!hasToken) {
            return sendJson(res, {
              authenticated: false,
              eventSettings: db.event_settings,
            });
          }

          const player = requireLocalPlayer();
          if (!player) {
            return sendJson(
              res,
              {
                authenticated: false,
                error: 'Player session not found.',
                code: 'INVALID_SESSION',
                eventSettings: db.event_settings,
              },
              401
            );
          }
          if (player.is_blocked || player.player_status === 'blocked') {
            return sendJson(
              res,
              {
                authenticated: false,
                error: 'Your participation has been paused by an administrator.',
                code: 'PLAYER_BLOCKED',
                eventSettings: db.event_settings,
              },
              403
            );
          }

          const progress = db.game_progress.find((gp) => gp.player_id === player.id);
          if (!progress) {
            return sendJson(res, { error: 'Progress not found.' }, 404);
          }

          const activeStages = db.game_stages
            .filter((s) => s.is_active)
            .sort((a, b) => a.stage_number - b.stage_number);

          const completions = db.stage_completions
            .filter((c) => c.player_id === player.id)
            .sort((a, b) => a.stage_number - b.stage_number)
            .map((c) => {
              const st = db.game_stages.find((s) => s.id === c.stage_id);
              const cp = st?.checkpoint_id
                ? db.checkpoints.find((x) => x.id === st.checkpoint_id)
                : null;
              return {
                stageId: c.stage_id,
                stageNumber: c.stage_number,
                stageTitle: st?.title || `Stage ${c.stage_number}`,
                completedAt: c.completed_at,
                checkpoint: cp
                  ? {
                      id: cp.id,
                      name: cp.name,
                      floor: cp.floor,
                      map_position: cp.map_position,
                    }
                  : null,
              };
            });

          let currentStage: Record<string, unknown> | null = null;
          let revealedCheckpoint: Record<string, unknown> | null = null;

          if (progress.status !== 'completed' && progress.current_stage_id) {
            const st = db.game_stages.find((s) => s.id === progress.current_stage_id);
            if (st) {
              const q = st.question_id ? db.questions.find((x) => x.id === st.question_id) : null;
              const cp = st.checkpoint_id
                ? db.checkpoints.find((x) => x.id === st.checkpoint_id)
                : null;
              currentStage = {
                id: st.id,
                stageNumber: st.stage_number,
                title: st.title,
                description: st.description,
                question: q
                  ? {
                      id: q.id,
                      title: q.title,
                      questionText: q.question_text,
                      hint: q.hint,
                      difficulty: q.difficulty,
                    }
                  : null,
              };
              if (progress.answer_verified && cp) {
                revealedCheckpoint = {
                  id: cp.id,
                  name: cp.name,
                  description: cp.description,
                  floor: cp.floor,
                  mapPosition: cp.map_position,
                  navigationInstructions: cp.navigation_instructions,
                };
              }
            }
          }

          let rank: number | null = null;
          if (progress.status === 'completed' && progress.elapsed_seconds !== null) {
            const sorted = db.game_progress
              .filter((p) => p.status === 'completed' && p.elapsed_seconds !== null)
              .sort((a, b) => (a.elapsed_seconds ?? 0) - (b.elapsed_seconds ?? 0));
            const idx = sorted.findIndex((p) => p.player_id === player.id);
            rank = idx >= 0 ? idx + 1 : null;
          }

          return sendJson(res, {
            authenticated: true,
            eventSettings: db.event_settings,
            player: { id: player.id, name: player.name, status: player.player_status },
            progress: {
              status: progress.status,
              currentStageId: progress.current_stage_id,
              currentStageNumber: progress.current_stage_number,
              answerVerified: progress.answer_verified,
              answerVerifiedAt: progress.answer_verified_at,
              startedAt: progress.started_at,
              completedAt: progress.completed_at,
              elapsedSeconds: progress.elapsed_seconds,
              totalStages: activeStages.length,
              completedCount: completions.length,
              rank,
            },
            currentStage,
            revealedCheckpoint,
            completedCheckpoints: completions,
          });
        }

        // 4. submit-answer
        if (fnName === 'submit-answer' && method === 'POST') {
          const player = requireLocalPlayer();
          if (!player) return sendJson(res, { error: 'Unauthorized' }, 401);
          if (player.is_blocked) return sendJson(res, { error: 'Player blocked' }, 403);

          const progress = db.game_progress.find((gp) => gp.player_id === player.id);
          if (!progress) return sendJson(res, { error: 'Progress not found' }, 404);
          if (progress.current_stage_id !== body.stageId) {
            return sendJson(res, { error: 'Stage mismatch', code: 'STAGE_MISMATCH' }, 409);
          }

          const st = db.game_stages.find((s) => s.id === body.stageId);
          const q = st?.question_id ? db.questions.find((x) => x.id === st.question_id) : null;
          const cp = st?.checkpoint_id ? db.checkpoints.find((x) => x.id === st.checkpoint_id) : null;
          if (!st || !q) return sendJson(res, { error: 'Question missing' }, 500);

          const submitted = normalizeText(String(body.answer || ''));
          const isCorrect = q.accepted_answers.map(normalizeText).includes(submitted);

          db.attempt_logs.push({
            id: crypto.randomUUID(),
            player_id: player.id,
            stage_id: st.id,
            attempt_type: 'answer',
            is_correct: isCorrect,
            created_at: new Date().toISOString(),
          });

          if (!isCorrect) {
            saveDb(db);
            return sendJson(res, {
              correct: false,
              message: 'Not quite right! Re-read the clue or toggle the hint.',
            });
          }

          progress.answer_verified = true;
          progress.answer_verified_at = new Date().toISOString();
          progress.updated_at = progress.answer_verified_at;
          saveDb(db);

          return sendJson(res, {
            correct: true,
            message: 'Correct! Physical checkpoint location unlocked on your map.',
            checkpoint: cp
              ? {
                  id: cp.id,
                  name: cp.name,
                  description: cp.description,
                  floor: cp.floor,
                  mapPosition: cp.map_position,
                  navigationInstructions: cp.navigation_instructions,
                }
              : null,
          });
        }

        // 5. verify-clue
        if (fnName === 'verify-clue' && method === 'POST') {
          const player = requireLocalPlayer();
          if (!player) return sendJson(res, { error: 'Unauthorized' }, 401);
          const progress = db.game_progress.find((gp) => gp.player_id === player.id);
          if (!progress) return sendJson(res, { error: 'Progress not found' }, 404);
          if (progress.current_stage_id !== body.stageId) {
            return sendJson(res, { error: 'Stage mismatch', code: 'STAGE_MISMATCH' }, 409);
          }
          if (!progress.answer_verified) {
            return sendJson(res, { error: 'Answer must be verified first.' }, 403);
          }

          const st = db.game_stages.find((s) => s.id === body.stageId);
          const cp = st?.checkpoint_id ? db.checkpoints.find((x) => x.id === st.checkpoint_id) : null;
          if (!st || !cp) return sendJson(res, { error: 'Checkpoint missing' }, 500);

          const isValid = hashCode(String(body.secretCode || '')) === cp.secret_code_hash;
          const nowIso = new Date().toISOString();
          db.attempt_logs.push({
            id: crypto.randomUUID(),
            player_id: player.id,
            stage_id: st.id,
            attempt_type: 'clue',
            is_correct: isValid,
            created_at: nowIso,
          });

          if (!isValid) {
            saveDb(db);
            return sendJson(res, {
              valid: false,
              message: 'Invalid secret code. Check the chit code at this checkpoint.',
            });
          }

          if (!db.stage_completions.some((c) => c.player_id === player.id && c.stage_id === st.id)) {
            db.stage_completions.push({
              id: crypto.randomUUID(),
              player_id: player.id,
              stage_id: st.id,
              stage_number: st.stage_number,
              stage_started_at: progress.updated_at || progress.started_at,
              answer_verified_at: progress.answer_verified_at,
              checkpoint_verified_at: nowIso,
              completed_at: nowIso,
            });
          }

          const nextStage = db.game_stages
            .filter((s) => s.is_active && s.stage_number > st.stage_number)
            .sort((a, b) => a.stage_number - b.stage_number)[0];

          if (nextStage) {
            progress.current_stage_id = nextStage.id;
            progress.current_stage_number = nextStage.stage_number;
            progress.answer_verified = false;
            progress.answer_verified_at = null;
            progress.updated_at = nowIso;
            saveDb(db);
            return sendJson(res, {
              valid: true,
              completed: false,
              next_stage_id: nextStage.id,
              next_stage_number: nextStage.stage_number,
              next_stage_title: nextStage.title,
              message: `Checkpoint verified! Stage ${nextStage.stage_number} unlocked.`,
            });
          }

          const elapsed = Math.max(
            1,
            Math.floor((Date.now() - new Date(progress.started_at).getTime()) / 1000)
          );
          progress.status = 'completed';
          progress.completed_at = nowIso;
          progress.elapsed_seconds = elapsed;
          progress.updated_at = nowIso;
          player.player_status = 'completed';
          player.updated_at = nowIso;
          saveDb(db);

          return sendJson(res, {
            valid: true,
            completed: true,
            completed_at: nowIso,
            elapsed_seconds: elapsed,
            message: 'Final Treasure Unlocked! Congratulations!',
          });
        }

        // 6. complete-hunt
        if (fnName === 'complete-hunt') {
          const player = requireLocalPlayer();
          if (!player) return sendJson(res, { error: 'Unauthorized' }, 401);
          const progress = db.game_progress.find((gp) => gp.player_id === player.id);
          if (!progress || progress.status !== 'completed') {
            return sendJson(res, { error: 'Hunt not yet completed.' }, 403);
          }

          const sorted = db.game_progress
            .filter((p) => p.status === 'completed' && p.elapsed_seconds !== null)
            .sort((a, b) => (a.elapsed_seconds ?? 0) - (b.elapsed_seconds ?? 0));
          const rank = sorted.findIndex((p) => p.player_id === player.id) + 1;

          return sendJson(res, {
            completed: true,
            player: { id: player.id, name: player.name },
            startedAt: progress.started_at,
            completedAt: progress.completed_at,
            elapsedSeconds: progress.elapsed_seconds,
            rank: db.event_settings.leaderboard_enabled ? rank : null,
            leaderboardEnabled: db.event_settings.leaderboard_enabled,
          });
        }

        // 7. get-leaderboard
        if (fnName === 'get-leaderboard') {
          if (!db.event_settings.leaderboard_enabled) {
            return sendJson(res, {
              enabled: false,
              eventName: db.event_settings.event_name,
              completedEntries: [],
              activeEntries: [],
              totalStages: 0,
            });
          }

          const activePlayerMap = new Map(
            db.players.filter((p) => !p.is_blocked).map((p) => [p.id, p])
          );

          const completedEntries = db.game_progress
            .filter((gp) => gp.status === 'completed' && activePlayerMap.has(gp.player_id))
            .sort((a, b) => (a.elapsed_seconds ?? 0) - (b.elapsed_seconds ?? 0))
            .map((gp, idx) => ({
              rank: idx + 1,
              playerId: gp.player_id,
              playerName: activePlayerMap.get(gp.player_id)!.name,
              elapsedSeconds: gp.elapsed_seconds,
              completedAt: gp.completed_at,
              status: gp.status,
            }));

          const activeEntries = db.game_progress
            .filter((gp) => gp.status === 'in_progress' && activePlayerMap.has(gp.player_id))
            .sort((a, b) => b.current_stage_number - a.current_stage_number)
            .map((gp) => ({
              playerId: gp.player_id,
              playerName: activePlayerMap.get(gp.player_id)!.name,
              currentStageNumber: gp.current_stage_number,
              startedAt: gp.started_at,
              status: gp.status,
            }));

          return sendJson(res, {
            enabled: true,
            eventName: db.event_settings.event_name,
            eventStatus: db.event_settings.event_status,
            totalStages: db.game_stages.filter((s) => s.is_active).length,
            completedEntries,
            activeEntries,
          });
        }

        // Admin endpoints below require local admin token
        if (!isLocalAdmin()) {
          return sendJson(res, { error: 'Unauthorized admin request.' }, 401);
        }

        // 8. admin-manage-settings
        if (fnName === 'admin-manage-settings') {
          if (method === 'GET') {
            return sendJson(res, {
              settings: db.event_settings,
              admin: {
                adminUserId: 'local-admin-1',
                authUserId: 'local-auth-1',
                email: 'admin@ljcca.edu.in',
                displayName: 'Local Dev Admin (LJCCA)',
                role: 'super_admin',
              },
            });
          }
          if (body.action === 'update') {
            db.event_settings = {
              ...db.event_settings,
              event_name: String(body.eventName || 'CAMPUS QUEST'),
              event_description: String(body.eventDescription || ''),
              registration_open: Boolean(body.registrationOpen),
              event_status: (body.eventStatus as LocalDb['event_settings']['event_status']) || 'live',
              leaderboard_enabled: Boolean(body.leaderboardEnabled),
              max_attempts_per_minute: Number(body.maxAttemptsPerMinute) || 15,
              updated_at: new Date().toISOString(),
            };
            addAdminLog('EVENT_SETTINGS_UPDATED', 'event_settings', '1', {
              eventStatus: db.event_settings.event_status,
            });
            saveDb(db);
            return sendJson(res, { success: true, settings: db.event_settings });
          }
          if (body.action === 'reset_event') {
            if (body.confirmText !== 'RESET CAMPUS QUEST') {
              return sendJson(res, { error: 'Confirmation phrase mismatch.' }, 400);
            }
            db.players = [];
            db.game_progress = [];
            db.stage_completions = [];
            db.attempt_logs = [];
            addAdminLog('EVENT_RESET', 'event_settings', '1', {});
            saveDb(db);
            return sendJson(res, { success: true });
          }
        }

        // 9. admin-manage-students
        if (fnName === 'admin-manage-students') {
          if (method === 'GET') {
            const playerId = reqUrl.searchParams.get('playerId');
            if (playerId) {
              const student = db.players.find((p) => p.id === playerId);
              if (!student) return sendJson(res, { error: 'Not found' }, 404);
              return sendJson(res, {
                student,
                progress: db.game_progress.find((gp) => gp.player_id === playerId) || null,
                completions: db.stage_completions.filter((c) => c.player_id === playerId),
                attempts: db.attempt_logs.filter((a) => a.player_id === playerId),
              });
            }
            const students = db.players.map((p) => ({
              ...p,
              game_progress: db.game_progress.filter((gp) => gp.player_id === p.id),
            }));
            return sendJson(res, { students });
          }
          if (body.action === 'create') {
            const name = String(body.name || '').trim();
            const firstStage = db.game_stages.filter((s) => s.is_active).sort((a, b) => a.stage_number - b.stage_number)[0];
            const id = crypto.randomUUID();
            const nowIso = new Date().toISOString();
            db.players.push({
              id,
              name,
              normalized_name: normalizeText(name),
              session_token_hash: sha256(crypto.randomUUID()),
              player_status: 'active',
              is_blocked: false,
              created_at: nowIso,
              updated_at: nowIso,
            });
            db.game_progress.push({
              id: crypto.randomUUID(),
              player_id: id,
              current_stage_id: firstStage?.id || null,
              current_stage_number: firstStage?.stage_number || 1,
              answer_verified: false,
              answer_verified_at: null,
              status: 'in_progress',
              started_at: nowIso,
              completed_at: null,
              elapsed_seconds: null,
              updated_at: nowIso,
            });
            addAdminLog('STUDENT_ADDED', 'player', id, { name });
            saveDb(db);
            return sendJson(res, { success: true, playerId: id }, 201);
          }
          if (body.action === 'update') {
            const p = db.players.find((x) => x.id === body.playerId);
            if (p) {
              p.name = String(body.name || '').trim();
              p.normalized_name = normalizeText(p.name);
              addAdminLog('STUDENT_EDITED', 'player', p.id, { name: p.name });
              saveDb(db);
            }
            return sendJson(res, { success: true });
          }
          if (body.action === 'block' || body.action === 'unblock') {
            const p = db.players.find((x) => x.id === body.playerId);
            if (p) {
              p.is_blocked = body.action === 'block';
              const gp = db.game_progress.find((x) => x.player_id === p.id);
              p.player_status = p.is_blocked
                ? 'blocked'
                : gp?.status === 'completed'
                  ? 'completed'
                  : 'active';
              addAdminLog(p.is_blocked ? 'STUDENT_BLOCKED' : 'STUDENT_UNBLOCKED', 'player', p.id);
              saveDb(db);
            }
            return sendJson(res, { success: true });
          }
          if (body.action === 'reset_progress') {
            const firstStage = db.game_stages.filter((s) => s.is_active).sort((a, b) => a.stage_number - b.stage_number)[0];
            const gp = db.game_progress.find((x) => x.player_id === body.playerId);
            const p = db.players.find((x) => x.id === body.playerId);
            if (gp && p) {
              gp.current_stage_id = firstStage?.id || null;
              gp.current_stage_number = firstStage?.stage_number || 1;
              gp.answer_verified = false;
              gp.answer_verified_at = null;
              gp.status = 'in_progress';
              gp.started_at = new Date().toISOString();
              gp.completed_at = null;
              gp.elapsed_seconds = null;
              p.player_status = p.is_blocked ? 'blocked' : 'active';
              db.stage_completions = db.stage_completions.filter((c) => c.player_id !== p.id);
              db.attempt_logs = db.attempt_logs.filter((a) => a.player_id !== p.id);
              addAdminLog('STUDENT_PROGRESS_RESET', 'player', p.id);
              saveDb(db);
            }
            return sendJson(res, { success: true });
          }
          if (body.action === 'delete') {
            db.players = db.players.filter((x) => x.id !== body.playerId);
            db.game_progress = db.game_progress.filter((x) => x.player_id !== body.playerId);
            db.stage_completions = db.stage_completions.filter((x) => x.player_id !== body.playerId);
            db.attempt_logs = db.attempt_logs.filter((x) => x.player_id !== body.playerId);
            addAdminLog('STUDENT_DELETED', 'player', String(body.playerId));
            saveDb(db);
            return sendJson(res, { success: true });
          }
        }

        // 10. admin-manage-questions
        if (fnName === 'admin-manage-questions') {
          if (method === 'GET') {
            const enriched = db.questions.map((q) => {
              const st = db.game_stages.find((s) => s.question_id === q.id);
              return {
                ...q,
                assignedStage: st ? { id: st.id, stage_number: st.stage_number, title: st.title } : null,
              };
            });
            return sendJson(res, { questions: enriched });
          }
          if (body.action === 'create') {
            const id = crypto.randomUUID();
            const nowIso = new Date().toISOString();
            const q = {
              id,
              title: String(body.title || ''),
              question_text: String(body.questionText || ''),
              accepted_answers: Array.isArray(body.acceptedAnswers) ? body.acceptedAnswers.map(String) : [],
              hint: body.hint ? String(body.hint) : null,
              difficulty: (body.difficulty as 'easy' | 'medium' | 'hard') || 'medium',
              is_active: body.isActive !== false,
              is_published: body.isPublished !== false,
              created_at: nowIso,
              updated_at: nowIso,
            };
            db.questions.unshift(q);
            if (body.stageId) {
              const st = db.game_stages.find((s) => s.id === body.stageId);
              if (st) st.question_id = id;
            }
            addAdminLog('QUESTION_CREATED', 'question', id, { title: q.title });
            saveDb(db);
            return sendJson(res, { success: true, question: q }, 201);
          }
          if (body.action === 'update') {
            const q = db.questions.find((x) => x.id === body.questionId);
            if (q) {
              q.title = String(body.title || '');
              q.question_text = String(body.questionText || '');
              q.accepted_answers = Array.isArray(body.acceptedAnswers) ? body.acceptedAnswers.map(String) : [];
              q.hint = body.hint ? String(body.hint) : null;
              q.difficulty = (body.difficulty as 'easy' | 'medium' | 'hard') || 'medium';
              q.is_active = body.isActive !== false;
              q.is_published = body.isPublished !== false;
              q.updated_at = new Date().toISOString();
              if (body.stageId !== undefined) {
                db.game_stages.forEach((s) => {
                  if (s.question_id === q.id) s.question_id = null;
                });
                if (body.stageId) {
                  const st = db.game_stages.find((s) => s.id === body.stageId);
                  if (st) st.question_id = q.id;
                }
              }
              addAdminLog('QUESTION_EDITED', 'question', q.id, { title: q.title });
              saveDb(db);
            }
            return sendJson(res, { success: true, question: q });
          }
          if (body.action === 'toggle_active' || body.action === 'toggle_publish') {
            const q = db.questions.find((x) => x.id === body.questionId);
            if (q) {
              if (body.action === 'toggle_active') q.is_active = Boolean(body.value);
              else q.is_published = Boolean(body.value);
              saveDb(db);
            }
            return sendJson(res, { success: true });
          }
          if (body.action === 'delete') {
            db.questions = db.questions.filter((x) => x.id !== body.questionId);
            db.game_stages.forEach((s) => {
              if (s.question_id === body.questionId) s.question_id = null;
            });
            addAdminLog('QUESTION_DELETED', 'question', String(body.questionId));
            saveDb(db);
            return sendJson(res, { success: true });
          }
        }

        // 11. admin-manage-checkpoints
        if (fnName === 'admin-manage-checkpoints') {
          if (method === 'GET') {
            return sendJson(res, {
              checkpoints: db.checkpoints.map(({ secret_code_hash: _h, ...rest }) => rest),
            });
          }
          if (body.action === 'create') {
            const id = crypto.randomUUID();
            const nowIso = new Date().toISOString();
            const rawCode = String(body.secretCode || '');
            const cp = {
              id,
              name: String(body.name || ''),
              description: String(body.description || ''),
              floor: (body.floor === 'first' ? 'first' : 'ground') as 'ground' | 'first',
              map_position: (body.mapPosition as { x: number; y: number; roomId?: string }) || { x: 9, y: 14 },
              navigation_instructions: String(body.navigationInstructions || ''),
              secret_code_hash: hashCode(rawCode),
              secret_code_masked: maskCode(rawCode),
              is_active: body.isActive !== false,
              created_at: nowIso,
              updated_at: nowIso,
            };
            db.checkpoints.unshift(cp);
            addAdminLog('CHECKPOINT_CREATED', 'checkpoint', id, { name: cp.name });
            saveDb(db);
            return sendJson(res, { success: true, checkpoint: cp }, 201);
          }
          if (body.action === 'update') {
            const cp = db.checkpoints.find((x) => x.id === body.checkpointId);
            if (cp) {
              cp.name = String(body.name || '');
              cp.description = String(body.description || '');
              cp.floor = body.floor === 'first' ? 'first' : 'ground';
              cp.map_position = (body.mapPosition as { x: number; y: number; roomId?: string }) || cp.map_position;
              cp.navigation_instructions = String(body.navigationInstructions || '');
              cp.is_active = body.isActive !== false;
              const rawCode = String(body.secretCode || '').trim();
              if (rawCode) {
                cp.secret_code_hash = hashCode(rawCode);
                cp.secret_code_masked = maskCode(rawCode);
              }
              addAdminLog('CHECKPOINT_EDITED', 'checkpoint', cp.id, { name: cp.name });
              saveDb(db);
            }
            return sendJson(res, { success: true, checkpoint: cp });
          }
          if (body.action === 'delete') {
            db.checkpoints = db.checkpoints.filter((x) => x.id !== body.checkpointId);
            db.game_stages.forEach((s) => {
              if (s.checkpoint_id === body.checkpointId) s.checkpoint_id = null;
            });
            addAdminLog('CHECKPOINT_DELETED', 'checkpoint', String(body.checkpointId));
            saveDb(db);
            return sendJson(res, { success: true });
          }
        }

        // 12. admin-manage-stages
        if (fnName === 'admin-manage-stages') {
          if (method === 'GET') {
            const stages = db.game_stages
              .slice()
              .sort((a, b) => a.stage_number - b.stage_number)
              .map((s) => {
                const q = s.question_id ? db.questions.find((x) => x.id === s.question_id) : null;
                const cp = s.checkpoint_id ? db.checkpoints.find((x) => x.id === s.checkpoint_id) : null;
                return {
                  ...s,
                  questions: q ? { id: q.id, title: q.title, difficulty: q.difficulty, is_active: q.is_active } : null,
                  checkpoints: cp ? { id: cp.id, name: cp.name, floor: cp.floor, is_active: cp.is_active } : null,
                  playersCurrentlyHere: db.game_progress.filter(
                    (gp) => gp.status === 'in_progress' && gp.current_stage_id === s.id
                  ).length,
                  totalCompletions: db.stage_completions.filter((c) => c.stage_id === s.id).length,
                };
              });
            return sendJson(res, { stages });
          }
          if (body.action === 'create') {
            const id = crypto.randomUUID();
            const maxNum = db.game_stages.reduce((m, s) => Math.max(m, s.stage_number), 0);
            const nowIso = new Date().toISOString();
            db.game_stages.push({
              id,
              stage_number: maxNum + 1,
              title: String(body.title || ''),
              description: String(body.description || ''),
              question_id: body.questionId ? String(body.questionId) : null,
              checkpoint_id: body.checkpointId ? String(body.checkpointId) : null,
              is_active: body.isActive !== false,
              created_at: nowIso,
              updated_at: nowIso,
            });
            addAdminLog('STAGE_CREATED', 'game_stage', id, { title: body.title });
            saveDb(db);
            return sendJson(res, { success: true }, 201);
          }
          if (body.action === 'update') {
            const st = db.game_stages.find((x) => x.id === body.stageId);
            if (st) {
              st.title = String(body.title || '');
              st.description = String(body.description || '');
              st.question_id = body.questionId ? String(body.questionId) : null;
              st.checkpoint_id = body.checkpointId ? String(body.checkpointId) : null;
              st.is_active = body.isActive !== false;
              addAdminLog('STAGE_CONFIG_CHANGED', 'game_stage', st.id, { title: st.title });
              saveDb(db);
            }
            return sendJson(res, { success: true });
          }
          if (body.action === 'reorder' && Array.isArray(body.stageIds)) {
            body.stageIds.forEach((id, idx) => {
              const st = db.game_stages.find((s) => s.id === id);
              if (st) st.stage_number = idx + 1;
            });
            addAdminLog('STAGE_REORDERED', 'game_stage', null, {});
            saveDb(db);
            return sendJson(res, { success: true });
          }
          if (body.action === 'delete') {
            db.game_stages = db.game_stages.filter((x) => x.id !== body.stageId);
            addAdminLog('STAGE_DELETED', 'game_stage', String(body.stageId));
            saveDb(db);
            return sendJson(res, { success: true });
          }
        }

        // 13. admin-get-analytics
        if (fnName === 'admin-get-analytics') {
          const completedProgress = db.game_progress.filter((p) => p.status === 'completed');
          const validElapsed = completedProgress
            .map((p) => p.elapsed_seconds)
            .filter((n): n is number => typeof n === 'number' && n > 0);
          const avgCompletionSeconds =
            validElapsed.length > 0
              ? Math.round(validElapsed.reduce((a, b) => a + b, 0) / validElapsed.length)
              : null;
          const fastestCompletionSeconds =
            validElapsed.length > 0 ? Math.min(...validElapsed) : null;

          const playerNameById = new Map(db.players.map((p) => [p.id, p.name]));

          const stageStats = db.game_stages
            .slice()
            .sort((a, b) => a.stage_number - b.stage_number)
            .map((st) => {
              const stAttempts = db.attempt_logs.filter((a) => a.stage_id === st.id);
              const ans = stAttempts.filter((a) => a.attempt_type === 'answer');
              const clues = stAttempts.filter((a) => a.attempt_type === 'clue');
              const totalCorrect = stAttempts.filter((a) => a.is_correct).length;
              return {
                stageId: st.id,
                stageNumber: st.stage_number,
                title: st.title,
                isActive: st.is_active,
                playersOnStage: db.game_progress.filter(
                  (p) => p.status === 'in_progress' && p.current_stage_id === st.id
                ).length,
                completionsCount: db.stage_completions.filter((c) => c.stage_id === st.id).length,
                correctAnswers: ans.filter((a) => a.is_correct).length,
                wrongAnswers: ans.filter((a) => !a.is_correct).length,
                correctClues: clues.filter((a) => a.is_correct).length,
                wrongClues: clues.filter((a) => !a.is_correct).length,
                successRate: stAttempts.length > 0 ? Math.round((totalCorrect / stAttempts.length) * 100) : 0,
                avgStageSeconds: 180,
              };
            });

          const topFinishers = completedProgress
            .slice()
            .sort((a, b) => (a.elapsed_seconds ?? 0) - (b.elapsed_seconds ?? 0))
            .slice(0, 5)
            .map((p, idx) => ({
              rank: idx + 1,
              playerId: p.player_id,
              playerName: playerNameById.get(p.player_id) ?? 'Unknown',
              elapsedSeconds: p.elapsed_seconds,
              completedAt: p.completed_at,
            }));

          const liveActivity = db.game_progress
            .slice()
            .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
            .slice(0, 12)
            .map((p) => ({
              playerId: p.player_id,
              playerName: playerNameById.get(p.player_id) ?? 'Unknown',
              currentStageNumber: p.current_stage_number,
              status: p.status,
              startedAt: p.started_at,
              completedAt: p.completed_at,
            }));

          return sendJson(res, {
            summary: {
              totalPlayers: db.players.length,
              activePlayers: db.game_progress.filter((p) => p.status === 'in_progress').length,
              completedPlayers: completedProgress.length,
              blockedPlayers: db.players.filter((p) => p.is_blocked).length,
              avgCompletionSeconds,
              fastestCompletionSeconds,
              totalIncorrectAnswers: db.attempt_logs.filter(
                (a) => a.attempt_type === 'answer' && !a.is_correct
              ).length,
              totalIncorrectClues: db.attempt_logs.filter(
                (a) => a.attempt_type === 'clue' && !a.is_correct
              ).length,
            },
            stageStats,
            completionTrends: completedProgress
              .filter((c) => c.completed_at)
              .map((c) => ({ timestamp: c.completed_at!, count: 1 })),
            topFinishers,
            liveActivity,
            recentLogs: db.admin_activity_logs.slice(0, 10),
          });
        }

        // 14. admin-get-activity-logs
        if (fnName === 'admin-get-activity-logs') {
          const entityType = reqUrl.searchParams.get('entityType') || 'all';
          const logs =
            entityType === 'all'
              ? db.admin_activity_logs
              : db.admin_activity_logs.filter((l) => l.entity_type === entityType);
          return sendJson(res, { logs: logs.slice(0, 150) });
        }

        return sendJson(res, { error: `Unknown local endpoint: ${fnName}` }, 404);
      });
    },
  };
}
