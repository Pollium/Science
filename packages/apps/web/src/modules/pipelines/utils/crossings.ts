import type { Point } from '@/modules/pipelines/utils/routing';

interface Run{
    owner: number;
    fixed: number;
    from: number;
    to: number;
}

interface Runs{
    horizontals: Run[];
    verticals: Run[];
}

const TOUCH = 0.5;

const runsOf = (paths: Point[][]): Runs => {
    const runs: Runs = { horizontals: [], verticals: [] };
    paths.forEach((points, owner) => {
        for(let index = 1; index < points.length; index++){
            const [first, second] = [points[index - 1], points[index]];
            if(first.y === second.y) runs.horizontals.push({ owner, fixed: first.y, from: Math.min(first.x, second.x), to: Math.max(first.x, second.x) });
            else if(first.x === second.x) runs.verticals.push({ owner, fixed: first.x, from: Math.min(first.y, second.y), to: Math.max(first.y, second.y) });
        }
    });

    return runs;
};

const isInside = (value: number, run: Run): boolean => value > run.from + TOUCH && value < run.to - TOUCH;

const overlapsOf = (runs: Run[]): number => {
    let count = 0;
    for(let first = 0; first < runs.length; first++){
        for(let second = first + 1; second < runs.length; second++){
            const [left, right] = [runs[first], runs[second]];
            if(left.owner === right.owner || Math.abs(left.fixed - right.fixed) >= TOUCH) continue;
            if(Math.min(left.to, right.to) - Math.max(left.from, right.from) > TOUCH) count++;
        }
    }

    return count;
};

export const crossingsOf = (paths: Point[][]): number => {
    const { horizontals, verticals } = runsOf(paths);
    let count = overlapsOf(horizontals) + overlapsOf(verticals);
    for(const across of horizontals){
        for(const down of verticals){
            if(across.owner !== down.owner && isInside(down.fixed, across) && isInside(across.fixed, down)) count++;
        }
    }

    return count;
};

export const lengthOf = (paths: Point[][]): number => {
    let total = 0;
    for(const points of paths){
        for(let index = 1; index < points.length; index++) total += Math.abs(points[index].x - points[index - 1].x) + Math.abs(points[index].y - points[index - 1].y);
    }

    return total;
};
