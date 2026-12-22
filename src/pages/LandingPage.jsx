import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlineChartPie, HiOutlineChatBubbleLeftRight, HiOutlineHashtag, HiOutlineDocumentText, HiOutlineArrowRight, HiOutlineSparkles, HiOutlineBolt, HiOutlineGlobeAlt } from 'react-icons/hi2';
import Logo from '../components/Logo';
import Footer from '../components/Footer';

// Floating particles for landing page
function HeroParticles() {
    const particles = useMemo(() =>
        Array.from({ length: 30 }, (_, i) => ({
            id: i,
            left: `${Math.random() * 100}%`,
            animDuration: `${12 + Math.random() * 20}s`,
            delay: `${Math.random() * 10}s`,
            size: Math.random() > 0.6 ? 4 : 2,
            opacity: 0.1 + Math.random() * 0.3,
        })), []
    );

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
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
                        opacity: p.opacity,
                    }}
                />
            ))}
        </div>
    );
}

// Animated counter for stats
function Counter({ target, suffix = '' }) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        const duration = 2000;
        const start = Date.now();
        const animate = () => {
            const elapsed = Date.now() - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.round(eased * target));
            if (progress < 1) requestAnimationFrame(animate);
        };
        const timer = setTimeout(() => requestAnimationFrame(animate), 500);
        return () => clearTimeout(timer);
    }, [target]);

    return <span>{count.toLocaleString()}{suffix}</span>;
}

// Navbar
function Navbar() {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 50);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <motion.nav
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
                ? 'bg-dark-950/90 backdrop-blur-xl border-b border-white/5 shadow-2xl'
                : 'bg-transparent'
                }`}
        >
            <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                <Logo size="md" />
                <div className="hidden md:flex items-center gap-6">
                    <a href="#fitur" className="text-sm text-gray-400 hover:text-white transition-colors">Fitur</a>
                    <a href="#statistik" className="text-sm text-gray-400 hover:text-white transition-colors">Statistik</a>
                    <Link to="/tentang" className="text-sm text-gray-400 hover:text-white transition-colors">Tentang</Link>
                    <Link
                        to="/dashboard"
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-medium hover:shadow-lg hover:shadow-indigo-500/25 hover:scale-105 transition-all"
                    >
                        Masuk Dashboard
                    </Link>
                </div>
                <Link
                    to="/dashboard"
                    className="md:hidden px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-medium"
                >
                    Dashboard
                </Link>
            </div>
        </motion.nav>
    );
}

// Feature cards data
const features = [
    {
        icon: HiOutlineChartPie,
        title: 'Dashboard IKP',
        desc: 'Pantau Indeks Kualitas Komunikasi Publik secara real-time dengan gauge interaktif dan skor per komponen.',
        color: 'from-indigo-500 to-blue-600',
        glow: 'shadow-indigo-500/20',
    },
    {
        icon: HiOutlineChatBubbleLeftRight,
        title: 'Analisis Sentimen',
        desc: 'Analisis sentimen publik dari YouTube, Twitter/X, dan Instagram dengan lexicon berbasis AI.',
        color: 'from-emerald-500 to-teal-600',
        glow: 'shadow-emerald-500/20',
    },
    {
        icon: HiOutlineHashtag,
        title: 'Topik Publik',
        desc: 'Identifikasi topik trending dan word cloud dari percakapan masyarakat tentang Purwakarta.',
        color: 'from-amber-500 to-orange-600',
        glow: 'shadow-amber-500/20',
    },
    {
        icon: HiOutlineDocumentText,
        title: 'Laporan AI',
        desc: 'Laporan otomatis dengan rekomendasi berbasis data, radar chart komponen IKP, dan executive summary.',
        color: 'from-pink-500 to-rose-600',
        glow: 'shadow-pink-500/20',
    },
];

// Stats data
const stats = [
    { value: 1400, label: 'Data Dianalisis', suffix: '+', icon: '📊' },
    { value: 3, label: 'Platform Sosial', suffix: '', icon: '🌐' },
    { value: 4, label: 'Komponen IKP', suffix: '', icon: '📈' },
    { value: 100, label: 'Skor Maksimal', suffix: '', icon: '🎯' },
];

// Platform badges
const platforms = [
    { name: 'YouTube', icon: '▶️', color: 'from-red-500/20 to-red-600/10 border-red-500/20' },
    { name: 'Twitter/X', icon: '𝕏', color: 'from-sky-500/20 to-sky-600/10 border-sky-500/20' },
    { name: 'Instagram', icon: '📷', color: 'from-pink-500/20 to-purple-600/10 border-pink-500/20' },
];

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-dark-950 bg-mesh relative">
            <HeroParticles />
            <Navbar />

            {/* Hero Section */}
            <section className="relative min-h-screen flex items-center justify-center px-6 pt-20">
                {/* Background glow effects */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/8 rounded-full blur-3xl" />

                <div className="max-w-5xl mx-auto text-center relative z-10">
                    {/* Badge */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-6"
                    >
                        <HiOutlineSparkles className="text-sm" />
                        AI-Powered Public Communication Monitoring
                    </motion.div>

                    {/* Headline */}
                    <motion.h1
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.1 }}
                        className="text-4xl sm:text-5xl md:text-7xl font-black text-white leading-tight tracking-tight"
                    >
                        Monitoring{' '}
                        <span className="gradient-text">Kualitas</span>
                        <br />
                        Komunikasi Publik
                    </motion.h1>

                    {/* Subtitle */}
                    <motion.p
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.2 }}
                        className="mt-6 text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed"
                    >
                        Sistem cerdas untuk mengukur dan meningkatkan Indeks Kualitas Komunikasi Publik{' '}
                        <span className="text-white font-medium">Kabupaten Purwakarta</span> melalui analisis sentimen multi-platform.
                    </motion.p>

                    {/* CTA Buttons */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.3 }}
                        className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
                    >
                        <Link
                            to="/dashboard"
                            className="group flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold text-base hover:shadow-2xl hover:shadow-indigo-500/30 hover:scale-105 transition-all duration-300"
                        >
                            Masuk Dashboard
                            <HiOutlineArrowRight className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <Link
                            to="/tentang"
                            className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white/5 border border-white/10 text-gray-300 font-medium text-base hover:bg-white/10 hover:border-white/20 hover:text-white transition-all duration-300"
                        >
                            Pelajari Lebih Lanjut
                        </Link>
                    </motion.div>

                    {/* Platform badges */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.7, delay: 0.5 }}
                        className="mt-12 flex items-center justify-center gap-3 flex-wrap"
                    >
                        <span className="text-xs text-gray-600 mr-1">Sumber Data:</span>
                        {platforms.map(p => (
                            <span key={p.name} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r ${p.color} border text-xs text-gray-300 font-medium`}>
                                {p.icon} {p.name}
                            </span>
                        ))}
                    </motion.div>
                </div>

                {/* Scroll indicator */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, y: [0, 8, 0] }}
                    transition={{ opacity: { delay: 1 }, y: { repeat: Infinity, duration: 2 } }}
                    className="absolute bottom-8 left-1/2 -translate-x-1/2"
                >
                    <div className="w-6 h-10 rounded-full border-2 border-white/20 flex items-start justify-center p-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" />
                    </div>
                </motion.div>
            </section>

            {/* Features Section */}
            <section id="fitur" className="relative px-6 py-24">
                <div className="max-w-6xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-center mb-16"
                    >
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium mb-4">
                            <HiOutlineBolt className="text-sm" /> Fitur Utama
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-bold text-white mt-3">
                            Semua yang Anda butuhkan untuk
                            <br />
                            <span className="gradient-text">monitoring IKP</span>
                        </h2>
                        <p className="text-gray-500 mt-4 max-w-xl mx-auto">
                            SmartIKP menyediakan alat analisis komprehensif untuk memantau dan meningkatkan kualitas komunikasi publik.
                        </p>
                    </motion.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {features.map((feat, idx) => (
                            <motion.div
                                key={feat.title}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: idx * 0.1 }}
                                className="glass-card p-6 group hover:border-indigo-500/20"
                            >
                                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feat.color} flex items-center justify-center shadow-lg ${feat.glow} mb-4 group-hover:scale-110 transition-transform`}>
                                    <feat.icon className="text-white text-xl" />
                                </div>
                                <h3 className="text-base font-semibold text-white mb-2">{feat.title}</h3>
                                <p className="text-sm text-gray-500 leading-relaxed">{feat.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section id="statistik" className="relative px-6 py-24">
                <div className="max-w-5xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="glass-card p-10 md:p-14 relative overflow-hidden"
                    >
                        {/* Background decoration */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-indigo-500/10 to-transparent rounded-full blur-2xl" />
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-purple-500/10 to-transparent rounded-full blur-2xl" />

                        <div className="relative z-10">
                            <div className="text-center mb-10">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-medium mb-4">
                                    <HiOutlineGlobeAlt className="text-sm" /> Data Real
                                </span>
                                <h2 className="text-3xl sm:text-4xl font-bold text-white mt-3">
                                    Data yang <span className="gradient-text">berbicara</span>
                                </h2>
                                <p className="text-gray-500 mt-3">Diproses dan dianalisis secara otomatis dari multi-platform</p>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                {stats.map((stat, idx) => (
                                    <motion.div
                                        key={stat.label}
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        whileInView={{ opacity: 1, scale: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: idx * 0.1 }}
                                        className="text-center p-4"
                                    >
                                        <span className="text-2xl mb-2 block">{stat.icon}</span>
                                        <p className="text-3xl sm:text-4xl font-black text-white">
                                            <Counter target={stat.value} suffix={stat.suffix} />
                                        </p>
                                        <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="relative px-6 py-24">
                <div className="max-w-4xl mx-auto text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                    >
                        <h2 className="text-3xl sm:text-4xl font-bold text-white">
                            Siap memantau <span className="gradient-text">komunikasi publik?</span>
                        </h2>
                        <p className="text-gray-500 mt-4 max-w-lg mx-auto">
                            Akses dashboard SmartIKP sekarang dan dapatkan insight dari data sentimen publik tentang Purwakarta.
                        </p>
                        <Link
                            to="/dashboard"
                            className="group inline-flex items-center gap-2 mt-8 px-10 py-4 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-lg font-semibold hover:shadow-2xl hover:shadow-indigo-500/30 hover:scale-105 transition-all duration-300"
                        >
                            Buka Dashboard
                            <HiOutlineArrowRight className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </motion.div>
                </div>
            </section>

            {/* Footer */}
            <Footer />
        </div>
    );
}
