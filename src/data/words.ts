import b1 from './words.b1.json';
import b2 from './words.b2.json';
import c1 from './words.c1.json';
import topicList from './topics.json';
import type { Level, Topic, Word } from './types';

export const TOPICS: Topic[] = topicList;
export const WORDS: Word[] = [...b1, ...b2, ...c1] as Word[];

const byId = new Map(WORDS.map((w) => [w.id, w]));
const topicById = new Map(TOPICS.map((t) => [t.id, t]));

export const getWord = (id: string): Word | undefined => byId.get(id);
export const getTopic = (id: string): Topic | undefined => topicById.get(id);
export const wordsByLevel = (level: Level): Word[] => WORDS.filter((w) => w.level === level);
