import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { GiftIcon } from '@/components/icons';
import { useCurrency } from '../../hooks/useCurrency';
import type { ReferralTerms } from '../../types';

/**
 * [Форк] Сумма без «лишних» копеек: целые рубли печатаются без дробной части
 * (1000, а не 1000.00), дробные — с двумя знаками как раньше. Внутри — общий
 * formatAmount, меняется только количество знаков.
 */
export function useWholeAmount() {
  const { formatAmount } = useCurrency();
  return (rubAmount: number) => formatAmount(rubAmount, Number.isInteger(rubAmount) ? 0 : 2);
}

interface ReferralPromoBannerProps {
  /** Terms from GET /cabinet/referral/terms (may be undefined while loading) */
  terms?: ReferralTerms;
  /**
   * Акцентный вариант: чуть заметнее (accent-фон вместо нейтральной карточки).
   * Используется на странице подписки, где баннер конкурирует за внимание
   * с кнопкой продления; на /referral обычный стиль не нужен.
   */
  compact?: boolean;
  className?: string;
}

/**
 * [Форк] Промо-баннер реферальной программы «Пригласи друга».
 *
 * Показывается на странице подписки перед кнопкой продления и на /referral.
 * Все цифры берутся из /cabinet/referral/terms, ничего не хардкодится:
 * если бэкенд ещё не отдаёт `max_commission_kopeks` (старая версия) или
 * потолок выключен (0), баннер не показывается вовсе — чтобы не обещать
 * пользователю сумму, которую программа не платит.
 */
export function ReferralPromoBanner({
  terms,
  compact = false,
  className,
}: ReferralPromoBannerProps) {
  const { t } = useTranslation();
  const { currencySymbol } = useCurrency();
  const formatWhole = useWholeAmount();

  const maxCommissionKopeks = terms?.max_commission_kopeks ?? 0;
  // Баннер имеет смысл только когда есть что обещать: потолок > 0.
  // (Условие показа «кому» — на вызывающей стороне: там известен контекст подписки.)
  if (maxCommissionKopeks <= 0) return null;

  const maxRubles = maxCommissionKopeks / 100;
  // The recurring rate may be 0 while the first top-up has its own rate.
  // Older backends do not return the new field, so retain the old fallback.
  const percent = terms?.first_payment_commission_percent ?? terms?.commission_percent ?? 0;
  const minTopupRubles = (terms?.minimum_topup_kopeks ?? 0) / 100;

  const currencyAmount = (rubAmount: number) => `${formatWhole(rubAmount)} ${currencySymbol}`;
  const description = t('referral.promo.description', {
    percent,
    minTopup: currencyAmount(minTopupRubles),
    maxCommission: currencyAmount(maxRubles),
  });

  return (
    <Link
      to="/referral"
      className={
        className ||
        `group relative block overflow-hidden rounded-3xl border p-5 transition-colors ${
          compact
            ? 'border-accent-500/30 bg-accent-500/10 hover:bg-accent-500/15'
            : 'border-dark-700/40 bg-dark-800/30 hover:bg-dark-800/50'
        }`
      }
    >
      {/* [Форк] Иконка в строке с заголовком, описание — ниже во всю ширину:
          на узких экранах боковая колонка под иконку съедала место. */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-accent-500/20 text-accent-400">
          <GiftIcon className="h-5 w-5" />
        </div>
        <div className="text-[15px] font-semibold text-dark-100">
          {t('referral.promo.title', { max: currencyAmount(maxRubles) })}
        </div>
      </div>
      <p className="mt-1 text-sm leading-snug text-dark-400 whitespace-pre-line">{description}</p>
      <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent-400 transition-transform duration-200 group-hover:translate-x-0.5">
        {t('referral.promo.cta')}
        <svg
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H7" />
        </svg>
      </span>
    </Link>
  );
}
