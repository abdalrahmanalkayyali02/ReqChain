import { NextResponse } from 'next/server';
import { exec, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { getComposePath, getProjectRoot, getServiceDef } from '@/lib/serviceDefs';
import { clearLocalPid, getLocalPid, isPidAlive, logPathFor, readLocalLog, setLocalPid } from '@/lib/state';

const execAsync = promisify(exec);

function startLocal(id: string) {
  const def = getServiceDef(id);
  if (!def || !def.supportsLocal || !def.localCmd || !def.localCwd) {
    throw new Error(`Service ${id} does not support local mode`);
  }
  const cwd = path.join(getProjectRoot(), def.localCwd);
  const logFd = fs.openSync(logPathFor(id), 'a');
  const child = spawn('sh', ['-c', def.localCmd], {
    cwd,
    detached: true,
    stdio: ['ignore', logFd, logFd],
  });
  child.unref();
  if (!child.pid) throw new Error(`Failed to spawn local process for ${id}`);
  setLocalPid(id, child.pid);
  return child.pid;
}

function stopLocal(id: string) {
  const pid = getLocalPid(id);
  if (!pid) return;
  try {
    process.kill(-pid, 'SIGTERM'); // kill the whole detached process group
  } catch {
    try { process.kill(pid, 'SIGTERM'); } catch { /* already dead */ }
  }
  clearLocalPid(id);
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { action, mode } = await request.json(); // action: 'start' | 'stop', mode: 'docker' | 'local'
  const composePath = getComposePath();

  try {
    if (action === 'start') {
      if (mode === 'local') {
        const pid = startLocal(id);
        return NextResponse.json({ success: true, mode: 'local', pid });
      }
      await execAsync(`docker compose -f ${composePath} up -d ${id}`);
      return NextResponse.json({ success: true, mode: 'docker' });
    }
    if (action === 'stop') {
      stopLocal(id);
      await execAsync(`docker compose -f ${composePath} stop ${id}`).catch(() => null);
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error(`Error executing ${action} on ${id}:`, error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const composePath = getComposePath();

  const pid = getLocalPid(id);
  if (pid && isPidAlive(pid)) {
    return NextResponse.json({ logs: readLocalLog(id) || '(no local log output yet)' });
  }

  try {
    const { stdout, stderr } = await execAsync(`docker compose -f ${composePath} logs --tail=100 ${id}`);
    return NextResponse.json({ logs: stdout || stderr });
  } catch (error) {
    console.error(`Error fetching logs for ${id}:`, error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
