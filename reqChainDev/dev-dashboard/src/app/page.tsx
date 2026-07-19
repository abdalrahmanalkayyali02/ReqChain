'use client';

import { useState, useEffect } from 'react';
import { Play, Square, ExternalLink, RefreshCw, Terminal, Search, Power, Box, Cpu, Shuffle, Globe, CheckCircle2, XCircle, Zap } from 'lucide-react';

type RunMode = 'docker' | 'local';
type GlobalMode = 'docker' | 'local' | 'mixed';

type Service = {
  id: string;
  name: string;
  url?: string;
  hasUrl: boolean;
  status: 'running' | 'stopped' | 'error';
  mode: RunMode | null; // actual detected mode the service is running under (null if stopped)
  supportsLocal: boolean;
  external?: boolean; // running locally but not spawned by the dashboard
  configuredMode?: RunMode; // user's desired mode for the next start / mixed launch
};

export default function Home() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [logs, setLogs] = useState<{ [key: string]: string }>({});
  const [activeLog, setActiveLog] = useState<string | null>(null);

  const [globalBusy, setGlobalBusy] = useState(false);
  const [dockerAvailable, setDockerAvailable] = useState<boolean | null>(null);

  const checkDocker = async () => {
    try {
      const res = await fetch('/api/docker');
      const data = await res.json();
      setDockerAvailable(!!data.available);
    } catch {
      setDockerAvailable(false);
    }
  };

  const fetchServices = async () => {
    try {
      const res = await fetch('/api/services');
      const data = await res.json();
      // preserve the user's configured (next-launch) mode across polls
      setServices(prev => data.map((s: any) => {
        const existing = prev.find(p => p.id === s.id);
        const configuredMode: RunMode = existing?.configuredMode || s.mode || 'docker';
        return { ...s, configuredMode };
      }));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
    checkDocker();
    const interval = setInterval(fetchServices, 5000);
    const dockerInterval = setInterval(checkDocker, 15000);
    return () => { clearInterval(interval); clearInterval(dockerInterval); };
  }, []);

  const quickStart = () => handleGlobalAction('startAll', dockerAvailable ? 'docker' : 'local');

  const setConfiguredMode = (id: string, mode: RunMode) => {
    setServices(prev => prev.map(s => (s.id === id ? { ...s, configuredMode: mode } : s)));
  };

  const handleAction = async (id: string, action: 'start' | 'stop', mode?: RunMode) => {
    try {
      setServices(prev => prev.map(s => {
        if (s.id === id) {
          return {
            ...s,
            status: action === 'start' ? 'running' : 'stopped',
            mode: action === 'start' ? (mode || s.configuredMode || 'docker') : null,
          };
        }
        return s;
      }));
      await fetch(`/api/services/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, mode: mode || 'docker' })
      });
      fetchServices();
    } catch (e) {
      console.error(e);
    }
  };

  const handleGlobalAction = async (action: 'startAll' | 'stopAll', mode?: GlobalMode) => {
    setGlobalBusy(true);
    try {
      const serviceModes: Record<string, RunMode> = {};
      services.forEach(s => { serviceModes[s.id] = s.configuredMode || 'docker'; });

      if (action === 'startAll' && mode) {
        setServices(prev => prev.map(s => ({
          ...s,
          status: 'running',
          mode: mode === 'mixed' ? (s.configuredMode || 'docker') : mode,
        })));
      } else if (action === 'stopAll') {
        setServices(prev => prev.map(s => ({ ...s, status: 'stopped', mode: null })));
      }

      await fetch('/api/docker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, mode, serviceModes })
      });
      fetchServices();
    } catch (e) {
      console.error(e);
    } finally {
      setGlobalBusy(false);
    }
  };

  const fetchLogs = async (id: string) => {
    if (activeLog === id) {
      setActiveLog(null);
      return;
    }
    setActiveLog(id);
    try {
      const res = await fetch(`/api/services/${id}`);
      const data = await res.json();
      setLogs(prev => ({ ...prev, [id]: data.logs }));
    } catch (e) {
      console.error(e);
    }
  };

  const filteredServices = services.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));

  const getModeColor = (mode: RunMode | null) => {
    if (mode === 'local') return 'emerald';
    return 'indigo';
  };

  const getModeLabel = (mode: RunMode | null) => {
    if (mode === 'local') return 'Localhost';
    return 'Docker';
  };

  return (
    <main className="min-h-screen bg-[#090e17] text-slate-200 p-4 md:p-8 font-sans selection:bg-indigo-500/30">
      <div className="max-w-7xl mx-auto space-y-10">
        
        {/* Premium Header */}
        <header className="flex flex-col xl:flex-row items-center justify-between gap-6 bg-slate-900/40 backdrop-blur-2xl border border-white/5 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2"></div>
          
          <div className="flex items-center gap-5 relative z-10 w-full xl:w-auto">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/20 p-[1px]">
              <div className="w-full h-full bg-slate-900 rounded-2xl flex items-center justify-center">
                <Power className="text-transparent bg-clip-text bg-gradient-to-tr from-indigo-400 to-pink-400 w-7 h-7" />
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-indigo-400">
                ReqChain DevHub
              </h1>
              <p className="text-slate-400 text-sm font-medium mt-1">Pro Max Workspace Controller</p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4 w-full xl:w-auto relative z-10">
            <div className="relative group w-full md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-400 transition-colors" />
              <input 
                type="text" 
                placeholder="Search microservices..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-black/20 border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-sm outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder:text-slate-500 backdrop-blur-md"
              />
            </div>
            
            <button onClick={() => fetchServices()} className="p-3 rounded-2xl bg-slate-800/50 hover:bg-slate-700/80 border border-white/10 transition-all text-slate-300 hover:text-white group shadow-lg" title="Refresh">
              <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
            </button>
          </div>
        </header>

        {/* Environment Detection Banner */}
        <div className={`rounded-3xl p-5 border flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl backdrop-blur-xl transition-colors ${
          dockerAvailable === null ? 'bg-slate-900/30 border-white/5' :
          dockerAvailable ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-amber-500/10 border-amber-500/20'
        }`}>
          <div className="flex items-center gap-3">
            {dockerAvailable === null ? (
              <RefreshCw className="w-5 h-5 text-slate-400 animate-spin" />
            ) : dockerAvailable ? (
              <CheckCircle2 className="w-5 h-5 text-indigo-400" />
            ) : (
              <XCircle className="w-5 h-5 text-amber-400" />
            )}
            <div>
              <p className="text-sm font-bold text-white">
                {dockerAvailable === null ? 'Checking for Docker…' : dockerAvailable ? 'Docker detected' : 'Docker not detected'}
              </p>
              <p className="text-xs text-slate-400">
                {dockerAvailable === null ? 'Probing the Docker daemon on this machine.'
                  : dockerAvailable ? 'You can run every service as a container, or override any service to Localhost below.'
                  : "No Docker daemon found — run services on Localhost instead. Install Docker any time to unlock container mode."}
              </p>
            </div>
          </div>
          <button
            disabled={globalBusy || dockerAvailable === null}
            onClick={quickStart}
            className="flex items-center justify-center gap-2 bg-white text-slate-900 hover:bg-slate-100 px-6 py-3 rounded-2xl font-bold shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0 w-full md:w-auto disabled:opacity-50 disabled:pointer-events-none"
            title={dockerAvailable ? 'Start everything with Docker' : 'Start everything on Localhost'}
          >
            <Zap className="w-4 h-4 fill-current" /> Quick Start ({dockerAvailable ? 'Docker' : 'Local'})
          </button>
        </div>

        {/* Global Controls Panel */}
        <div className="bg-slate-900/30 backdrop-blur-xl border border-white/5 rounded-3xl p-6 shadow-xl flex flex-col xl:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-pink-500/5 pointer-events-none"></div>

          <div className="flex-1 w-full flex flex-col md:flex-row gap-4 relative z-10">
            <div className="flex flex-col md:flex-row items-center bg-black/30 rounded-2xl p-1.5 border border-white/5 gap-1.5 shadow-inner w-full md:w-auto">
              <span className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:block">Or Choose Manually</span>

              <button
                disabled={globalBusy || dockerAvailable === false}
                onClick={() => handleGlobalAction('startAll', 'docker')}
                className="flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-5 py-2.5 rounded-xl font-semibold shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all hover:-translate-y-0.5 active:translate-y-0 w-full md:w-auto text-sm disabled:opacity-40 disabled:pointer-events-none"
                title={dockerAvailable === false ? 'Docker daemon not found on this machine' : 'Start every service as a Docker container'}
              >
                <Box className="w-4 h-4" /> All Docker
              </button>

              <button
                disabled={globalBusy}
                onClick={() => handleGlobalAction('startAll', 'local')}
                className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-5 py-2.5 rounded-xl font-semibold shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all hover:-translate-y-0.5 active:translate-y-0 w-full md:w-auto text-sm disabled:opacity-50 disabled:pointer-events-none"
                title="Run backend/frontend on localhost, infra services still in Docker"
              >
                <Globe className="w-4 h-4" /> All Local
              </button>

              <button
                disabled={globalBusy}
                onClick={() => handleGlobalAction('startAll', 'mixed')}
                className="flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-white px-5 py-2.5 rounded-xl font-semibold shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all hover:-translate-y-0.5 active:translate-y-0 w-full md:w-auto text-sm disabled:opacity-50 disabled:pointer-events-none"
                title="Use each service's own Docker/Local toggle below"
              >
                <Shuffle className="w-4 h-4" /> Mixed (per-service)
              </button>
            </div>
          </div>

          <button
            disabled={globalBusy}
            onClick={() => handleGlobalAction('stopAll')}
            className="relative z-10 flex items-center justify-center gap-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 hover:border-rose-500 px-8 py-3 rounded-2xl font-bold transition-all hover:shadow-[0_0_25px_rgba(244,63,94,0.4)] hover:-translate-y-0.5 active:translate-y-0 w-full md:w-auto disabled:opacity-50 disabled:pointer-events-none"
          >
            <Square className="w-4 h-4 fill-current" /> Terminate All
          </button>
        </div>

        {/* Grid */}
        {loading && services.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-indigo-400 gap-4 font-medium">
            <div className="relative w-16 h-16 flex items-center justify-center">
               <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
               <div className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"></div>
               <Box className="w-6 h-6 animate-pulse" />
            </div>
            <span className="animate-pulse tracking-widest text-sm uppercase">Loading Environment...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-8">
            {filteredServices.map(service => {
              const isRunning = service.status === 'running';
              const modeColor = getModeColor(service.mode);
              const configured = service.configuredMode || 'docker';

              return (
                <div key={service.id} className="group relative bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-1 overflow-hidden hover:shadow-2xl transition-all duration-500">
                  {/* Animated Border Gradient */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${isRunning ? (service.mode === 'docker' ? 'from-indigo-500/40 to-purple-500/40' : 'from-emerald-500/40 to-teal-500/40') : 'from-transparent to-transparent'} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

                  <div className="relative bg-[#090e17] h-full rounded-[22px] p-6 flex flex-col border border-white/5 group-hover:border-transparent transition-colors">
                    {/* Status indicator glow */}
                    <div className={`absolute top-0 right-0 w-48 h-48 blur-[60px] opacity-20 transition-all duration-700 pointer-events-none rounded-full translate-x-1/3 -translate-y-1/3 ${isRunning ? (service.mode === 'docker' ? 'bg-indigo-500' : 'bg-emerald-500') : 'bg-rose-500'}`} />
                    
                    <div className="flex flex-col mb-6 relative z-10">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h2 className="text-2xl font-extrabold text-white mb-2 tracking-tight group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-slate-300 transition-all">{service.name}</h2>
                          <div className="flex items-center gap-3 bg-black/30 self-start px-3 py-1.5 rounded-full border border-white/5">
                            <div className={`w-2 h-2 rounded-full ${isRunning ? (service.mode === 'docker' ? 'bg-indigo-400 shadow-[0_0_12px_rgba(129,140,248,0.8)]' : 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]') : 'bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.8)]'}`} />
                            <span className={`text-[10px] font-bold uppercase tracking-widest ${isRunning ? (service.mode === 'docker' ? 'text-indigo-400' : 'text-emerald-400') : 'text-rose-400'}`}>
                              {isRunning ? (service.mode === 'docker' ? 'Running in Docker' : service.external ? 'Running (external process)' : 'Running locally') : 'Stopped'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Mode toggle — which type to launch this service as */}
                      <div className="flex flex-col gap-2 mt-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Launch As</span>
                        <div className="flex items-center bg-black/40 p-1.5 rounded-xl border border-white/5 shadow-inner">
                          <button
                            disabled={dockerAvailable === false}
                            onClick={() => setConfiguredMode(service.id, 'docker')}
                            title={dockerAvailable === false ? 'Docker daemon not found on this machine' : undefined}
                            className={`flex-1 px-2 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 text-xs font-semibold ${configured === 'docker' ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'} ${dockerAvailable === false ? 'opacity-30 cursor-not-allowed' : ''}`}
                          >
                            <Box className="w-3.5 h-3.5" /> Docker
                          </button>
                          <button
                            disabled={!service.supportsLocal}
                            onClick={() => setConfiguredMode(service.id, 'local')}
                            title={service.supportsLocal ? undefined : 'No local run command configured for this service'}
                            className={`flex-1 px-2 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 text-xs font-semibold ${configured === 'local' ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'} ${!service.supportsLocal ? 'opacity-30 cursor-not-allowed' : ''}`}
                          >
                            <Cpu className="w-3.5 h-3.5" /> Local
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-auto relative z-10 pt-4 border-t border-white/5">
                      {isRunning ? (
                        <button onClick={() => handleAction(service.id, 'stop')} className="flex-1 flex items-center justify-center gap-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 hover:border-rose-500/40 px-4 py-3 rounded-2xl text-sm font-bold transition-all shadow-lg hover:shadow-rose-500/10">
                          <Square className="w-4 h-4 fill-current" /> Stop
                        </button>
                      ) : (
                        <button
                          disabled={configured === 'docker' && dockerAvailable === false}
                          onClick={() => handleAction(service.id, 'start', configured)}
                          className={`flex-1 flex items-center justify-center gap-2 text-white px-4 py-3 rounded-2xl text-sm font-bold transition-all shadow-lg hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:pointer-events-none ${
                            configured === 'docker' ? 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:shadow-indigo-500/25' :
                            'bg-gradient-to-r from-emerald-500 to-teal-600 hover:shadow-emerald-500/25'
                          }`}
                        >
                          <Play className="w-4 h-4 fill-current" /> Start {getModeLabel(configured)}
                        </button>
                      )}

                      {service.hasUrl && (
                        <a 
                          href={service.url} 
                          target="_blank" 
                          rel="noreferrer"
                          className={`flex items-center justify-center w-12 h-12 rounded-2xl border transition-all ${
                            isRunning 
                              ? `bg-slate-800 border-white/10 text-white hover:bg-${modeColor}-500 hover:border-${modeColor}-500 hover:shadow-lg shadow-${modeColor}-500/20 hover:scale-105` 
                              : 'bg-slate-900/50 border-white/5 text-slate-600 cursor-not-allowed pointer-events-none'
                          }`}
                          title="Open App"
                        >
                          <ExternalLink className="w-5 h-5" />
                        </a>
                      )}
                      
                      <button 
                        onClick={() => fetchLogs(service.id)}
                        className="flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-800 border border-white/10 text-slate-300 hover:bg-slate-700 hover:text-white transition-all hover:scale-105"
                        title="Live Logs"
                      >
                        <Terminal className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Logs panel overlay */}
                    {activeLog === service.id && (
                      <div className="absolute inset-0 z-20 bg-slate-950/95 backdrop-blur-3xl flex flex-col p-5 rounded-[22px] border border-white/10 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
                          <div className="flex items-center gap-3 text-slate-300 font-mono text-xs">
                            <div className="p-2 bg-indigo-500/10 rounded-lg">
                              <Terminal className="w-4 h-4 text-indigo-400" />
                            </div>
                            <span className="font-semibold tracking-wide">{service.id}.log</span>
                          </div>
                          <button onClick={() => setActiveLog(null)} className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
                            <Square className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex-1 bg-black/60 rounded-xl p-4 overflow-y-auto border border-white/5 font-mono text-[11px] text-slate-400 leading-relaxed whitespace-pre-wrap shadow-inner custom-scrollbar">
                          {logs[service.id] ? logs[service.id] : (
                            <div className="flex items-center justify-center h-full gap-2 text-indigo-400/50 animate-pulse">
                              <RefreshCw className="w-4 h-4 animate-spin" /> Fetching latest telemetry...
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.15);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.25);
        }
      `}</style>
    </main>
  );
}
