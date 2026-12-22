import { motion } from 'framer-motion';

export default function ChartCard({ title, subtitle, children, delay = 0, className = '' }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay }}
            className={`glass-card p-5 ${className}`}
        >
            {(title || subtitle) && (
                <div className="mb-4">
                    {title && <h3 className="text-sm font-semibold text-white">{title}</h3>}
                    {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
                </div>
            )}
            {children}
        </motion.div>
    );
}
