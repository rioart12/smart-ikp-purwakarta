import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
    const currentYear = new Date().getFullYear();

    const links = [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Analisis Sentimen', to: '/dashboard/sentimen' },
        { label: 'Topik Publik', to: '/dashboard/topik' },
        { label: 'Laporan IKP', to: '/dashboard/laporan' },
        { label: 'Tentang', to: '/tentang' },
    ];

    return (
        <footer className="relative mt-auto border-t border-white/5">
            {/* Gradient top border */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />

            <div className="max-w-7xl mx-auto px-6 py-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Brand */}
                    <div>
                        <Logo size="md" animated={false} />
                        <p className="text-sm text-gray-500 mt-3 max-w-xs leading-relaxed">
                            Sistem monitoring kualitas informasi dan komunikasi publik berbasis AI
                            untuk Kabupaten Purwakarta.
                        </p>
                    </div>

                    {/* Links */}
                    <div>
                        <h4 className="text-sm font-semibold text-white mb-3">Navigasi</h4>
                        <ul className="space-y-2">
                            {links.map(link => (
                                <li key={link.to}>
                                    <Link
                                        to={link.to}
                                        className="text-sm text-gray-500 hover:text-indigo-400 transition-colors"
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h4 className="text-sm font-semibold text-white mb-3">Kontak</h4>
                        <ul className="space-y-2 text-sm text-gray-500">
                            <li className="flex items-center gap-2">
                                <span>🏛️</span>
                                <span>Diskominfo Kab. Purwakarta</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <span>📍</span>
                                <span>Jl. Gandanegara No.25, Purwakarta</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <span>🌐</span>
                                <a href="https://purwakartakab.go.id" target="_blank" rel="noopener noreferrer"
                                    className="hover:text-indigo-400 transition-colors">
                                    purwakartakab.go.id
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <p className="text-xs text-gray-600">
                        © {currentYear} SmartIKP — Dinas Komunikasi dan Informatika Kabupaten Purwakarta
                    </p>
                    <div className="flex items-center gap-4 text-xs text-gray-600">
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            Sistem Aktif
                        </span>
                        <span>v2.0</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
