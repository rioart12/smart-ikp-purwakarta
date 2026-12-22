import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import ChartCard from '../components/ChartCard';
import SentimentBadge from '../components/SentimentBadge';
import PlatformTabs from '../components/PlatformTabs';
import { useData } from '../context/DataContext';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function TopikPage() {
    const { data, ytData, twData, igData, loading } = useData();
    const [selectedTopic, setSelectedTopic] = useState(null);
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

    const posts = activeData?.posts || [];
    const wordcloudData = activeData?.wordcloudData || [];
    const topicData = activeData?.topicData || [];

    // Related posts for selected topic
    const relatedPosts = useMemo(() => {
        if (!selectedTopic) return [];
        return posts.filter(p => p.category === selectedTopic);
    }, [selectedTopic, posts]);

    if (loading || !data) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div></div>;

    const platformLabel = platform === 'all' ? 'Semua Platform' : platform === 'youtube' ? 'YouTube' : platform === 'twitter' ? 'Twitter/X' : 'Instagram';

    // Colors for wordcloud
    const wcColors = ['#818cf8', '#f472b6', '#34d399', '#fbbf24', '#60a5fa', '#a78bfa', '#f87171', '#fb923c', '#22d3ee', '#e879f9'];

    // Topic frequency chart
    const sortedTopics = [...topicData].sort((a, b) => b.count - a.count);
    const topicChartData = {
        labels: sortedTopics.map(t => t.topic),
        datasets: [{
            label: 'Jumlah Komentar',
            data: sortedTopics.map(t => t.count),
            backgroundColor: sortedTopics.map((_, i) => `rgba(99, 102, 241, ${0.8 - i * 0.08})`),
            borderRadius: 6,
            borderSkipped: false,
        }],
    };
    const topicChartOptions = {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } } },
            y: { grid: { display: false }, ticks: { color: '#9ca3af', font: { size: 11 } } },
        },
    };

    const fmt = (n) => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : (n || 0).toString();

    const sourceIcon = (source) => source === 'twitter' ? '𝕏' : source === 'instagram' ? '📷' : '▶️';

    // Rotation values for word cloud
    const rotations = [-15, -10, -5, 0, 0, 0, 5, 10, 15];

    return (
        <div className="space-y-6">
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                <h1 className="text-xl md:text-2xl font-bold text-white">Topik Publik</h1>
                <p className="text-sm text-gray-500 mt-1">Analisis topik pembicaraan publik tentang Purwakarta</p>
                <div className="mt-3">
                    <PlatformTabs active={platform} onChange={setPlatform} counts={platformCounts} />
                </div>
            </motion.div>

            {/* Word Cloud */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
                <h3 className="text-sm font-semibold text-white mb-1">☁️ Word Cloud — {platformLabel}</h3>
                <p className="text-xs text-gray-500 mb-5">Kata kunci yang paling sering muncul dalam komentar publik</p>
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 py-6 min-h-[200px]">
                    {wordcloudData.map((word, idx) => {
                        const maxVal = wordcloudData[0]?.value || 1;
                        const size = Math.max(12, Math.min(52, (word.value / maxVal) * 52));
                        const opacity = 0.5 + (word.value / maxVal) * 0.5;
                        const rotation = rotations[idx % rotations.length];
                        return (
                            <motion.span
                                key={word.text}
                                initial={{ opacity: 0, scale: 0, rotate: -20 }}
                                animate={{ opacity, scale: 1, rotate: rotation }}
                                transition={{ delay: 0.02 * idx, type: 'spring', stiffness: 200 }}
                                className="cursor-pointer hover:scale-125 transition-transform px-1 inline-block"
                                style={{
                                    fontSize: `${size}px`,
                                    color: wcColors[idx % wcColors.length],
                                    fontWeight: size > 30 ? 700 : size > 20 ? 600 : 400,
                                    textShadow: size > 30 ? `0 0 20px ${wcColors[idx % wcColors.length]}40` : 'none',
                                }}
                                title={`${word.text}: ${word.value} kali`}
                            >
                                {word.text}
                            </motion.span>
                        );
                    })}
                </div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Topic Frequency */}
                <div className="lg:col-span-5">
                    <ChartCard title="Frekuensi Topik" subtitle={`${platformLabel} — kategori yang dibahas`} delay={0.2}>
                        <div className="h-72"><Bar data={topicChartData} options={topicChartOptions} /></div>
                    </ChartCard>
                </div>

                {/* Trending Topics */}
                <div className="lg:col-span-7">
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="glass-card p-5">
                        <h3 className="text-sm font-semibold text-white mb-1">📈 Topik Trending — {platformLabel}</h3>
                        <p className="text-xs text-gray-500 mb-4">Klik untuk lihat konten terkait</p>
                        <div className="space-y-2">
                            {sortedTopics.map((topic, idx) => {
                                // Calculate sentiment percentages for mini bar
                                const topicTotal = (topic.positif || 0) + (topic.negatif || 0) + (topic.netral || 0) || 1;
                                const posPct = Math.round(((topic.positif || 0) / topicTotal) * 100);
                                const negPct = Math.round(((topic.negatif || 0) / topicTotal) * 100);

                                return (
                                    <motion.div key={topic.topic} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + idx * 0.05 }}
                                        className={`p-3 rounded-xl border transition-all cursor-pointer
                                            ${selectedTopic === topic.topic ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-white/[0.02] border-white/5 hover:border-white/15 hover:bg-white/[0.04]'}`}
                                        onClick={() => setSelectedTopic(selectedTopic === topic.topic ? null : topic.topic)}>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <span className={`text-lg font-bold ${idx < 3 ? 'text-indigo-400' : 'text-gray-600'}`}>#{idx + 1}</span>
                                                <div>
                                                    <p className="text-sm font-medium text-white">{topic.topic}</p>
                                                    <p className="text-xs text-gray-500">{topic.count} komentar • {topic.percentage}%</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-xs ${topic.trend === 'up' ? 'text-emerald-400' : topic.trend === 'down' ? 'text-red-400' : 'text-gray-400'}`}>
                                                    {topic.trend === 'up' ? '📈' : topic.trend === 'down' ? '📉' : '➡️'}
                                                </span>
                                                <SentimentBadge sentiment={topic.sentiment} />
                                            </div>
                                        </div>
                                        {/* Sentiment mini bar */}
                                        <div className="mt-2 flex items-center gap-1.5">
                                            <div className="flex-1 h-1 rounded-full overflow-hidden bg-white/5 flex">
                                                <div className="h-full bg-emerald-500" style={{ width: `${posPct}%` }} />
                                                <div className="h-full bg-red-500" style={{ width: `${negPct}%` }} />
                                                <div className="h-full bg-gray-500 flex-1" />
                                            </div>
                                            <span className="text-[9px] text-gray-600 w-16 text-right">{posPct}+ {negPct}-</span>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Related Posts */}
            {selectedTopic && relatedPosts.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-white mb-1">📋 Konten Terkait: {selectedTopic}</h3>
                    <p className="text-xs text-gray-500 mb-4">{relatedPosts.length} konten ditemukan</p>
                    <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar">
                        {relatedPosts.map(post => (
                            <div key={post.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all">
                                <div className="flex-1 mr-3">
                                    <div className="flex items-center gap-2">
                                        {post.source && <span className="text-xs">{sourceIcon(post.source)}</span>}
                                        <h4 className="text-sm font-medium text-white">{post.title}</h4>
                                    </div>
                                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                        {post.views > 0 && <span>👁️ {fmt(post.views)}</span>}
                                        {post.likes > 0 && <span>❤️ {fmt(post.likes)}</span>}
                                        <span>💬 {post.comments}</span>
                                        <span>📅 {post.date}</span>
                                    </div>
                                </div>
                                <SentimentBadge sentiment={post.sentiment} />
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}
        </div>
    );
}
