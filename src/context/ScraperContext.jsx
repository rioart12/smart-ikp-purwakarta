/**
 * ScraperContext — Global Scraper State
 * ======================================
 * Manages scraper status, logs, SSE streaming, and notifications
 * globally so state persists across page navigation.
 */
import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const ScraperContext = createContext(null);

const API_BASE = 'http://localhost:5000';

export function ScraperProvider({ children, onScrapingDone }) {
    const [status, setStatus] = useState('idle');
    const [platform, setPlatform] = useState(null);
    const [logs, setLogs] = useState([]);
    const [dataInfo, setDataInfo] = useState([]);
    const [apiOnline, setApiOnline] = useState(null);
    const [progress, setProgress] = useState(0);
    const [progressLabel, setProgressLabel] = useState('');
    const [elapsed, setElapsed] = useState(null);
    const [scheduler, setScheduler] = useState({ enabled: false, interval_hours: 6, next_run: null, last_run: null });
    const [toast, setToast] = useState(null); // { type: 'success'|'error'|'info', message: string }

    const eventSourceRef = useRef(null);
    const prevStatusRef = useRef('idle');
    const notificationPermissionRef = useRef(false);

    // Request notification permission on mount
    useEffect(() => {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(perm => {
                notificationPermissionRef.current = perm === 'granted';
            });
        } else if ('Notification' in window && Notification.permission === 'granted') {
            notificationPermissionRef.current = true;
        }
    }, []);

    // Show toast (auto-dismiss after 5s)
    const showToast = useCallback((type, message) => {
        setToast({ type, message, id: Date.now() });
        setTimeout(() => setToast(null), 5000);
    }, []);

    // Send browser notification
    const sendNotification = useCallback((title, body, icon = '🔔') => {
        if ('Notification' in window && Notification.permission === 'granted') {
            try {
                new Notification(title, {
                    body,
                    icon: '/smartikp-logo.png',
                    badge: '/smartikp-logo.png',
                    tag: 'scraper-notification',
                });
            } catch { /* ignore */ }
        }
    }, []);

    // Check API status + progress
    const checkStatus = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/api/scrape/status`);
            if (res.ok) {
                const data = await res.json();
                setStatus(data.status);
                setPlatform(data.platform);
                setProgress(data.progress || 0);
                setProgressLabel(data.progress_label || '');
                setElapsed(data.elapsed_seconds);
                setApiOnline(true);

                // Detect completion transition
                const prev = prevStatusRef.current;
                if (prev === 'running' && data.status === 'done') {
                    sendNotification(
                        '✅ Scraping Selesai!',
                        `Scraper ${data.platform?.toUpperCase() || ''} telah selesai. Data siap digunakan.`
                    );
                    showToast('success', `Scraping ${data.platform?.toUpperCase() || ''} selesai! Data sudah di-deploy.`);
                    // Trigger data refresh
                    if (onScrapingDone) onScrapingDone();
                    // Reload data info
                    loadDataInfo();
                } else if (prev === 'running' && data.status === 'error') {
                    sendNotification(
                        '❌ Scraping Error',
                        `Scraper ${data.platform?.toUpperCase() || ''} mengalami error.`
                    );
                    showToast('error', `Scraping ${data.platform?.toUpperCase() || ''} error: ${data.error || 'Unknown error'}`);
                }
                prevStatusRef.current = data.status;
            } else {
                setApiOnline(false);
            }
        } catch {
            setApiOnline(false);
        }
    }, [onScrapingDone, sendNotification, showToast]);

    // Load data info
    const loadDataInfo = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/api/data/info`);
            if (res.ok) setDataInfo(await res.json());
        } catch { /* ignore */ }
    }, []);

    // Load scheduler state
    const loadScheduler = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE}/api/scheduler`);
            if (res.ok) setScheduler(await res.json());
        } catch { /* ignore */ }
    }, []);

    // Smart polling — 2s when running, 10s when idle
    useEffect(() => {
        checkStatus();
        loadDataInfo();
        loadScheduler();
        const pollInterval = status === 'running' ? 2000 : 10000;
        const interval = setInterval(checkStatus, pollInterval);
        return () => clearInterval(interval);
    }, [checkStatus, loadDataInfo, loadScheduler, status]);

    // SSE log streaming — connect globally
    const connectLogs = useCallback(() => {
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }

        const es = new EventSource(`${API_BASE}/api/scrape/logs`);
        eventSourceRef.current = es;

        es.onmessage = (e) => {
            try {
                const data = JSON.parse(e.data);
                if (data.log) {
                    setLogs(prev => {
                        const next = [...prev, data.log];
                        return next.length > 500 ? next.slice(-400) : next;
                    });
                }
            } catch { /* ignore */ }
        };

        es.onerror = () => {
            es.close();
            eventSourceRef.current = null;
            // Auto-reconnect after 3s if still running
            setTimeout(() => {
                if (prevStatusRef.current === 'running') {
                    connectLogs();
                }
            }, 3000);
        };
    }, []);

    // Auto-connect SSE when status becomes running
    useEffect(() => {
        if (status === 'running' && !eventSourceRef.current) {
            connectLogs();
        }
        // Cleanup SSE when status is no longer running (give 5s grace)
        if (status !== 'running' && eventSourceRef.current) {
            const timeout = setTimeout(() => {
                if (eventSourceRef.current) {
                    eventSourceRef.current.close();
                    eventSourceRef.current = null;
                }
            }, 5000);
            return () => clearTimeout(timeout);
        }
    }, [status, connectLogs]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
                eventSourceRef.current = null;
            }
        };
    }, []);

    // Start scraping
    const startScrape = useCallback(async (key) => {
        setLogs([]);
        setProgress(0);
        setProgressLabel('');
        try {
            const res = await fetch(`${API_BASE}/api/scrape`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ platform: key }),
            });
            if (res.ok) {
                setStatus('running');
                setPlatform(key);
                prevStatusRef.current = 'running';
                connectLogs();
                showToast('info', `Scraper ${key.toUpperCase()} dimulai...`);
                return { ok: true };
            } else {
                const err = await res.json();
                return { ok: false, error: err.error || 'Gagal memulai scraper' };
            }
        } catch {
            return { ok: false, error: 'Tidak bisa terhubung ke API server. Pastikan api_server.py berjalan.' };
        }
    }, [connectLogs, showToast]);

    // Stop scraping
    const stopScrape = useCallback(async () => {
        try {
            await fetch(`${API_BASE}/api/scrape/stop`, { method: 'POST' });
            setStatus('idle');
            setProgress(0);
            prevStatusRef.current = 'idle';
            showToast('info', 'Scraper dihentikan.');
        } catch { /* ignore */ }
    }, [showToast]);

    // Toggle scheduler
    const toggleScheduler = useCallback(async (enabled) => {
        try {
            const res = await fetch(`${API_BASE}/api/scheduler`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enabled, interval_hours: scheduler.interval_hours }),
            });
            if (res.ok) {
                const data = await res.json();
                setScheduler(data);
                showToast('info', enabled ? `Auto-update aktif setiap ${data.interval_hours} jam` : 'Auto-update dinonaktifkan');
            }
        } catch { /* ignore */ }
    }, [scheduler.interval_hours, showToast]);

    const updateInterval = useCallback(async (hours) => {
        try {
            const res = await fetch(`${API_BASE}/api/scheduler`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ interval_hours: hours, enabled: scheduler.enabled }),
            });
            if (res.ok) setScheduler(await res.json());
        } catch { /* ignore */ }
    }, [scheduler.enabled]);

    const clearLogs = useCallback(() => setLogs([]), []);

    const value = {
        status,
        platform,
        logs,
        dataInfo,
        apiOnline,
        progress,
        progressLabel,
        elapsed,
        scheduler,
        toast,
        startScrape,
        stopScrape,
        toggleScheduler,
        updateInterval,
        loadDataInfo,
        clearLogs,
        setToast,
    };

    return (
        <ScraperContext.Provider value={value}>
            {children}
        </ScraperContext.Provider>
    );
}

export function useScraper() {
    const ctx = useContext(ScraperContext);
    if (!ctx) throw new Error('useScraper must be used within ScraperProvider');
    return ctx;
}
