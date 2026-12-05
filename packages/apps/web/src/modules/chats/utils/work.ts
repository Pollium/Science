import { ChatSource, ChatTool, ToolActivity, WorkStep } from '@science/contracts/chats/domain';

interface ToolCopy{
    running: string;
    done: string;
    many: (count: number) => string;
}

const COPY: Record<ChatTool, ToolCopy> = {
    literature_search: { running: 'Searching the literature', done: 'Searched the literature', many: (count) => `Ran ${count} searches` },
    pipelines_list: { running: 'Looking through your pipelines', done: 'Looked through your pipelines', many: () => 'Looked through your pipelines' },
    pipeline_read: { running: 'Reading a pipeline', done: 'Read a pipeline', many: (count) => `Read ${count} pipelines` },
    clusters_list: { running: 'Checking your machines', done: 'Checked your machines', many: () => 'Checked your machines' },
    templates_list: { running: 'Looking at the paper templates', done: 'Looked at the paper templates', many: () => 'Looked at the paper templates' }
};

export const THINKING = 'Thinking';

export const activityLabel = (activity: ToolActivity): string => {
    const isRunning = activity.state === 'running';
    if(activity.subject !== '' && activity.tool === 'literature_search') return isRunning ? `Searching «${activity.subject}»` : `Searched «${activity.subject}»`;
    if(activity.subject !== '' && activity.tool === 'pipeline_read') return isRunning ? `Reading ${activity.subject}` : `Read ${activity.subject}`;

    return isRunning ? COPY[activity.tool].running : COPY[activity.tool].done;
};

const isSameTool = (activities: ToolActivity[]): boolean => activities.every((activity) => activity.tool === activities[0]?.tool);

export const runSummary = (activities: ToolActivity[]): string => {
    const running = activities.find((activity) => activity.state === 'running');
    if(running !== undefined) return activities.length === 1 || !isSameTool(activities) ? activityLabel(running) : COPY[running.tool].running;
    const [first] = activities;
    if(first === undefined) return THINKING;
    if(activities.length === 1) return activityLabel(first);
    if(!isSameTool(activities)) return `Worked through ${activities.length} steps`;

    return COPY[first.tool].many(activities.length);
};

const segmentsOf = (activities: ToolActivity[]): ToolActivity[][] => activities.reduce<ToolActivity[][]>((runs, activity) => {
    const last = runs.at(-1);
    if(last !== undefined && last[0]?.tool === activity.tool) return [...runs.slice(0, -1), [...last, activity]];

    return [...runs, [activity]];
}, []);

const shown = (activities: ToolActivity[]): ToolActivity[] => activities.filter((activity) => activity.state !== 'failed');

export const entriesOf = (work: WorkStep[]): WorkStep[] => work.flatMap((step): WorkStep[] => step.kind === 'note'
    ? [step]
    : segmentsOf(shown(step.activities)).map((activities) => ({ kind: 'tools', activities })));

export const activitiesOf = (work: WorkStep[]): ToolActivity[] => work.flatMap((step) => step.kind === 'tools' ? shown(step.activities) : []);

export const runningOf = (activities: ToolActivity[]): ToolActivity | undefined => activities.find((activity) => activity.state === 'running');

export const otherRuns = (activities: ToolActivity[], headline: string): string[] => {
    const names = segmentsOf(activities).map(runSummary);

    return names.length < 2 ? [] : names.filter((name, index) => name !== headline && names.indexOf(name) === index);
};

export const sourcesIn = (activities: ToolActivity[]): ChatSource[] => {
    const all = activities.flatMap((activity) => activity.sources);

    return all.filter((source, index) => all.findIndex((entry) => entry.url === source.url) === index);
};

export const hostOf = (url: string): string => {
    try{
        return new URL(url).hostname.replace(/^www\./, '');
    }catch{
        return url;
    }
};

export const stepCount = (count: number): string => `${count} ${count === 1 ? 'step' : 'steps'}`;
