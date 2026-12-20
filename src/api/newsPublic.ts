import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { newsApi } from './news';
import type { NewsListResponse } from '../types/news';

/**
 * [Форк] Публичный кэш списка новостей.
 *
 * Один запрос `GET /cabinet/news` на всё приложение: его читают и вкладка
 * «Новости» на странице «Информация», и баннер закреплённой (featured) новости
 * над заголовком любой страницы. Ключ общий, поэтому переход между страницами
 * не вызывает повторный запрос, а баннер не появляется с задержкой.
 *
 * Снятие новости с закрепления / публикация подхватятся в течение 5 минут
 * либо сразу после `queryClient.invalidateQueries({ queryKey: ... })`.
 */
export const NEWS_FEED_LIMIT = 20;

export const newsFeedQueryKey = ['news', 'list', 'feed', NEWS_FEED_LIMIT] as const;

export function useNewsFeed() {
  return useQuery<NewsListResponse>({
    queryKey: newsFeedQueryKey,
    queryFn: () => newsApi.getNews({ limit: NEWS_FEED_LIMIT, offset: 0 }),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    // Смена категории во вкладке «Новости» — не повод показывать скелетон.
    placeholderData: keepPreviousData,
    // Баннер висит на каждой странице: при отвалившемся новостном эндпоинте
    // молча прячем его и не повторяем запрос на каждый переход.
    retry: 1,
  });
}

/** Закреплённая новость, либо `null`, если её нет / запрос не удался. */
export function useFeaturedNews() {
  const { data } = useNewsFeed();
  return data?.items.find((item) => item.is_featured) ?? null;
}
