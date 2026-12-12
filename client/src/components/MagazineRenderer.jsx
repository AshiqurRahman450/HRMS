import {
  BookOpen,
  Calendar,
  Clock,
  Users,
  Quote,
  CheckCircle2,
  Award,
  Eye,
  Printer,
  Sparkles,
  Flame,
  Lightbulb,
  Heart,
  ThumbsUp,
} from 'lucide-react';
import { BrandLogo } from './UI';
import { resolveFileUrl } from '../services/api';
import { formatDate } from '../utils/formatters';

export const MAGAZINE_THEMES = [
  {
    id: 'navy-executive',
    name: 'Alpha Executive Navy',
    swatch: 'from-[#0B1F36] via-[#0F2942] to-[#134E5E]',
    coverBg: 'bg-gradient-to-br from-[#0B1F36] via-[#0F2942] to-[#0E4A5C]',
    accentBar: 'bg-tealbrand-400',
    tagBadge: 'bg-tealbrand-500/20 text-tealbrand-300 border-tealbrand-400/40',
    quoteBg: 'bg-[#0F2942] text-white',
    quoteAccent: 'text-tealbrand-400',
    highlightBorder: 'border-teal-200 bg-teal-50/50',
    highlightValue: 'text-navy-900',
  },
  {
    id: 'teal-innovation',
    name: 'Teal Innovation',
    swatch: 'from-[#064E54] via-[#0D6E76] to-[#0F2942]',
    coverBg: 'bg-gradient-to-br from-[#064E54] via-[#0E7490] to-[#0F2942]',
    accentBar: 'bg-cyan-300',
    tagBadge: 'bg-white/15 text-cyan-100 border-cyan-300/40',
    quoteBg: 'bg-gradient-to-r from-[#064E54] to-[#0F2942] text-white',
    quoteAccent: 'text-cyan-300',
    highlightBorder: 'border-cyan-200 bg-cyan-50/50',
    highlightValue: 'text-cyan-950',
  },
  {
    id: 'amber-leadership',
    name: 'Leadership Gold',
    swatch: 'from-[#1E293B] via-[#312E81] to-[#92400E]',
    coverBg: 'bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#78350F]',
    accentBar: 'bg-amber-400',
    tagBadge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    quoteBg: 'bg-[#1C1917] text-white',
    quoteAccent: 'text-amber-400',
    highlightBorder: 'border-amber-200 bg-amber-50/60',
    highlightValue: 'text-amber-950',
  },
  {
    id: 'editorial-classic',
    name: 'Editorial Classic',
    swatch: 'from-[#1E1B4B] via-[#312E81] to-[#4C1D95]',
    coverBg: 'bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#1E3A8A]',
    accentBar: 'bg-indigo-300',
    tagBadge: 'bg-indigo-400/20 text-indigo-100 border-indigo-300/40',
    quoteBg: 'bg-[#1E1B4B] text-white',
    quoteAccent: 'text-indigo-300',
    highlightBorder: 'border-indigo-200 bg-indigo-50/50',
    highlightValue: 'text-indigo-950',
  },
];

const SECTION_ACCENTS = {
  blue: 'border-t-blue-600 text-blue-700',
  teal: 'border-t-teal-600 text-teal-700',
  violet: 'border-t-violet-600 text-violet-700',
  emerald: 'border-t-emerald-600 text-emerald-700',
  indigo: 'border-t-indigo-600 text-indigo-700',
  amber: 'border-t-amber-500 text-amber-700',
  navy: 'border-t-navy-800 text-navy-800',
};

const REACTION_BUTTONS = [
  { type: 'clap', label: 'Inspiring', icon: ThumbsUp, activeCls: 'bg-blue-600 text-white border-blue-600' },
  { type: 'fire', label: 'Exciting', icon: Flame, activeCls: 'bg-orange-500 text-white border-orange-500' },
  { type: 'bulb', label: 'Insightful', icon: Lightbulb, activeCls: 'bg-amber-500 text-white border-amber-500' },
  { type: 'heart', label: 'Love It', icon: Heart, activeCls: 'bg-rose-600 text-white border-rose-600' },
];

export default function MagazineRenderer({
  magazine,
  coverPreviewUrl = '',
  isPreview = false,
  onReact = null,
  reactingType = '',
}) {
  if (!magazine) return null;

  const theme = MAGAZINE_THEMES.find((t) => t.id === magazine.theme) || MAGAZINE_THEMES[0];
  const issueNumStr = magazine.issueNumber
    ? `ISSUE #${String(magazine.issueNumber).padStart(2, '0')}`
    : 'PREVIEW EDITION';
  const coverSrc = coverPreviewUrl || (magazine.coverImageUrl ? resolveFileUrl(magazine.coverImageUrl) : '');

  const highlights = magazine.highlights || [];
  const sections = magazine.sections || [];
  const keyTakeaways = magazine.keyTakeaways || [];
  const shoutouts = magazine.shoutouts || [];
  const reactionCounts = magazine.reactionCounts || { clap: 0, fire: 0, bulb: 0, heart: 0, total: 0 };
  const myReactions = magazine.myReactions || [];

  const handlePrint = () => {
    window.print();
  };

  return (
    <article className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden print:shadow-none print:border-0">
      {/* Editorial Top Masthead */}
      <div className="px-6 sm:px-10 py-3.5 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <BrandLogo variant="light" className="h-7 max-w-[140px]" />
          <span className="h-4 w-px bg-white/25 hidden sm:inline-block" />
          <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-tealbrand-400">
            ALPHA PULSE MAGAZINE
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
          <span>{issueNumStr}</span>
          <span>&bull;</span>
          <span>{magazine.editionLabel || 'Management Edition'}</span>
          {!isPreview && (
            <button
              type="button"
              onClick={handlePrint}
              className="print:hidden ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </button>
          )}
        </div>
      </div>

      {/* Magazine Cover Hero */}
      <div className={`relative ${theme.coverBg} text-white overflow-hidden`}>
        {coverSrc && (
          <>
            <img
              src={coverSrc}
              alt={magazine.headline}
              className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-luminosity"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/65 to-slate-950/40" />
          </>
        )}

        {/* Decorative subtle editorial grid overlay */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />

        <div className="relative z-10 px-6 sm:px-10 py-10 sm:py-14 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest border ${theme.tagBadge}`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              {magazine.coverTag || 'MANAGEMENT DIGEST'}
            </span>
            {magazine.issueCode && (
              <span className="font-mono text-[11px] font-semibold text-white/70 bg-white/10 px-2.5 py-1 rounded-full">
                {magazine.issueCode}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-[40px] font-black tracking-tight leading-[1.12] text-white">
            {magazine.headline}
          </h1>

          {magazine.subheadline && (
            <p className="mt-4 text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-3xl font-normal">
              {magazine.subheadline}
            </p>
          )}

          <div className={`w-20 h-1.5 rounded-full mt-6 ${theme.accentBar}`} />

          {/* Meeting Metadata Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-200/90">
            {magazine.meetingDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 opacity-80" />
                Meeting Date: <strong>{formatDate(magazine.meetingDate)}</strong>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 opacity-80" />
              <strong>{magazine.readingTimeMinutes || 2} min</strong> read
            </span>
            {magazine.attendees && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 opacity-80" />
                {magazine.attendees}
              </span>
            )}
            {!isPreview && (
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 opacity-80" />
                <strong>{magazine.uniqueReads ?? magazine.views ?? 0}</strong> reads
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Magazine Inside Pages */}
      <div className="px-6 sm:px-10 py-8 sm:py-10 space-y-9 bg-white">
        {/* At-a-Glance Highlights */}
        {highlights.length > 0 && (
          <section>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-400 mb-3">
              At a Glance • Highlights from the Table
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {highlights.map((hl, idx) => (
                <div key={idx} className={`rounded-xl border p-4 ${theme.highlightBorder}`}>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                    {hl.label || `Highlight ${idx + 1}`}
                  </p>
                  <p className={`text-2xl font-black mt-1 tracking-tight ${theme.highlightValue}`}>
                    {hl.value || `0${idx + 1}`}
                  </p>
                  <p className="text-xs text-slate-700 mt-1.5 leading-snug">{hl.detail}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Executive Lead Story */}
        {magazine.executiveSummary && (
          <section className="max-w-4xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-teal-600 mb-2">
              Editor&apos;s Note • Executive Summary
            </p>
            <p className="text-base sm:text-lg text-slate-800 leading-relaxed font-serif first-letter:text-5xl first-letter:font-black first-letter:text-navy-900 first-letter:float-left first-letter:mr-3 first-letter:leading-[0.85] first-letter:mt-1">
              {magazine.executiveSummary}
            </p>
          </section>
        )}

        {/* Multi-Column Feature Sections */}
        {sections.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
                Inside This Edition
              </span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {sections.map((sec, idx) => {
                const accentCls = SECTION_ACCENTS[sec.accent] || SECTION_ACCENTS.navy;
                const [borderTopCls, kickerColorCls] = accentCls.split(' ');
                const isWideLead = sections.length % 2 === 1 && idx === 0;
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border border-slate-200 border-t-4 ${borderTopCls} bg-slate-50/40 p-5 sm:p-6 space-y-3 ${
                      isWideLead ? 'md:col-span-2' : ''
                    }`}
                  >
                    <p className={`text-[10px] font-extrabold uppercase tracking-[0.18em] ${kickerColorCls}`}>
                      {sec.kicker || 'FEATURE STORY'}
                    </p>
                    <h3 className="text-lg sm:text-xl font-extrabold text-navy-900 leading-snug">
                      {sec.heading}
                    </h3>
                    {sec.body && (
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {sec.body}
                      </p>
                    )}
                    {sec.bullets?.length > 0 && (
                      <ul className="space-y-2 pt-1">
                        {sec.bullets.map((b, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Editorial Pull Quote */}
        {magazine.pullQuote?.text && (
          <section className={`rounded-2xl p-7 sm:p-9 ${theme.quoteBg} relative overflow-hidden`}>
            <Quote className={`w-10 h-10 opacity-30 absolute top-5 left-5 ${theme.quoteAccent}`} />
            <div className="relative z-10 max-w-3xl mx-auto text-center space-y-3">
              <p className="text-lg sm:text-2xl font-serif italic leading-relaxed text-white">
                &ldquo;{magazine.pullQuote.text}&rdquo;
              </p>
              <p className={`text-xs font-bold uppercase tracking-[0.18em] ${theme.quoteAccent}`}>
                — {magazine.pullQuote.attribution || 'Alpha Elevators Leadership'}
              </p>
            </div>
          </section>
        )}

        {/* Bottom 2-Column Spread: Key Decisions & Spotlight Shoutouts */}
        {(keyTakeaways.length > 0 || shoutouts.length > 0) && (
          <section
            className={`grid grid-cols-1 ${
              keyTakeaways.length > 0 && shoutouts.length > 0 ? 'lg:grid-cols-2' : ''
            } gap-6`}
          >
            {keyTakeaways.length > 0 && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-6 space-y-3">
                <h4 className="text-sm font-extrabold uppercase tracking-wider text-navy-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Key Decisions &amp; Action Roadmap
                </h4>
                <ul className="space-y-2.5">
                  {keyTakeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-slate-800">
                      <span className="w-5 h-5 rounded-full bg-navy-800 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {shoutouts.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-6 space-y-3">
                <h4 className="text-sm font-extrabold uppercase tracking-wider text-amber-950 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600" />
                  Spotlight &amp; Team Appreciation
                </h4>
                <ul className="space-y-2.5">
                  {shoutouts.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-amber-950">
                      <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span className="leading-snug">{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Footer & Employee Reactions Bar */}
        <footer className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            <p className="font-bold text-navy-900">
              Published by {magazine.publishedByName || magazine.createdByName || 'Alpha Elevators HR'}
            </p>
            <p className="mt-0.5">
              {magazine.publishedAt
                ? `Released to all employees on ${formatDate(magazine.publishedAt)}`
                : 'Live Preview — Ready to publish to all employees'}
            </p>
          </div>

          {!isPreview && onReact && (
            <div className="print:hidden flex flex-wrap items-center gap-2">
              {REACTION_BUTTONS.map((btn) => {
                const Icon = btn.icon;
                const active = myReactions.includes(btn.type);
                const count = reactionCounts[btn.type] || 0;
                return (
                  <button
                    key={btn.type}
                    type="button"
                    disabled={reactingType === btn.type}
                    onClick={() => onReact(magazine._id, btn.type)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                      active
                        ? btn.activeCls
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{btn.label}</span>
                    {count > 0 && <span className="font-mono text-[11px] opacity-90">({count})</span>}
                  </button>
                );
              })}
            </div>
          )}
        </footer>
      </div>
    </article>
  );
}
