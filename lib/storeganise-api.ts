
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
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers,
        credentials: 'include',
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 401) {
          this.clearToken();
          throw new Error('Session expired. Please login again.');
        }

        let errorMessage = 'API request failed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (_) {}

        throw new Error(errorMessage);
      }

      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request timed out. Please try again.');
      }
      console.error('API Error:', error);
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  // AUTH
  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (data.token) {
      this.setToken(data.token);
      if (typeof window !== 'undefined') {
        localStorage.setItem('sg_user', JSON.stringify(data.user));
      }
    }

    return data;
  }

  async register(userData) {
    const data = await this.request('/v1/users', {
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

const storeganiseAPI = new StoreganiseAPI();
export default storeganiseAPI;
