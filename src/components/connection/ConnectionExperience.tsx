import { useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useSubscriptionMirror } from '@/hooks/useSubscriptionMirror';
import { MirrorSelector } from '@/components/connection/MirrorSelector';
import { mirrorAppConfig } from '@/utils/subscriptionMirrors';
import { openLink as sdkOpenLink } from '@telegram-apps/sdk-react';
import { subscriptionApi } from '@/api/subscription';
import { useTelegramSDK } from '@/hooks/useTelegramSDK';
import { SettingsIcon } from '@/components/icons';
import { resolveTemplate, hasTemplates } from '@/utils/templateEngine';
import { openAppScheme } from '@/utils/openAppScheme';
import { isHappCryptolinkMode, resolveConnectionUrlForUi } from '@/utils/connectionLink';
import { useAuthStore } from '@/store/auth';
import type { AppConfig, RemnawavePlatformData } from '@/types';
import { Skeleton, SkeletonGroup } from '@/components/ui/skeleton';
import InstallationGuide from './InstallationGuide';

interface ConnectionExperienceProps {
  subscriptionId?: number;
  onGoBack?: () => void;
}

/** The complete, reusable device-connection experience for a subscription. */
export function ConnectionExperience({ subscriptionId, onGoBack }: ConnectionExperienceProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const { isTelegramWebApp } = useTelegramSDK();

  const {
    data: canonicalAppConfig,
    isLoading,
    error,
  } = useQuery<AppConfig>({
    queryKey: ['appConfig', subscriptionId, user?.id],
    queryFn: () => subscriptionApi.getAppConfig(subscriptionId),
  });
  const { data: connectionLink, isLoading: isConnectionLinkLoading } = useQuery({
    queryKey: ['connectionLink', subscriptionId, user?.id],
    queryFn: () => subscriptionApi.getConnectionLink(subscriptionId),
    retry: false,
    staleTime: 0,
  });

  const mirrorSelection = useSubscriptionMirror(
    connectionLink,
    canonicalAppConfig?.subscriptionUrl ?? null,
    canonicalAppConfig?.hideLink,
  );
  const appConfig = useMemo(() => {
    if (!canonicalAppConfig || !mirrorSelection.selectedId) return canonicalAppConfig;
    return mirrorAppConfig(
      canonicalAppConfig,
      canonicalAppConfig.subscriptionUrl,
      mirrorSelection.url,
    );
  }, [canonicalAppConfig, mirrorSelection.selectedId, mirrorSelection.url]);

  const canonicalQrConnectionUrl = useMemo(
    () =>
      resolveConnectionUrlForUi({
        mode: connectionLink?.connect_mode,
        happSchemeLink: connectionLink?.happ_scheme_link,
        displayLink: connectionLink?.display_link,
        subscriptionUrl: connectionLink?.subscription_url,
        happCryptLink: connectionLink?.happ_cryptolink,
        happCryptoLink: connectionLink?.happ_crypto_link,
        happLink: connectionLink?.happ_link,
        fallbackUrl: canonicalAppConfig?.subscriptionUrl,
      }),
    [canonicalAppConfig?.subscriptionUrl, connectionLink],
  );
  const qrConnectionUrl = mirrorSelection.selectedId
    ? mirrorSelection.url
    : canonicalQrConnectionUrl;

  const handleGoBack = useCallback(() => {
    if (onGoBack) onGoBack();
    else navigate(-1);
  }, [navigate, onGoBack]);

  const handleOpenQR = useCallback(() => {
    if (!qrConnectionUrl) return;
    navigate('/connection/qr', {
      replace: !isTelegramWebApp,
      state: {
        url: qrConnectionUrl,
        hideLink: connectionLink?.hide_link ?? appConfig?.hideLink ?? false,
        subscriptionId,
      },
    });
  }, [
    navigate,
    qrConnectionUrl,
    connectionLink?.hide_link,
    appConfig?.hideLink,
    isTelegramWebApp,
    subscriptionId,
  ]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleGoBack();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleGoBack]);

  const resolveUrl = useCallback(
    (url: string): string => {
      if (!hasTemplates(url) || !appConfig?.subscriptionUrl) return url;
      return resolveTemplate(url, {
        subscriptionUrl: appConfig.subscriptionUrl,
        username: user?.username ?? undefined,
      });
    },
    [appConfig?.subscriptionUrl, user?.username],
  );

  const openDeepLink = useCallback(
    (deepLink: string) => {
      let resolved = hasTemplates(deepLink) ? resolveUrl(deepLink) : deepLink;
      if (
        isHappCryptolinkMode(connectionLink?.connect_mode) &&
        qrConnectionUrl &&
        (!resolved || resolved === appConfig?.subscriptionUrl || hasTemplates(resolved))
      ) {
        resolved = qrConnectionUrl;
      }
      const finalUrlForTelegram = /^https?:\/\//i.test(resolved)
        ? resolved
        : `${window.location.origin}/miniapp/redirect.html?url=${encodeURIComponent(resolved)}&lang=${i18n.language || 'en'}`;
      if (isTelegramWebApp) {
        try {
          sdkOpenLink(finalUrlForTelegram, { tryInstantView: false });
          return;
        } catch {
          /* SDK unavailable; use browser fallback. */
        }
      }
      openAppScheme(resolved);
    },
    [
      appConfig?.subscriptionUrl,
      connectionLink?.connect_mode,
      i18n.language,
      isTelegramWebApp,
      qrConnectionUrl,
      resolveUrl,
    ],
  );

  const hasApps = useMemo(
    () =>
      Object.values(appConfig?.platforms ?? {}).some(
        (platform: RemnawavePlatformData) => platform.apps?.length > 0,
      ),
    [appConfig?.platforms],
  );

  if (isLoading || isConnectionLinkLoading)
    return (
      <SkeletonGroup className="space-y-6 pb-6">
        {/* Повторяет шапку InstallationGuide: кнопка «назад», заголовок, выбор платформы. */}
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
          <Skeleton className="h-6 flex-1" />
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
        </div>
        <Skeleton variant="card" count={3} className="h-24" />
      </SkeletonGroup>
    );
  if (error || !appConfig || !hasApps)
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-dark-800">
          <svg
            className="h-8 w-8 text-dark-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"
            />
          </svg>
        </div>
        <h3 className="mb-2 text-xl font-bold text-dark-100">
          {t('subscription.connection.notConfigured')}
        </h3>
        <p className="mb-6 max-w-sm text-dark-400">
          {isAdmin
            ? t('subscription.connection.notConfiguredAdmin')
            : t('subscription.connection.notConfiguredUser')}
        </p>
        {isAdmin && (
          <Link to="/admin/apps" className="btn-primary inline-flex items-center gap-2 px-6 py-2.5">
            <SettingsIcon className="h-4 w-4" />
            {t('subscription.connection.goToApps')}
          </Link>
        )}
      </div>
    );
  if (!appConfig.hasSubscription)
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <h3 className="mb-2 text-xl font-bold text-dark-100">
          {t('subscription.connection.title')}
        </h3>
        <p className="mb-4 text-dark-400">{t('subscription.connection.noSubscription')}</p>
        <button onClick={handleGoBack} className="btn-primary px-6 py-2">
          {t('common.close')}
        </button>
      </div>
    );

  return (
    <InstallationGuide
      appConfig={appConfig}
      mirrorSelector={<MirrorSelector selection={mirrorSelection} />}
      onOpenDeepLink={openDeepLink}
      isTelegramWebApp={isTelegramWebApp}
      onGoBack={handleGoBack}
      onOpenQR={handleOpenQR}
      username={user?.username ?? undefined}
    />
  );
}
