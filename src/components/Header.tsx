import { Languages } from 'lucide-react';
import type { TranslationCopy } from '../i18n';

interface HeaderProps {
  t: TranslationCopy;
  onToggleLanguage: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function Header({ t, onToggleLanguage, onNavigateSection }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#scanner"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('scanner');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          {t.brandName}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#scanner"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('scanner');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-blue-700 hover:underline underline-offset-4"
          >
            {t.nav.scanner}
          </a>
          <a
            href="#workflow"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('workflow');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-blue-700 hover:underline underline-offset-4"
          >
            {t.nav.workflow}
          </a>
          <a
            href="#fields"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('fields');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-blue-700 hover:underline underline-offset-4"
          >
            {t.nav.fields}
          </a>
          <a
            href="#privacy"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('privacy');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-blue-700 hover:underline underline-offset-4"
          >
            {t.nav.privacy}
          </a>
        </nav>

        {/* Zone 3: Single primary action (Language switch) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900 transition-colors duration-150 hover:border-blue-600 hover:bg-blue-50 hover:text-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
          >
            <Languages className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>{t.nav.switchLanguage}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
