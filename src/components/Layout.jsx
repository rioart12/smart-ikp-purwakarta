import { useState, useEffect, useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import { HiOutlineBell, HiOutlineMagnifyingGlass, HiOutlineBars3, HiOutlineXMark } from 'react-icons/hi2';
import { RiDashboardLine } from 'react-icons/ri';
import { useScraper } from '../context/ScraperContext';

const routeNames = {
    '/dashboard': { label: 'Dashboard', icon: '📊' },
    '/dashboard/sentimen': { label: 'Analisis Sentimen', icon: '💬' },
    '/dashboard/topik': { label: 'Topik Publik', icon: '#️⃣' },
    '/dashboard/laporan': { label: 'Laporan IKP', icon: '📄' },
    '/dashboard/evaluasi': { label: 'Evaluasi & Metode', icon: '🔬' },
    '/dashboard/scraper': { label: 'Scraper Control', icon: '⚡' },
};

// Floating particles generator
function Particles() {
    const particles = useMemo(() =>
        Array.from({ length: 20 }, (_, i) => ({
            id: i,
            left: `${Math.random() * 100}%`,
            animDuration: `${15 + Math.random() * 25}s`,
            delay: `${Math.random() * 15}s`,
            size: Math.random() > 0.7 ? 3 : 2,
        })), []
    );

    return (
        <div className="particles-bg">
            {particles.map(p => (
                <div
                    key={p.id}
                    className="particle"
                    style={{
                        left: p.left,
                        width: p.size,
                        height: p.size,
                        animationDuration: p.animDuration,
                        animationDelay: p.delay,
                    }}
                />
            ))}
        </div>
    );
}

function LiveClock() {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const formatted = time.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    const timeStr = time.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });

    return (
        <div className="hidden sm:block text-right">
            <p className="text-xs text-gray-400 font-medium">{timeStr}</p>
            <p className="text-[10px] text-gray-600">{formatted}</p>
        </div>
    );
}

// Toast notification component
function ToastNotification() {
    const { toast, setToast } = useScraper();

    if (!toast) return null;

    const styles = {
        success: 'border-emerald-500/50 bg-emerald-500/10',
        error: 'border-red-500/50 bg-red-500/10',
        info: 'border-indigo-500/50 bg-indigo-500/10',
    };
    const textStyles = {
        success: 'text-emerald-400',
        error: 'text-red-400',
        info: 'text-indigo-400',
    };
    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️',
    };

    return (
        <AnimatePresence>
            <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 50, x: 20 }}
                animate={{ opacity: 1, y: 0, x: 0 }}
                exit={{ opacity: 0, y: 20, x: 50 }}
                className={`fixed bottom-6 right-6 z-[100] max-w-sm px-4 py-3 rounded-xl border ${styles[toast.type] || styles.info} backdrop-blur-xl shadow-2xl`}
                style={{ background: 'rgba(15,15,25,0.95)' }}
            >
                <div className="flex items-start gap-3">
                    <span className="text-lg mt-0.5">{icons[toast.type]}</span>
                    <div className="flex-1">
                        <p className={`text-sm font-medium ${textStyles[toast.type] || textStyles.info}`}>
                            {toast.message}
                        </p>
                    </div>
                    <button onClick={() => setToast(null)} className="text-gray-500 hover:text-white transition-colors mt-0.5">
                        <HiOutlineXMark className="text-sm" />
                    </button>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}

// Mini scraper status indicator in header
function ScraperIndicator() {
    const { status, platform, progress } = useScraper();
    const navigate = useNavigate();
    const location = useLocation();

    // Don't show if already on scraper page
    if (status !== 'running' || location.pathname === '/dashboard/scraper') return null;

    return (
        <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={() => navigate('/dashboard/scraper')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 transition-all cursor-pointer group"
            title="Klik untuk melihat progress scraping"
        >
            <span className="relative flex items-center justify-center w-5 h-5">
                <span className="absolute w-full h-full rounded-full bg-indigo-500/30 animate-ping" />
                <span className="relative w-2.5 h-2.5 rounded-full bg-indigo-400" />
            </span>
            <div className="hidden sm:block">
                <p className="text-[10px] text-indigo-400 font-medium leading-tight">
                    Scraping {platform?.toUpperCase()}
                </p>
                <div className="w-16 h-1 bg-dark-800 rounded-full overflow-hidden mt-0.5">
                    <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>
        </motion.button>
    );
}

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const location = useLocation();
    const currentRoute = routeNames[location.pathname] || routeNames['/dashboard'];

    return (
        <div className="min-h-screen bg-dark-950 bg-mesh">
            <Particles />
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            {/* Main Content */}
            <main
                className="transition-all duration-300 md:ml-[260px] relative z-10"
            >
                {/* Top Header */}
                <header className="sticky top-0 z-40 px-4 md:px-6 py-3 md:py-4 flex items-center justify-between"
                    style={{
                        background: 'rgba(10,10,16,0.85)',
                        backdropFilter: 'blur(16px)',
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                    }}
                >
                    <div className="flex items-center gap-3">
                        {/* Mobile hamburger */}
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="md:hidden p-2 rounded-xl bg-white/5 border border-white/8 text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                        >
                            <HiOutlineBars3 className="text-lg" />
                        </button>

                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base md:text-lg font-semibold text-white">Smart IKP Monitoring</h2>
                            </div>
                            {/* Breadcrumb */}
                            <div className="flex items-center gap-1.5 text-[10px] md:text-xs text-gray-500">
                                <span>Kab. Purwakarta</span>
                                <span className="text-gray-700">•</span>
                                <span className="text-indigo-400 font-medium">{currentRoute.icon} {currentRoute.label}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 md:gap-3">
                        {/* Live Clock */}
                        <LiveClock />

                        {/* Scraper Status Indicator */}
                        <ScraperIndicator />

                        {/* Search */}
                        <div className="relative hidden md:block">
                            <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm" />
                            <input
                                type="text"
                                placeholder="Cari..."
                                className="pl-9 pr-4 py-2 text-sm rounded-xl bg-white/5 border border-white/8 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/8 transition-all w-48"
                            />
                        </div>

                        {/* Notifications */}
                        <button className="relative p-2 rounded-xl bg-white/5 border border-white/8 text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                            <HiOutlineBell className="text-lg" />
                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center animate-pulse">3</span>
                        </button>

                        {/* User Avatar */}
                        <div className="flex items-center gap-2 pl-2 md:pl-3 border-l border-white/10">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center ring-2 ring-indigo-500/20">
                                <span className="text-xs font-bold text-white">AD</span>
                            </div>
                            <div className="hidden md:block">
                                <p className="text-xs font-medium text-white">Admin</p>
                                <p className="text-[10px] text-gray-500">Diskominfo</p>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <div className="p-4 md:p-6">
                    <Outlet />
                </div>
            </main>

            {/* Global Toast Notification */}
            <ToastNotification />
        </div>
    );
}
