import { strings } from '../i18n/strings';
import type { TabId } from '../navigation';
import { Icon, type IconName } from './icons';

const tabs: { id: TabId; icon: IconName }[] = [
  { id: 'home', icon: 'home' },
  { id: 'quiz', icon: 'quiz' },
  { id: 'words', icon: 'list' },
  { id: 'stats', icon: 'chart' },
  { id: 'settings', icon: 'settings' },
];

interface Props {
  active: TabId;
  onSelect: (tab: TabId) => void;
}

export function BottomNav({ active, onSelect }: Props) {
  return (
    <nav className="nav" aria-label={strings.appName}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-current={active === t.id ? 'page' : undefined}
          onClick={() => onSelect(t.id)}
        >
          <Icon name={t.icon} />
          {strings.nav[t.id]}
        </button>
      ))}
    </nav>
  );
}
