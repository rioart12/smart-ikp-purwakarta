import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { HiOutlineFaceSmile, HiOutlineFaceFrown, HiOutlineMinus, HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlineArrowsUpDown } from 'react-icons/hi2';
import ChartCard from '../components/ChartCard';
import SentimentBadge from '../components/SentimentBadge';
import PlatformTabs from '../components/PlatformTabs';
import { useData } from '../context/DataContext';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const ITEMS_PER_PAGE = 12;

export default function SentimenPage() {
    const { data, ytData, twData, igData, loading } = useData();
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [platform, setPlatform] = useState('all');
    const [sortBy, setSortBy] = useState('date'); // date, sentiment, engagement
    const [page, setPage] = useState(1);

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

    const posts = activeData?.posts || [];
    const sentimentDist = activeData?.sentimentDist || { positif: 0, negatif: 0, netral: 0 };
    const categoryMap = activeData?.categoryMap || {};
    const total = sentimentDist.positif + sentimentDist.negatif + sentimentDist.netral || 1;

    const filteredPosts = useMemo(() => {
        let result = posts;
        if (filter !== 'all') result = result.filter(p => p.sentiment === filter);
        if (searchQuery) result = result.filter(p => (p.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || (p.content || '').toLowerCase().includes(searchQuery.toLowerCase()));

        // Sort
        switch (sortBy) {
            case 'sentiment':
                result = [...result].sort((a, b) => (a.sentimentScore || 0) - (b.sentimentScore || 0));
                break;
            case 'engagement':
                result = [...result].sort((a, b) => ((b.views || 0) + (b.likes || 0)) - ((a.views || 0) + (a.likes || 0)));
                break;
            case 'date':
            default:
                result = [...result].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
                break;
        }

        return result;
    }, [posts, filter, searchQuery, sortBy]);

    // Pagination
    const totalPages = Math.ceil(filteredPosts.length / ITEMS_PER_PAGE);
    const paginatedPosts = useMemo(() => {
        const start = (page - 1) * ITEMS_PER_PAGE;
        return filteredPosts.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredPosts, page]);

    // Reset page on filter/search change
    const handleFilterChange = useCallback((val) => {
        setFilter(val);
        setPage(1);
    }, []);

    const handleSearchChange = useCallback((e) => {
        setSearchQuery(e.target.value);
        setPage(1);
    }, []);

    if (loading || !data) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div></div>;

    const platformLabel = platform === 'all' ? 'Semua Platform' : platform === 'youtube' ? 'YouTube' : platform === 'twitter' ? 'Twitter/X' : 'Instagram';

    // Category chart
    const categories = Object.entries(categoryMap);
    const catChartData = {
        labels: categories.map(([c]) => c),
        datasets: [
            { label: 'Positif', data: categories.map(([, d]) => d.positif), backgroundColor: 'rgba(16, 185, 129, 0.7)', borderRadius: 4 },
            { label: 'Negatif', data: categories.map(([, d]) => d.negatif), backgroundColor: 'rgba(239, 68, 68, 0.7)', borderRadius: 4 },
            { label: 'Netral', data: categories.map(([, d]) => d.netral), backgroundColor: 'rgba(107, 114, 128, 0.5)', borderRadius: 4 },
        ],
    };
    const catChartOptions = {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'top', align: 'end', labels: { color: '#9ca3af', usePointStyle: true, pointStyleWidth: 8, padding: 16, font: { size: 11 } } } },
        scales: {
            x: { stacked: true, grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } } },
            y: { stacked: true, grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } } },
        },
    };

    const overviewCards = [
        { label: 'POSITIF', count: sentimentDist.positif, pct: Math.round(sentimentDist.positif / total * 100), icon: HiOutlineFaceSmile, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', barColor: 'bg-emerald-500' },
        { label: 'NEGATIF', count: sentimentDist.negatif, pct: Math.round(sentimentDist.negatif / total * 100), icon: HiOutlineFaceFrown, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', barColor: 'bg-red-500' },
        { label: 'NETRAL', count: sentimentDist.netral, pct: Math.round(sentimentDist.netral / total * 100), icon: HiOutlineMinus, color: 'text-gray-400', bg: 'bg-gray-500/10 border-gray-500/20', barColor: 'bg-gray-500' },
    ];

    const fmt = (n) => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : (n || 0).toString();

    const sourceIcon = (source) => source === 'twitter' ? '𝕏' : source === 'instagram' ? '📷' : '▶️';

    // Highlight search text
    const highlightText = (text, query) => {
        if (!query || !text) return text;
        const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
        return parts.map((part, i) =>
            part.toLowerCase() === query.toLowerCase() ?
                <span key={i} className="highlight-match">{part}</span> : part
        );
    };

    // Summary insight
    const dominantSentiment = sentimentDist.positif >= sentimentDist.negatif && sentimentDist.positif >= sentimentDist.netral ? 'positif' :
        sentimentDist.negatif >= sentimentDist.positif && sentimentDist.negatif >= sentimentDist.netral ? 'negatif' : 'netral';
    const dominantPct = Math.round((sentimentDist[dominantSentiment] / total) * 100);

    return (
        <div className="space-y-6">
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                <h1 className="text-xl md:text-2xl font-bold text-white">Analisis Sentimen</h1>
                <p className="text-sm text-gray-500 mt-1">Analisis sentimen publik dari {total} data tentang Purwakarta</p>
                <div className="mt-3">
                    <PlatformTabs active={platform} onChange={(p) => { setPlatform(p); setPage(1); }} counts={platformCounts} />
                </div>
            </motion.div>

            {/* AI Insight Summary */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                className="glass-card p-4 border-l-4 border-indigo-500/50">
                <div className="flex items-start gap-3">
                    <span className="text-lg">🤖</span>
                    <div>
                        <p className="text-xs font-medium text-gray-300">
                            Sentimen <span className={dominantSentiment === 'positif' ? 'text-emerald-400' : dominantSentiment === 'negatif' ? 'text-red-400' : 'text-gray-400'}>{dominantSentiment}</span> mendominasi
                            dengan <strong className="text-white">{dominantPct}%</strong> dari total {total} data di {platformLabel}.
                            {sentimentDist.negatif > sentimentDist.positif && ' ⚠️ Perlu perhatian — sentimen negatif lebih tinggi dari positif.'}
                            {sentimentDist.positif > sentimentDist.negatif * 2 && ' ✅ Citra Purwakarta cukup baik di platform ini.'}
                        </p>
                    </div>
                </div>
            </motion.div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {overviewCards.map((card, idx) => (
                    <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * idx }}
                        className={`glass-card p-5 border ${card.bg} cursor-pointer hover:scale-[1.02] transition-transform ${filter === card.label.toLowerCase() ? 'ring-1 ring-indigo-500/40' : ''}`}
                        onClick={() => handleFilterChange(card.label.toLowerCase() === filter ? 'all' : card.label.toLowerCase())}>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-gray-400 tracking-wider">{card.label}</p>
                                <p className={`text-3xl font-bold mt-1 ${card.color}`}>{card.count}</p>
                            </div>
                            <card.icon className={`w-10 h-10 ${card.color} opacity-50`} />
                        </div>
                        {/* Progress bar */}
                        <div className="mt-3">
                            <div className="flex items-center justify-between mb-1">
                                <p className="text-[10px] text-gray-500">{card.pct}% dari total</p>
                            </div>
                            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${card.pct}%` }}
                                    transition={{ duration: 1, delay: 0.2 + idx * 0.1 }}
                                    className={`h-full rounded-full ${card.barColor} opacity-70`}
                                />
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Category Chart */}
            <ChartCard title="Sentimen per Kategori" subtitle={`${platformLabel} — distribusi sentimen berdasarkan topik konten`} delay={0.3}>
                <div className="h-72"><Bar data={catChartData} options={catChartOptions} /></div>
            </ChartCard>

            {/* Content List */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="glass-card p-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                    <div>
                        <h3 className="text-base font-semibold text-white">Detail Konten — {platformLabel}</h3>
                        <p className="text-xs text-gray-500">{filteredPosts.length} konten {filter !== 'all' ? `(${filter})` : ''} • Halaman {page}/{totalPages || 1}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <input type="text" placeholder="Cari konten..." value={searchQuery} onChange={handleSearchChange}
                            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-indigo-500/50 w-44" />

                        {/* Sort dropdown */}
                        <div className="relative">
                            <select value={sortBy} onChange={e => { setSortBy(e.target.value); setPage(1); }}
                                className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none appearance-none pr-7">
                                <option value="date">📅 Terbaru</option>
                                <option value="sentiment">😊 Sentimen</option>
                                <option value="engagement">🔥 Engagement</option>
                            </select>
                            <HiOutlineArrowsUpDown className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs pointer-events-none" />
                        </div>

                        <select value={filter} onChange={e => handleFilterChange(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none appearance-none">
                            <option value="all">Semua</option>
                            <option value="positif">Positif</option>
                            <option value="negatif">Negatif</option>
                            <option value="netral">Netral</option>
                        </select>
                    </div>
                </div>
                <div className="space-y-2">
                    {paginatedPosts.map((post, idx) => (
                        <motion.div key={post.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.02 * idx }}
                            className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-white/10 transition-all group">
                            <div className="flex-1 min-w-0 mr-3">
                                <div className="flex items-center gap-2">
                                    {post.source && <span className="text-xs">{sourceIcon(post.source)}</span>}
                                    <h4 className="text-sm font-medium text-white truncate">{highlightText(post.title, searchQuery)}</h4>
                                </div>
                                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                    <span>{post.category}</span>
                                    {post.views > 0 && <span>👁️ {fmt(post.views)}</span>}
                                    <span>💬 {post.sentimentBreakdown?.positif || 0}+ / {post.sentimentBreakdown?.negatif || 0}-</span>
                                    <span>📅 {post.date}</span>
                                </div>
                                {/* Sentiment score bar */}
                                {post.sentimentScore !== undefined && (
                                    <div className="mt-1.5 flex items-center gap-2">
                                        <div className="w-20 h-1 bg-white/5 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${post.sentiment === 'positif' ? 'bg-emerald-500' : post.sentiment === 'negatif' ? 'bg-red-500' : 'bg-gray-500'}`}
                                                style={{ width: `${Math.min(100, Math.abs(post.sentimentScore || 50))}%` }}
                                            />
                                        </div>
                                        <span className="text-[9px] text-gray-600">{post.sentimentScore?.toFixed?.(1) || '—'}</span>
                                    </div>
                                )}
                            </div>
                            <SentimentBadge sentiment={post.sentiment} />
                        </motion.div>
                    ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
                        <p className="text-xs text-gray-500">
                            Menampilkan {((page - 1) * ITEMS_PER_PAGE) + 1}-{Math.min(page * ITEMS_PER_PAGE, filteredPosts.length)} dari {filteredPosts.length}
                        </p>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                <HiOutlineChevronLeft className="text-sm" />
                            </button>
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                let pageNum;
                                if (totalPages <= 5) {
                                    pageNum = i + 1;
                                } else if (page <= 3) {
                                    pageNum = i + 1;
                                } else if (page >= totalPages - 2) {
                                    pageNum = totalPages - 4 + i;
                                } else {
                                    pageNum = page - 2 + i;
                                }
                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => setPage(pageNum)}
                                        className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${page === pageNum ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'text-gray-400 hover:bg-white/5'}`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                <HiOutlineChevronRight className="text-sm" />
                            </button>
                        </div>
                    </div>
                )}
            </motion.div>
        </div>
    );
}
