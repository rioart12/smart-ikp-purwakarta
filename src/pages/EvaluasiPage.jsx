import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import ChartCard from '../components/ChartCard';
import PlatformTabs from '../components/PlatformTabs';
import { useData } from '../context/DataContext';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// ==================== ARCHITECTURE DATA ====================
const architectureLayers = [
    { layer: 'Presentation', tech: 'React 19 + Tailwind CSS', icon: '🖥️', color: 'from-indigo-500 to-blue-600', desc: 'Dashboard interaktif, responsive, dark mode' },
    { layer: 'API Server', tech: 'Flask + Flask-CORS', icon: '⚡', color: 'from-emerald-500 to-teal-600', desc: 'REST API & SSE streaming logs' },
    { layer: 'Data Collection', tech: 'Playwright (Python)', icon: '🕷️', color: 'from-amber-500 to-orange-600', desc: 'Web scraping Twitter/X & Instagram' },
    { layer: 'Data Processing', tech: 'Python + Lexicon NLP', icon: '🧠', color: 'from-pink-500 to-rose-600', desc: 'Cleaning, sentiment analysis, IKP scoring' },
    { layer: 'Visualization', tech: 'Chart.js + Framer Motion', icon: '📊', color: 'from-cyan-500 to-sky-600', desc: 'Gauge, Doughnut, Line, Bar, Radar charts' },
    { layer: 'Storage', tech: 'CSV Files', icon: '💾', color: 'from-gray-500 to-gray-600', desc: 'Data mentah, data bersih, data deploy' },
];

// ==================== KEYWORD STRATEGY ====================
const keywordStrategy = [
    { keyword: 'Purwakarta', purpose: 'Sentimen umum kota & daerah', platform: 'Twitter + Instagram' },
    { keyword: 'Bupati Purwakarta', purpose: 'Sentimen kepemimpinan daerah', platform: 'Twitter' },
    { keyword: 'Diskominfo Purwakarta', purpose: 'Persepsi layanan komunikasi publik', platform: 'Twitter' },
    { keyword: 'Wisata Purwakarta', purpose: 'Sentimen sektor pariwisata', platform: 'Twitter + Instagram' },
    { keyword: 'Waduk Jatiluhur', purpose: 'Sentimen destinasi unggulan', platform: 'Twitter + Instagram' },
    { keyword: 'Situ Buleud', purpose: 'Sentimen ikon kota', platform: 'Twitter + Instagram' },
    { keyword: 'Sate Maranggi', purpose: 'Sentimen kuliner khas', platform: 'Twitter + Instagram' },
    { keyword: 'UMKM Purwakarta', purpose: 'Sentimen ekonomi lokal', platform: 'Twitter + Instagram' },
    { keyword: '#purwakartahits', purpose: 'Konten viral lokal', platform: 'Instagram' },
    { keyword: '#purwakartaistimewa', purpose: 'Branding daerah', platform: 'Instagram' },
    { keyword: 'Infrastruktur Purwakarta', purpose: 'Sentimen pembangunan', platform: 'Twitter' },
    { keyword: 'Banjir Purwakarta', purpose: 'Sentimen bencana & respons', platform: 'Twitter' },
];

// ==================== SENTIMENT PIPELINE ====================
const sentimentPipeline = [
    { step: 1, label: 'Raw Text', desc: 'Teks mentah dari scraping', icon: '📝', example: '"@user Waduk Jatiluhur keren bgt!! 🔥 #purwakarta"' },
    { step: 2, label: 'Lowercase', desc: 'Konversi ke huruf kecil', icon: '🔡', example: '"@user waduk jatiluhur keren bgt!! 🔥 #purwakarta"' },
    { step: 3, label: 'Remove Noise', desc: 'Hapus URL, mention, emoji, hashtag symbol', icon: '🧹', example: '"waduk jatiluhur keren bgt!! purwakarta"' },
    { step: 4, label: 'Normalization', desc: 'Normalisasi slang & singkatan', icon: '📐', example: '"waduk jatiluhur keren banget purwakarta"' },
    { step: 5, label: 'Tokenization', desc: 'Pecah menjadi kata per kata', icon: '✂️', example: '["waduk", "jatiluhur", "keren", "banget", "purwakarta"]' },
    { step: 6, label: 'Stopword Removal', desc: 'Hapus kata umum tidak bermakna', icon: '🚫', example: '["waduk", "jatiluhur", "keren", "banget"]' },
    { step: 7, label: 'Lexicon Matching', desc: 'Cocokkan dengan kamus sentimen berbobot', icon: '📖', example: '"keren" → +3, "banget" → +1 (intensifier)' },
    { step: 8, label: 'Negation Check', desc: 'Cek negasi: tidak, gak, bukan', icon: '🔄', example: 'Tidak ada negasi → skor tetap' },
    { step: 9, label: 'Score Calculation', desc: 'Σ skor positif − Σ skor negatif', icon: '🧮', example: 'Score = (+3) + (+1) = +4' },
    { step: 10, label: 'Classification', desc: 'Score > 0 → Positif, = 0 → Netral, < 0 → Negatif', icon: '🏷️', example: 'Score +4 → Label: POSITIF ✅' },
];

// ==================== EVALUATION SAMPLES ====================
const evaluationSamples = [
    { text: 'Purwakarta keren banget wisatanya', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Jalan rusak parah ga diperbaiki', manual: 'Negatif', predicted: 'Negatif', correct: true },
    { text: 'Waduk Jatiluhur indah sekali', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Pelayanan di kantor kecamatan lambat', manual: 'Negatif', predicted: 'Negatif', correct: true },
    { text: 'Sate maranggi enak rekomen', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Banjir lagi di Purwakarta', manual: 'Negatif', predicted: 'Negatif', correct: true },
    { text: 'Purwakarta ada wisata baru', manual: 'Netral', predicted: 'Positif', correct: false },
    { text: 'Alhamdulillah pembangunan lancar', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Macet parah di cipularang', manual: 'Negatif', predicted: 'Negatif', correct: true },
    { text: 'Pemkab purwakarta korupsi', manual: 'Negatif', predicted: 'Negatif', correct: true },
    { text: 'Hebat ya infrastrukturnya', manual: 'Negatif', predicted: 'Positif', correct: false },
    { text: 'Kab Purwakarta juara inovasi', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Waduk jatiluhur sepi pengunjung', manual: 'Negatif', predicted: 'Netral', correct: false },
    { text: 'Diskominfo respon cepat mantap', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Sampah dimana-mana jorok', manual: 'Negatif', predicted: 'Negatif', correct: true },
    { text: 'Semangat membangun Purwakarta', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Purwakarta butuh perbaikan jalan', manual: 'Negatif', predicted: 'Negatif', correct: true },
    { text: 'Nuhun kang bupati hade pisan', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Polres Purwakarta sigap', manual: 'Positif', predicted: 'Positif', correct: true },
    { text: 'Kapan sih jalan ini bener', manual: 'Negatif', predicted: 'Netral', correct: false },
];

// ==================== LIMITATIONS ====================
const limitations = [
    { icon: '🎭', title: 'Sarkasme & Ironi', desc: 'Lexicon sulit memahami kalimat sarkastis seperti "Hebat ya jalanannya" yang bermakna negatif.' },
    { icon: '🌐', title: 'Perubahan Platform', desc: 'Scraping bisa gagal jika Twitter/X atau Instagram mengubah struktur HTML mereka.' },
    { icon: '🔒', title: 'Batasan Akses', desc: 'Instagram & Twitter membatasi akses data, terutama untuk akun privat.' },
    { icon: '🤖', title: 'Bukan Machine Learning', desc: 'Sistem menggunakan lexicon-based, belum model neural network yang lebih akurat.' },
    { icon: '📊', title: 'Sample Bias', desc: 'Data hanya dari pengguna aktif media sosial, belum mewakili seluruh populasi.' },
    { icon: '🕐', title: 'Batch Processing', desc: 'Data diproses secara batch, bukan real-time streaming.' },
];

// ==================== FUTURE DEVELOPMENT ====================
const futureDev = [
    { icon: '🧠', title: 'IndoBERT / IndoBERTweet', desc: 'Upgrade ke model deep learning untuk akurasi sentimen 85-92%.', priority: 'high' },
    { icon: '📊', title: 'BERTopic / LDA', desc: 'Topic modeling otomatis untuk deteksi isu tanpa keyword manual.', priority: 'high' },
    { icon: '🔔', title: 'Alert System', desc: 'Notifikasi otomatis saat lonjakan sentimen negatif terdeteksi.', priority: 'high' },
    { icon: '⚡', title: 'Real-Time Streaming', desc: 'Monitoring real-time dengan Redis/Kafka queue system.', priority: 'medium' },
    { icon: '🎵', title: 'Integrasi TikTok', desc: 'Tambah platform TikTok & Facebook untuk cakupan lebih luas.', priority: 'medium' },
    { icon: '🗄️', title: 'Database Upgrade', desc: 'Migrasi dari CSV ke PostgreSQL + Elasticsearch.', priority: 'medium' },
    { icon: '👤', title: 'User Management', desc: 'Sistem login dengan role Admin, Analyst, dan Public viewer.', priority: 'low' },
    { icon: '🌐', title: 'Network Analysis', desc: 'Analisis penyebaran opini & influencer menggunakan NetworkX.', priority: 'low' },
    { icon: '📤', title: 'Export PDF & Excel', desc: 'Laporan otomatis dalam format PDF dan spreadsheet.', priority: 'low' },
    { icon: '☁️', title: 'Cloud Deployment', desc: 'Deploy ke Vercel (frontend) + VPS/Docker (backend).', priority: 'low' },
];

// ==================== DEPLOYMENT OPTIONS ====================
const deploymentOptions = [
    { component: 'Frontend', platform: 'Vercel / Netlify', icon: '🌐' },
    { component: 'Backend API', platform: 'VPS / Docker Container', icon: '🖧' },
    { component: 'Scraper Jobs', platform: 'Cron Job / Task Scheduler', icon: '⏰' },
    { component: 'Data Storage', platform: 'Server Storage / PostgreSQL', icon: '💾' },
];

export default function EvaluasiPage() {
    const { data, ytData, twData, igData, loading } = useData();
    const [activeTab, setActiveTab] = useState('architecture');

    // Calculate accuracy from evaluation samples
    const accuracy = useMemo(() => {
        const correct = evaluationSamples.filter(s => s.correct).length;
        const total = evaluationSamples.length;
        return { correct, total, pct: Math.round(correct / total * 100) };
    }, []);

    // Confusion matrix
    const confusionMatrix = useMemo(() => {
        const matrix = { Positif: { Positif: 0, Negatif: 0, Netral: 0 }, Negatif: { Positif: 0, Negatif: 0, Netral: 0 }, Netral: { Positif: 0, Negatif: 0, Netral: 0 } };
        evaluationSamples.forEach(s => {
            matrix[s.manual][s.predicted]++;
        });
        return matrix;
    }, []);

    // Per-class metrics
    const classMetrics = useMemo(() => {
        const labels = ['Positif', 'Negatif', 'Netral'];
        return labels.map(label => {
            const tp = confusionMatrix[label][label];
            const fp = labels.reduce((s, l) => s + (l !== label ? confusionMatrix[l][label] : 0), 0);
            const fn = labels.reduce((s, l) => s + (l !== label ? confusionMatrix[label][l] : 0), 0);
            const precision = tp + fp > 0 ? (tp / (tp + fp) * 100).toFixed(0) : 0;
            const recall = tp + fn > 0 ? (tp / (tp + fn) * 100).toFixed(0) : 0;
            const f1 = precision > 0 && recall > 0 ? (2 * precision * recall / (Number(precision) + Number(recall))).toFixed(0) : 0;
            return { label, tp, fp, fn, precision, recall, f1 };
        });
    }, [confusionMatrix]);

    // Accuracy bar chart
    const accuracyChartData = {
        labels: classMetrics.map(m => m.label),
        datasets: [
            { label: 'Precision (%)', data: classMetrics.map(m => m.precision), backgroundColor: 'rgba(99, 102, 241, 0.7)', borderRadius: 4 },
            { label: 'Recall (%)', data: classMetrics.map(m => m.recall), backgroundColor: 'rgba(16, 185, 129, 0.7)', borderRadius: 4 },
            { label: 'F1-Score (%)', data: classMetrics.map(m => m.f1), backgroundColor: 'rgba(245, 158, 11, 0.7)', borderRadius: 4 },
        ],
    };
    const accuracyChartOptions = {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'top', align: 'end', labels: { color: '#9ca3af', usePointStyle: true, pointStyleWidth: 8, padding: 16, font: { size: 11 } } } },
        scales: {
            x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } } },
            y: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#6b7280', font: { size: 10 } }, min: 0, max: 100 },
        },
    };

    const tabs = [
        { id: 'architecture', label: '🏗️ Arsitektur', title: 'System Architecture' },
        { id: 'methodology', label: '🔬 Metodologi', title: 'Sentiment Pipeline' },
        { id: 'evaluation', label: '📈 Evaluasi', title: 'Accuracy Evaluation' },
        { id: 'keywords', label: '🔑 Keywords', title: 'Keyword Strategy' },
        { id: 'limitations', label: '⚠️ Limitasi', title: 'Limitations & Future' },
    ];

    if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div></div>;

    return (
        <div className="space-y-6">
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                <h1 className="text-xl md:text-2xl font-bold text-white">Evaluasi & Metodologi</h1>
                <p className="text-sm text-gray-500 mt-1">Arsitektur sistem, metodologi analisis, evaluasi akurasi, dan roadmap pengembangan</p>
            </motion.div>

            {/* Tab Navigation */}
            <div className="flex flex-wrap gap-2">
                {tabs.map(tab => (
                    <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${activeTab === tab.id
                            ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                            : 'bg-white/[0.03] text-gray-400 border border-white/5 hover:bg-white/[0.06] hover:text-white'
                        }`}>
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* ==================== ARCHITECTURE TAB ==================== */}
            {activeTab === 'architecture' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    {/* System Architecture Diagram */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-4">🏗️ Arsitektur Sistem SmartIKP</h3>
                        <div className="flex flex-col items-center gap-2 py-4">
                            {/* Visual flow */}
                            {[
                                { label: 'User / Browser', icon: '👤', color: 'bg-indigo-500/20 border-indigo-500/30 text-indigo-400' },
                                null, // arrow
                                { label: 'Frontend (React + Vite + Tailwind)', icon: '🖥️', color: 'bg-blue-500/20 border-blue-500/30 text-blue-400' },
                                null,
                                { label: 'Flask API Server (Port 5000)', icon: '⚡', color: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' },
                                null,
                                { label: 'Data Collection Layer', icon: '🕷️', color: 'bg-amber-500/20 border-amber-500/30 text-amber-400', sub: ['Scraper Twitter/X (Playwright)', 'Scraper Instagram (Playwright)', 'YouTube Data (CSV)'] },
                                null,
                                { label: 'Data Processing Layer', icon: '🧠', color: 'bg-pink-500/20 border-pink-500/30 text-pink-400', sub: ['Text Cleaning', 'Sentiment Analysis (Lexicon)', 'IKP Score Calculation'] },
                                null,
                                { label: 'CSV Storage → public/ folder', icon: '💾', color: 'bg-gray-500/20 border-gray-500/30 text-gray-400' },
                                null,
                                { label: 'Dashboard Visualization (Chart.js)', icon: '📊', color: 'bg-cyan-500/20 border-cyan-500/30 text-cyan-400' },
                            ].map((item, idx) => item === null ? (
                                <div key={idx} className="flex flex-col items-center">
                                    <div className="w-px h-4 bg-white/10" />
                                    <span className="text-gray-600 text-xs">▼</span>
                                    <div className="w-px h-4 bg-white/10" />
                                </div>
                            ) : (
                                <div key={idx} className={`w-full max-w-lg px-5 py-3 rounded-xl border text-center ${item.color}`}>
                                    <p className="text-xs font-semibold">{item.icon} {item.label}</p>
                                    {item.sub && (
                                        <div className="flex flex-wrap justify-center gap-2 mt-2">
                                            {item.sub.map(s => (
                                                <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-gray-400">{s}</span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Technology Stack Table */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-4">🛠️ Komponen Sistem</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {architectureLayers.map((layer, idx) => (
                                <motion.div key={layer.layer} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
                                    className="p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${layer.color} flex items-center justify-center`}>
                                            <span className="text-sm">{layer.icon}</span>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-white">{layer.layer}</p>
                                            <p className="text-[10px] text-indigo-400">{layer.tech}</p>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-gray-500">{layer.desc}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    {/* Deployment Options */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-4">☁️ Opsi Deployment</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/10">
                                        <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Komponen</th>
                                        <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Platform</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deploymentOptions.map((opt, i) => (
                                        <tr key={i} className="border-b border-white/5">
                                            <td className="py-2.5 px-3 text-xs text-white font-medium">{opt.icon} {opt.component}</td>
                                            <td className="py-2.5 px-3 text-xs text-gray-400">{opt.platform}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* ==================== METHODOLOGY TAB ==================== */}
            {activeTab === 'methodology' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    {/* Sentiment Analysis Pipeline */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-2">🔬 Pipeline Analisis Sentimen</h3>
                        <p className="text-xs text-gray-500 mb-6">10 tahap pemrosesan teks dari mentah hingga klasifikasi sentimen</p>
                        <div className="space-y-3">
                            {sentimentPipeline.map((step, idx) => (
                                <motion.div key={step.step} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}
                                    className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-indigo-500/20 transition-all group">
                                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                        <span className="text-sm">{step.icon}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] text-indigo-400 font-mono">Step {step.step}</span>
                                            <span className="text-xs font-semibold text-white">{step.label}</span>
                                        </div>
                                        <p className="text-[11px] text-gray-500 mt-0.5">{step.desc}</p>
                                        <code className="block mt-1.5 text-[10px] text-emerald-400 bg-emerald-500/5 px-2 py-1 rounded-lg font-mono break-all">
                                            {step.example}
                                        </code>
                                    </div>
                                    {idx < sentimentPipeline.length - 1 && (
                                        <div className="absolute left-9 bottom-0 translate-y-full w-px h-3 bg-white/5" />
                                    )}
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    {/* Scoring Formula */}
                    <div className="glass-card p-6 border-l-4 border-indigo-500/50">
                        <h3 className="text-sm font-semibold text-white mb-3">🧮 Rumus Scoring Sentimen</h3>
                        <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-dark-950 border border-white/5">
                                <p className="text-xs text-gray-400 mb-2">Formula utama:</p>
                                <code className="text-sm text-indigo-400 font-mono">Score = Σ(bobot kata positif) − Σ(bobot kata negatif)</code>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-center">
                                    <p className="text-lg font-bold text-emerald-400">Score &gt; 0</p>
                                    <p className="text-xs text-gray-400 mt-1">→ Positif ✅</p>
                                </div>
                                <div className="p-3 rounded-xl bg-gray-500/5 border border-gray-500/20 text-center">
                                    <p className="text-lg font-bold text-gray-400">Score = 0</p>
                                    <p className="text-xs text-gray-400 mt-1">→ Netral ➖</p>
                                </div>
                                <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/20 text-center">
                                    <p className="text-lg font-bold text-red-400">Score &lt; 0</p>
                                    <p className="text-xs text-gray-400 mt-1">→ Negatif ❌</p>
                                </div>
                            </div>
                            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                                <p className="text-xs text-gray-400 mb-2">Penanganan khusus:</p>
                                <ul className="space-y-1.5 text-[11px] text-gray-300">
                                    <li>• <strong className="text-white">Negation:</strong> Kata negasi (tidak, gak, bukan) membalik skor kata berikutnya</li>
                                    <li>• <strong className="text-white">Intensifier:</strong> Kata "sangat", "banget", "pisan" meningkatkan bobot ×1.5</li>
                                    <li>• <strong className="text-white">Conflict Resolution:</strong> Kata di 2 kamus, ambil bobot lebih kuat</li>
                                    <li>• <strong className="text-white">Emoji:</strong> 😀❤️🔥 = positif, 😡😢💔 = negatif</li>
                                    <li>• <strong className="text-white">Sunda:</strong> "alus", "hade", "sae" = positif; "goreng", "teu hade" = negatif</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Lexicon Info */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-3">📖 Komposisi Kamus Sentimen</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {[
                                { label: 'Kata Positif', count: '500+', color: 'text-emerald-400 bg-emerald-500/10' },
                                { label: 'Kata Negatif', count: '500+', color: 'text-red-400 bg-red-500/10' },
                                { label: 'Slang Indonesia', count: '300+', color: 'text-amber-400 bg-amber-500/10' },
                                { label: 'Kata Sunda', count: '50+', color: 'text-purple-400 bg-purple-500/10' },
                            ].map(item => (
                                <div key={item.label} className={`p-4 rounded-xl text-center ${item.color} border border-white/5`}>
                                    <p className="text-2xl font-bold">{item.count}</p>
                                    <p className="text-xs text-gray-400 mt-1">{item.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </motion.div>
            )}

            {/* ==================== EVALUATION TAB ==================== */}
            {activeTab === 'evaluation' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    {/* Accuracy Score */}
                    <div className="glass-card p-6 border-l-4 border-emerald-500/50">
                        <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center">
                                <span className="text-3xl font-black text-emerald-400">{accuracy.pct}%</span>
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-white">Akurasi Sistem Sentimen</h3>
                                <p className="text-xs text-gray-400 mt-1">
                                    {accuracy.correct} dari {accuracy.total} sampel diprediksi dengan benar
                                </p>
                                <p className="text-[10px] text-gray-600 mt-1">
                                    Metode: Manual labeling vs prediksi sistem pada data sampel acak
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Per-Class Metrics Chart */}
                    <ChartCard title="📊 Precision, Recall & F1-Score" subtitle="Metrik evaluasi per kelas sentimen" delay={0.1}>
                        <div className="h-48"><Bar data={accuracyChartData} options={accuracyChartOptions} /></div>
                    </ChartCard>

                    {/* Confusion Matrix */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-4">🧮 Confusion Matrix</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full max-w-lg mx-auto text-sm">
                                <thead>
                                    <tr>
                                        <th className="text-xs text-gray-400 font-medium py-2 px-3"></th>
                                        <th className="text-xs text-gray-400 font-medium py-2 px-3 text-center" colSpan={3}>Prediksi Sistem</th>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <th className="text-xs text-gray-400 font-medium py-2 px-3 text-left">Label Manual</th>
                                        <th className="text-xs text-emerald-400 font-medium py-2 px-3 text-center">Positif</th>
                                        <th className="text-xs text-red-400 font-medium py-2 px-3 text-center">Negatif</th>
                                        <th className="text-xs text-gray-400 font-medium py-2 px-3 text-center">Netral</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {['Positif', 'Negatif', 'Netral'].map(label => (
                                        <tr key={label} className="border-b border-white/5">
                                            <td className={`py-3 px-3 text-xs font-medium ${label === 'Positif' ? 'text-emerald-400' : label === 'Negatif' ? 'text-red-400' : 'text-gray-400'}`}>{label}</td>
                                            {['Positif', 'Negatif', 'Netral'].map(pred => (
                                                <td key={pred} className={`py-3 px-3 text-center text-sm font-bold ${label === pred ? 'text-white bg-indigo-500/10' : confusionMatrix[label][pred] > 0 ? 'text-red-400' : 'text-gray-600'}`}>
                                                    {confusionMatrix[label][pred]}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="text-[10px] text-gray-600 text-center mt-3">Diagonal (cerah) = prediksi benar | Off-diagonal (merah) = prediksi salah</p>
                    </div>

                    {/* Evaluation Samples Table */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-4">📋 Sampel Evaluasi ({evaluationSamples.length} data)</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/10">
                                        <th className="text-left text-xs text-gray-400 font-medium py-2 px-2">#</th>
                                        <th className="text-left text-xs text-gray-400 font-medium py-2 px-2">Teks</th>
                                        <th className="text-center text-xs text-gray-400 font-medium py-2 px-2">Label Manual</th>
                                        <th className="text-center text-xs text-gray-400 font-medium py-2 px-2">Prediksi</th>
                                        <th className="text-center text-xs text-gray-400 font-medium py-2 px-2">Hasil</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {evaluationSamples.map((sample, idx) => (
                                        <tr key={idx} className={`border-b border-white/5 ${!sample.correct ? 'bg-red-500/5' : ''}`}>
                                            <td className="py-2 px-2 text-[10px] text-gray-600">{idx + 1}</td>
                                            <td className="py-2 px-2 text-xs text-gray-300 max-w-xs truncate">{sample.text}</td>
                                            <td className="py-2 px-2 text-center">
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${sample.manual === 'Positif' ? 'bg-emerald-500/20 text-emerald-400' : sample.manual === 'Negatif' ? 'bg-red-500/20 text-red-400' : 'bg-gray-500/20 text-gray-400'}`}>
                                                    {sample.manual}
                                                </span>
                                            </td>
                                            <td className="py-2 px-2 text-center">
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${sample.predicted === 'Positif' ? 'bg-emerald-500/20 text-emerald-400' : sample.predicted === 'Negatif' ? 'bg-red-500/20 text-red-400' : 'bg-gray-500/20 text-gray-400'}`}>
                                                    {sample.predicted}
                                                </span>
                                            </td>
                                            <td className="py-2 px-2 text-center text-sm">{sample.correct ? '✅' : '❌'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Per-Class Metrics Table */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-4">📈 Metrik Per Kelas</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/10">
                                        <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Kelas</th>
                                        <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">True Positive</th>
                                        <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">Precision</th>
                                        <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">Recall</th>
                                        <th className="text-center text-xs text-gray-400 font-medium py-2 px-3">F1-Score</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {classMetrics.map(m => (
                                        <tr key={m.label} className="border-b border-white/5">
                                            <td className={`py-2.5 px-3 text-xs font-medium ${m.label === 'Positif' ? 'text-emerald-400' : m.label === 'Negatif' ? 'text-red-400' : 'text-gray-400'}`}>{m.label}</td>
                                            <td className="py-2.5 px-3 text-center text-xs text-white">{m.tp}</td>
                                            <td className="py-2.5 px-3 text-center text-xs text-indigo-400 font-bold">{m.precision}%</td>
                                            <td className="py-2.5 px-3 text-center text-xs text-emerald-400 font-bold">{m.recall}%</td>
                                            <td className="py-2.5 px-3 text-center text-xs text-amber-400 font-bold">{m.f1}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="mt-4 p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/10">
                            <p className="text-[11px] text-gray-300">
                                <strong className="text-white">Formula:</strong> Precision = TP/(TP+FP) &nbsp;|&nbsp; Recall = TP/(TP+FN) &nbsp;|&nbsp; F1 = 2×(P×R)/(P+R) &nbsp;|&nbsp; Accuracy = benar/total × 100%
                            </p>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* ==================== KEYWORDS TAB ==================== */}
            {activeTab === 'keywords' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-2">🔑 Strategi Keyword & Hashtag</h3>
                        <p className="text-xs text-gray-500 mb-4">Keyword yang digunakan untuk mengumpulkan data dari setiap platform</p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/10">
                                        <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Keyword / Hashtag</th>
                                        <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Tujuan Analisis</th>
                                        <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Platform</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {keywordStrategy.map((kw, i) => (
                                        <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                            <td className="py-2.5 px-3 text-xs text-white font-medium">{kw.keyword}</td>
                                            <td className="py-2.5 px-3 text-xs text-gray-400">{kw.purpose}</td>
                                            <td className="py-2.5 px-3 text-xs text-indigo-400">{kw.platform}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Ethical Consideration */}
                    <div className="glass-card p-6 border-l-4 border-emerald-500/50">
                        <h3 className="text-sm font-semibold text-white mb-3">🛡️ Etika & Keamanan Data</h3>
                        <div className="space-y-2">
                            {[
                                'Sistem hanya mengambil data yang bersifat publik (public posts & comments)',
                                'Tidak menyimpan data pribadi sensitif (password, email, nomor HP)',
                                'Data digunakan semata-mata untuk analisis kebijakan komunikasi publik',
                                'Username ditampilkan untuk konteks analisis, bukan untuk targeting individu',
                                'Sistem mematuhi terms of service masing-masing platform',
                                'Data disimpan secara lokal, tidak diunggah ke server pihak ketiga',
                            ].map((item, i) => (
                                <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                                    <span className="text-emerald-400 mt-0.5 flex-shrink-0">✓</span>
                                    <p className="text-xs text-gray-300">{item}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </motion.div>
            )}

            {/* ==================== LIMITATIONS TAB ==================== */}
            {activeTab === 'limitations' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                    {/* Limitations */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-4">⚠️ Keterbatasan Sistem</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {limitations.map((lim, idx) => (
                                <motion.div key={idx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
                                    className="p-4 rounded-xl bg-red-500/5 border border-red-500/10 hover:border-red-500/20 transition-all">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-lg">{lim.icon}</span>
                                        <h4 className="text-xs font-semibold text-white">{lim.title}</h4>
                                    </div>
                                    <p className="text-[11px] text-gray-400">{lim.desc}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    {/* Future Development */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-white mb-4">🚀 Rencana Pengembangan (Future Work)</h3>
                        <div className="space-y-3">
                            {futureDev.map((item, idx) => (
                                <motion.div key={idx} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}
                                    className={`p-4 rounded-xl border ${item.priority === 'high' ? 'border-red-500/20 bg-red-500/5' : item.priority === 'medium' ? 'border-amber-500/20 bg-amber-500/5' : 'border-blue-500/20 bg-blue-500/5'
                                    } hover:scale-[1.01] transition-all`}>
                                    <div className="flex items-center gap-3">
                                        <span className="text-xl">{item.icon}</span>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-xs font-semibold text-white">{item.title}</h4>
                                                <span className={`text-[9px] px-2 py-0.5 rounded-full font-medium ${item.priority === 'high' ? 'bg-red-500/20 text-red-400'
                                                    : item.priority === 'medium' ? 'bg-amber-500/20 text-amber-400'
                                                        : 'bg-blue-500/20 text-blue-400'
                                                    }`}>
                                                    {item.priority === 'high' ? 'Prioritas Tinggi' : item.priority === 'medium' ? 'Sedang' : 'Rendah'}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-gray-400 mt-0.5">{item.desc}</p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    {/* License */}
                    <div className="glass-card p-6 border-l-4 border-purple-500/50">
                        <h3 className="text-sm font-semibold text-white mb-2">📜 Lisensi</h3>
                        <p className="text-xs text-gray-400">
                            Proyek ini dikembangkan untuk keperluan <strong className="text-white">riset dan edukasi</strong>.
                            Digunakan sebagai sistem monitoring komunikasi publik untuk Dinas Komunikasi dan Informatika Kabupaten Purwakarta.
                        </p>
                        <div className="mt-3 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5">
                            <code className="text-[11px] text-indigo-400 font-mono">MIT License — For research and educational purposes</code>
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    );
}
