import { useState, type FormEvent } from 'react';
import { Screen } from '../components/Screen';
import { strings } from '../i18n/strings';

/** Yalnızca ilk açılışta bir kez gösterilir. Giriş/şifre yok; yeni kullanıcı B1'den başlar. */
export function Onboarding({ onDone }: { onDone: (name: string) => void }) {
  const t = strings.onboarding;
  const [name, setName] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = name.trim();
    if (v) onDone(v);
  };
  return (
    <Screen
      footer={
        <div className="bar">
          <button className="btn pri" type="submit" form="nameForm" disabled={!name.trim()}>
            {t.submit}
          </button>
        </div>
      }
    >
      <div className="stk" style={{ marginTop: '12vh' }}>
        <span className="tag" style={{ alignSelf: 'flex-start' }}>
          {t.tag}
        </span>
        <h1>{strings.appName}</h1>
        <p className="mut">{t.lead}</p>
      </div>
      <form id="nameForm" className="stk" style={{ marginTop: 12 }} onSubmit={submit}>
        <label className="f">
          {t.nameLabel}
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="given-name"
            maxLength={30}
            required
          />
        </label>
        <p className="small mut">{t.nameHint}</p>
      </form>
    </Screen>
  );
}
