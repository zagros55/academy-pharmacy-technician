import React, { useMemo, useState } from 'react';
import { Pill, Search } from 'lucide-react';
import type { PharmacologyDrug } from '../types/academy.ts';

interface PharmacologyPageProps {
  drugs: PharmacologyDrug[];
}

export const PharmacologyPage: React.FC<PharmacologyPageProps> = ({ drugs }) => {
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [query, setQuery] = useState<string>('');

  const groups = useMemo(() => {
    const set = new Set(drugs.map((d) => d.drugGroup));
    return ['all', ...Array.from(set)];
  }, [drugs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drugs.filter((d) => {
      const groupMatch = selectedGroup === 'all' || d.drugGroup === selectedGroup;
      if (!groupMatch) return false;
      if (!q) return true;
      return (
        d.genericName.toLowerCase().includes(q) ||
        d.brandNames.toLowerCase().includes(q) ||
        d.educationalUses.toLowerCase().includes(q) ||
        d.drugGroup.toLowerCase().includes(q)
      );
    });
  }, [drugs, selectedGroup, query]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="glass-surface rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Pill className="h-4 w-4" />
              <span>مرجع علمی و کاربردی داروخانه</span>
            </div>
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              آموزش تخصصی داروشناسی
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              گروه‌های دارویی، نام‌های ژنریک و تجاری، اشکال دارویی رایج، کاربردهای آموزشی و نکات کلیدی
              تحویل هر دارو را جستجو و مرور کنید.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی نام ژنریک، تجاری یا کاربرد..."
              className="glass-input w-full rounded-xl py-2.5 pr-10 pl-4 text-sm"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {groups.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setSelectedGroup(grp)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition ${
                selectedGroup === grp
                  ? 'glass-btn-primary'
                  : 'glass-btn-secondary text-slate-200'
              }`}
            >
              {grp === 'all' ? 'همه گروه‌های دارویی' : grp}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-sm text-slate-300">
          دارویی مطابق با عبارت جستجوشده یافت نشد.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filtered.map((drug) => (
            <article key={drug.id} className="glass-card space-y-4 rounded-2xl p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
                <h2 className="text-lg font-bold text-white">{drug.genericName}</h2>
                <span className="text-xs font-medium text-cyan-300">{drug.drugGroup}</span>
              </div>

              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-400">نام‌های تجاری رایج</dt>
                  <dd className="mt-0.5 font-mono text-xs text-slate-100" dir="ltr">
                    {drug.brandNames}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-400">اشکال دارویی</dt>
                  <dd className="mt-0.5 text-slate-200">{drug.dosageForms}</dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-400">کاربردهای آموزشی</dt>
                  <dd className="mt-0.5 leading-relaxed text-slate-200">{drug.educationalUses}</dd>
                </div>

                <div className="border-t border-white/10 pt-3">
                  <dt className="text-xs font-semibold text-cyan-300">نکات مهم داروشناسی و تحویل</dt>
                  <dd className="mt-1 leading-relaxed text-slate-200">{drug.keyNotes}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
