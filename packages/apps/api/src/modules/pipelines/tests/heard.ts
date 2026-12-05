import { eventBus } from '@pollium/readable/events/EventBus';

export const heard = <Event extends keyof EventMap>(event: Event): EventMap[Event][] => {
    const payloads: EventMap[Event][] = [];
    eventBus.on(event, (payload) => {
        payloads.push(payload);
    });

    return payloads;
};
