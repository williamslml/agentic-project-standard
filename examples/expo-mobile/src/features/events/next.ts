export type Event = { title: string; at: Date };

export const nextEvent = (events: Event[]) =>
  events.filter((e) => e.at > new Date()).sort((a, b) => +a.at - +b.at)[0];
