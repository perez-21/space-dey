// lib/storeganise-api-client.ts
// Client-side helper for using the Next.js API routes

class StoreganiseAPIClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = '/api';
  }

  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sg_token');
    }
    return null;
  }

  private async request(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
    });

    return response;
  }

  // Admin API methods
  async adminGet(path: string = '', queryParams?: Record<string, string>) {
    const queryString = queryParams
      ? '?' + new URLSearchParams(queryParams).toString()
      : '';
    const endpoint = `/v1/admin${path ? `/${path}` : ''}${queryString}`;
    const response = await this.request(endpoint, { method: 'GET' });
    return response.json();
  }

  async adminPost(path: string = '', data?: any) {
    const endpoint = `/v1/admin${path ? `/${path}` : ''}`;
    const response = await this.request(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
    return response.json();
  }

  async adminPut(path: string, data: any) {
    const endpoint = `/v1/admin/${path}`;
    const response = await this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.json();
  }

  async adminPatch(path: string, data: any) {
    const endpoint = `/v1/admin/${path}`;
    const response = await this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.json();
  }

  async adminDelete(path: string) {
    const endpoint = `/v1/admin/${path}`;
    const response = await this.request(endpoint, { method: 'DELETE' });
    return response.json();
  }

  // Users API methods
  async usersGet(path: string = '', queryParams?: Record<string, string>) {
    const queryString = queryParams
      ? '?' + new URLSearchParams(queryParams).toString()
      : '';
    const endpoint = `/v1/users${path ? `/${path}` : ''}${queryString}`;
    const response = await this.request(endpoint, { method: 'GET' });
    return response.json();
  }

  async usersPost(path: string = '', data?: any) {
    const endpoint = `/v1/users${path ? `/${path}` : ''}`;
    const response = await this.request(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
    return response.json();
  }

  async usersPut(path: string, data: any) {
    const endpoint = `/v1/users/${path}`;
    const response = await this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.json();
  }

  async usersPatch(path: string, data: any) {
    const endpoint = `/v1/users/${path}`;
    const response = await this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return response.json();
  }

  async usersDelete(path: string) {
    const endpoint = `/v1/users/${path}`;
    const response = await this.request(endpoint, { method: 'DELETE' });
    return response.json();
  }
}

export const storeganiseAPIClient = new StoreganiseAPIClient();

