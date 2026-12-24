const PLAYER_TOKEN_KEY = 'cq_ljcca_player_session_v1';
const PLAYER_NAME_CACHE_KEY = 'cq_ljcca_player_name_v1';

export function getPlayerSessionToken(): string | null {
  try {
    return localStorage.getItem(PLAYER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setPlayerSession(token: string, name: string): void {
  try {
    localStorage.setItem(PLAYER_TOKEN_KEY, token);
    localStorage.setItem(PLAYER_NAME_CACHE_KEY, name);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPlayerSession(): void {
  try {
    localStorage.removeItem(PLAYER_TOKEN_KEY);
    localStorage.removeItem(PLAYER_NAME_CACHE_KEY);
  } catch {
    // Ignore
  }
}

export function getCachedPlayerName(): string | null {
  try {
    return localStorage.getItem(PLAYER_NAME_CACHE_KEY);
  } catch {
    return null;
  }
}
