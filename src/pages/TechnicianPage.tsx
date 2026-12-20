import React, { useState } from 'react';
import { CheckSquare, ClipboardCheck, Square } from 'lucide-react';
import type { TechnicianModule } from '../types/academy.ts';

interface TechnicianPageProps {
  modules: TechnicianModule[];
  onGoToStore: () => void;
}

export const TechnicianPage: React.FC<TechnicianPageProps> = ({ modules, onGoToStore }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const activeModule = modules[activeIndex];

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="glass-surface rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <ClipboardCheck className="h-4 w-4" />
              <span>سرفصل جامع مهارت‌های کار در داروخانه</span>
            </div>
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              آموزش تکنسین داروخانه و استانداردهای عملی
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
              از وظایف قانونی و اصول تحویل ایمن دارو تا مدیریت زنجیره سرد، انبارداری FEFO و مهارت‌های
              حرفه‌ای ورود به بازار کار.
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToStore}
            className="glass-btn-primary shrink-0 self-start rounded-xl px-5 py-3 text-sm font-bold whitespace-nowrap lg:self-auto"
          >
            دریافت بسته کامل تکنسین داروخانه
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {modules.map((mod, idx) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                activeIndex === idx ? 'glass-btn-primary' : 'glass-btn-secondary'
              }`}
            >
              {mod.title}
            </button>
          ))}
        </div>
      </div>

      {activeModule && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card space-y-6 rounded-3xl p-6 sm:p-8 lg:col-span-7">
            <div className="space-y-2 border-b border-white/10 pb-4">
              <h2 className="text-xl font-bold text-white">{activeModule.title}</h2>
              <p className="text-sm leading-relaxed text-slate-300">{activeModule.summary}</p>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-cyan-300">اصول و استانداردهای کلیدی</h3>
              <ul className="space-y-3">
                {activeModule.keyPoints.map((pt, i) => (
                  <li
                    key={pt}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-relaxed text-slate-100"
                  >
                    <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
                      0{i + 1}.
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="glass-card space-y-5 rounded-3xl p-6 sm:p-8 lg:col-span-5">
            <div className="space-y-1 border-b border-white/10 pb-4">
              <h3 className="text-base font-bold text-white">چک‌لیست عملی شیفت داروخانه</h3>
              <p className="text-xs text-slate-300">
                موارد زیر را هنگام تمرین در داروخانه یا شبیه‌سازی شیفت علامت بزنید.
              </p>
            </div>

            <div className="space-y-3">
              {activeModule.checklist.map((item, idx) => {
                const key = `${activeModule.id}-${idx}`;
                const checked = Boolean(checkedItems[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleCheck(key)}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-right text-sm transition ${
                      checked
                        ? 'border-cyan-400/50 bg-cyan-400/10 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
                    ) : (
                      <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                    )}
                    <span className="leading-relaxed">{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
