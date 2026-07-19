import fs from 'fs';
import os from 'os';
import path from 'path';

const STATE_FILE = path.join(os.tmpdir(), 'reqchain-dev-dashboard-state.json');
const LOG_DIR = path.join(os.tmpdir(), 'reqchain-dev-dashboard-logs');

type LocalProc = { pid: number; startedAt: number };
type State = { local: Record<string, LocalProc> };

function readState(): State {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
  } catch {
    return { local: {} };
  }
}

function writeState(state: State) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

export function isPidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function getLocalPid(id: string): number | null {
  const state = readState();
  const entry = state.local[id];
  if (!entry) return null;
  if (!isPidAlive(entry.pid)) {
    delete state.local[id];
    writeState(state);
    return null;
  }
  return entry.pid;
}

export function setLocalPid(id: string, pid: number) {
  const state = readState();
  state.local[id] = { pid, startedAt: Date.now() };
  writeState(state);
}

export function clearLocalPid(id: string) {
  const state = readState();
  delete state.local[id];
  writeState(state);
}

export function logPathFor(id: string): string {
  if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
  return path.join(LOG_DIR, `${id}.log`);
}

export function readLocalLog(id: string): string {
  try {
    return fs.readFileSync(logPathFor(id), 'utf-8').split('\n').slice(-200).join('\n');
  } catch {
    return '';
  }
}
