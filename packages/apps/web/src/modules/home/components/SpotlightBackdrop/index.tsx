import { Palette } from '@/modules/home/utils/spotlight';

interface SpotlightBackdropProps{
    palette: Palette;
    isShown: boolean;
}

interface Streak{
    left: string;
    width: number;
    opacity: number;
}

const STREAKS: Streak[] = [
    { left: '44%', width: 2, opacity: 0.55 },
    { left: '52%', width: 1, opacity: 0.35 },
    { left: '58%', width: 3, opacity: 0.4 },
    { left: '66%', width: 1, opacity: 0.6 },
    { left: '73%', width: 2, opacity: 0.3 },
    { left: '81%', width: 1, opacity: 0.5 },
    { left: '88%', width: 4, opacity: 0.25 }
];

const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.15' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type='linear' slope='2.4' intercept='-0.7'/%3E%3CfeFuncG type='linear' slope='2.4' intercept='-0.7'/%3E%3CfeFuncB type='linear' slope='2.4' intercept='-0.7'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")";

const SpotlightBackdrop = ({ palette, isShown }: SpotlightBackdropProps) => (
    <div aria-hidden='true' className={`absolute inset-0 transition-opacity duration-700 ${isShown ? 'opacity-100' : 'opacity-0'}`} style={{ background: `linear-gradient(112deg, ${palette.deep} 0%, ${palette.mid} 58%, ${palette.light} 100%)` }}>
        <div className='absolute inset-0' style={{ background: `radial-gradient(60% 90% at 82% 18%, ${palette.light}99 0%, transparent 70%)` }} />
        <div className='absolute -inset-y-1/2 inset-x-0 rotate-[28deg]'>
            {STREAKS.map((streak) => (
                <span key={streak.left} className='absolute inset-y-0 blur-[0.5px]' style={{ left: streak.left, width: streak.width, opacity: streak.opacity, background: `linear-gradient(180deg, transparent 8%, ${palette.streak} 46%, transparent 86%)` }} />
            ))}
        </div>
        <div className='absolute inset-0 opacity-[0.8] mix-blend-overlay' style={{ backgroundImage: GRAIN }} />
        <div className='absolute inset-0 opacity-[0.3] mix-blend-soft-light' style={{ backgroundImage: GRAIN, backgroundPosition: '110px 70px' }} />
    </div>
);

export default SpotlightBackdrop;
