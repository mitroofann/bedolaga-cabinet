import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useNewsFeed, NEWS_FEED_LIMIT } from '@/api/newsPublic';
import { ArrowIcon } from '@/components/icons';
import { Skeleton, SkeletonGroup } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { uiLocale } from '@/utils/uiLocale';
import type { NewsListItem } from '@/types/news';

/**
 * [Форк] Вкладка «Новости» внутри страницы «Информация».
 *
 * Отдельный компактный список, потому что `NewsSection` свёрстан под широкую
 * колонку дашборда (hero-карточка + сетка). Категории — фильтры, закреплённая
 * статья помечена «Важное» и остаётся первой при любом фильтре, чтобы совпадать
 * с баннером над заголовком страницы.
 */

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function safeColor(color: string | null | undefined, fallback = '#888888'): string {
  return color && HEX_COLOR_RE.test(color) ? color : fallback;
}

export default function NewsTabContent() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data, isLoading } = useNewsFeed();
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState(NEWS_FEED_LIMIT);

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const total = data?.total ?? 0;
  const categories = useMemo(() => data?.categories ?? [], [data?.categories]);

  const visible = useMemo(() => {
    const filtered = category ? items.filter((n) => n.category === category) : items;
    // Закреплённая — всегда первой: она же висит баннером на всех страницах.
    return [...filtered]
      .sort((a, b) => Number(b.is_featured) - Number(a.is_featured))
      .slice(0, limit);
  }, [items, category, limit]);

  const open = useCallback((slug: string) => navigate(`/news/${slug}`), [navigate]);

  const changeCategory = useCallback((next: string) => {
    setCategory(next);
    setLimit(NEWS_FEED_LIMIT);
  }, []);

  if (isLoading && items.length === 0) {
    return (
      <SkeletonGroup className="space-y-3">
        <Skeleton variant="card" count={3} className="h-24" />
      </SkeletonGroup>
    );
  }

  if (items.length === 0) {
    return <div className="py-8 text-center text-dark-400">{t('news.noNews')}</div>;
  }

  return (
    <div className="space-y-4">
      {categories.length > 0 && (
        <div
          className="scrollbar-hide flex gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label={t('news.title')}
        >
          {[['', t('news.filterAll')] as const, ...categories.map((c) => [c, c] as const)].map(
            ([value, label]) => (
              <button
                key={value || 'all'}
                role="tab"
                aria-selected={category === value}
                onClick={() => changeCategory(value)}
                className={cn(
                  'min-h-[38px] shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                  category === value
                    ? 'bg-accent-500 text-on-accent'
                    : 'bg-dark-800 text-dark-300 hover:bg-dark-700',
                )}
              >
                {label}
              </button>
            ),
          )}
        </div>
      )}

      <div className="space-y-3">
        {visible.map((item) => (
          <NewsRow key={item.id} item={item} onOpen={open} />
        ))}
      </div>

      {visible.length < total && !category && (
        <div className="text-center">
          <button
            onClick={() => setLimit((prev) => prev + NEWS_FEED_LIMIT)}
            className="min-h-[44px] rounded-xl border border-dark-700 px-8 py-3 text-[13px] font-semibold text-dark-300 transition-colors hover:border-accent-400/30 hover:text-accent-400"
          >
            {t('news.loadMore')}
          </button>
        </div>
      )}
    </div>
  );
}

function NewsRow({ item, onOpen }: { item: NewsListItem; onOpen: (slug: string) => void }) {
  const { t } = useTranslation();
  const color = safeColor(item.category_color);

  return (
    <article
      role="link"
      tabIndex={0}
      onClick={() => onOpen(item.slug)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(item.slug);
        }
      }}
      className={cn(
        'bento-card group cursor-pointer p-4 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400',
        item.is_featured
          ? 'border-l-[3px] border-l-accent-400 hover:border-accent-400/50'
          : 'hover:border-dark-600',
      )}
    >
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest"
          style={{ color }}
        >
          <span className="h-1 w-1 rounded-full" style={{ background: color }} />
          {item.category}
        </span>
        {item.is_featured && (
          <span className="rounded bg-accent-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-accent-400">
            {t('news.important', 'Важное')}
          </span>
        )}
        {item.tag && (
          <span className="font-mono text-[10px] uppercase tracking-wider text-dark-500">
            {item.tag}
          </span>
        )}
        {item.published_at && (
          <span className="ml-auto font-mono text-[10px] text-dark-600">
            {new Date(item.published_at).toLocaleDateString(uiLocale())}
          </span>
        )}
      </div>

      <h3 className="break-words text-[15px] font-semibold leading-snug text-dark-50 transition-colors group-hover:text-white">
        {item.title}
      </h3>

      {item.excerpt && (
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-dark-400">
          {item.excerpt}
        </p>
      )}

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-dark-500">
        <span className="font-mono">
          {item.read_time_minutes} {t('news.readTime')}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-accent-400 transition-all duration-300 group-hover:gap-2.5">
          {t('news.readMore')}
          <ArrowIcon />
        </span>
      </div>
    </article>
  );
}
