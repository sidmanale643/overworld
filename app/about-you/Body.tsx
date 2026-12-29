'use client';

import { useState } from 'react';
import { useWords } from '../words/Words';
import { HEIGHT_UNITS, WEIGHT_UNITS, type Answers } from './data';
import { heightOf, toHeightUnit, toWeightUnit, weightOf } from './measures';
import { PickOne } from './Pickers';
import s from './AboutYou.module.css';
import ui from './ui.module.css';

type Props = { answers: Answers; change: (part: Partial<Answers>) => void; showErrors: boolean };

function Measure({ id, label, unit, value, onChange, onBlur, error, whole = false }: {
  id: string; label?: string; unit: string; value: string; onChange: (value: string) => void; onBlur: () => void;
  error?: string; whole?: boolean;
}) {
  return (
    <div className={s.measure}>
      <input
        id={id} className={ui.field} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}
        inputMode={whole ? 'numeric' : 'decimal'} autoComplete="off" maxLength={6} enterKeyHint="done"
        aria-label={label} aria-invalid={Boolean(error)} aria-describedby={error}
      />
      <span aria-hidden="true">{unit}</span>
    </div>
  );
}

export function Body({ answers: a, change, showErrors }: Props) {
  const { t } = useWords();
  // Wait until someone leaves a field before saying that it looks wrong.
  const [leftHeight, setLeftHeight] = useState(false);
  const [leftWeight, setLeftWeight] = useState(false);
  const badHeight = (showErrors || leftHeight) && Number.isNaN(heightOf(a));
  const badWeight = (showErrors || leftWeight) && Number.isNaN(weightOf(a));
  const heightError = badHeight ? 'height-error' : undefined;
  const weightError = badWeight ? 'weight-error' : undefined;

  return (
    <div className={s.body}>
      <section>
        <h2 id="height-title">{t('about.height')}</h2>
        <div className={s.row}>
          {a.heightUnit === 'cm' ? (
            <Measure id="height" label={t('about.heightCm')} unit="cm" value={a.cm} error={heightError}
              onChange={(cm) => change({ cm, ft: '', inches: '' })} onBlur={() => setLeftHeight(true)} />
          ) : (
            <div className={s.pair} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setLeftHeight(true); }}>
              <Measure whole id="height" label={t('about.heightFt')} unit="ft" value={a.ft} error={heightError}
                onChange={(ft) => change({ ft, cm: '' })} onBlur={() => {}} />
              <Measure id="inches" label={t('about.heightIn')} unit="in" value={a.inches} error={heightError}
                onChange={(inches) => change({ inches, cm: '' })} onBlur={() => {}} />
            </div>
          )}
          <PickOne className={s.units} label={t('about.heightUnits')} options={HEIGHT_UNITS} value={a.heightUnit} onChange={(unit) => change(toHeightUnit(a, unit))} />
        </div>
        {badHeight && <p id="height-error" className={s.error}>{t('about.badHeight', { example: a.heightUnit === 'cm' ? '165' : '5 ft 5 in' })}</p>}
      </section>

      <section>
        <h2 id="weight-title">{t('about.weight')}</h2>
        <div className={s.row}>
          <Measure id="weight" label={t(a.weightUnit === 'kg' ? 'about.weightKg' : 'about.weightLb')} unit={a.weightUnit}
            value={a.weightUnit === 'kg' ? a.kg : a.lb} error={weightError}
            onChange={(text) => change(a.weightUnit === 'kg' ? { kg: text, lb: '' } : { lb: text, kg: '' })} onBlur={() => setLeftWeight(true)} />
          <PickOne className={s.units} label={t('about.weightUnits')} options={WEIGHT_UNITS} value={a.weightUnit} onChange={(unit) => change(toWeightUnit(a, unit))} />
        </div>
        {badWeight && <p id="weight-error" className={s.error}>{t('about.badWeight', { example: a.weightUnit === 'kg' ? 62 : 137 })}</p>}
      </section>
    </div>
  );
}
