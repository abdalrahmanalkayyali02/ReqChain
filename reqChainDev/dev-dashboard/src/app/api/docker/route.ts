import { NextResponse } from 'next/server';
import { exec, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { getComposePath, getProjectRoot, SERVICE_DEFS } from '@/lib/serviceDefs';
import { clearLocalPid, getLocalPid, logPathFor, setLocalPid } from '@/lib/state';

const execAsync = promisify(exec);

function startLocal(id: string) {
  const def = SERVICE_DEFS.find(s => s.id === id);
  if (!def || !def.supportsLocal || !def.localCmd || !def.localCwd) return;
  const cwd = path.join(getProjectRoot(), def.localCwd);
  const logFd = fs.openSync(logPathFor(id), 'a');
  const child = spawn('sh', ['-c', def.localCmd], { cwd, detached: true, stdio: ['ignore', logFd, logFd] });
  child.unref();
  if (child.pid) setLocalPid(id, child.pid);
}

function stopAllLocal() {
  for (const def of SERVICE_DEFS) {
    const pid = getLocalPid(def.id);
    if (!pid) continue;
    try { process.kill(-pid, 'SIGTERM'); } catch { try { process.kill(pid, 'SIGTERM'); } catch { /* dead */ } }
    clearLocalPid(def.id);
  }
}

export async function GET() {
  try {
    await execAsync('docker info');
    return NextResponse.json({ available: true });
  } catch {
    return NextResponse.json({ available: false });
  }
}

// mode: 'docker' | 'local' | 'mixed'
// serviceModes (mixed only): { [serviceId]: 'docker' | 'local' }
export async function POST(request: Request) {
  const { action, mode, serviceModes } = await request.json();
  const composePath = getComposePath();

  try {
    if (action === 'startAll') {
      if (mode === 'docker') {
        await execAsync(`docker compose -f ${composePath} up -d`);
      } else if (mode === 'local') {
        const dockerOnly = SERVICE_DEFS.filter(s => !s.supportsLocal).map(s => s.id);
        if (dockerOnly.length) await execAsync(`docker compose -f ${composePath} up -d ${dockerOnly.join(' ')}`);
        for (const def of SERVICE_DEFS.filter(s => s.supportsLocal)) startLocal(def.id);
      } else if (mode === 'mixed') {
        const modes: Record<string, 'docker' | 'local'> = serviceModes || {};
        const dockerIds = SERVICE_DEFS.filter(s => (modes[s.id] || 'docker') !== 'local' || !s.supportsLocal).map(s => s.id);
        const localIds = SERVICE_DEFS.filter(s => s.supportsLocal && modes[s.id] === 'local').map(s => s.id);
        if (dockerIds.length) await execAsync(`docker compose -f ${composePath} up -d ${dockerIds.join(' ')}`);
        for (const id of localIds) startLocal(id);
      } else {
        return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
      }
    } else if (action === 'stopAll') {
      stopAllLocal();
      await execAsync(`docker compose -f ${composePath} down`);
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`Error executing ${action}:`, error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
