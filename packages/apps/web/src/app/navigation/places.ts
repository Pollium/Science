import { reviewItems } from '@/mock/reviews';
import { pipelines } from '@/mock/pipelines';
import { Boxes, Cable, ClipboardCheck, House, LayoutTemplate, LucideIcon, MessagesSquare, Server, Settings, Workflow } from 'lucide-react';

export interface Place{
    to: string;
    label: string;
    icon: LucideIcon;
    keys: string[];
    count: number;
}

export interface PlaceSection{
    title: string;
    places: Place[];
}

const waiting = reviewItems.filter((item) => item.state === 'waiting').length;
const active = pipelines.filter((pipeline) => pipeline.status !== 'done').length;

export const mainPlaces: Place[] = [
    { to: '/', label: 'Home', icon: House, keys: ['G', 'H'], count: 0 },
    { to: '/chats', label: 'Chats', icon: MessagesSquare, keys: ['G', 'M'], count: 0 },
    { to: '/review', label: 'Review', icon: ClipboardCheck, keys: ['G', 'R'], count: waiting },
    { to: '/pipelines', label: 'Pipelines', icon: Workflow, keys: ['G', 'P'], count: active }
];

export const resourcePlaces: PlaceSection = {
    title: 'Resources',
    places: [
        { to: '/clusters', label: 'Clusters', icon: Server, keys: ['G', 'C'], count: 0 },
        { to: '/gateways', label: 'Gateways', icon: Cable, keys: ['G', 'G'], count: 0 },
        { to: '/templates', label: 'Templates', icon: LayoutTemplate, keys: ['G', 'T'], count: 0 }
    ]
};

export const settingsPlace: Place = { to: '/settings', label: 'Settings', icon: Settings, keys: ['G', 'S'], count: 0 };

export const newPipelinePlace: Place = { to: '/pipelines/new', label: 'New pipeline', icon: Boxes, keys: ['N'], count: 0 };

export const everyPlace: Place[] = [...mainPlaces, ...resourcePlaces.places, settingsPlace];
