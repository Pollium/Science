export interface Palette{
    deep: string;
    mid: string;
    light: string;
    streak: string;
}

interface Streak{
    left: string;
    width: number;
    opacity: number;
}

const STREAKS: Streak[] = [
    { left: '30%', width: 2, opacity: 0.55 },
    { left: '42%', width: 1, opacity: 0.35 },
    { left: '51%', width: 3, opacity: 0.4 },
    { left: '63%', width: 1, opacity: 0.6 },
    { left: '72%', width: 2, opacity: 0.3 },
    { left: '84%', width: 4, opacity: 0.25 }
];

const NOISE = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.15' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type='linear' slope='2.4' intercept='-0.7'/%3E%3CfeFuncG type='linear' slope='2.4' intercept='-0.7'/%3E%3CfeFuncB type='linear' slope='2.4' intercept='-0.7'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")";

const Grain = ({ palette }: { palette: Palette }) => (
    <span aria-hidden='true' className='absolute inset-0 overflow-hidden' style={{ background: `linear-gradient(135deg, ${palette.deep} 0%, ${palette.mid} 55%, ${palette.light} 100%)` }}>
        <span className='absolute inset-0' style={{ background: `radial-gradient(70% 90% at 78% 20%, ${palette.light}aa 0%, transparent 70%)` }} />
        <span className='grain-streaks absolute -inset-x-[20%] -inset-y-1/2 rotate-[28deg]'>
            {STREAKS.map((streak) => (
                <span key={streak.left} className='absolute inset-y-0 blur-[0.5px]' style={{ left: streak.left, width: streak.width, opacity: streak.opacity, background: `linear-gradient(180deg, transparent 8%, ${palette.streak} 46%, transparent 86%)` }} />
            ))}
        </span>
        <span className='absolute inset-0 opacity-80 mix-blend-overlay' style={{ backgroundImage: NOISE }} />
        <span className='absolute inset-0 opacity-30 mix-blend-soft-light' style={{ backgroundImage: NOISE, backgroundPosition: '110px 70px' }} />
    </span>
);

export default Grain;
