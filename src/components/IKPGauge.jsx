import { useEffect, useState } from 'react';
import { getScoreColor, getScoreLabel } from '../utils/analytics';

export default function IKPGauge({ score, size = 180 }) {
    const [animatedScore, setAnimatedScore] = useState(0);

    useEffect(() => {
        const duration = 1500;
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(eased * score);
            setAnimatedScore(current);
            if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
    }, [score]);

    const color = getScoreColor(score);
    const label = getScoreLabel(score);
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (circumference * 0.75 * animatedScore) / 100;
    const center = size / 2;

    // Tick marks at 0, 25, 50, 75, 100
    const ticks = [0, 25, 50, 75, 100];
    const startAngle = 135; // matches rotate(135)
    const totalAngle = 270; // 0.75 of full circle

    // Determine glow class based on score
    const glowClass = score < 40 ? 'pulse-glow-red' : score < 60 ? 'pulse-glow-amber' : '';

    return (
        <div className={`ikp-gauge flex flex-col items-center ${glowClass}`} style={{ width: size, height: size, borderRadius: '50%' }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <defs>
                    <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={color} />
                        <stop offset="100%" stopColor={color} stopOpacity="0.5" />
                    </linearGradient>
                    <filter id="glow">
                        <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                    <filter id="glowStrong">
                        <feGaussianBlur stdDeviation="6" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>

                {/* Background arc */}
                <circle
                    className="gauge-bg"
                    cx={center}
                    cy={center}
                    r={radius}
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * 0.25}
                    transform={`rotate(135 ${center} ${center})`}
                />

                {/* Tick marks */}
                {ticks.map((tick) => {
                    const angle = startAngle + (tick / 100) * totalAngle;
                    const rad = (angle * Math.PI) / 180;
                    const innerR = radius - 8;
                    const outerR = radius + 4;
                    const x1 = center + innerR * Math.cos(rad);
                    const y1 = center + innerR * Math.sin(rad);
                    const x2 = center + outerR * Math.cos(rad);
                    const y2 = center + outerR * Math.sin(rad);

                    // Label position
                    const labelR = radius + 14;
                    const lx = center + labelR * Math.cos(rad);
                    const ly = center + labelR * Math.sin(rad);

                    return (
                        <g key={tick}>
                            <line
                                x1={x1} y1={y1} x2={x2} y2={y2}
                                stroke="rgba(255,255,255,0.15)"
                                strokeWidth={tick % 50 === 0 ? 2 : 1}
                            />
                            {(tick === 0 || tick === 50 || tick === 100) && (
                                <text
                                    x={lx} y={ly}
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fill="rgba(255,255,255,0.25)"
                                    fontSize="8"
                                    fontFamily="Inter"
                                >
                                    {tick}
                                </text>
                            )}
                        </g>
                    );
                })}

                {/* Filled arc */}
                <circle
                    className="gauge-fill"
                    cx={center}
                    cy={center}
                    r={radius}
                    stroke="url(#gaugeGradient)"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    transform={`rotate(135 ${center} ${center})`}
                    filter={score < 50 ? "url(#glowStrong)" : "url(#glow)"}
                />

                {/* Score text */}
                <text
                    x={center}
                    y={center - 8}
                    textAnchor="middle"
                    fill="white"
                    fontSize="36"
                    fontWeight="800"
                    fontFamily="Inter"
                >
                    {animatedScore}
                </text>

                {/* Label */}
                <text
                    x={center}
                    y={center + 14}
                    textAnchor="middle"
                    fill={color}
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="Inter"
                >
                    {label}
                </text>

                {/* Unit */}
                <text
                    x={center}
                    y={center + 30}
                    textAnchor="middle"
                    fill="#666"
                    fontSize="10"
                    fontFamily="Inter"
                >
                    Skor IKP
                </text>
            </svg>
        </div>
    );
}
