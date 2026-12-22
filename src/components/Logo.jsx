import { motion } from 'framer-motion';

export default function Logo({ size = 'md', showText = true, animated = true }) {
    const sizes = {
        sm: { icon: 'w-10 h-10', text: 'text-base', sub: 'text-[9px]' },
        md: { icon: 'w-14 h-14', text: 'text-lg', sub: 'text-[10px]' },
        lg: { icon: 'w-20 h-20', text: 'text-2xl', sub: 'text-xs' },
        xl: { icon: 'w-28 h-28', text: 'text-4xl', sub: 'text-sm' },
    };

    const s = sizes[size] || sizes.md;

    const iconContent = (
        <div className={`${s.icon} rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden`}>
            <img
                src="/logo-diskominfo.png"
                alt="Diskominfo Purwakarta"
                className="w-full h-full object-contain"
            />
        </div>
    );

    return (
        <div className="flex items-center gap-3">
            {animated ? (
                <motion.div
                    whileHover={{ scale: 1.05, rotate: 3 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                >
                    {iconContent}
                </motion.div>
            ) : iconContent}
            {showText && (
                <div>
                    <h1 className={`${s.text} font-bold gradient-text whitespace-nowrap tracking-tight`}>
                        SmartIKP
                    </h1>
                    <p className={`${s.sub} text-gray-500 -mt-0.5 whitespace-nowrap`}>
                        Diskominfo Purwakarta
                    </p>
                </div>
            )}
        </div>
    );
}
