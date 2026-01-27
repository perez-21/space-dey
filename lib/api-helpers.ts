// lib/api-helpers.ts
// Helper functions for API routes

export const STOREGANISE_API_BASE = 'https://spacedey-trial.storeganise.com/api/v1';

export interface ApiRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  token?: string;
}

export async function proxyToStoreganise(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<Response> {
  const { method = 'GET', headers = {}, body, token } = options;

  const url = `${STOREGANISE_API_BASE}${endpoint}`;

  const requestHeaders: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...headers,
  };

  if (token) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }

  const fetchOptions: RequestInit = {
    method,
    headers: requestHeaders,
    credentials: 'include',
  };

  if (body && method !== 'GET' && method !== 'HEAD') {
    fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  try {
    const response = await fetch(url, fetchOptions);

    // Clone the response so we can read it multiple times
    const responseData = await response.text();

    // Create a new response with the same status and headers
    const newResponse = new Response(responseData, {
      status: response.status,
      statusText: response.statusText,
      headers: {
        'Content-Type': response.headers.get('Content-Type') || 'application/json',
      },
    });

    return newResponse;
  } catch (error) {
    console.error('Storeganise API proxy error:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to connect to Storeganise API',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export function getAuthToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  return null;
}

export function extractPathFromRequest(request: Request, basePath: string): string {
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Remove the base path and get the remaining path
  const remainingPath = pathname.replace(`/api${basePath}`, '') || '/';
  return remainingPath;
}

