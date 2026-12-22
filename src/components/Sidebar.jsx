import { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    HiOutlineChartPie,
    HiOutlineChatBubbleLeftRight,
    HiOutlineHashtag,
    HiOutlineDocumentText,
    HiOutlineChevronLeft,
    HiOutlineChevronRight,
    HiOutlineXMark,
    HiOutlineHomeModern,
    HiOutlineInformationCircle,
    HiOutlineCommandLine,
    HiOutlineBeaker,
} from 'react-icons/hi2';
import { RiDashboardLine } from 'react-icons/ri';
import Logo from './Logo';
import { useScraper } from '../context/ScraperContext';

const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: RiDashboardLine, desc: 'Overview & KPI', end: true },
    { path: '/dashboard/sentimen', label: 'Analisis Sentimen', icon: HiOutlineChatBubbleLeftRight, desc: 'Analisis opini publik' },
    { path: '/dashboard/topik', label: 'Topik Publik', icon: HiOutlineHashtag, desc: 'Trending topics' },
    { path: '/dashboard/laporan', label: 'Laporan IKP', icon: HiOutlineDocumentText, desc: 'Report & export' },
    { path: '/dashboard/evaluasi', label: 'Evaluasi & Metode', icon: HiOutlineBeaker, desc: 'Arsitektur & akurasi' },
    { path: '/dashboard/scraper', label: 'Scraper Control', icon: HiOutlineCommandLine, desc: 'Jalankan data scraper' },
];

// Scraper status dot for the sidebar nav item
function ScraperStatusDot() {
    try {
        const { status } = useScraper();
        if (status === 'idle') return null;

        const dotColor = status === 'running' ? 'bg-indigo-400'
            : status === 'done' ? 'bg-emerald-400'
                : status === 'error' ? 'bg-red-400' : 'bg-gray-400';

        return (
            <span className="absolute -top-0.5 -right-0.5">
                {status === 'running' && (
                    <span className={`absolute w-2.5 h-2.5 rounded-full ${dotColor} animate-ping opacity-75`} />
                )}
                <span className={`relative block w-2 h-2 rounded-full ${dotColor}`} />
            </span>
        );
    } catch {
        return null;
    }
}

export default function Sidebar({ isOpen, onClose }) {
    const [collapsed, setCollapsed] = useState(false);
    const location = useLocation();

    // Close mobile sidebar on route change
    useEffect(() => {
        if (onClose) onClose();
    }, [location.pathname]);

    return (
        <>
            {/* Mobile Overlay */}
            <div
                className={`sidebar-overlay ${isOpen ? 'active' : ''} md:hidden`}
                onClick={onClose}
            />

            <motion.aside
                initial={false}
                animate={{ width: collapsed ? 72 : 260 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className={`fixed top-0 left-0 h-screen z-50 flex flex-col
                    ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
                    transition-transform duration-300 md:transition-none`}
                style={{
                    background: 'linear-gradient(180deg, rgba(20,20,31,0.98) 0%, rgba(10,10,16,0.99) 100%)',
                    borderRight: '1px solid rgba(255,255,255,0.06)',
                }}
            >
                {/* Logo + Close button for mobile */}
                <div className="flex items-center justify-between px-5 py-6 border-b border-white/5">
                    <Link to="/">
                        <Logo size={collapsed ? 'sm' : 'md'} showText={!collapsed} />
                    </Link>
                    {/* Mobile close button */}
                    <button
                        onClick={onClose}
                        className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                    >
                        <HiOutlineXMark className="text-lg" />
                    </button>
                </div>

                {/* Purwakarta Badge */}
                <AnimatePresence>
                    {!collapsed && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="px-4 py-3 border-b border-white/5"
                        >
                            <div className="flex items-center gap-2.5 px-2 py-2 rounded-xl bg-gradient-to-r from-indigo-500/10 to-purple-500/5 border border-indigo-500/10">
                                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                                    <span className="text-sm">🏛️</span>
                                </div>
                                <div>
                                    <p className="text-[11px] font-semibold text-white leading-tight">Kab. Purwakarta</p>
                                    <p className="text-[9px] text-gray-500 leading-tight">Diskominfo</p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Navigation */}
                <nav className="flex-1 py-4 px-3 space-y-1">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.end}
                            className={({ isActive }) =>
                                `sidebar-nav-item flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative ${isActive
                                    ? 'bg-gradient-to-r from-indigo-500/15 to-purple-500/10 text-white'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && (
                                        <motion.div
                                            layoutId="activeTab"
                                            className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-gradient-to-b from-indigo-400 to-cyan-400 rounded-r-full"
                                        />
                                    )}
                                    <div className="relative flex-shrink-0">
                                        <item.icon className={`text-xl ${isActive ? 'text-indigo-400' : ''}`} />
                                        {item.path === '/dashboard/scraper' && <ScraperStatusDot />}
                                    </div>
                                    <AnimatePresence>
                                        {!collapsed && (
                                            <motion.div
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -10 }}
                                                className="flex flex-col flex-1"
                                            >
                                                <span className="text-sm font-medium whitespace-nowrap">
                                                    {item.label}
                                                </span>
                                                <span className="text-[9px] text-gray-600 whitespace-nowrap -mt-0.5">
                                                    {item.desc}
                                                </span>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                    {/* Tooltip on collapsed */}
                                    {collapsed && (
                                        <div className="sidebar-tooltip">
                                            {item.label}
                                        </div>
                                    )}
                                </>
                            )}
                        </NavLink>
                    ))}
                </nav>

                {/* Extra links */}
                <div className="px-3 pb-2 space-y-1">
                    <NavLink
                        to="/tentang"
                        className={({ isActive }) =>
                            `sidebar-nav-item flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 group relative text-xs ${isActive
                                ? 'bg-indigo-500/10 text-indigo-400'
                                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                            }`
                        }
                    >
                        <HiOutlineInformationCircle className="text-lg flex-shrink-0" />
                        <AnimatePresence>
                            {!collapsed && (
                                <motion.span
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >Tentang</motion.span>
                            )}
                        </AnimatePresence>
                    </NavLink>
                    <Link
                        to="/"
                        className="sidebar-nav-item flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 group relative text-xs text-gray-500 hover:text-gray-300 hover:bg-white/5"
                    >
                        <HiOutlineHomeModern className="text-lg flex-shrink-0" />
                        <AnimatePresence>
                            {!collapsed && (
                                <motion.span
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >Kembali ke Beranda</motion.span>
                            )}
                        </AnimatePresence>
                    </Link>
                </div>

                {/* Collapse Button - desktop only */}
                <div className="hidden md:block px-3 pb-4">
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-gray-500 hover:text-white hover:bg-white/5 transition-all duration-200 text-sm"
                    >
                        {collapsed ? <HiOutlineChevronRight /> : <HiOutlineChevronLeft />}
                        <AnimatePresence>
                            {!collapsed && (
                                <motion.span
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >
                                    Tutup Menu
                                </motion.span>
                            )}
                        </AnimatePresence>
                    </button>
                </div>

                {/* Footer */}
                <AnimatePresence>
                    {!collapsed && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="px-5 py-4 border-t border-white/5"
                        >
                            <p className="text-[10px] text-gray-600 text-center">
                                © 2026 SmartIKP v2.0
                            </p>
                            <p className="text-[10px] text-gray-700 text-center">
                                Diskominfo Purwakarta
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.aside>
        </>
    );
}
