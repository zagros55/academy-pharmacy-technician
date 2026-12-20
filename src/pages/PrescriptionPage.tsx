import React, { useState } from 'react';
import { CheckCircle2, FileText, HelpCircle, XCircle } from 'lucide-react';
import type { PrescriptionCase } from '../types/academy.ts';

interface PrescriptionPageProps {
  prescriptions: PrescriptionCase[];
}

const MEDICAL_ABBREVIATIONS = [
  { abbr: 'BID', meaning: 'دو بار در روز (هر ۱۲ ساعت)', latin: 'Bis In Die' },
  { abbr: 'TID / TDS', meaning: 'سه بار در روز (هر ۸ ساعت)', latin: 'Ter In Die' },
  { abbr: 'QID', meaning: 'چهار بار در روز (هر ۶ ساعت)', latin: 'Quater In Die' },
  { abbr: 'PRN', meaning: 'در صورت نیاز (هنگام بروز علامت)', latin: 'Pro Re Nata' },
  { abbr: 'HS', meaning: 'شب هنگام خواب', latin: 'Hora Somni' },
  { abbr: 'AC / PC', meaning: 'قبل از غذا / بعد از غذا', latin: 'Ante / Post Cibum' },
  { abbr: 'PO', meaning: 'مصرف خوراکی', latin: 'Per Os' },
  { abbr: 'IV / IM', meaning: 'تزریق وریدی / عضلانی', latin: 'Intravenous / Intramuscular' },
  { abbr: 'gtt', meaning: 'قطره (چشمی، گوشی، بینی، خوراکی)', latin: 'Guttae' },
  { abbr: 'OD / OS / OU', meaning: 'چشم راست / چشم چپ / هر دو چشم', latin: 'Oculus Dexter / Sinister' },
  { abbr: 'Tab / Cap', meaning: 'قرص / کپسول', latin: 'Tabletta / Capsula' },
  { abbr: 'Susp / Syr', meaning: 'سوسپانسیون / شربت', latin: 'Suspensio / Syrupus' },
];

export const PrescriptionPage: React.FC<PrescriptionPageProps> = ({ prescriptions }) => {
  const [selectedCaseIndex, setSelectedCaseIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<Record<number, number>>({});
  const [submittedCase, setSubmittedCase] = useState<Record<number, boolean>>({});

  const activeCase = prescriptions[selectedCaseIndex];

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
      <div className="glass-surface rounded-3xl p-6 sm:p-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <FileText className="h-4 w-4" />
            <span>کارگاه عملی نسخه‌خوانی و اختصارات پزشکی</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            آموزش خواندن نسخه پزشک و تمرین تعاملی
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
            تسلط بر اختصارات استاندارد نسخه‌نویسی، تطبیق نام و دوز دارو و تمرین خواندن نسخه‌های واقعی
            پزشکان عمومی و متخصص.
          </p>
        </div>
      </div>

      {/* Abbreviations Reference Table */}
      <section className="glass-surface space-y-4 rounded-3xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-white">جدول اختصارات ضروری در نسخه‌خوانی</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-white/15 text-xs text-cyan-300">
                <th className="py-3 pl-4 font-semibold">اختصار</th>
                <th className="py-3 px-4 font-semibold">معنای فارسی در دستور مصرف</th>
                <th className="py-3 pr-4 font-semibold">ریشه لاتین</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {MEDICAL_ABBREVIATIONS.map((row) => (
                <tr key={row.abbr} className="transition hover:bg-white/[0.04]">
                  <td className="py-3 pl-4 font-mono font-bold text-cyan-300" dir="ltr">
                    {row.abbr}
                  </td>
                  <td className="py-3 px-4 text-slate-100">{row.meaning}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-400" dir="ltr">
                    {row.latin}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Prescription Cases & Practice */}
      {activeCase && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white">نمونه نسخه‌های آموزشی و تمرین عملی</h2>
            <div className="flex flex-wrap gap-2">
              {prescriptions.map((pc, idx) => (
                <button
                  key={pc.id}
                  type="button"
                  onClick={() => setSelectedCaseIndex(idx)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                    selectedCaseIndex === idx ? 'glass-btn-primary' : 'glass-btn-secondary'
                  }`}
                >
                  نسخه {(idx + 1).toLocaleString('fa-IR')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Prescription Sheet Visual */}
            <div className="glass-surface-strong space-y-5 rounded-3xl p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">{activeCase.title}</h3>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-300">
                    <span>{activeCase.specialty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-cyan-300">سطح {activeCase.difficulty}</span>
                  </div>
                </div>
                <span className="font-mono text-lg font-bold text-cyan-300">Rx</span>
              </div>

              <div className="space-y-3" dir="ltr">
                {activeCase.lines.map((line, i) => (
                  <div
                    key={`${activeCase.id}-${i}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left"
                  >
                    <div>
                      <div className="font-mono text-sm font-semibold text-white">{line.drug}</div>
                      <div className="mt-0.5 font-mono text-xs text-cyan-300">{line.sig}</div>
                    </div>
                    <div className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
                      {line.qty}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
                <div className="text-xs font-semibold text-cyan-300">اختصارات استفاده‌شده</div>
                <p className="text-xs leading-relaxed text-slate-300">{activeCase.abbreviationsUsed}</p>
                <div className="pt-2 text-xs font-semibold text-cyan-300">تحلیل آموزشی نسخه</div>
                <p className="leading-relaxed text-slate-200">{activeCase.explanation}</p>
              </div>
            </div>

            {/* Interactive Practice Exercise */}
            <div className="glass-card flex flex-col justify-between space-y-5 rounded-3xl p-6 lg:col-span-5">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <HelpCircle className="h-4 w-4" />
                  <span>تمرین تعاملی نسخه‌خوانی</span>
                </div>
                <h3 className="text-base leading-relaxed font-bold text-white">
                  {activeCase.quizPrompt}
                </h3>

                <div className="space-y-2.5">
                  {activeCase.quizOptions.map((opt, optIdx) => {
                    const chosen = selectedOption[activeCase.id];
                    const isChecked = submittedCase[activeCase.id];
                    const isCorrect = optIdx === activeCase.correctOptionIndex;

                    let stateClass = 'border-white/15 bg-white/[0.04] hover:border-cyan-300/40';
                    if (isChecked) {
                      if (isCorrect) {
                        stateClass = 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100';
                      } else if (chosen === optIdx) {
                        stateClass = 'border-rose-400/60 bg-rose-500/15 text-rose-100';
                      }
                    } else if (chosen === optIdx) {
                      stateClass = 'border-cyan-400/70 bg-cyan-400/15 text-white';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setSelectedOption((prev) => ({ ...prev, [activeCase.id]: optIdx }))
                        }
                        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-right text-sm transition ${stateClass}`}
                      >
                        <span>{opt}</span>
                        {isChecked && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                        )}
                        {isChecked && !isCorrect && chosen === optIdx && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  disabled={selectedOption[activeCase.id] === undefined}
                  onClick={() =>
                    setSubmittedCase((prev) => ({ ...prev, [activeCase.id]: true }))
                  }
                  className="glass-btn-primary w-full rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50"
                >
                  بررسی پاسخ تمرین
                </button>
                {submittedCase[activeCase.id] && (
                  <div className="text-xs leading-relaxed text-slate-200">
                    {selectedOption[activeCase.id] === activeCase.correctOptionIndex
                      ? 'آفرین! پاسخ شما کاملاً دقیق و مطابق استاندارد نسخه‌خوانی است.'
                      : 'پاسخ صحیح با رنگ سبز مشخص شد. تحلیل آموزشی نسخه را در کادر مقابل مرور کنید.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
