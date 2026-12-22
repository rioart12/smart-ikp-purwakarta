export default function SentimentBadge({ sentiment, size = 'sm' }) {
    const config = {
        positif: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/20', label: 'Positif' },
        negatif: { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/20', label: 'Negatif' },
        netral: { bg: 'bg-gray-500/15', text: 'text-gray-400', border: 'border-gray-500/20', label: 'Netral' },
        mixed: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/20', label: 'Campuran' },
    };

    const sizeClass = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-3 py-1';
    const c = config[sentiment] || config.netral;

    return (
        <span className={`inline-flex items-center rounded-full border ${c.bg} ${c.text} ${c.border} ${sizeClass} font-medium`}>
            <span className={`w-1.5 h-1.5 rounded-full ${c.text.replace('text', 'bg').replace('-400', '-500')} mr-1.5`}></span>
            {c.label}
        </span>
    );
}
