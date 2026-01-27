// lib/paystack-service.js
import { storeganiseAPI } from './storeganise-api';

class PaystackService {
  constructor() {
    this.publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
  }

  // Load Paystack script dynamically
  loadPaystackScript() {
    return new Promise((resolve, reject) => {
      if (window.PaystackPop) {
        resolve(window.PaystackPop);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://js.paystack.co/v1/inline.js';
      script.onload = () => resolve(window.PaystackPop);
      script.onerror = reject;
      document.body.appendChild(script);
    });
  }

  // Initialize payment
  async initializePayment(amount, email, metadata = {}) {
    try {
      await this.loadPaystackScript();

      return new Promise((resolve, reject) => {
        const handler = window.PaystackPop.setup({
          key: this.publicKey,
          email: email,
          amount: amount * 100, // Convert to kobo
          currency: 'NGN',
          metadata: {
            custom_fields: [
              {
                display_name: 'Customer Name',
                variable_name: 'customer_name',
                value: metadata.customerName || email,
              },
              {
                display_name: 'Unit ID',
                variable_name: 'unit_id',
                value: metadata.unitId || '',
              },
              {
                display_name: 'Reservation ID',
                variable_name: 'reservation_id',
                value: metadata.reservationId || '',
              },
            ],
          },
          onClose: () => {
            reject(new Error('Payment cancelled by user'));
          },
          callback: (response) => {
            resolve({
              reference: response.reference,
              status: response.status,
              message: response.message,
            });
          },
        });

        handler.openIframe();
      });
    } catch (error) {
      console.error('Paystack initialization error:', error);
      throw error;
    }
  }

  // Verify payment on backend
  async verifyPayment(reference) {
    try {
      // Call local API for payment verification logic (which uses Secret Key)
      const response = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference }),
      });

      if (!response.ok) {
        throw new Error('Payment verification failed');
      }

      return await response.json();
    } catch (error) {
      console.error('Payment verification error:', error);
      throw error;
    }
  }

  // Add payment method (card) to user account
  async addPaymentMethod(cardDetails) {
    try {
      // Tokenize the card with Paystack
      await this.loadPaystackScript();

      return new Promise((resolve, reject) => {
        const handler = window.PaystackPop.setup({
          key: this.publicKey,
          email: cardDetails.email,
          amount: 50 * 100, // Small verification amount (₦50)
          currency: 'NGN',
          metadata: {
            custom_fields: [
              {
                display_name: 'Purpose',
                variable_name: 'purpose',
                value: 'Card Verification',
              },
            ],
          },
          onClose: () => {
            reject(new Error('Card verification cancelled'));
          },
          callback: async (response) => {
            try {
              // Save card token to Storeganise
              const paymentMethod = await storeganiseAPI.addPaymentMethod({
                type: 'paystack',
                reference: response.reference,
                authorization_code: response.authorization_code,
                last4: cardDetails.last4,
                exp_month: cardDetails.exp_month,
                exp_year: cardDetails.exp_year,
                brand: cardDetails.brand,
              });
              resolve(paymentMethod);
            } catch (error) {
              reject(error);
            }
          },
        });

        handler.openIframe();
      });
    } catch (error) {
      console.error('Add payment method error:', error);
      throw error;
    }
  }

  // Charge a saved payment method
  async chargePaymentMethod(authorizationCode, amount, email, metadata = {}) {
    try {
      // Call Storeganise backend API for charging saved payment method
      return await storeganiseAPI.request('/payments/charge', {
        method: 'POST',
        body: JSON.stringify({
          authorization_code: authorizationCode,
          amount: amount * 100,
          email,
          metadata,
        }),
      });
    } catch (error) {
      console.error('Charge payment method error:', error);
      throw error;
    }
  }

  // Process booking payment
  async processBookingPayment(bookingData, userEmail) {
    const { pricing, selectedUnit, reservationId } = bookingData;

    try {
      // Initialize payment with Paystack
      const paymentResult = await this.initializePayment(
        pricing.total,
        userEmail,
        {
          customerName: bookingData.customerDetails?.name,
          unitId: selectedUnit.id,
          reservationId: reservationId,
        }
      );

      // Verify payment
      const verification = await this.verifyPayment(paymentResult.reference);

      if (verification.status === 'success') {
        return {
          success: true,
          reference: paymentResult.reference,
          message: 'Payment successful',
        };
      } else {
        throw new Error('Payment verification failed');
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Process invoice payment
  async processInvoicePayment(invoice, userEmail) {
    try {
      const paymentResult = await this.initializePayment(
        invoice.amount,
        userEmail,
        {
          invoiceId: invoice.id,
          invoiceNumber: invoice.number,
        }
      );

      const verification = await this.verifyPayment(paymentResult.reference);

      if (verification.status === 'success') {
        // Update invoice status in Storeganise
        await storeganiseAPI.payInvoice(invoice.id, paymentResult.reference);
        return {
          success: true,
          reference: paymentResult.reference,
        };
      } else {
        throw new Error('Payment verification failed');
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Format amount for display
  formatAmount(amount) {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);
  }
}

export const paystackService = new PaystackService();


// components/PaystackPaymentModal.js
import { useState } from 'react';
import { paystackService } from '@/lib/paystack-service';

export default function PaystackPaymentModal({
  isOpen,
  onClose,
  amount,
  email,
  onSuccess,
  metadata = {}
}) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  async function handlePayment() {
    setProcessing(true);
    setError(null);

    try {
      const result = await paystackService.initializePayment(
        amount,
        email,
        metadata
      );

      const verification = await paystackService.verifyPayment(result.reference);

      if (verification.status === 'success') {
        onSuccess(result);
        onClose();
      } else {
        throw new Error('Payment verification failed');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setProcessing(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Complete Payment</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-6">
          <div className="bg-gray-50 p-4 rounded-lg mb-4">
            <p className="text-sm text-gray-600 mb-2">Amount to Pay</p>
            <p className="text-3xl font-bold text-gray-900">
              {paystackService.formatAmount(amount)}
            </p>
          </div>

          <p className="text-sm text-gray-600">
            You'll be redirected to Paystack to complete your payment securely.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={processing}
            className="flex-1 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handlePayment}
            disabled={processing}
            className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center justify-center"
          >
            {processing ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </>
            ) : (
              'Pay with Paystack'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}