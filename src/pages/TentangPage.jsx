import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { HiOutlineArrowRight, HiOutlineAcademicCap, HiOutlineBeaker, HiOutlineCpuChip, HiOutlineChartBarSquare, HiOutlineShieldCheck, HiOutlineRocketLaunch, HiOutlineExclamationTriangle } from 'react-icons/hi2';
import Logo from '../components/Logo';
import Footer from '../components/Footer';

const methods = [
    {
        icon: HiOutlineBeaker,
        title: 'Pengumpulan Data',
        desc: 'Scraping data dari YouTube, Twitter/X, dan Instagram menggunakan Playwright (headless browser) dengan filter konteks Purwakarta. Didukung cookie-based auth & anti-detection.',
        detail: 'Menggunakan keyword: "Purwakarta", "Pemkab Purwakarta", "Diskominfo Purwakarta", dll. Scraper berjalan otomatis via scheduler dengan interval yang dikonfigurasi.',
        color: 'from-sky-500 to-blue-600',
    },
    {
        icon: HiOutlineCpuChip,
        title: 'Text Processing & Cleaning',
        desc: 'Pembersihan data teks dari noise, normalisasi bahasa gaul/slang (300+ kata), deteksi bahasa, dan filtering komentar tidak relevan/spam.',
        detail: 'Pipeline: lowercase → hapus URL/mention/hashtag → normalisasi slang → stemming → tokenisasi → filter stopwords → deduplikasi.',
        color: 'from-emerald-500 to-teal-600',
    },
    {
        icon: HiOutlineAcademicCap,
        title: 'Analisis Sentimen Lexicon',
        desc: 'Analisis sentimen berbasis lexicon Indonesia yang diperkaya dengan kata Sunda, slang sosmed, emoji, dan konteks lokal Purwakarta.',
        detail: 'Lexicon berisi 2000+ kata positif, 2000+ negatif dari TSV + custom slang 300+ kata + bahasa Sunda. Scoring: Σ(positif) - Σ(negatif) dengan bobot negasi.',
        color: 'from-amber-500 to-orange-600',
    },
    {
        icon: HiOutlineChartBarSquare,
        title: 'Visualisasi & Pelaporan',
        desc: 'Dashboard interaktif dengan Chart.js, gauge IKP, wordcloud, tren sentimen, radar chart, dan rekomendasi otomatis berbasis AI.',
        detail: 'IKP Score dihitung 4 komponen: Keterjangkauan (views/likes), Respons Publik (komentar), Kejelasan Informasi (sentimen positif), Penanganan Isu (rasio negatif).',
        color: 'from-pink-500 to-rose-600',
    },
];

const keywords = [
    { keyword: 'Purwakarta', platform: 'Semua', purpose: 'Konteks umum daerah' },
    { keyword: 'Pemkab Purwakarta', platform: 'Semua', purpose: 'Pemerintah kabupaten' },
    { keyword: 'Diskominfo Purwakarta', platform: 'Semua', purpose: 'Dinas terkait' },
    { keyword: 'Bupati Purwakarta', platform: 'Twitter/X', purpose: 'Pejabat daerah' },
    { keyword: 'DPRD Purwakarta', platform: 'Twitter/X', purpose: 'Legislatif daerah' },
    { keyword: 'Infrastruktur Purwakarta', platform: 'Semua', purpose: 'Pembangunan fisik' },
    { keyword: 'Pendidikan Purwakarta', platform: 'Semua', purpose: 'Sektor pendidikan' },
    { keyword: 'Kesehatan Purwakarta', platform: 'Semua', purpose: 'Sektor kesehatan' },
    { keyword: 'Wisata Purwakarta', platform: 'Instagram', purpose: 'Pariwisata daerah' },
    { keyword: 'RSUD Purwakarta', platform: 'Semua', purpose: 'Layanan kesehatan' },
    { keyword: 'Kecamatan Purwakarta', platform: 'Semua', purpose: 'Wilayah administratif' },
    { keyword: 'Pelayanan Purwakarta', platform: 'Semua', purpose: 'Kualitas layanan publik' },
];

const limitations = [
    { title: 'Keterbatasan Lexicon', desc: 'Lexicon berbasis kata kunci tidak dapat menangani sarkasme, ironi, atau konteks implisit. Contoh: "bagus sekali pelayanannya" bisa bermakna sarkastik.', icon: '📝' },
    { title: 'Rate Limiting Platform', desc: 'Twitter/X dan Instagram menerapkan rate limit yang membatasi jumlah data yang bisa dikumpulkan per sesi. Diperlukan jeda antar request.', icon: '⏱️' },
    { title: 'Bias Data', desc: 'Data hanya dari 2 platform (Twitter & Instagram). Tidak mencakup Facebook, TikTok, portal berita, atau aspirasi offline masyarakat.', icon: '⚖️' },
    { title: 'Bahasa Campuran', desc: 'Teks sosial media sering mencampur bahasa Indonesia, Sunda, Inggris, dan slang. Normalisasi belum 100% sempurna.', icon: '🌐' },
    { title: 'Tanpa Ground Truth', desc: 'Belum ada dataset berlabel manual dari annotator ahli untuk validasi sentimen secara ketat terhadap domain spesifik Purwakarta.', icon: '🎯' },
    { title: 'Ketergantungan Cookie', desc: 'Scraper bergantung pada session cookie yang bisa expire. Perlu re-login berkala untuk menjaga akses data.', icon: '🍪' },
];

const futureWork = [
    { title: 'IndoBERT Sentiment', desc: 'Migrasi dari lexicon ke model transformer IndoBERT untuk akurasi sentimen yang lebih tinggi', priority: 'Tinggi', icon: '🤖' },
    { title: 'Topic Modeling (LDA/BERTopic)', desc: 'Deteksi topik otomatis menggunakan Latent Dirichlet Allocation atau BERTopic', priority: 'Tinggi', icon: '📊' },
    { title: 'Real-Time Monitoring', desc: 'Dashboard live dengan WebSocket untuk update data secara real-time', priority: 'Sedang', icon: '⚡' },
    { title: 'Issue Detection Alert', desc: 'Sistem notifikasi otomatis ketika sentimen negatif melonjak di atas threshold', priority: 'Tinggi', icon: '🚨' },
    { title: 'Network Analysis', desc: 'Analisis jaringan interaksi antar akun untuk identifikasi influencer dan pola distribusi informasi', priority: 'Sedang', icon: '🕸️' },
    { title: 'Platform Expansion', desc: 'Integrasi TikTok, Facebook, dan portal berita daerah untuk cakupan data lebih luas', priority: 'Sedang', icon: '📱' },
    { title: 'Database Migration', desc: 'Migrasi dari CSV ke PostgreSQL/MongoDB untuk skalabilitas dan query yang lebih cepat', priority: 'Sedang', icon: '🗄️' },
    { title: 'User Management', desc: 'Sistem login multi-role (Admin, Viewer, Analyst) dengan JWT authentication', priority: 'Rendah', icon: '👥' },
    { title: 'Export PDF/Excel', desc: 'Export laporan dalam format PDF dan Excel dengan template profesional', priority: 'Tinggi', icon: '📄' },
    { title: 'Comparative Analysis', desc: 'Perbandingan IKP antar periode dan antar daerah untuk benchmarking', priority: 'Rendah', icon: '📈' },
];

const techStack = [
    { category: 'Frontend', items: ['React 19', 'Vite 6', 'Tailwind CSS 3', 'Chart.js', 'Framer Motion', 'React Router 7'] },
    { category: 'Backend', items: ['Python 3.10+', 'Flask', 'Playwright', 'Flask-CORS', 'SSE Streaming'] },
    { category: 'NLP', items: ['Lexicon-based Sentiment', 'Custom Slang Dictionary', 'Sundanese Lexicon', 'Emoji Detection', 'Negation Handling'] },
    { category: 'Data', items: ['CSV Pipeline', 'Auto-scheduler', 'Multi-platform Merge', 'Deduplication'] },
];

const team = [
    { name: 'Tim SmartIKP', role: 'Pengembang Sistem', emoji: '💻' },
    { name: 'Diskominfo Purwakarta', role: 'Pembina & Stakeholder', emoji: '🏛️' },
];

function TentangNavbar() {
    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-dark-950/90 backdrop-blur-xl border-b border-white/5">
            <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                <Link to="/">
                    <Logo size="md" />
                </Link>
                <div className="flex items-center gap-4">
                    <Link to="/" className="text-sm text-gray-400 hover:text-white transition-colors">
                        Beranda
                    </Link>
                    <Link
                        to="/dashboard"
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-medium hover:shadow-lg hover:shadow-indigo-500/25 hover:scale-105 transition-all"
                    >
                        Dashboard
                    </Link>
                </div>
            </div>
        </nav>
    );
}

export default function TentangPage() {
    const [expandedMethod, setExpandedMethod] = useState(null);

    return (
        <div className="min-h-screen bg-dark-950 bg-mesh relative flex flex-col">
            <TentangNavbar />

            {/* Hero */}
            <section className="relative px-6 pt-32 pb-16">
                <div className="absolute top-0 left-1/3 w-96 h-96 bg-indigo-500/8 rounded-full blur-3xl" />
                <div className="max-w-4xl mx-auto text-center relative z-10">
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-4">
                            Tentang SmartIKP v2.0
                        </span>
                        <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
                            Membangun <span className="gradient-text">Transparansi</span>
                            <br />Komunikasi Publik
                        </h1>
                        <p className="mt-6 text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
                            SmartIKP adalah sistem monitoring Indeks Kualitas Komunikasi Publik (IKP) berbasis kecerdasan buatan
                            yang dikembangkan untuk membantu Dinas Komunikasi dan Informatika Kabupaten Purwakarta
                            dalam mengukur dan meningkatkan kualitas komunikasi dengan masyarakat.
                        </p>
                    </motion.div>
                </div>
            </section>

            {/* What is IKP */}
            <section className="px-6 py-16">
                <div className="max-w-4xl mx-auto">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                        className="glass-card p-8 border-l-4 border-indigo-500/50">
                        <h2 className="text-xl font-bold text-white mb-3">📊 Apa itu IKP?</h2>
                        <p className="text-sm text-gray-300 leading-relaxed mb-4">
                            <strong className="text-white">Indeks Kualitas Komunikasi Publik (IKP)</strong> adalah instrumen pengukuran
                            yang digunakan untuk menilai efektivitas komunikasi antara pemerintah daerah dengan masyarakat.
                            IKP terdiri dari 4 komponen utama:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[
                                { label: 'Keterjangkauan Informasi', desc: 'Seberapa luas informasi dapat diakses masyarakat', icon: '📡', formula: 'f(views, likes, shares)' },
                                { label: 'Respons Publik', desc: 'Kualitas feedback dan partisipasi masyarakat', icon: '💬', formula: 'f(comments, replies, engagement)' },
                                { label: 'Kejelasan Informasi', desc: 'Tingkat kejelasan dan pemahaman konten', icon: '📝', formula: 'f(sentiment_positif / total)' },
                                { label: 'Penanganan Isu Publik', desc: 'Respon terhadap isu yang berkembang', icon: '🛡️', formula: 'f(1 - negatif_ratio)' },
                            ].map(item => (
                                <div key={item.label} className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5">
                                    <span className="text-lg mt-0.5">{item.icon}</span>
                                    <div>
                                        <p className="text-xs font-semibold text-white">{item.label}</p>
                                        <p className="text-[11px] text-gray-500 mt-0.5">{item.desc}</p>
                                        <p className="text-[10px] text-indigo-400/70 mt-0.5 font-mono">{item.formula}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 p-3 rounded-lg bg-indigo-500/5 border border-indigo-500/10">
                            <p className="text-[11px] text-indigo-300 font-mono text-center">
                                IKP Score = (Keterjangkauan + Respons + Kejelasan + Penanganan) / 4 × 100
                            </p>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* System Architecture */}
            <section className="px-6 py-16">
                <div className="max-w-5xl mx-auto">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
                        <h2 className="text-2xl sm:text-3xl font-bold text-white">
                            Arsitektur <span className="gradient-text">Sistem</span>
                        </h2>
                        <p className="text-gray-500 mt-3">Alur data dari sumber hingga menjadi insight di dashboard</p>
                    </motion.div>

                    {/* Architecture Flow */}
                    <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                        className="glass-card p-6 overflow-x-auto">
                        <div className="flex items-center justify-between min-w-[700px] gap-2">
                            {[
                                { label: 'Data Sources', items: ['Twitter/X', 'Instagram'], color: 'from-sky-500 to-blue-600', icon: '🌐' },
                                { label: 'Scraping Layer', items: ['Playwright', 'Cookie Auth'], color: 'from-violet-500 to-purple-600', icon: '🕷️' },
                                { label: 'Processing', items: ['Clean & Normalize', 'Dedup & Filter'], color: 'from-emerald-500 to-teal-600', icon: '⚙️' },
                                { label: 'Sentiment NLP', items: ['Lexicon Analysis', 'Score Calculation'], color: 'from-amber-500 to-orange-600', icon: '🧠' },
                                { label: 'Data Store', items: ['CSV Pipeline', 'Auto Deploy'], color: 'from-rose-500 to-pink-600', icon: '💾' },
                                { label: 'Frontend', items: ['React Dashboard', 'Chart.js Viz'], color: 'from-indigo-500 to-purple-600', icon: '📊' },
                            ].map((step, idx) => (
                                <div key={idx} className="flex items-center gap-2 flex-1">
                                    <div className="flex flex-col items-center text-center flex-1">
                                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${step.color} flex items-center justify-center text-lg shadow-lg`}>
                                            {step.icon}
                                        </div>
                                        <p className="text-[11px] font-semibold text-white mt-2">{step.label}</p>
                                        {step.items.map(item => (
                                            <p key={item} className="text-[9px] text-gray-500">{item}</p>
                                        ))}
                                    </div>
                                    {idx < 5 && <span className="text-gray-600 text-lg flex-shrink-0">→</span>}
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Tech Stack Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                        {techStack.map((cat, idx) => (
                            <motion.div key={cat.category} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                                transition={{ delay: idx * 0.1 }} className="glass-card p-4">
                                <h4 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-3">{cat.category}</h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {cat.items.map(item => (
                                        <span key={item} className="text-[10px] px-2 py-1 rounded-full bg-white/5 text-gray-300 border border-white/5">{item}</span>
                                    ))}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Methodology */}
            <section className="px-6 py-16">
                <div className="max-w-5xl mx-auto">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
                        <h2 className="text-2xl sm:text-3xl font-bold text-white">
                            Metodologi <span className="gradient-text">SmartIKP</span>
                        </h2>
                        <p className="text-gray-500 mt-3">Bagaimana data diproses dari awal hingga menjadi insight</p>
                    </motion.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {methods.map((method, idx) => (
                            <motion.div
                                key={method.title}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: idx * 0.1 }}
                                className="glass-card p-6 relative cursor-pointer hover:border-indigo-500/30 transition-all"
                                onClick={() => setExpandedMethod(expandedMethod === idx ? null : idx)}
                            >
                                <div className="absolute top-4 right-4 text-3xl font-black text-white/5">{idx + 1}</div>
                                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${method.color} flex items-center justify-center shadow-lg mb-4`}>
                                    <method.icon className="text-white text-lg" />
                                </div>
                                <h3 className="text-sm font-semibold text-white mb-2">{method.title}</h3>
                                <p className="text-xs text-gray-500 leading-relaxed">{method.desc}</p>
                                {expandedMethod === idx && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-3 pt-3 border-t border-white/5">
                                        <p className="text-[11px] text-indigo-300 leading-relaxed">{method.detail}</p>
                                    </motion.div>
                                )}
                                <p className="text-[10px] text-indigo-400/50 mt-2">Klik untuk detail →</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Keyword Strategy */}
            <section className="px-6 py-16">
                <div className="max-w-4xl mx-auto">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-8">
                        <h2 className="text-2xl sm:text-3xl font-bold text-white">
                            Strategi <span className="gradient-text">Keyword</span>
                        </h2>
                        <p className="text-gray-500 mt-3">Kata kunci yang digunakan untuk mengumpulkan data dari media sosial</p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="glass-card p-5 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/10">
                                    <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">#</th>
                                    <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Keyword</th>
                                    <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Platform</th>
                                    <th className="text-left text-xs text-gray-400 font-medium py-2 px-3">Tujuan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {keywords.map((kw, idx) => (
                                    <tr key={idx} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                        <td className="py-2 px-3 text-xs text-gray-500">{idx + 1}</td>
                                        <td className="py-2 px-3 text-xs text-white font-mono">{kw.keyword}</td>
                                        <td className="py-2 px-3">
                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400">{kw.platform}</span>
                                        </td>
                                        <td className="py-2 px-3 text-xs text-gray-400">{kw.purpose}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </motion.div>
                </div>
            </section>

            {/* Security & Ethics */}
            <section className="px-6 py-16">
                <div className="max-w-4xl mx-auto">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-8">
                        <HiOutlineShieldCheck className="text-4xl text-emerald-400 mx-auto mb-3" />
                        <h2 className="text-2xl sm:text-3xl font-bold text-white">
                            Keamanan & <span className="gradient-text">Etika Data</span>
                        </h2>
                    </motion.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            { title: 'Data Publik Only', desc: 'Hanya mengumpulkan data yang bersifat publik dan dapat diakses secara terbuka di media sosial', icon: '🌐' },
                            { title: 'Anonimisasi', desc: 'Username dan identitas personal di-hash atau dihapus dalam proses analisis sentimen', icon: '🔒' },
                            { title: 'No PII Storage', desc: 'Tidak menyimpan Personally Identifiable Information (PII) di database manapun', icon: '🛡️' },
                            { title: 'Rate Limiting Compliance', desc: 'Scraper mematuhi rate limit platform dan menerapkan delay antar request untuk menghindari abuse', icon: '⚖️' },
                            { title: 'Tujuan Riset', desc: 'Data digunakan semata-mata untuk analisis komunikasi publik Kabupaten Purwakarta', icon: '🎓' },
                            { title: 'CORS & API Security', desc: 'Backend API dilindungi Flask-CORS dengan whitelist origin yang dikonfigurasi', icon: '🔐' },
                        ].map((item, idx) => (
                            <motion.div key={idx} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                                transition={{ delay: idx * 0.05 }} className="flex items-start gap-3 p-4 rounded-xl glass-card">
                                <span className="text-lg">{item.icon}</span>
                                <div>
                                    <p className="text-xs font-semibold text-white">{item.title}</p>
                                    <p className="text-[11px] text-gray-500 mt-0.5">{item.desc}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Limitations */}
            <section className="px-6 py-16">
                <div className="max-w-4xl mx-auto">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-8">
                        <HiOutlineExclamationTriangle className="text-4xl text-amber-400 mx-auto mb-3" />
                        <h2 className="text-2xl sm:text-3xl font-bold text-white">
                            Keterbatasan <span className="gradient-text">Sistem</span>
                        </h2>
                        <p className="text-gray-500 mt-3">Hal-hal yang perlu diperhatikan dalam interpretasi hasil</p>
                    </motion.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {limitations.map((item, idx) => (
                            <motion.div key={idx} initial={{ opacity: 0, x: idx % 2 === 0 ? -20 : 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                                transition={{ delay: idx * 0.05 }} className="glass-card p-4 border-l-2 border-amber-500/30">
                                <div className="flex items-start gap-3">
                                    <span className="text-lg">{item.icon}</span>
                                    <div>
                                        <p className="text-xs font-semibold text-white">{item.title}</p>
                                        <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{item.desc}</p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Future Development */}
            <section className="px-6 py-16">
                <div className="max-w-5xl mx-auto">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-8">
                        <HiOutlineRocketLaunch className="text-4xl text-indigo-400 mx-auto mb-3" />
                        <h2 className="text-2xl sm:text-3xl font-bold text-white">
                            Pengembangan <span className="gradient-text">Masa Depan</span>
                        </h2>
                        <p className="text-gray-500 mt-3">Roadmap fitur yang direncanakan untuk versi selanjutnya</p>
                    </motion.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {futureWork.map((item, idx) => (
                            <motion.div key={idx} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                                transition={{ delay: idx * 0.05 }} className="glass-card p-4">
                                <div className="flex items-start gap-3">
                                    <span className="text-lg">{item.icon}</span>
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between">
                                            <p className="text-xs font-semibold text-white">{item.title}</p>
                                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-medium ${
                                                item.priority === 'Tinggi' ? 'bg-red-500/20 text-red-400' :
                                                item.priority === 'Sedang' ? 'bg-amber-500/20 text-amber-400' :
                                                'bg-blue-500/20 text-blue-400'
                                            }`}>{item.priority}</span>
                                        </div>
                                        <p className="text-[11px] text-gray-500 mt-1">{item.desc}</p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Team / Credits */}
            <section className="px-6 py-16">
                <div className="max-w-3xl mx-auto text-center">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-8">Tim & Kontributor</h2>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                            {team.map(member => (
                                <div key={member.name} className="glass-card p-6 w-full sm:w-64 text-center">
                                    <span className="text-4xl block mb-3">{member.emoji}</span>
                                    <p className="text-base font-semibold text-white">{member.name}</p>
                                    <p className="text-xs text-gray-500 mt-1">{member.role}</p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* License */}
            <section className="px-6 py-8">
                <div className="max-w-3xl mx-auto">
                    <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                        className="glass-card p-5 text-center border-t-2 border-indigo-500/20">
                        <p className="text-xs text-gray-400">
                            📜 <strong className="text-white">Lisensi:</strong> Sistem ini dikembangkan untuk keperluan riset dan pelayanan publik
                            Kabupaten Purwakarta. Penggunaan data dan analisis tunduk pada regulasi perlindungan data yang berlaku.
                        </p>
                        <p className="text-[10px] text-gray-600 mt-2">SmartIKP v2.0 — © 2024-2025 Tim SmartIKP & Diskominfo Purwakarta</p>
                    </motion.div>
                </div>
            </section>

            {/* CTA */}
            <section className="px-6 py-16">
                <div className="max-w-3xl mx-auto text-center">
                    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card p-10">
                        <h2 className="text-2xl font-bold text-white">Mulai Eksplorasi Data</h2>
                        <p className="text-gray-500 mt-2 text-sm">
                            Lihat analisis sentimen dan skor IKP Kabupaten Purwakarta secara langsung.
                        </p>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
                            <Link to="/dashboard"
                                className="group inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold hover:shadow-2xl hover:shadow-indigo-500/30 hover:scale-105 transition-all">
                                Buka Dashboard
                                <HiOutlineArrowRight className="group-hover:translate-x-1 transition-transform" />
                            </Link>
                            <Link to="/dashboard/evaluasi"
                                className="group inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 hover:text-white transition-all text-sm">
                                📊 Lihat Evaluasi
                                <HiOutlineArrowRight className="group-hover:translate-x-1 transition-transform" />
                            </Link>
                        </div>
                    </motion.div>
                </div>
            </section>

            <Footer />
        </div>
    );
}
