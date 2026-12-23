export function getCurrentWeekKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const startOfYear = new Date(year, 0, 1);
  const dayOfYear = Math.floor(
    (now.getTime() - startOfYear.getTime()) / 86400000
  );
  const weekNum = Math.ceil((dayOfYear + startOfYear.getDay() + 1) / 7);
  return `${year}-W${weekNum}`;
}

export function markToolComplete(
  tool: 'phq4' | 'affect' | 'focus' | 'sleep' | 'mfg'
): void {
  localStorage.setItem(
    `mshm_${tool}_completed_week`,
    getCurrentWeekKey()
  );
}

export function isToolCompleteThisWeek(
  tool: 'phq4' | 'affect' | 'focus' | 'sleep' | 'mfg'
): boolean {
  const stored = localStorage.getItem(`mshm_${tool}_completed_week`);
  return stored === getCurrentWeekKey();
}

export function areAllToolsComplete(): boolean {
  return (
    isToolCompleteThisWeek('phq4') &&
    isToolCompleteThisWeek('affect') &&
    isToolCompleteThisWeek('focus') &&
    isToolCompleteThisWeek('sleep') &&
    isToolCompleteThisWeek('mfg')
  );
}

export function getToolCompletionInfo(
  tool: 'phq4' | 'affect' | 'focus' | 'sleep' | 'mfg'
): { completed: boolean; lastCompleted?: string } {
  const stored = localStorage.getItem(`mshm_${tool}_completed_week`);
  if (!stored) return { completed: false };
  
  const currentWeek = getCurrentWeekKey();
  if (stored === currentWeek) {
    return { completed: true };
  }
  
  const [year, weekPart] = stored.split('-W');
  const weekNum = parseInt(weekPart);
  return { completed: false, lastCompleted: `${weekNum} weeks ago` };
}

export function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

/// Device-local YYYY-MM-DD. Mood logs are day-only stamps written with the
/// submitter's local date (mobile sends local `log_date`), so "today" must
/// be checked against BOTH UTC and local dates or users near midnight see
/// a mismatch.
export function getLocalDateString(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${mm}-${dd}`;
}

/// True when a mood-history log belongs to today (UTC or local date).
export function moodLogIsToday(log: any): boolean {
  const d = log?.logDate ?? log?.log_date;
  if (typeof d !== 'string') return false;
  const day = d.slice(0, 10);
  return day === getTodayDateString() || day === getLocalDateString();
}

export function markToolCompleteToday(
  tool: 'phq4' | 'affect' | 'focus' | 'sleep'
): void {
  // Store the device-local date — mobile sends local `log_date`, so "today"
  // must be the local day or evening users (UTC ahead) mismatch.
  localStorage.setItem(
    `mshm_${tool}_completed_today`,
    getLocalDateString()
  );
}

export function isToolCompleteToday(
  tool: 'phq4' | 'affect' | 'focus' | 'sleep'
): boolean {
  const stored = localStorage.getItem(`mshm_${tool}_completed_today`);
  // Accept either local or UTC stamp — flags written before the local-date
  // fix used toISOString() (UTC).
  return stored === getLocalDateString() || stored === getTodayDateString();
}

// ── Day-window "done" tracking ─────────────────────────────────────────────
// Mirrors mobile weekly_tools.dart: each tool stores a completion
// *timestamp*; the tool counts as done until midnight `windowDays` after
// the submission day (calendar-day window — a tool done at 11:59pm still
// frees up right after midnight `windowDays` later, not a rolling 168h).

export function markToolDoneAt(tool: string, at: Date = new Date()): void {
  localStorage.setItem(`mshm_tool_done_at_${tool}`, at.toISOString());
}

export function getToolDoneAt(tool: string): Date | null {
  const stored = localStorage.getItem(`mshm_tool_done_at_${tool}`);
  if (!stored) return null;
  const d = new Date(stored);
  return Number.isNaN(+d) ? null : d;
}

/// Newest of (local timestamp, optional server timestamp) in epoch ms.
export function latestToolDoneAtMs(
  tool: string,
  serverAt?: string | null
): number | null {
  let best = getToolDoneAt(tool)?.getTime() ?? null;
  if (serverAt) {
    const t = Date.parse(serverAt);
    if (!Number.isNaN(t) && (best == null || t > best)) best = t;
  }
  return best;
}

/// ms until the day-window resets (local midnight, windowDays after the
/// submission day), or null when expired / no completion recorded.
export function dayWindowTimeLeftMs(
  atMs: number,
  windowDays: number
): number | null {
  const d = new Date(atMs);
  const daySub = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const remaining =
    daySub.getTime() + windowDays * 86400000 - Date.now();
  return remaining > 0 ? remaining : null;
}

/// Done-state for a day-window tool: newest of local + server timestamp
/// still inside its window. Mirrors mobile's "later of the two" logic.
export function isToolDoneWithinWindow(
  tool: string,
  windowDays: number,
  serverAt?: string | null
): boolean {
  const t = latestToolDoneAtMs(tool, serverAt);
  return t != null && dayWindowTimeLeftMs(t, windowDays) != null;
}

export function getQuadrantFromValues(valence: number, arousal: number): string {
  if (valence >= 6 && arousal >= 6) return 'Happy-Energised';
  if (valence >= 6 && arousal <= 5) return 'Calm-Relaxed';
  if (valence <= 5 && arousal >= 6) return 'Anxious-Agitated';
  if (valence <= 5 && arousal <= 5) return 'Depressed-Fatigued';
  return 'Neutral';
}

export function recordToolLog(tool: 'affect' | 'focus'): void {
  localStorage.setItem(
    `mshm_${tool}_last_log`,
    Date.now().toString()
  );
}

export function getTimeSinceLastLog(tool: 'affect' | 'focus'): number {
  const stored = localStorage.getItem(`mshm_${tool}_last_log`);
  if (!stored) return Infinity;
  return Date.now() - parseInt(stored);
}

/// Merge server-side last-log timestamps (GET /mood/tool-logs) into the
/// local cooldown store. The server is authoritative — a check-in made on
/// mobile or another browser must start the cooldown here too. Newest
/// timestamp wins so an offline/local write is never clobbered.
export function syncServerToolLogs(tools: Record<string, unknown>): void {
  for (const [tool, iso] of Object.entries(tools)) {
    if (typeof iso !== 'string') continue;
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) continue;
    const key = `mshm_${tool}_last_log`;
    const existing = parseInt(localStorage.getItem(key) ?? '', 10);
    if (!existing || ms > existing) {
      localStorage.setItem(key, String(ms));
    }
  }
}

/// True when the tool's last submission timestamp (local flag or server
/// tool-log merged via syncServerToolLogs) falls on today. This is the
/// web equivalent of mobile's `last_completed_at_*` isToday check — a real
/// submission, unlike canLogNow which only measures cooldown state.
export function wasToolLoggedToday(tool: string): boolean {
  const stored = localStorage.getItem(`mshm_${tool}_last_log`);
  if (!stored) return false;
  const ms = parseInt(stored, 10);
  if (Number.isNaN(ms)) return false;
  const d = new Date(ms);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
}

export function canLogNow(tool: 'affect' | 'focus', intervalHours: number): boolean {
  const timeSinceLastLog = getTimeSinceLastLog(tool);
  const intervalMs = intervalHours * 60 * 60 * 1000;
  return timeSinceLastLog >= intervalMs;
}

export function getTimeUntilNextLog(tool: 'affect' | 'focus', intervalHours: number): number {
  const timeSinceLastLog = getTimeSinceLastLog(tool);
  const intervalMs = intervalHours * 60 * 60 * 1000;
  const remaining = intervalMs - timeSinceLastLog;
  return remaining > 0 ? remaining : 0;
}

export function formatTimeRemaining(ms: number): string {
  if (ms <= 0) return 'Ready';
  const days = Math.floor(ms / (24 * 60 * 60 * 1000));
  const hours = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
  if (days > 0) {
    return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${Math.max(minutes, 1)}m`;
}

export const TOOL_FREQUENCIES = {
  affect: 4,   // Mood Check: every 4 hours
  focus: 1,    // Focus & Memory: hourly
} as const;
