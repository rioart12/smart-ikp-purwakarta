import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter';

export default function StatCard({ title, value, subtitle, icon: Icon, color, glowClass, delay = 0 }) {
    const colorMap = {
        blue: 'from-indigo-500 to-blue-600',
        green: 'from-emerald-500 to-green-600',
        red: 'from-red-500 to-rose-600',
        orange: 'from-amber-500 to-orange-600',
        purple: 'from-purple-500 to-violet-600',
        cyan: 'from-cyan-500 to-teal-600',
        pink: 'from-pink-500 to-rose-500',
        sky: 'from-sky-400 to-blue-500',
    };

    const bgGlow = {
        blue: 'bg-indigo-500/5',
        green: 'bg-emerald-500/5',
        red: 'bg-red-500/5',
        orange: 'bg-amber-500/5',
        purple: 'bg-purple-500/5',
        cyan: 'bg-cyan-500/5',
        pink: 'bg-pink-500/5',
        sky: 'bg-sky-500/5',
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay }}
            className={`glass-card p-5 ${glowClass || ''} group hover:scale-[1.02] transition-transform`}
        >
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">{title}</p>
                    <h3 className="text-2xl font-bold text-white mt-1">
                        <AnimatedCounter value={value} />
                    </h3>
                    {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
                </div>
                {Icon && (
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorMap[color] || colorMap.blue} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                        <Icon className="text-white text-lg" />
                    </div>
                )}
            </div>
            {/* Decorative bottom bar */}
            <div className="mt-3 h-0.5 rounded-full overflow-hidden bg-white/5">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '60%' }}
                    transition={{ duration: 1.2, delay: delay + 0.3, ease: 'easeOut' }}
                    className={`h-full rounded-full bg-gradient-to-r ${colorMap[color] || colorMap.blue} opacity-50`}
                />
            </div>
        </motion.div>
    );
}
