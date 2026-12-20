import { memo, useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { NewsIcon } from '@/components/icons';

/**
 * [Форк] Закреплённая (featured) новость — узкой полосой над заголовком
 * каждой страницы кабинета.
 *
 * Монтируется один раз в AppShell, поэтому появляется везде, кроме экранов
 * без `Layout` (логин, полноэкранные флоу, админка). Нажатие ведёт на статью.
 *
 * Оформление намеренно тихое: акцентная полоска слева и лёгкая заливка
 * вместо градиентов и «пульса» — напоминание, а не баннер на всю ширину.
 */

const STORAGE_KEY = 'news.alert.dismissed';

function readDismissedId(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}

function rememberDismissedId(id: number) {
  try {
    localStorage.setItem(STORAGE_KEY, String(id));
  } catch {
    /* приватный режим / заблокированное хранилище — не повод падать */
  }
}

interface FeaturedNewsAlertProps {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  category: string;
  publishedAt: string | null;
}

export const FeaturedNewsAlert = memo(function FeaturedNewsAlert({
  id,
  slug,
  title,
  excerpt,
  category,
  publishedAt,
}: FeaturedNewsAlertProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState<number | null>(readDismissedId);

  const visible = dismissed !== id;

  const handleOpen = useCallback(() => navigate(`/news/${slug}`), [navigate, slug]);

  const handleDismiss = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      rememberDismissedId(id);
      setDismissed(id);
    },
    [id],
  );

  if (!visible) return null;

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
      }}
      className="group mb-6 flex cursor-pointer items-center gap-3 rounded-xl border border-accent-400/25 bg-accent-400/[0.06] py-3 pl-3.5 pr-2.5 text-left transition-colors duration-300 hover:border-accent-400/45 hover:bg-accent-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 focus-visible:ring-offset-2 focus-visible:ring-offset-dark-950"
    >
      <span aria-hidden className="h-8 w-[3px] shrink-0 rounded-full bg-accent-400" />

      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent-400">
          <NewsIcon className="h-3 w-3 shrink-0" />
          <span className="shrink-0">{t('news.important', 'Важное')}</span>
          {category && (
            <>
              <span className="text-dark-600">•</span>
              <span className="truncate text-dark-500">{category}</span>
            </>
          )}
        </div>

        <p className="truncate text-sm font-semibold text-dark-100 transition-colors group-hover:text-white">
          {title}
        </p>

        {/* Описание — только там, где хватает места */}
        {excerpt && (
          <p className="mt-0.5 hidden truncate text-[13px] text-dark-400 sm:block">{excerpt}</p>
        )}
      </div>

      {publishedAt && (
        <span className="hidden shrink-0 font-mono text-[11px] text-dark-600 sm:block">
          {new Date(publishedAt).toLocaleDateString(i18n.language)}
        </span>
      )}

      <button
        type="button"
        aria-label={t('news.dismissAlert', 'Скрыть объявление')}
        onClick={handleDismiss}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-dark-500 transition-colors hover:bg-dark-800 hover:text-dark-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
          <path
            d="M3 3l10 10M13 3L3 13"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
});
