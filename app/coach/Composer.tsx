'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from 'react';
import type { Key } from '../words/dictionary';
import { language } from '../words/languages';
import { useWords } from '../words/Words';
import { Icon } from './icons';
import { useRecorder } from './useRecorder';
import s from './Composer.module.css';

const HINTS = {
  short: 'coach.keepHolding',
  ready: 'coach.holdNow',
  blocked: 'coach.allowMic',
  nothing: 'coach.noWords',
  failed: 'coach.micFailed',
} as const satisfies Record<string, Key>;
const HINT_STAYS = 3500;

const isHoldKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

export function Composer({ ref, draft, onDraft, onSend, onTalk, onSpoken, onStatus, busy, onStop }: {
  ref: Ref<HTMLInputElement>;
  draft: string;
  onDraft: (text: string) => void;
  onSend: () => void;
  /** They pressed the mic, or let go of it. */
  onTalk: (talking: boolean) => void;
  /** The mic started or stopped recording. */
  /** Turns a recording into a message. False if there were no words in it. */
  onSpoken: (recording: Blob) => Promise<boolean>;
  onStatus: (text: string) => void;
  /** The coach is answering. The round button then stops that. */
  busy: boolean;
  onStop: () => void;
}) {
  const { t, lang } = useWords();
  const spoken = { language: language(lang).own };
  const [writing, setWriting] = useState(false);
  const [problem, setProblem] = useState<keyof typeof HINTS | null>(null);
  const byPointer = useRef(false);
  const { listening, ...recorder } = useRecorder({ onRecording: write, onProblem: explain });
  const hasText = draft.trim() !== '';

  useEffect(() => {
    if (!problem) return;
    const timer = window.setTimeout(() => setProblem(null), HINT_STAYS);
    return () => window.clearTimeout(timer);
  }, [problem]);

  function explain(what: keyof typeof HINTS) {
    setProblem(what);
    onStatus(t(HINTS[what]));
  }
  async function write(recording: Blob) {
    setWriting(true);
    try {
      if (!(await onSpoken(recording))) explain('nothing');
    } catch {
      explain('failed');
    } finally {
      setWriting(false);
    }
  }

  function start() {
    if (writing) return;
    setProblem(null);
    onTalk(true);
    recorder.start();
  }
  function finish() {
    onTalk(false);
    recorder.finish();
  }
  function cancel() {
    onTalk(false);
    recorder.cancel();
  }

  // The same round button sends when there is text and listens when there is none.
  const hold = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      byPointer.current = true;
      start();
    },
    onPointerUp: finish,
    onPointerCancel: cancel,
    onKeyDown: (e: KeyboardEvent) => {
      if (!isHoldKey(e)) return;
      e.preventDefault();
      if (!e.repeat) start();
    },
    onKeyUp: (e: KeyboardEvent) => {
      if (!isHoldKey(e)) return;
      e.preventDefault();
      finish();
    },
    onBlur: cancel,
    // Screen readers can only click, so for them one click starts and the next one stops.
    onClick: () => {
      if (byPointer.current) byPointer.current = false;
      else if (listening) finish();
      else start();
    },
  };

  const hint = listening ? null : writing ? <span>{t('coach.writing')}</span> : problem ? <span>{t(HINTS[problem])}</span> : (
    <><span className={s.long}>{t('coach.type')}</span><span className={s.short}>{t('coach.typeShort')}</span></>
  );

  return (
    <form className={s.composer} onSubmit={(e) => { e.preventDefault(); if (!busy) onSend(); }}>
      <div className={s.box}>
        <input
          ref={ref}
          className={s.field}
          aria-label={t('coach.message')}
          value={draft}
          onChange={(e) => onDraft(e.target.value)}
          readOnly={listening}
          maxLength={2000}
          autoComplete="off"
          enterKeyHint="send"
        />
        {draft === '' && (
          <div className={s.over} aria-hidden="true">
            {hint}
            {listening && <><span className={s.bars}><i /><i /><i /><i /><i /></span><span className={s.hearing}>{t('coach.listening', spoken)}</span></>}
          </div>
        )}
      </div>
      {busy ? (
        <button key="round" type="button" className={s.round} aria-label={t('do.stop')} onClick={onStop}><Icon name="stop" size={36} /></button>
      ) : hasText ? (
        <button key="round" type="submit" className={s.round} aria-label={t('coach.send')} onMouseDown={(e) => e.preventDefault()}><Icon name="send" size={36} /></button>
      ) : (
        <button key="round" type="button" className={listening ? `${s.round} ${s.live}` : s.round} aria-label={t('coach.hold', spoken)} aria-pressed={listening} onContextMenu={(e) => e.preventDefault()} {...hold}><Icon name="mic" size={36} /></button>
      )}
    </form>
  );
}
