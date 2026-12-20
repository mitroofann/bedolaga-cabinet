import { useFeaturedNews } from '@/api/newsPublic';
import { FeaturedNewsAlert } from '@/components/news/FeaturedNewsAlert';

/**
 * [Форк] Точка подключения баннера в AppShell: сама логика лежит в
 * `FeaturedNewsAlert`, чтобы разметку оболочки не раздувать.
 */
export function FeaturedNewsAlertSlot() {
  const news = useFeaturedNews();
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
