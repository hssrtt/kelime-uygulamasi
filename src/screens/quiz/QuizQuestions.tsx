import { useMemo, useRef, useState } from 'react';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { getWord } from '../../data/words';
import type { QuizAnswer, QuizQuestion } from '../../domain/quiz';
import { strings } from '../../i18n/strings';
import { SpeakButton } from '../../speech/SpeakButton';
import { useApp } from '../../state/AppProvider';
import { getLog } from '../../state/logic';

interface Props {
  questions: QuizQuestion[];
  /** Test bitti ya da yarıda bitirildi; o ana kadarki cevaplar ve geçen aktif süre. */
  onEnd: (answers: QuizAnswer[], secs: number) => void;
  /** "Exit": seviye testinde doğrudan çıkar; kelime testinde önce onay sorulur. */
  confirmQuit: boolean;
  onCancel: () => void;
}

/**
 * Çoktan seçmeli test akışı (kelime testi ve seviye testi). Doğru/yanlış gösterilmez;
 * cevaplanan soru hemen bir sonrakine geçer (PRD 6).
 */
export function QuizQuestions({ questions: initialQuestions, onEnd, confirmQuit, onCancel }: Props) {
  // Sorular ve seçenekler test boyunca sabit kalır (yeniden çizimde karışmasın).
  const [questions] = useState(initialQuestions);
  const t = strings.quiz;
  const { data } = useApp();
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [quitArm, setQuitArm] = useState(false);
  const startSecs = useRef(getLog(data, Date.now()).secs);
  const i = answers.length;
  const q = questions[i];
  const word = q ? getWord(q.wordId) : undefined;
  const options = useMemo(() => (q ? q.options.map((id) => getWord(id)!) : []), [q]);

  const end = (all: QuizAnswer[]) => onEnd(all, Math.max(0, getLog(data, Date.now()).secs - startSecs.current));

  const choose = (choice: string | null) => {
    if (!q) return;
    const next = [...answers, { wordId: q.wordId, choice }];
    setQuitArm(false);
    if (next.length >= questions.length) end(next);
    else setAnswers(next);
  };

  if (!word) return null;
  return (
    <Screen>
      <div className="top">
        <button className="link" onClick={() => (confirmQuit && answers.length ? setQuitArm(true) : onCancel())}>
          {strings.study.exit}
        </button>
        <ProgressBar value={i} max={questions.length} />
        <span className="mut small">
          {i + 1}/{questions.length}
        </span>
      </div>
      {quitArm && (
        <div className="card note stk" role="alertdialog" aria-label={t.quitAsk}>
          <p>{t.quitAsk}</p>
          <p className="tr small">{t.quitAskTr}</p>
          <div className="bar" style={{ padding: 0 }}>
            <button className="btn" onClick={() => setQuitArm(false)}>
              {t.continue}
            </button>
            <button className="btn pri" onClick={() => end(answers)}>
              {t.finish}
            </button>
          </div>
        </div>
      )}
      <div className="study" key={i}>
        <p className="q">{strings.study.askMeaning}</p>
        <div className="hd">
          <div>
            <div className="word">{word.word}</div>
            <p className="ipa">
              {word.pos} · {word.ipa}
            </p>
          </div>
          <SpeakButton text={word.word} />
        </div>
      </div>
      <div className="opts">
        {options.map((o) => (
          <button key={o.id} type="button" className="opt tr" onClick={() => choose(o.id)}>
            {o.tr}
          </button>
        ))}
        <button type="button" className="opt" onClick={() => choose(null)}>
          {strings.study.dontKnow}
        </button>
      </div>
    </Screen>
  );
}
