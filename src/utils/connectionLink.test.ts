import { describe, expect, it, vi } from 'vitest';
import { extractSubscriptionUrl, resolveConnectionUrlForUi } from './connectionLink';

// Keep connection resolution real; the encryption boundary returns distinguishable
// opaque payloads for the old and current URLs.
vi.mock('@kastov/cryptohapp', () => ({
  createHappCryptoLink: (url: string) =>
    url === 'https://new.example/sub/test'
      ? 'happ://crypt4/new-test-payload'
      : 'happ://crypt4/old-test-payload',
}));

describe('connection after a subscription domain change', () => {
  it('generates crypto from the current URL after the server invalidates the old link', () => {
    expect(
      resolveConnectionUrlForUi({
        mode: 'happ_cryptolink',
        subscriptionUrl: 'https://new.example/sub/test',
        displayLink: 'https://new.example/sub/test',
        happCryptoLink: null,
        fallbackUrl: 'https://old.example/sub/test',
      }),
    ).toBe('happ://crypt4/new-test-payload');
  });

  it('uses the regenerated server crypto link when present', () => {
    expect(
      resolveConnectionUrlForUi({
        mode: 'happ_cryptolink',
        subscriptionUrl: 'https://new.example/sub/test',
        happCryptoLink: 'happ://crypt5/new-test-payload',
      }),
    ).toBe('happ://crypt5/new-test-payload');
  });
});

describe('extractSubscriptionUrl', () => {
  it('returns a plain https url unchanged', () => {
    expect(extractSubscriptionUrl('https://sub.example.com/abc')).toBe(
      'https://sub.example.com/abc',
    );
  });

  it('extracts from path-embedded deep links (incy, happ)', () => {
    expect(extractSubscriptionUrl('incy://import/https://sub.example.com/abc')).toBe(
      'https://sub.example.com/abc',
    );
    expect(extractSubscriptionUrl('happ://add/https://sub.example.com/abc')).toBe(
      'https://sub.example.com/abc',
    );
  });

  it('strips #fragment profile names (streisand)', () => {
    expect(extractSubscriptionUrl('streisand://import/https://sub.example.com/abc#MyVPN')).toBe(
      'https://sub.example.com/abc',
    );
  });

  it('extracts from ?url= query params, decoding and dropping other params', () => {
    expect(
      extractSubscriptionUrl(
        'v2rayng://install-sub?url=https%3A%2F%2Fsub.example.com%2Fabc&name=VPN',
      ),
    ).toBe('https://sub.example.com/abc');
    expect(
      extractSubscriptionUrl('clash://install-config?url=https://sub.example.com/abc&name=X'),
    ).toBe('https://sub.example.com/abc');
  });

  it('decodes URL-encoded path-embedded links (hiddify)', () => {
    expect(extractSubscriptionUrl('hiddify://import/https%3A%2F%2Fsub.example.com%2Fabc')).toBe(
      'https://sub.example.com/abc',
    );
  });

  it('decodes base64 payloads (shadowrocket sub://)', () => {
    const b64 = btoa('https://sub.example.com/abc');
    expect(extractSubscriptionUrl(`sub://${b64}`)).toBe('https://sub.example.com/abc');
  });

  it('keeps & that belongs to the subscription url itself', () => {
    expect(
      extractSubscriptionUrl('v2box://install-sub?url=https://sub.example.com/abc?key=1&x=2'),
    ).toBe('https://sub.example.com/abc?key=1');
  });

  it('returns null when nothing is embedded (happ crypt links)', () => {
    expect(extractSubscriptionUrl('happ://crypt4/AbCdEfGh123')).toBeNull();
    expect(extractSubscriptionUrl('')).toBeNull();
    expect(extractSubscriptionUrl(null)).toBeNull();
    expect(extractSubscriptionUrl(undefined)).toBeNull();
  });
});
