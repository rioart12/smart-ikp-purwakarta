import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlinePlay, HiOutlineStop, HiOutlineTrash, HiOutlineArrowPath, HiOutlineCloudArrowUp, HiOutlineCommandLine, HiOutlineClock, HiOutlineCog6Tooth } from 'react-icons/hi2';
import { useScraper } from '../context/ScraperContext';

const ACTIONS = [
    { key: 'twitter', label: 'Scrape Twitter/X', icon: '𝕏', desc: 'Ambil tweets & replies terbaru', color: 'from-sky-500 to-blue-600' },
    { key: 'instagram', label: 'Scrape Instagram', icon: '📷', desc: 'Ambil posts & komentar terbaru', color: 'from-pink-500 to-purple-600' },
    { key: 'all', label: 'Scrape Semua', icon: '🌐', desc: 'Twitter + Instagram + Clean + Deploy', color: 'from-indigo-500 to-purple-600' },
    { key: 'clean', label: 'Reprocess Data', icon: '🧹', desc: 'Cleaning + sentiment + deploy only', color: 'from-amber-500 to-orange-600' },
];

function StatusBadge({ status }) {
    const styles = {
        idle: 'bg-gray-500/20 text-gray-400',
        running: 'bg-indigo-500/20 text-indigo-400 animate-pulse',
        done: 'bg-emerald-500/20 text-emerald-400',
        error: 'bg-red-500/20 text-red-400',
    };
    const labels = {
        idle: '⏸ Idle',
        running: '🔄 Running',
        done: '✅ Selesai',
        error: '❌ Error',
    };

    return (
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[status] || styles.idle}`}>
            {labels[status] || 'Unknown'}
        </span>
    );
}

function formatElapsed(seconds) {
    if (!seconds || seconds < 0) return '00:00';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ScraperPage() {
    const {
        status, platform, logs, dataInfo, apiOnline,
        progress, progressLabel, elapsed, scheduler,
        startScrape, stopScrape, toggleScheduler, updateInterval,
        loadDataInfo, clearLogs,
    } = useScraper();

    const [showSettings, setShowSettings] = useState(false);
    const logsEndRef = useRef(null);

    // Auto-scroll logs
    useEffect(() => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    // Handle start scrape with error feedback
    const handleStartScrape = async (key) => {
        const result = await startScrape(key);
        if (!result.ok) {
            alert(result.error);
        }
    };

    const fmt = (bytes) => {
        if (!bytes) return '—';
        if (bytes > 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
        return (bytes / 1024).toFixed(0) + ' KB';
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl md:text-2xl font-bold text-white">Scraper Control</h1>
                        <p className="text-sm text-gray-500 mt-1">Jalankan scraper dan proses data langsung dari dashboard</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <StatusBadge status={status} />
                        {apiOnline === false && (
                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
                                ⚠️ API Offline
                            </span>
                        )}
                        {apiOnline === true && (
                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-400">
                                🟢 API Online
                            </span>
                        )}
                    </div>
                </div>
            </motion.div>

            {/* API Offline Warning */}
            {apiOnline === false && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="glass-card p-4 border-l-4 border-red-500/50">
                    <div className="flex items-start gap-3">
                        <span className="text-lg">⚠️</span>
                        <div>
                            <p className="text-sm font-medium text-red-400">API Server Tidak Aktif</p>
                            <p className="text-xs text-gray-400 mt-1">
                                Jalankan perintah berikut di terminal:
                            </p>
                            <code className="block mt-2 px-3 py-2 rounded-lg bg-dark-950 text-xs text-indigo-400 font-mono border border-white/5">
                                python scraper/api_server.py
                            </code>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* Progress Bar — shown when running */}
            <AnimatePresence>
                {status === 'running' && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="glass-card p-5 border-l-4 border-indigo-500/50"
                    >
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                                    <span className="animate-spin text-lg">⚙️</span>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Scraping: <span className="text-indigo-400">{platform?.toUpperCase()}</span>
                                    </p>
                                    <p className="text-xs text-gray-400">{progressLabel || 'Memproses...'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="text-right">
                                    <p className="text-lg font-bold text-white font-mono">{progress}%</p>
                                    <p className="text-[10px] text-gray-500 flex items-center gap-1">
                                        <HiOutlineClock className="text-xs" /> {formatElapsed(elapsed)}
                                    </p>
                                </div>
                                <button onClick={stopScrape}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-medium hover:bg-red-500/30 transition-all">
                                    <HiOutlineStop /> Stop
                                </button>
                            </div>
                        </div>
                        {/* Progress bar */}
                        <div className="w-full h-2.5 bg-dark-800 rounded-full overflow-hidden">
                            <motion.div
                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                transition={{ duration: 0.5, ease: 'easeOut' }}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {ACTIONS.map((action, idx) => (
                    <motion.button
                        key={action.key}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        disabled={status === 'running' || apiOnline === false}
                        onClick={() => handleStartScrape(action.key)}
                        className={`glass-card p-5 text-left transition-all group
                            ${status === 'running' || apiOnline === false
                                ? 'opacity-50 cursor-not-allowed'
                                : 'hover:border-indigo-500/30 hover:scale-[1.02] cursor-pointer'}`}
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center shadow-lg`}>
                                <span className="text-white text-lg">{action.icon}</span>
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-white">{action.label}</p>
                                <p className="text-[10px] text-gray-500">{action.desc}</p>
                            </div>
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-xs text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
                            <HiOutlinePlay className="text-sm" /> Klik untuk mulai
                        </div>
                    </motion.button>
                ))}
            </div>

            {/* Auto-Update Scheduler + Data Files — side by side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Auto-Update Scheduler */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
                    className="glass-card p-5">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <HiOutlineClock className="text-amber-400" /> Auto-Update Terjadwal
                        </h3>
                        <button onClick={() => setShowSettings(!showSettings)}
                            className="text-xs text-gray-500 hover:text-white transition-colors">
                            <HiOutlineCog6Tooth className="text-base" />
                        </button>
                    </div>

                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <p className="text-xs text-gray-400">
                                {scheduler.enabled
                                    ? `Aktif — setiap ${scheduler.interval_hours} jam`
                                    : 'Nonaktif — aktifkan untuk otomatis scraping'}
                            </p>
                            {scheduler.next_run && (
                                <p className="text-[10px] text-gray-500 mt-1">
                                    Next: {new Date(scheduler.next_run).toLocaleString('id-ID')}
                                </p>
                            )}
                            {scheduler.last_run && (
                                <p className="text-[10px] text-gray-500">
                                    Last: {new Date(scheduler.last_run).toLocaleString('id-ID')}
                                </p>
                            )}
                        </div>
                        {/* Toggle Switch */}
                        <button
                            onClick={() => toggleScheduler(!scheduler.enabled)}
                            disabled={apiOnline === false}
                            className={`relative w-12 h-6 rounded-full transition-colors ${
                                scheduler.enabled ? 'bg-indigo-500' : 'bg-gray-700'
                            } ${apiOnline === false ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                                scheduler.enabled ? 'translate-x-6' : 'translate-x-0'
                            }`} />
                        </button>
                    </div>

                    {/* Settings Panel */}
                    <AnimatePresence>
                        {showSettings && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="border-t border-white/5 pt-3"
                            >
                                <label className="text-xs text-gray-400 block mb-2">Interval Update (jam)</label>
                                <div className="flex items-center gap-2">
                                    {[3, 6, 12, 24].map(h => (
                                        <button
                                            key={h}
                                            onClick={() => updateInterval(h)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                                scheduler.interval_hours === h
                                                    ? 'bg-indigo-500/30 text-indigo-400 border border-indigo-500/40'
                                                    : 'bg-dark-700 text-gray-400 border border-white/5 hover:border-white/10'
                                            }`}
                                        >
                                            {h}h
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>

                {/* Data Files Info */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
                    className="glass-card p-5">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <HiOutlineCloudArrowUp className="text-indigo-400" /> Status File Data
                        </h3>
                        <button onClick={loadDataInfo}
                            className="text-xs text-gray-500 hover:text-white transition-colors flex items-center gap-1">
                            <HiOutlineArrowPath className="text-sm" /> Refresh
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/10">
                                    <th className="text-left text-xs text-gray-400 font-medium py-2 px-2">Platform</th>
                                    <th className="text-left text-xs text-gray-400 font-medium py-2 px-2">File</th>
                                    <th className="text-center text-xs text-gray-400 font-medium py-2 px-2">Size</th>
                                    <th className="text-center text-xs text-gray-400 font-medium py-2 px-2">Updated</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dataInfo.map((d, i) => (
                                    <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02]">
                                        <td className="py-2 px-2 text-white text-xs font-medium">{d.name}</td>
                                        <td className="py-2 px-2 text-gray-400 text-xs font-mono">{d.public}</td>
                                        <td className="py-2 px-2 text-center text-gray-300 text-xs">{fmt(d.source_size)}</td>
                                        <td className="py-2 px-2 text-center text-gray-400 text-xs">{d.source_modified || '—'}</td>
                                    </tr>
                                ))}
                                {dataInfo.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="py-4 text-center text-xs text-gray-600">
                                            {apiOnline === false ? 'API server tidak aktif' : 'Memuat...'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            </div>

            {/* Terminal / Log Output */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                className="glass-card p-5">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                        <HiOutlineCommandLine className="text-emerald-400" /> Terminal Output
                    </h3>
                    <div className="flex items-center gap-3">
                        {status === 'running' && (
                            <span className="flex items-center gap-1.5 text-[10px] text-indigo-400">
                                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" /> Live
                            </span>
                        )}
                        <span className="text-[10px] text-gray-600">{logs.length} lines</span>
                        <button onClick={clearLogs}
                            className="text-xs text-gray-500 hover:text-white transition-colors flex items-center gap-1">
                            <HiOutlineTrash className="text-sm" /> Clear
                        </button>
                    </div>
                </div>
                <div className="bg-[#0a0a12] rounded-xl border border-white/5 p-4 h-96 overflow-y-auto custom-scrollbar font-mono text-xs leading-relaxed">
                    {logs.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-600">
                            <HiOutlineCommandLine className="text-3xl mb-2 opacity-30" />
                            <p className="italic text-xs">Belum ada output. Klik tombol scraper untuk mulai...</p>
                        </div>
                    ) : (
                        logs.map((line, i) => (
                            <div key={i} className={`py-0.5 ${line.includes('❌') || line.includes('Error') ? 'text-red-400' :
                                line.includes('✅') || line.includes('selesai') || line.includes('SUKSES') ? 'text-emerald-400' :
                                    line.includes('🔄') || line.includes('▶️') || line.includes('🚀') ? 'text-indigo-400' :
                                        line.includes('⚠️') || line.includes('⏳') ? 'text-amber-400' :
                                            line.includes('📊') || line.includes('📋') || line.includes('====') ? 'text-cyan-400' :
                                                'text-gray-400'
                                }`}>
                                {line}
                            </div>
                        ))
                    )}
                    <div ref={logsEndRef} />
                </div>
            </motion.div>
        </div>
    );
}
