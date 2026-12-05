import { RoutedFlowEdge } from '@/modules/pipelines/utils/graph';
import { Point, roundedPath } from '@/modules/pipelines/utils/routing';
import { EdgeProps } from '@xyflow/react';

const ARROW_LENGTH = 6;
const ARROW_HALF = 3.5;
const TRAVEL_SECONDS = 1.6;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const arrowAt = (tip: Point, before: Point): string => {
    const direction = Math.sign(tip.x - before.x);
    const back = tip.x - direction * ARROW_LENGTH;

    return `M ${tip.x} ${tip.y} L ${back} ${tip.y - ARROW_HALF} L ${back} ${tip.y + ARROW_HALF} Z`;
};

const RoutedEdge = ({ id, data }: EdgeProps<RoutedFlowEdge>) => {
    if(data === undefined) return null;

    const { points, isToTarget, isToSource, flow } = data;
    const path = roundedPath(points);
    const isMoving = flow !== 'none' && !window.matchMedia(REDUCED_MOTION).matches;

    return (
        <g>
            <path id={`route-${id}`} d={path} className='react-flow__edge-path' fill='none' />
            {isMoving ? <path d={path} className={`edge-flow ${flow === 'backward' ? 'is-backward' : ''}`} fill='none' /> : null}
            <path d={path} className='react-flow__edge-interaction' fill='none' strokeOpacity={0} strokeWidth={14} />
            {isToTarget ? <path d={arrowAt(points[points.length - 1], points[points.length - 2])} className='edge-arrow' /> : null}
            {isToSource ? <path d={arrowAt(points[0], points[1])} className='edge-arrow' /> : null}
            {isMoving ? (
                <circle r={3} className='edge-dot'>
                    <animateMotion dur={`${TRAVEL_SECONDS}s`} repeatCount='indefinite' keyPoints={flow === 'forward' ? '0;1' : '1;0'} keyTimes='0;1' calcMode='linear'>
                        <mpath href={`#route-${id}`} />
                    </animateMotion>
                </circle>
            ) : null}
        </g>
    );
};

export default RoutedEdge;
