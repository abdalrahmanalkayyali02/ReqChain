import net from 'net';
import { exec } from 'child_process';
import { promisify } from 'util';
import { getComposePath } from './serviceDefs';

const execAsync = promisify(exec);

export function isPortOpen(port: number, host = '127.0.0.1', timeoutMs = 400): Promise<boolean> {
  return new Promise(resolve => {
    const socket = new net.Socket();
    const done = (result: boolean) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
    socket.connect(port, host);
  });
}

export async function getDockerRunningServices(): Promise<{ services: Set<string>; error: string | null }> {
  try {
    const { stdout } = await execAsync(`docker compose -f ${getComposePath()} ps --format json`);
    const containers = stdout.trim().split('\n').filter(Boolean).map(line => {
      try { return JSON.parse(line) as { Service: string }; } catch { return null; }
    }).filter((c): c is { Service: string } => c !== null);
    return { services: new Set(containers.map(c => c.Service)), error: null };
  } catch (error) {
    return { services: new Set(), error: String(error) };
  }
}
