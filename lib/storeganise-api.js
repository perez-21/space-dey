// lib/storeganise-api.js

import { STOREGANISE_CONFIG } from './storeganise-config';

class StoreganiseAPI {
  constructor() {
    this.baseUrl = STOREGANISE_CONFIG.apiBaseUrl;
  }

  getToken() {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sg_token');
    }
    return null;
  }

  getStoredUser() {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('sg_user');
      return user ? JSON.parse(user) : null;
    }
    return null;
  }

  setToken(token) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sg_token', token);
    }
  }

  clearToken() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('sg_token');
      localStorage.removeItem('sg_user');
    }
  }

  async request(endpoint, options = {}) {
    const token = this.getToken();
    
    // Ensure endpoint starts with /
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    
    // Construct full URL
    const url = `${this.baseUrl}${cleanEndpoint}`;
    
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // Increased timeout

    try {
      // Log request for debugging (remove in production)
      if (process.env.NODE_ENV === 'development') {
        console.log(`[API Request] ${options.method || 'GET'} ${url}`, {
          headers: { ...headers, Authorization: token ? 'Bearer ***' : 'none' },
        });
      }

      const fetchOptions = {
        ...options,
        headers,
        mode: 'cors', // Explicitly set CORS mode
        credentials: 'include',
        signal: controller.signal,
      };

      const response = await fetch(url, fetchOptions);

      // Log response for debugging
      if (process.env.NODE_ENV === 'development') {
        console.log(`[API Response] ${response.status} ${url}`, response);
      }

      if (!response.ok) {
        if (response.status === 401) {
          this.clearToken();
          throw new Error('Session expired. Please login again.');
        }

        let errorMessage = `API request failed: ${response.status} ${response.statusText}`;
        let errorData = null;
        
        try {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            errorData = await response.json();
            errorMessage = errorData.message || errorData.error || errorMessage;
          } else {
            const text = await response.text();
            errorMessage = text || errorMessage;
          }
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
        }

        const error = new Error(errorMessage);
        error.status = response.status;
        error.data = errorData;
        throw error;
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        return text ? JSON.parse(text) : {};
      }

      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request timed out. Please try again.');
      }
      
      // Enhanced error logging
      console.error('[API Error]', {
        url,
        method: options.method || 'GET',
        error: error.message,
        status: error.status,
        data: error.data,
      });
      
      // Re-throw with more context if it's a network error
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        throw new Error(`Network error: Unable to connect to ${this.baseUrl}. Please check your internet connection and ensure the API server is running.`);
      }
      
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  // AUTH
  async login(email, password) {
    try {
      const data = await this.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      // Handle different response formats
      const token = data.token || data.access_token || data.accessToken;
      const user = data.user || data.data || data;

      if (token) {
        this.setToken(token);
        if (typeof window !== 'undefined') {
          localStorage.setItem('sg_user', JSON.stringify(user));
        }
      }

      return { ...data, token, user };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async register(userData) {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    if (data.token) {
      this.setToken(data.token);
    }

    return data;
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } catch (_) {
      // ignore
    } finally {
      this.clearToken();
    }
  }

  async getCurrentUser() {
    return this.request('/user?include=units,reservations,invoices');
  }

  // RESERVATIONS
  async createReservation(data) {
    return this.request('/reservations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async confirmReservation(reservationId, paymentReference) {
    return this.request(`/reservations/${reservationId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ paymentReference }),
    });
  }

  // PRICING
  async calculateTotal(unitId, addOns = [], duration = 1) {
    return this.request('/pricing/calculate', {
      method: 'POST',
      body: JSON.stringify({ unitId, addOns, duration }),
    });
  }

  // SITES
  async getSites() {
    return this.request('/sites');
  }

  async getSiteById(siteId) {
    return this.request(`/sites/${siteId}`);
  }

  // UNITS
  async getUnitById(unitId) {
    return this.request(`/units/${unitId}`);
  }

  // ADD-ONS & PRODUCTS
  async getAvailableAddOns(siteId) {
    return this.request(`/sites/${siteId}/products`);
  }

  async getInsuranceOptions() {
    return this.request('/insurance/plans');
  }

  // PAYMENT METHODS
  async addPaymentMethod(paymentMethodData) {
    return this.request('/payment-methods', {
      method: 'POST',
      body: JSON.stringify(paymentMethodData),
    });
  }

  // INVOICES
  async payInvoice(invoiceId, paymentReference) {
    return this.request(`/invoices/${invoiceId}/pay`, {
      method: 'POST',
      body: JSON.stringify({ paymentReference }),
    });
  }

  // REFERRALS
  async submitReferral(referralData) {
    return this.request('/referrals', {
      method: 'POST',
      body: JSON.stringify(referralData),
    });
  }
}

export const storeganiseAPI = new StoreganiseAPI();
