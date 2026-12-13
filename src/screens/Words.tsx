import { useMemo, useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { Example } from '../components/Example';
import { Screen } from '../components/Screen';
import { LEVELS } from '../data/types';
import { TOPICS, WORDS, getTopic } from '../data/words';
import { wordStatus, type WordStatus } from '../domain/fsrs';
import { strings } from '../i18n/strings';
import type { TabId } from '../navigation';
import { SpeakButton } from '../speech/SpeakButton';
import { useApp } from '../state/AppProvider';

const PAGE = 60;

export function Words({ onTab }: { onTab: (tab: TabId) => void }) {
  const t = strings.words;
  const { data } = useApp();
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('all');
  const [topic, setTopic] = useState('all');
  const [status, setStatus] = useState<'all' | WordStatus>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const list = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase('tr');
    return WORDS.filter(
      (w) =>
        (level === 'all' || w.level === level) &&
        (topic === 'all' || w.topic === topic) &&
        (status === 'all' || wordStatus(data.cards[w.id]) === status) &&
        (!needle || w.word.toLowerCase().includes(needle) || w.tr.toLocaleLowerCase('tr').includes(needle)),
    );
  }, [q, level, topic, status, data.cards]);

  const resetPage = () => setLimit(PAGE);

  return (
    <Screen footer={<BottomNav active="words" onSelect={onTab} />}>
      <h1>{strings.screens.words.title}</h1>
      <input
        type="search"
        className="search"
        placeholder={t.search}
        aria-label={t.search}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          resetPage();
        }}
        autoComplete="off"
      />
      <div className="grid2">
        <select aria-label={t.level} value={level} onChange={(e) => (setLevel(e.target.value), resetPage())}>
          <option value="all">{t.allLevels}</option>
          {LEVELS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select aria-label={t.status} value={status} onChange={(e) => (setStatus(e.target.value as typeof status), resetPage())}>
          <option value="all">{t.allStatus}</option>
          {(['new', 'learning', 'learned'] as const).map((k) => (
            <option key={k} value={k}>
              {strings.status[k]}
            </option>
          ))}
        </select>
        <select aria-label={t.topic} value={topic} onChange={(e) => (setTopic(e.target.value), resetPage())} style={{ gridColumn: '1/-1' }}>
          <option value="all">{t.allTopics}</option>
          {TOPICS.map((tp) => (
            <option key={tp.id} value={tp.id}>
              {tp.tr}
            </option>
          ))}
        </select>
      </div>
      {list.length ? (
        <div className="stk">
          <p className="mut small">{t.count(list.length)}</p>
          {list.slice(0, limit).map((w) => {
            const isOpen = open === w.id;
            return (
              <div key={w.id} className="row">
                <button
                  type="button"
                  className="row-head"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : w.id)}
                >
                  <div className="hd">
                    <div>
                      <b>{w.word}</b> <span className="mut small">{w.ipa}</span>
                      <div className="small">{w.tr}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="tag">{w.level}</span>
                      <div className="st">{getTopic(w.topic)?.tr}</div>
                      <div className="st">{strings.status[wordStatus(data.cards[w.id])]}</div>
                    </div>
                  </div>
                </button>
                {isOpen && (
                  <div className="stk small" style={{ marginTop: 10 }}>
                    <p>{w.definition}</p>
                    <Example word={w} />
                    <p className="mut tr">{w.example_tr}</p>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <SpeakButton text={w.word} />
                      <SpeakButton text={w.example} label={strings.speech.playExample} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {list.length > limit && (
            <button className="btn" style={{ flex: 'none' }} onClick={() => setLimit(limit + PAGE)}>
              {t.more(Math.min(PAGE, list.length - limit))}
            </button>
          )}
        </div>
      ) : (
        <div className="card mut">{t.none}</div>
      )}
    </Screen>
  );
}
