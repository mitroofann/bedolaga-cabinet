import { useEffect } from 'react';
import { useFeaturedNews, useNewsFeed } from '@/api/newsPublic';
import { FeaturedNewsAlert } from '@/components/news/FeaturedNewsAlert';

/**
 * [Форк] Точка подключения баннера в AppShell: сама логика лежит в
 * `FeaturedNewsAlert`, чтобы разметку оболочки не раздувать.
 */
export function FeaturedNewsAlertSlot() {
  const { data, isError, error } = useNewsFeed();
  const news = useFeaturedNews();

  // Временная диагностика: причина «блока не видно» — пустой ответ или ошибка
  // эндпоинта. Убрать, когда подключение подтверждено.
  useEffect(() => {
    if (isError) {
      console.warn('[fork:news] /cabinet/news failed', error);
    } else if (data) {
      console.info(
        '[fork:news] items',
        data.items.length,
        'featured',
        data.items.filter((i) => i.is_featured).map((i) => i.slug),
      );
    }
  }, [data, isError, error]);

  if (!news) return null;

  return (
    <FeaturedNewsAlert
      id={news.id}
      slug={news.slug}
      title={news.title}
      excerpt={news.excerpt}
      category={news.category}
      publishedAt={news.published_at}
    />
  );
}
