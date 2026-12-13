import type { SavedSession } from './db/schema';
import type { SessionSummary } from './screens/SessionDone';

export type TabId = 'home' | 'quiz' | 'words' | 'stats' | 'settings';

export type Route = { name: TabId } | { name: 'study'; session: SavedSession } | { name: 'done'; summary: SessionSummary };

export const isTab = (r: Route): r is { name: TabId } =>
  r.name === 'home' || r.name === 'quiz' || r.name === 'words' || r.name === 'stats' || r.name === 'settings';
