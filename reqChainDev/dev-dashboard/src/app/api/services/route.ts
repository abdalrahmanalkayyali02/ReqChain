import { NextResponse } from 'next/server';
import { SERVICE_DEFS } from '@/lib/serviceDefs';
import { getDockerRunningServices, isPortOpen } from '@/lib/status';
import { getLocalPid } from '@/lib/state';

export async function GET() {
  const { services: dockerRunning, error } = await getDockerRunningServices();

  const statuses = await Promise.all(SERVICE_DEFS.map(async (def) => {
    if (dockerRunning.has(def.id)) {
      return { ...def, status: 'running' as const, mode: 'docker' as const };
    }
    const pid = getLocalPid(def.id);
    if (pid) {
      return { ...def, status: 'running' as const, mode: 'local' as const };
    }
    const portOpen = await isPortOpen(def.port);
    if (portOpen) {
      return { ...def, status: 'running' as const, mode: 'local' as const, external: true };
    }
    return { ...def, status: 'stopped' as const, mode: null };
  }));

  if (error) {
    return NextResponse.json(statuses.map(s => ({ ...s, dockerError: error })));
  }
  return NextResponse.json(statuses);
}
