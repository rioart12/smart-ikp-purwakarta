import { useEffect, useState, useRef } from 'react';

export default function AnimatedCounter({ value, duration = 1200, suffix = '', prefix = '' }) {
    const [display, setDisplay] = useState('0');
    const prevValue = useRef(0);

    useEffect(() => {
        // Parse numeric value
        const numStr = String(value || '0');
        let target = 0;
        let finalSuffix = suffix;

        if (numStr.endsWith('M')) {
            target = parseFloat(numStr) * 1000000;
            finalSuffix = 'M';
        } else if (numStr.endsWith('K')) {
            target = parseFloat(numStr) * 1000;
            finalSuffix = 'K';
        } else {
            target = parseFloat(numStr.replace(/[^0-9.]/g, '')) || 0;
        }

        const start = prevValue.current;
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
            const current = start + (target - start) * eased;

            // Format output
            if (finalSuffix === 'M') {
                setDisplay((current / 1000000).toFixed(1) + 'M');
            } else if (finalSuffix === 'K') {
                setDisplay((current / 1000).toFixed(1) + 'K');
            } else {
                setDisplay(Math.round(current).toLocaleString('id-ID'));
            }

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                prevValue.current = target;
                // Use original formatted value at the end
                setDisplay(numStr);
            }
        };

        requestAnimationFrame(animate);
    }, [value, duration]);

    return <span>{prefix}{display}{suffix && !String(value).includes(suffix) ? suffix : ''}</span>;
}
