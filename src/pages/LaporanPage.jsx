import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, PointElement, LineElement,
    RadialLinearScale, Filler, Title, Tooltip, Legend,
} from 'chart.js';
import { Line, Radar } from 'react-chartjs-2';
import IKPGauge from '../components/IKPGauge';
import ChartCard from '../components/ChartCard';
import PlatformTabs from '../components/PlatformTabs';
import { useData } from '../context/DataContext';
import { getScoreColor, getScoreLabel } from '../utils/analytics';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, RadialLinearScale, Filler, Title, Tooltip, Legend);

export default function LaporanPage() {
    const { data, ytData, twData, igData, loading } = useData();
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

    if (loading || !data) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div></div>;

    const d = activeData || data;
    const { ikpComponents, weeklyTrend, sentimentDist, recommendations, topicData, totalData } = d;

    if (!ikpComponents) return <div className="text-center text-gray-500 mt-20">Data IKP belum tersedia untuk platform ini.</div>;

    const comps = Object.values(ikpComponents);
    const ikpScore = useMemo(() => Math.round(comps.reduce((s, c) => s + c.score, 0) / comps.length), [comps]);

    const total = sentimentDist.positif + sentimentDist.negatif + sentimentDist.netral;
    const posPct = Math.round(sentimentDist.positif / total * 100);
    const negPct = Math.round(sentimentDist.negatif / total * 100);
    const neutralPct = 100 - posPct - negPct;

    const platformLabel = platform === 'all' ? 'Semua Platform' : platform === 'youtube' ? 'YouTube' : platform === 'twitter' ? 'Twitter/X' : 'Instagram';

    // Radar chart
    const radarData = {
        labels: comps.map(c => c.label),
        datasets: [{
            label: 'Skor IKP', data: comps.map(c => c.score),
            backgroundColor: 'rgba(99, 102, 241, 0.15)', borderColor: 'rgba(99, 102, 241, 0.8)', borderWidth: 2, pointBackgroundColor: '#6366f1', pointBorderColor: '#fff', pointBorderWidth: 1, pointRadius: 4,
        }],
    };
    const radarOptions = {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { r: { angleLines: { color: 'rgba(255,255,255,0.05)' }, grid: { color: 'rgba(255,255,255,0.05)' }, pointLabels: { color: '#9ca3af', font: { size: 10 } }, ticks: { display: false }, suggestedMin: 0, suggestedMax: 100 } },
    };

    // Trend chart
    const trendData = {
        labels: (weeklyTrend || []).map(t => t.week),
        datasets: [{
            label: 'Skor IKP', data: (weeklyTrend || []).map(t => t.ikpScore),
            borderColor: '#6366f1', backgroundColor: 'rgba(99, 102, 241, 0.1)', fill: true, tension: 0.4, pointRadius: 4, pointHoverRadius: 7, pointBackgroundColor: '#6366f1', pointBorderColor: '#fff', pointBorderWidth: 1,
        }],
    };
    const trendOptions = {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } } }, y: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } }, min: 0, max: 100 } },
    };

    const priorityColors = { high: 'border-red-500/30 bg-red-500/5', medium: 'border-amber-500/30 bg-amber-500/5', low: 'border-blue-500/30 bg-blue-500/5' };
    const priorityBadge = { high: 'bg-red-500/20 text-red-400', medium: 'bg-amber-500/20 text-amber-400', low: 'bg-blue-500/20 text-blue-400' };

    // Strengths and weaknesses from data
    const strengths = comps.filter(c => c.score >= 70).map(c => `${c.label} mendapat skor ${c.score}/100 (${getScoreLabel(c.score)})`);
    const weaknesses = comps.filter(c => c.score < 70).map(c => `${c.label} hanya ${c.score}/100 — perlu ditingkatkan`);
    if (posPct > 40) strengths.push(`${posPct}% konten bersifat positif — citra baik di media sosial`);
    if (negPct > 30) weaknesses.push(`${negPct}% konten negatif — perlu respons aktif`);

    const printReport = () => window.print();

    const exportCSV = () => {
        const rows = [
            ['Laporan IKP - SmartIKP Purwakarta'],
            ['Platform', platformLabel],
            ['Skor IKP', ikpScore + '/100'],
            ['Total Data', total],
            ['Sentimen Positif', posPct + '%'],
            ['Sentimen Negatif', negPct + '%'],
            ['Sentimen Netral', neutralPct + '%'],
            [],
            ['Komponen IKP', 'Skor', 'Status'],
            ...comps.map(c => [c.label, c.score, getScoreLabel(c.score)]),
            [],
            ['Kekuatan'],
            ...strengths.map(s => [s]),
            [],
            ['Area Perbaikan'],
            ...weaknesses.map(w => [w]),
            [],
            ['Rekomendasi', 'Prioritas', 'Kategori', 'Dampak'],
            ...(recommendations || []).map(r => [r.title, r.priority, r.category, r.impact]),
        ];

        const csvContent = rows.map(row => row.map(cell => {
            const str = String(cell || '');
            return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
        }).join(',')).join('\n');

        const bom = '\uFEFF';
        const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Laporan_IKP_Purwakarta_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    // Executive summary generation
    const executiveSummary = useMemo(() => {
        const scoreLevel = ikpScore >= 80 ? 'sangat baik' : ikpScore >= 60 ? 'baik' : ikpScore >= 40 ? 'cukup' : 'kurang';
        const weakComps = comps.filter(c => c.score < 60);
        const strongComps = comps.filter(c => c.score >= 70);

        let summary = `Indeks Kualitas Komunikasi Publik Kabupaten Purwakarta saat ini berada di angka ${ikpScore}/100 (${scoreLevel}). `;
        summary += `Dari ${total} data yang dianalisis di ${platformLabel}, sentimen positif mencapai ${posPct}%, negatif ${negPct}%, dan netral ${neutralPct}%. `;

        if (strongComps.length > 0) {
            summary += `Komponen ${strongComps.map(c => c.label).join(' dan ')} menunjukkan performa yang kuat. `;
        }
        if (weakComps.length > 0) {
            summary += `Perhatian khusus diperlukan untuk komponen ${weakComps.map(c => c.label).join(' dan ')} yang masih di bawah standar.`;
        }

        return summary;
    }, [ikpScore, total, posPct, negPct, neutralPct, comps, platformLabel]);

    // Platform comparison data (only show if on "all")
    const platformComparison = useMemo(() => {
        if (platform !== 'all') return null;
        const platforms = [];
        if (ytData) {
            const ytComps = ytData.ikpComponents ? Object.values(ytData.ikpComponents) : [];
            const ytIkp = ytComps.length > 0 ? Math.round(ytComps.reduce((s, c) => s + c.score, 0) / ytComps.length) : 0;
            const ytTotal = ytData.sentimentDist ? ytData.sentimentDist.positif + ytData.sentimentDist.negatif + ytData.sentimentDist.netral : 0;
            platforms.push({
                name: 'YouTube', icon: '▶️', data: ytData.totalData?.totalComments || 0,
                ikp: ytIkp,
                positif: ytTotal > 0 ? Math.round((ytData.sentimentDist.positif / ytTotal) * 100) : 0,
                negatif: ytTotal > 0 ? Math.round((ytData.sentimentDist.negatif / ytTotal) * 100) : 0,
            });
        }
        if (twData) {
            const twComps = twData.ikpComponents ? Object.values(twData.ikpComponents) : [];
            const twIkp = twComps.length > 0 ? Math.round(twComps.reduce((s, c) => s + c.score, 0) / twComps.length) : 0;
            const twTotal = twData.sentimentDist ? twData.sentimentDist.positif + twData.sentimentDist.negatif + twData.sentimentDist.netral : 0;
            platforms.push({
                name: 'Twitter/X', icon: '𝕏', data: twData.totalData?.totalItems || 0,
                ikp: twIkp,
                positif: twTotal > 0 ? Math.round((twData.sentimentDist.positif / twTotal) * 100) : 0,
                negatif: twTotal > 0 ? Math.round((twData.sentimentDist.negatif / twTotal) * 100) : 0,
            });
        }
        if (igData) {
            const igComps = igData.ikpComponents ? Object.values(igData.ikpComponents) : [];
            const igIkp = igComps.length > 0 ? Math.round(igComps.reduce((s, c) => s + c.score, 0) / igComps.length) : 0;
            const igTotal = igData.sentimentDist ? igData.sentimentDist.positif + igData.sentimentDist.negatif + igData.sentimentDist.netral : 0;
            platforms.push({
                name: 'Instagram', icon: '📷', data: igData.totalData?.totalItems || 0,
                ikp: igIkp,
                positif: igTotal > 0 ? Math.round((igData.sentimentDist.positif / igTotal) * 100) : 0,
                negatif: igTotal > 0 ? Math.round((igData.sentimentDist.negatif / igTotal) * 100) : 0,
            });
        }
        return platforms;
    }, [platform, ytData, twData, igData]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                    <h1 className="text-xl md:text-2xl font-bold text-white">Laporan IKP</h1>
                    <p className="text-sm text-gray-500 mt-1">Laporan Indeks Kualitas Komunikasi Publik Kabupaten Purwakarta</p>
                    <div className="mt-3">
                        <PlatformTabs active={platform} onChange={setPlatform} counts={platformCounts} />
                    </div>
                </motion.div>
                <div className="flex items-center gap-2">
                <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={printReport}
                    className="hidden sm:flex items-center gap-2 px-4 py-2 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-xl hover:bg-indigo-500/30 transition-all text-sm font-medium">
                    🖨️ Cetak Laporan
                </motion.button>
                <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={exportCSV}
                    className="hidden sm:flex items-center gap-2 px-4 py-2 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl hover:bg-emerald-500/30 transition-all text-sm font-medium">
                    📥 Export CSV
                </motion.button>
                </div>
            </div>

            {/* Executive Summary */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                className="glass-card p-5 border-l-4 border-indigo-500/50">
                <div className="flex items-start gap-3">
                    <span className="text-lg">📋</span>
                    <div>
                        <h3 className="text-sm font-semibold text-white mb-1">Ringkasan Eksekutif — {platformLabel}</h3>
                        <p className="text-xs text-gray-300 leading-relaxed">{executiveSummary}</p>
                    </div>
                </div>
            </motion.div>

            {/* IKP Score + Radar + Components */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-6 flex flex-col items-center animated-gradient-border">
                    <h3 className="text-sm font-semibold text-white mb-2">Skor IKP — {platformLabel}</h3>
                    <IKPGauge score={ikpScore} />
                    <p className="text-xs text-gray-500 mt-3">
                        Data dari {totalData?.totalComments || totalData?.totalItems || 0} konten
                        {totalData?.sources && <span className="text-indigo-400"> ({totalData.sources.join(' + ')})</span>}
                    </p>
                    <p className="text-xs text-gray-600">Periode: Data Historis s.d. Maret 2026</p>
                </motion.div>

                <ChartCard title="Radar Komponen IKP" subtitle="Perbandingan dimensi IKP" delay={0.2}>
                    <div className="h-56"><Radar data={radarData} options={radarOptions} /></div>
                </ChartCard>

                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-white mb-1">Detail Komponen</h3>
                    <p className="text-xs text-gray-500 mb-4">Skor per dimensi IKP</p>
                    <div className="space-y-4">
                        {comps.map((comp, idx) => (
                            <div key={idx}>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs text-gray-300">{comp.label}</span>
                                    <span className="text-sm font-bold" style={{ color: getScoreColor(comp.score) }}>{comp.score}/100</span>
                                </div>
                                <div className="w-full bg-white/5 rounded-full h-2 relative">
                                    <motion.div initial={{ width: 0 }} animate={{ width: `${comp.score}%` }} transition={{ duration: 1, delay: 0.5 + idx * 0.15 }}
                                        className="h-2 rounded-full" style={{ background: `linear-gradient(90deg, ${getScoreColor(comp.score)}, ${getScoreColor(comp.score)}88)` }} />
                                    {/* Target marker */}
                                    <div className="absolute top-0 h-full w-px bg-white/20" style={{ left: '70%' }} />
                                </div>
                                <p className="text-[10px] text-gray-600 mt-0.5">{getScoreLabel(comp.score)}</p>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>

            {/* Platform Comparison Table */}
            {platformComparison && platformComparison.length > 1 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-white mb-3">📊 Perbandingan Antar Platform</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/10">
                                    <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Platform</th>
                                    <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">Data</th>
                                    <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">Skor IKP</th>
                                    <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">Positif</th>
                                    <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">Negatif</th>
                                    <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {platformComparison.map((p, idx) => (
                                    <tr key={idx} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                        <td className="py-3 px-3">
                                            <span className="flex items-center gap-2 text-white font-medium text-xs">
                                                <span>{p.icon}</span> {p.name}
                                            </span>
                                        </td>
                                        <td className="text-center text-gray-300 text-xs py-3">{p.data}</td>
                                        <td className="text-center py-3">
                                            <span className="font-bold text-sm" style={{ color: getScoreColor(p.ikp) }}>{p.ikp}</span>
                                        </td>
                                        <td className="text-center text-emerald-400 text-xs py-3">{p.positif}%</td>
                                        <td className="text-center text-red-400 text-xs py-3">{p.negatif}%</td>
                                        <td className="text-center py-3">
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${p.ikp >= 70 ? 'bg-emerald-500/20 text-emerald-400' :
                                                p.ikp >= 50 ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'
                                                }`}>
                                                {getScoreLabel(p.ikp)}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            )}

            {/* Trend Chart */}
            <ChartCard title="📈 Tren Skor IKP" subtitle={`${platformLabel} — perkembangan sentimen positif per bulan`} delay={0.4}>
                <div className="h-64"><Line data={trendData} options={trendOptions} /></div>
            </ChartCard>

            {/* Key Findings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-white mb-3">✅ Kekuatan</h3>
                    <div className="space-y-2">
                        {strengths.length > 0 ? strengths.map((s, i) => (
                            <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                                <span className="text-emerald-400 mt-0.5">✓</span>
                                <p className="text-xs text-gray-300">{s}</p>
                            </div>
                        )) : <p className="text-xs text-gray-500">Tidak ada komponen dengan skor ≥ 70</p>}
                    </div>
                </motion.div>
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }} className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-white mb-3">⚠️ Area Perbaikan</h3>
                    <div className="space-y-2">
                        {weaknesses.length > 0 ? weaknesses.map((w, i) => (
                            <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-red-500/5 border border-red-500/10">
                                <span className="text-red-400 mt-0.5">!</span>
                                <p className="text-xs text-gray-300">{w}</p>
                            </div>
                        )) : <p className="text-xs text-gray-500">Semua komponen dalam kondisi baik!</p>}
                    </div>
                </motion.div>
            </div>

            {/* Data Summary */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }} className="glass-card p-5">
                <h3 className="text-sm font-semibold text-white mb-3">📊 Ringkasan Data — {platformLabel}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div className="text-center p-3 rounded-xl bg-white/[0.02]">
                        <p className="text-2xl font-bold text-indigo-400">{totalData?.totalVideos || 0}</p>
                        <p className="text-xs text-gray-500 mt-1">▶️ Video YouTube</p>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-white/[0.02]">
                        <p className="text-2xl font-bold text-cyan-400">{totalData?.totalComments || totalData?.totalItems || 0}</p>
                        <p className="text-xs text-gray-500 mt-1">Total Data</p>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-white/[0.02]">
                        <p className="text-2xl font-bold text-sky-400">{totalData?.totalTweets || 0}</p>
                        <p className="text-xs text-gray-500 mt-1">𝕏 Twitter/X</p>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-white/[0.02]">
                        <p className="text-2xl font-bold text-pink-400">{(totalData?.totalIGPosts || 0) + (totalData?.totalIGComments || 0)}</p>
                        <p className="text-xs text-gray-500 mt-1">📷 Instagram</p>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-white/[0.02]">
                        <p className="text-2xl font-bold text-emerald-400">{posPct}%</p>
                        <p className="text-xs text-gray-500 mt-1">Sentimen Positif</p>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-white/[0.02]">
                        <p className="text-2xl font-bold text-amber-400">{(topicData || []).length}</p>
                        <p className="text-xs text-gray-500 mt-1">Kategori Topik</p>
                    </div>
                </div>
            </motion.div>

            {/* All Recommendations */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="glass-card p-5">
                <h3 className="text-sm font-semibold text-white mb-3">💡 Rekomendasi Lengkap</h3>
                <div className="space-y-3">
                    {(recommendations || []).map((rec, idx) => (
                        <motion.div key={rec.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 + idx * 0.05 }}
                            className={`p-4 rounded-xl border ${priorityColors[rec.priority]}`}>
                            <div className="flex items-center gap-2 mb-1">
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${priorityBadge[rec.priority]}`}>{rec.priority === 'high' ? 'Prioritas Tinggi' : rec.priority === 'medium' ? 'Sedang' : 'Rendah'}</span>
                                <span className="text-[10px] text-gray-500">{rec.category}</span>
                            </div>
                            <h4 className="text-sm font-medium text-white">{rec.title}</h4>
                            <p className="text-xs text-gray-400 mt-1">{rec.description}</p>
                            <p className="text-[10px] text-indigo-400 mt-2">📈 {rec.impact}</p>
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        </div>
    );
}
