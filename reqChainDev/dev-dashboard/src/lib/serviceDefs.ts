import path from 'path';

export type ServiceDef = {
  id: string;
  name: string;
  url?: string;
  hasUrl: boolean;
  port: number;
  supportsLocal: boolean;
  localCmd?: string;
  localCwd?: string; // relative to project root
};

export const SERVICE_DEFS: ServiceDef[] = [
  { id: 'backend', name: 'Backend (.NET)', url: 'http://localhost:5000', hasUrl: true, port: 5000, supportsLocal: true, localCmd: 'dotnet run --urls=http://+:5000', localCwd: 'backend/ReqChain.API' },
  { id: 'frontend', name: 'Frontend (Vite)', url: 'http://localhost:3012', hasUrl: true, port: 3012, supportsLocal: true, localCmd: 'npm run dev -- --port 3012 --host', localCwd: 'frontend' },
  { id: 'redis', name: 'Redis', hasUrl: false, port: 6379, supportsLocal: false },
  { id: 'redis-insight', name: 'Redis Insight', url: 'http://localhost:8001', hasUrl: true, port: 8001, supportsLocal: false },
  { id: 'sql-server', name: 'SQL Server', hasUrl: false, port: 1433, supportsLocal: false },
  { id: 'cloudbeaver', name: 'CloudBeaver', url: 'http://localhost:8978', hasUrl: true, port: 8978, supportsLocal: false },
  { id: 'nginx', name: 'Nginx (Docs)', url: 'http://localhost:8080/docs/', hasUrl: true, port: 8080, supportsLocal: false },
];

export function getServiceDef(id: string) {
  return SERVICE_DEFS.find(s => s.id === id);
}

// compose file lives at <projectRoot>/reqChainDev/docker-compose.yml
export function getComposePath() {
  return process.env.COMPOSE_FILE_PATH || '../docker-compose.yml';
}

export function getProjectRoot() {
  if (process.env.PROJECT_ROOT) return process.env.PROJECT_ROOT;
  return path.resolve(path.dirname(getComposePath()), '..');
}
