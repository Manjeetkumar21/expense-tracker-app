export interface OAuthCallbackTokens {
  access_token: string | null;
  refresh_token: string | null;
  code: string | null;
}

export function getOAuthCallbackParams(url: string): {
  errorCode: string | null;
  params: Record<string, string>;
} {
  const parsed = new URL(url, 'https://phony.example');

  const errorCode =
    parsed.searchParams.get('errorCode') ?? parsed.searchParams.get('error_description');

  const params = Object.fromEntries(parsed.searchParams.entries());

  if (parsed.hash) {
    new URLSearchParams(parsed.hash.replace(/^#/, '')).forEach((value, key) => {
      params[key] = value;
    });
  }

  return { errorCode, params };
}

export function parseOAuthCallbackUrl(url: string): OAuthCallbackTokens {
  const { params } = getOAuthCallbackParams(url);

  return {
    access_token: params.access_token ?? null,
    refresh_token: params.refresh_token ?? null,
    code: params.code ?? null,
  };
}