import { Award, Film, MessageCircle, Shield, X } from 'lucide-react';
import { UI } from '../i18n';
import type { Lang } from '../types';

export function AlgeriaFlag({ className = 'h-4 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 30 20"
      className={`inline-block shrink-0 rounded-[3px] shadow-sm ring-1 ring-white/20 ${className}`}
      aria-label="Algeria"
    >
      <rect width="15" height="20" x="0" y="0" fill="#006233" />
      <rect width="15" height="20" x="15" y="0" fill="#ffffff" />
      <circle cx="15" cy="10" r="5" fill="#d21034" />
      <circle cx="16.3" cy="10" r="4" fill="#ffffff" />
      <polygon
        fill="#d21034"
        points="15.8,7.6 16.4,9.3 18.2,9.3 16.7,10.3 17.3,12 15.8,11 14.3,12 14.9,10.3 13.4,9.3 15.2,9.3"
      />
    </svg>
  );
}

interface AboutOwnerModalProps {
  lang: Lang;
  onClose: () => void;
}

export function AboutOwnerModal({ lang, onClose }: AboutOwnerModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-emerald-500/30 bg-slate-900 shadow-2xl shadow-emerald-950/50"
      >
        {/* Top Accent Banner */}
        <div className="relative bg-gradient-to-br from-emerald-600/30 via-slate-900 to-slate-900 px-6 pb-5 pt-6">
          <button
            onClick={onClose}
            aria-label={UI.owner.close[lang]}
            className="absolute end-4 top-4 cursor-pointer rounded-full bg-slate-800/80 p-1.5 text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-lg shadow-emerald-950/60">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white">
                <span>{UI.appName}</span>
                <AlgeriaFlag className="h-4 w-6" />
              </h2>
              <p className="text-xs font-semibold text-emerald-400">
                {UI.subtitle[lang]} • {UI.owner.version}
              </p>
            </div>
          </div>
        </div>

        {/* Owner Card */}
        <div className="space-y-4 px-6 pb-6 pt-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                <Award className="h-4 w-4" />
                <span>{UI.owner.heading[lang]}</span>
              </div>
              <AlgeriaFlag className="h-4 w-6" />
            </div>

            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <img
                  src="/owner.jpg"
                  alt={UI.owner.name[lang]}
                  className="h-20 w-20 rounded-2xl border-2 border-emerald-500/60 object-cover object-top shadow-lg"
                />
                <span className="absolute -bottom-1 -end-1 rounded bg-slate-950 p-0.5 shadow">
                  <AlgeriaFlag className="h-3.5 w-5" />
                </span>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-base font-extrabold text-white">
                  <span>{UI.owner.name[lang]}</span>
                </p>
                <p className="text-xs font-semibold text-slate-400">
                  {UI.owner.nameAlt[lang]}
                </p>
              </div>
            </div>

            <p className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-bold leading-relaxed text-emerald-200">
              {UI.owner.role[lang]}
            </p>

            {/* WhatsApp Direct Contact */}
            <a
              href={UI.owner.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md shadow-emerald-950/40 transition hover:bg-emerald-400"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{UI.owner.whatsappLabel[lang]}</span>
              <span dir="ltr" className="font-mono font-bold">
                ({UI.owner.whatsappDisplay})
              </span>
            </a>
          </div>

          <p className="text-xs leading-relaxed text-slate-300">
            {UI.owner.bio[lang]}
          </p>

          <a
            href="/promo-video.html"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/15 px-4 py-2.5 text-xs font-bold text-violet-200 transition hover:bg-violet-500/25"
          >
            <Film className="h-4 w-4" />
            <span>
              {lang === 'ar'
                ? 'مشاهدة وتحميل الفيديو التوضيحي للتطبيق (HD)'
                : lang === 'fr'
                ? 'Regarder & Télécharger la vidéo promo (HD)'
                : 'Watch & Download Promo Video (HD)'}
            </span>
          </a>

          <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              © 2026 {UI.appName} <AlgeriaFlag className="h-3 w-4.5" />
            </span>
            <button
              onClick={onClose}
              className="cursor-pointer rounded-xl bg-slate-800 px-4 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700"
            >
              {UI.owner.close[lang]}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
