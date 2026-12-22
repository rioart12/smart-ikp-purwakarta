import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, PointElement, LineElement,
    ArcElement, BarElement, Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import { HiOutlineEye, HiOutlineHeart, HiOutlineChatBubbleOvalLeft, HiOutlineBolt, HiOutlineGlobeAlt, HiOutlineCamera, HiOutlineArrowRight, HiOutlineXMark } from 'react-icons/hi2';
import StatCard from '../components/StatCard';
import ChartCard from '../components/ChartCard';
import IKPGauge from '../components/IKPGauge';
import SentimentBadge from '../components/SentimentBadge';
import PlatformTabs from '../components/PlatformTabs';
import { useData } from '../context/DataContext';
import { getScoreColor } from '../utils/analytics';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, BarElement, Title, Tooltip, Legend, Filler);

// Doughnut center text plugin
const doughnutCenterPlugin = {
    id: 'doughnutCenter',
    afterDraw(chart) {
        const { ctx, data } = chart;
        const dataset = data.datasets[0];
        if (!dataset) return;
        const total = dataset.data.reduce((a, b) => a + b, 0);
        if (total === 0) return;

        // Find the dominant
        const labels = data.labels || ['Positif', 'Negatif', 'Netral'];
        const maxVal = Math.max(...dataset.data);
        const maxIdx = dataset.data.indexOf(maxVal);
        const pct = Math.round((maxVal / total) * 100);
        const label = labels[maxIdx];

        const { width, height } = chart;
        const centerX = width / 2;
        const centerY = height / 2;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.font = 'bold 24px Inter';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${pct}%`, centerX, centerY - 6);

        ctx.font = '500 10px Inter';
        ctx.fillStyle = '#9ca3af';
        ctx.fillText(label, centerX, centerY + 14);

        ctx.restore();
    }
};

export default function Dashboard() {
    const { data, ytData, twData, igData, loading, error } = useData();
    const [platform, setPlatform] = useState('all');

    const activeData = useMemo(() => {
        if (platform === 'youtube') return ytData;
        if (platform === 'twitter') return twData;
        if (platform === 'instagram') return igData;
        return data;
    }, [platform, data, ytData, twData, igData]);

    const platformCounts = useMemo(() => ({
        all: data?.totalData?.totalComments || 0,
        youtube: ytData?.totalData?.totalComments || 0,
        twitter: twData?.totalData?.totalItems || 0,
        instagram: igData?.totalData?.totalItems || 0,
    }), [data, ytData, twData, igData]);

    const ikpScore = useMemo(() => {
        if (!activeData?.ikpComponents) return 0;
        const comps = Object.values(activeData.ikpComponents);
        return Math.round(comps.reduce((s, c) => s + c.score, 0) / comps.length);
    }, [activeData]);

    const negPosts = useMemo(() => {
        if (!activeData?.posts) return [];
        return activeData.posts.filter(p => p.sentiment === 'negatif').sort((a, b) => a.sentimentScore - b.sentimentScore).slice(0, 3);
    }, [activeData]);

    // Issue Detection: alerts when negative sentiment exceeds thresholds
    const [dismissedAlerts, setDismissedAlerts] = useState([]);
    const issueAlerts = useMemo(() => {
        if (!activeData?.sentimentDist) return [];
        const dist = activeData.sentimentDist;
        const total = dist.positif + dist.negatif + dist.netral;
        if (total === 0) return [];

        const negPct = Math.round((dist.negatif / total) * 100);
        const alerts = [];

        if (negPct >= 40) {
            alerts.push({ id: 'neg-critical', level: 'critical', icon: '🚨',
                title: 'PERINGATAN KRITIS: Sentimen Negatif Sangat Tinggi',
                desc: `${negPct}% konten bersifat negatif (${dist.negatif} dari ${total} data). Diperlukan tindakan segera untuk menangani isu publik.`,
                color: 'border-red-500/50 bg-red-500/10', badge: 'bg-red-500/30 text-red-300' });
        } else if (negPct >= 25) {
            alerts.push({ id: 'neg-warning', level: 'warning', icon: '⚠️',
                title: 'Peringatan: Sentimen Negatif Di Atas Batas Normal',
                desc: `${negPct}% konten negatif (${dist.negatif} data). Rekomendasi: tingkatkan respons publik dan monitoring isu.`,
                color: 'border-amber-500/50 bg-amber-500/10', badge: 'bg-amber-500/30 text-amber-300' });
        }

        if (ikpScore < 40) {
            alerts.push({ id: 'ikp-low', level: 'critical', icon: '📉',
                title: 'Skor IKP Sangat Rendah',
                desc: `Skor IKP ${ikpScore}/100 berada di bawah standar minimal. Diperlukan strategi komunikasi publik yang lebih efektif.`,
                color: 'border-red-500/50 bg-red-500/10', badge: 'bg-red-500/30 text-red-300' });
        } else if (ikpScore < 60) {
            alerts.push({ id: 'ikp-warn', level: 'warning', icon: '📊',
                title: 'Skor IKP Perlu Perhatian',
                desc: `Skor IKP ${ikpScore}/100. Beberapa komponen masih di bawah target 70. Fokus perbaikan pada komponen terlemah.`,
                color: 'border-amber-500/50 bg-amber-500/10', badge: 'bg-amber-500/30 text-amber-300' });
        }

        return alerts.filter(a => !dismissedAlerts.includes(a.id));
    }, [activeData, ikpScore, dismissedAlerts]);

    // Date range from posts
    const dateRange = useMemo(() => {
        if (!activeData?.posts?.length) return null;
        const dates = activeData.posts.map(p => p.date).filter(Boolean).sort();
        if (dates.length < 2) return null;
        return { from: dates[0], to: dates[dates.length - 1] };
    }, [activeData]);

    if (loading) return <LoadingScreen />;
    if (error || !data) return <ErrorScreen error={error} />;

    const d = activeData || data;
    const { posts, sentimentDist, weeklyTrend, totalData, ikpComponents, recommendations } = d;
    const topRecs = (recommendations || []).slice(0, 3);

    const sentimentChartData = {
        labels: ['Positif', 'Negatif', 'Netral'],
        datasets: [{
            data: [sentimentDist?.positif || 0, sentimentDist?.negatif || 0, sentimentDist?.netral || 0],
            backgroundColor: ['rgba(16, 185, 129, 0.8)', 'rgba(239, 68, 68, 0.8)', 'rgba(107, 114, 128, 0.6)'],
            borderColor: ['rgba(16, 185, 129, 1)', 'rgba(239, 68, 68, 1)', 'rgba(107, 114, 128, 1)'],
            borderWidth: 2, hoverOffset: 8,
        }],
    };
    const sentimentChartOptions = {
        responsive: true, maintainAspectRatio: false, cutout: '70%',
        plugins: {
            legend: { position: 'bottom', labels: { color: '#9ca3af', padding: 16, usePointStyle: true, pointStyleWidth: 8, font: { size: 11 } } },
        }
    };

    const trendChartData = {
        labels: (weeklyTrend || []).map(t => t.week),
        datasets: [
            { label: 'Positif', data: (weeklyTrend || []).map(t => t.positif), borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, tension: 0.4, pointRadius: 3, pointHoverRadius: 6 },
            { label: 'Negatif', data: (weeklyTrend || []).map(t => t.negatif), borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)', fill: true, tension: 0.4, pointRadius: 3, pointHoverRadius: 6 },
            { label: 'Netral', data: (weeklyTrend || []).map(t => t.netral), borderColor: '#6b7280', backgroundColor: 'rgba(107,114,128,0.05)', fill: true, tension: 0.4, pointRadius: 3, pointHoverRadius: 6 },
        ],
    };
    const trendChartOptions = {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { position: 'top', align: 'end', labels: { color: '#9ca3af', usePointStyle: true, pointStyleWidth: 8, padding: 16, font: { size: 11 } } } },
        scales: { x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } } }, y: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } } } },
    };

    const priorityColors = { high: 'border-red-500/30 bg-red-500/5', medium: 'border-amber-500/30 bg-amber-500/5', low: 'border-blue-500/30 bg-blue-500/5' };
    const priorityBadge = { high: 'bg-red-500/20 text-red-400', medium: 'bg-amber-500/20 text-amber-400', low: 'bg-blue-500/20 text-blue-400' };

    const fmt = (n) => { if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'; if (n >= 1000) return (n / 1000).toFixed(1) + 'K'; return (n || 0).toString(); };

    const platformLabel = platform === 'all' ? 'Semua Platform' : platform === 'youtube' ? 'YouTube' : platform === 'twitter' ? 'Twitter/X' : 'Instagram';

    return (
        <div className="space-y-6">
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-xl md:text-2xl font-bold text-white">Dashboard Monitoring IKP</h1>
                        {dateRange && (
                            <p className="text-[11px] text-gray-600 mt-0.5">
                                📅 Periode data: {dateRange.from} — {dateRange.to}
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-3">
                    <PlatformTabs active={platform} onChange={setPlatform} counts={platformCounts} />
                </div>
            </motion.div>

            {/* Data Source Badge */}
            <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full ${platform === 'all' ? 'bg-indigo-500/10 text-indigo-400' :
                    platform === 'youtube' ? 'bg-red-500/10 text-red-400' :
                        platform === 'twitter' ? 'bg-sky-500/10 text-sky-400' :
                            'bg-pink-500/10 text-pink-400'
                    }`}>
                    📊 {platformLabel}
                </span>
                <span>{totalData?.totalComments || totalData?.totalItems || 0} data dianalisis</span>
                {platform === 'all' && totalData?.sources && <span className="text-indigo-400">({totalData.sources.join(' + ')})</span>}
            </div>

            {/* Issue Detection Alerts */}
            <AnimatePresence>
                {issueAlerts.map(alert => (
                    <motion.div key={alert.id} initial={{ opacity: 0, y: -10, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }} exit={{ opacity: 0, y: -10, height: 0 }}
                        className={`rounded-xl border p-4 ${alert.color}`}>
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <span className="text-lg">{alert.icon}</span>
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <h4 className="text-sm font-semibold text-white">{alert.title}</h4>
                                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${alert.badge}`}>
                                            {alert.level === 'critical' ? 'KRITIS' : 'PERINGATAN'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-300">{alert.desc}</p>
                                </div>
                            </div>
                            <button onClick={() => setDismissedAlerts(prev => [...prev, alert.id])}
                                className="text-gray-500 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
                                <HiOutlineXMark className="text-sm" />
                            </button>
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>

            {/* IKP Gauge + Components */}
            {ikpComponents && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }} className="lg:col-span-3 glass-card p-6 flex flex-col items-center justify-center animated-gradient-border">
                        <IKPGauge score={ikpScore} />
                    </motion.div>
                    <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                        {Object.entries(ikpComponents).map(([key, comp], idx) => (
                            <motion.div key={key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * idx + 0.2 }} className="glass-card p-4">
                                <p className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">{comp.label}</p>
                                <div className="flex items-end gap-2 mt-2">
                                    <span className="text-2xl font-bold" style={{ color: getScoreColor(comp.score) }}>{comp.score}</span>
                                    <span className="text-xs text-gray-500 mb-1">/ 100</span>
                                </div>
                                <div className="w-full bg-white/5 rounded-full h-1.5 mt-3 relative">
                                    <motion.div initial={{ width: 0 }} animate={{ width: `${comp.score}%` }} transition={{ duration: 1, delay: 0.2 * idx + 0.3 }} className="h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${getScoreColor(comp.score)}, ${getScoreColor(comp.score)}88)` }} />
                                    {/* Target marker at 70% */}
                                    <div className="absolute top-0 h-full w-px bg-white/20" style={{ left: '70%' }} title="Target: 70">
                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-[8px] text-gray-600">70</div>
                                    </div>
                                </div>
                                <p className="text-[10px] text-gray-600 mt-2">{comp.description}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            {/* Per-Platform Stats */}
            {platform === 'all' ? (
                <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                    <StatCard title="Total Views" value={fmt(totalData?.totalViews)} icon={HiOutlineEye} color="cyan" glowClass="stat-glow-cyan" delay={0.1} />
                    <StatCard title="Total Likes" value={fmt(totalData?.totalLikes)} icon={HiOutlineHeart} color="red" glowClass="stat-glow-red" delay={0.2} />
                    <StatCard title="Data Dianalisis" value={fmt(totalData?.totalComments)} icon={HiOutlineChatBubbleOvalLeft} color="blue" glowClass="stat-glow-blue" delay={0.3} />
                    <StatCard title="Video YouTube" value={(totalData?.totalVideos || 0).toString()} icon={HiOutlineBolt} color="purple" glowClass="stat-glow-purple" delay={0.4} />
                    <StatCard title="Twitter/X" value={fmt((totalData?.totalTweets || 0) + (totalData?.totalReplies || 0))} icon={HiOutlineGlobeAlt} color="cyan" glowClass="stat-glow-cyan" delay={0.5} />
                    <StatCard title="Instagram" value={fmt((totalData?.totalIGPosts || 0) + (totalData?.totalIGComments || 0))} icon={HiOutlineCamera} color="purple" glowClass="stat-glow-purple" delay={0.6} />
                </div>
            ) : platform === 'youtube' ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="Video" value={(totalData?.totalVideos || 0).toString()} icon={HiOutlineBolt} color="red" glowClass="stat-glow-red" delay={0.1} />
                    <StatCard title="Komentar" value={fmt(totalData?.totalComments)} icon={HiOutlineChatBubbleOvalLeft} color="blue" glowClass="stat-glow-blue" delay={0.2} />
                    <StatCard title="Views" value={fmt(totalData?.totalViews)} icon={HiOutlineEye} color="cyan" glowClass="stat-glow-cyan" delay={0.3} />
                    <StatCard title="Likes" value={fmt(totalData?.totalLikes)} icon={HiOutlineHeart} color="purple" glowClass="stat-glow-purple" delay={0.4} />
                </div>
            ) : platform === 'twitter' ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="Tweets" value={(totalData?.totalTweets || 0).toString()} icon={HiOutlineGlobeAlt} color="sky" glowClass="stat-glow-cyan" delay={0.1} />
                    <StatCard title="Replies" value={(totalData?.totalReplies || 0).toString()} icon={HiOutlineChatBubbleOvalLeft} color="blue" glowClass="stat-glow-blue" delay={0.2} />
                    <StatCard title="Views" value={fmt(totalData?.totalViews)} icon={HiOutlineEye} color="cyan" glowClass="stat-glow-cyan" delay={0.3} />
                    <StatCard title="Likes" value={fmt(totalData?.totalLikes)} icon={HiOutlineHeart} color="purple" glowClass="stat-glow-purple" delay={0.4} />
                </div>
            ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="Posts" value={(totalData?.totalPosts || 0).toString()} icon={HiOutlineCamera} color="pink" glowClass="stat-glow-purple" delay={0.1} />
                    <StatCard title="Komentar" value={(totalData?.totalComments || 0).toString()} icon={HiOutlineChatBubbleOvalLeft} color="blue" glowClass="stat-glow-blue" delay={0.2} />
                    <StatCard title="Total Data" value={fmt(totalData?.totalItems || 0)} icon={HiOutlineBolt} color="purple" glowClass="stat-glow-purple" delay={0.3} />
                    <StatCard title="Likes" value={fmt(totalData?.totalLikes)} icon={HiOutlineHeart} color="red" glowClass="stat-glow-red" delay={0.4} />
                </div>
            )}

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4">
                    <ChartCard title="Distribusi Sentimen" subtitle={`${platformLabel} — ${(totalData?.totalComments || totalData?.totalItems || 0)} data`} delay={0.2}>
                        <div className="h-64"><Doughnut data={sentimentChartData} options={sentimentChartOptions} plugins={[doughnutCenterPlugin]} /></div>
                    </ChartCard>
                </div>
                <div className="lg:col-span-8">
                    <ChartCard title="Tren Sentimen Bulanan" subtitle={`${platformLabel} — berdasarkan tanggal`} delay={0.3}>
                        <div className="h-64"><Line data={trendChartData} options={trendChartOptions} /></div>
                    </ChartCard>
                </div>
            </div>

            {/* Alerts + Recommendations */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5">
                    <ChartCard title="⚠️ Konten Sentimen Negatif Tertinggi" subtitle={`${platformLabel} — perlu perhatian`} delay={0.4}>
                        <div className="space-y-3">
                            {negPosts.map((post, idx) => (
                                <motion.div key={post.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + idx * 0.1 }} className="p-3 rounded-xl bg-red-500/5 border border-red-500/15 hover:border-red-500/30 transition-all">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex-1">
                                            <h4 className="text-sm font-medium text-white">{post.title}</h4>
                                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{post.content}</p>
                                        </div>
                                        <SentimentBadge sentiment="negatif" />
                                    </div>
                                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                                        {post.views > 0 && <span>👁️ {fmt(post.views)}</span>}
                                        <span>💬 {post.comments}</span>
                                        <span>📅 {post.date}</span>
                                        {post.source && <span className="text-indigo-400">{post.source === 'twitter' ? '𝕏' : post.source === 'instagram' ? '📷' : '▶️'}</span>}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </ChartCard>
                </div>
                <div className="lg:col-span-7">
                    <ChartCard title="💡 Rekomendasi AI" subtitle="Saran otomatis berdasarkan analisis data real" delay={0.5}>
                        <div className="space-y-3">
                            {topRecs.map((rec, idx) => (
                                <motion.div key={rec.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + idx * 0.1 }} className={`p-4 rounded-xl border ${priorityColors[rec.priority]} hover:scale-[1.01] transition-all`}>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${priorityBadge[rec.priority]}`}>{rec.priority === 'high' ? 'Prioritas Tinggi' : rec.priority === 'medium' ? 'Sedang' : 'Rendah'}</span>
                                            <span className="text-[10px] text-gray-500">{rec.category}</span>
                                        </div>
                                        <h4 className="text-sm font-medium text-white">{rec.title}</h4>
                                        <p className="text-xs text-gray-400 mt-1">{rec.description}</p>
                                    </div>
                                    <div className="mt-2 pt-2 border-t border-white/5">
                                        <p className="text-[10px] text-indigo-400">📈 {rec.impact}</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                        {/* "Lihat Semua" button */}
                        <Link to="/dashboard/laporan" className="mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 transition-all text-xs font-medium group">
                            Lihat Semua Rekomendasi
                            <HiOutlineArrowRight className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </ChartCard>
                </div>
            </div>
        </div>
    );
}

function LoadingScreen() {
    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
                <div className="w-16 h-16 relative mx-auto">
                    <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                    <div className="absolute inset-2 border-4 border-purple-500/20 border-b-purple-500 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
                </div>
                <p className="text-gray-400 mt-4 text-sm font-medium">Memuat data Purwakarta...</p>
                <p className="text-gray-600 text-xs mt-1">Menganalisis sentimen dari YouTube, Twitter/X & Instagram</p>
            </div>
        </div>
    );
}

function ErrorScreen({ error }) {
    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center glass-card p-8 max-w-md">
                <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl">⚠️</span>
                </div>
                <p className="text-red-400 text-lg font-semibold">Gagal Memuat Data</p>
                <p className="text-gray-400 mt-2 text-sm">{error || 'Terjadi kesalahan saat memuat data CSV'}</p>
                <button onClick={() => window.location.reload()} className="mt-4 px-4 py-2 rounded-xl bg-indigo-500/20 text-indigo-400 text-sm font-medium hover:bg-indigo-500/30 transition-all">
                    Coba Lagi
                </button>
            </div>
        </div>
    );
}
