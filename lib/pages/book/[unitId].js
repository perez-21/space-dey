//book/[unitId].js
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/context/AuthContext';
import { useBooking } from '@/context/BookingContext';
import { storeganiseAPI } from '@/lib/storeganise-api';
import Link from 'next/link';

export default function BookingFlow() {
  const router = useRouter();
  const { unitId } = router.query;
  const { user, isAuthenticated } = useAuth();
  const { bookingState, loading: bookingLoading, error, selectUnit } = useBooking();

  const [unit, setUnit] = useState(null);
  const [site, setSite] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState(null);

  useEffect(() => {
    if (unitId) {
      loadUnitData();
    }
  }, [unitId]);

  async function loadUnitData() {
    setLoadingData(true);
    setDataError(null);
    
    try {
      const response = await storeganiseAPI.getUnitById(unitId);
      // Handle both response.unit and direct unit object
      const unitData = response.unit || response;
      setUnit(unitData);
      
      let siteData = null;
      if (unitData.siteId) {
        const siteResponse = await storeganiseAPI.getSiteById(unitData.siteId);
        // Handle both response.site and direct site object
        siteData = siteResponse.site || siteResponse;
        setSite(siteData);
      }

      // Auto-select unit if first time
      if (bookingState.step === 1 && !bookingState.selectedUnit) {
        selectUnit(unitData, siteData);
      }
    } catch (error) {
      console.error('Failed to load unit:', error);
      setDataError('Failed to load unit details. Please try again.');
    } finally {
      setLoadingData(false);
    }
  }

  if (loadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-xl text-gray-600">Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (dataError || !unit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load Unit</h2>
          <p className="text-gray-600 mb-6">{dataError || 'Unit not found'}</p>
          <Link href="/search" className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Back to Search
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Progress Steps */}
        <BookingProgressBar currentStep={bookingState.step} />

        {/* Step Content */}
        <div className="bg-white rounded-lg shadow-lg p-8 mt-8">
          {bookingState.step === 1 && <Step1UnitReview unit={unit} site={site} />}
          {bookingState.step === 2 && <Step2MoveInDetails unit={unit} />}
          {bookingState.step === 3 && <Step3AddOns site={site} />}
          {bookingState.step === 4 && <Step4Payment />}
          {bookingState.step === 5 && <Step5Confirmation />}
        </div>

        {/* Error Display */}
        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Loading Overlay */}
        {bookingLoading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-700">Processing...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function BookingProgressBar({ currentStep }) {
  const steps = [
    { number: 1, name: 'Review Unit' },
    { number: 2, name: 'Move-in Details' },
    { number: 3, name: 'Add-ons' },
    { number: 4, name: 'Payment' },
    { number: 5, name: 'Confirmation' },
  ];

  return (
    <div className="flex items-center justify-between">
      {steps.map((step, index) => (
        <div key={step.number} className="flex items-center flex-1">
          <div className="flex flex-col items-center flex-1">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-colors ${
                currentStep >= step.number
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {currentStep > step.number ? '✓' : step.number}
            </div>
            <span className="text-xs mt-2 font-medium text-gray-600">{step.name}</span>
          </div>
          {index < steps.length - 1 && (
            <div
              className={`h-1 flex-1 transition-colors ${
                currentStep > step.number ? 'bg-blue-600' : 'bg-gray-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function Step1UnitReview({ unit, site }) {
  const { nextStep } = useBooking();

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Review Your Unit</h2>
      
      <div className="mb-6">
        {unit.imageUrl && (
          <img
            src={unit.imageUrl}
            alt={unit.name}
            className="w-full h-64 object-cover rounded-lg mb-6"
          />
        )}

        <h3 className="text-xl font-semibold mb-2">{unit.name}</h3>
        <p className="text-gray-600 mb-1">{site?.name}</p>
        <p className="text-gray-600 mb-4">{site?.address}</p>
        
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Size</p>
            <p className="text-lg font-semibold">{unit.size}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Floor</p>
            <p className="text-lg font-semibold">{unit.floor || 'Ground'}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Monthly Rate</p>
            <p className="text-lg font-semibold text-blue-600">₦{unit.monthlyRate?.toLocaleString()}</p>
          </div>
        </div>

        {unit.features && unit.features.length > 0 && (
          <div className="mb-6">
            <h4 className="font-semibold mb-3">Features & Amenities</h4>
            <div className="grid md:grid-cols-2 gap-2">
              {unit.features.map((feature, index) => (
                <div key={index} className="flex items-center text-gray-700">
                  <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </div>
              ))}
            </div>
          </div>
        )}

        {unit.description && (
          <div className="mb-6">
            <h4 className="font-semibold mb-2">Description</h4>
            <p className="text-gray-600">{unit.description}</p>
          </div>
        )}
      </div>

      <button
        onClick={nextStep}
        className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
      >
        Continue to Move-in Details
      </button>
    </div>
  );
}

function Step2MoveInDetails({ unit }) {
  const { setMoveInDetails, previousStep, bookingState } = useBooking();
  const [moveInDate, setMoveInDate] = useState(bookingState.moveInDate || '');
  const [duration, setDuration] = useState(bookingState.duration || 1);
  const [validationError, setValidationError] = useState('');

  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateString = minDate.toISOString().split('T')[0];

  function handleContinue() {
    if (!moveInDate) {
      setValidationError('Please select a move-in date');
      return;
    }

    const selectedDate = new Date(moveInDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      setValidationError('Move-in date cannot be in the past');
      return;
    }

    setValidationError('');
    setMoveInDetails(moveInDate, duration);
  }

  const estimatedTotal = (unit.monthlyRate || 0) * duration;

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Move-in Details</h2>

      {validationError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{validationError}</p>
        </div>
      )}

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          When do you want to move in? *
        </label>
        <input
          type="date"
          value={moveInDate}
          onChange={(e) => {
            setMoveInDate(e.target.value);
            setValidationError('');
          }}
          min={minDateString}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        <p className="mt-2 text-sm text-gray-500">
          Select your preferred move-in date (must be at least 1 day from today)
        </p>
      </div>

      <div className="mb-8">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          How long do you need storage? *
        </label>
        <select
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value={1}>1 month</option>
          <option value={2}>2 months</option>
          <option value={3}>3 months</option>
          <option value={6}>6 months (5% discount)</option>
          <option value={12}>12 months (10% discount)</option>
        </select>
        <p className="mt-2 text-sm text-gray-500">
          Don't worry - you can extend or end your rental anytime with 30 days notice.
        </p>
      </div>

      {/* Price Preview */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
        <h4 className="font-semibold text-blue-900 mb-3">Estimated Cost</h4>
        <div className="space-y-2">
          <div className="flex justify-between text-blue-800">
            <span>Unit rental ({duration} month{duration > 1 ? 's' : ''})</span>
            <span className="font-semibold">₦{estimatedTotal.toLocaleString()}</span>
          </div>
          <p className="text-sm text-blue-700 pt-2 border-t border-blue-300">
            Final price will be calculated in the next step with any add-ons you choose.
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={previousStep}
          className="flex-1 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-semibold transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleContinue}
          className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
        >
          Continue to Add-ons
        </button>
      </div>
    </div>
  );
}

function Step3AddOns({ site }) {
  const { bookingState, toggleAddOn, setInsurance, nextStep, previousStep } = useBooking();
  const [availableAddOns, setAvailableAddOns] = useState([]);
  const [insuranceOptions, setInsuranceOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAddOns();
  }, []);

  async function loadAddOns() {
    try {
      const [addOnsResponse, insuranceResponse] = await Promise.all([
        storeganiseAPI.getAvailableAddOns(site?.id).catch(() => ({ products: [] })),
        storeganiseAPI.getInsuranceOptions().catch(() => ({ plans: [] })),
      ]);
      
      setAvailableAddOns(addOnsResponse.products || []);
      setInsuranceOptions(insuranceResponse.plans || []);
    } catch (error) {
      console.error('Failed to load add-ons:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading available options...</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-2">Enhance Your Storage</h2>
      <p className="text-gray-600 mb-6">
        Add optional services to make your storage experience even better (you can skip this step)
      </p>

      {/* Add-ons */}
      {availableAddOns.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">Available Add-ons</h3>
          <div className="space-y-3">
            {availableAddOns.map(addOn => {
              const isSelected = bookingState.addOns.some(a => a.id === addOn.id);
              return (
                <label
                  key={addOn.id}
                  className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                    isSelected 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleAddOn(addOn)}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <div className="ml-4 flex-1">
                    <p className="font-semibold text-gray-900">{addOn.name}</p>
                    <p className="text-sm text-gray-600">{addOn.description}</p>
                  </div>
                  <p className="font-semibold text-gray-900">
                    ₦{addOn.price.toLocaleString()}
                    <span className="text-sm text-gray-500 font-normal">/mo</span>
                  </p>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Insurance */}
      {insuranceOptions.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-2">Protection Plan (Recommended)</h3>
          <p className="text-sm text-gray-600 mb-4">
            Protect your belongings with comprehensive coverage
          </p>
          <div className="space-y-3">
            <label className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
              !bookingState.insurance 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
            }`}>
              <input
                type="radio"
                name="insurance"
                checked={!bookingState.insurance}
                onChange={() => setInsurance(null)}
                className="w-5 h-5 text-blue-600 focus:ring-blue-500"
              />
              <div className="ml-4 flex-1">
                <p className="font-semibold text-gray-900">No insurance</p>
                <p className="text-sm text-gray-600">I'll use my own coverage</p>
              </div>
              <p className="font-semibold text-gray-900">₦0</p>
            </label>
            {insuranceOptions.map(plan => {
              const isSelected = bookingState.insurance?.id === plan.id;
              return (
                <label
                  key={plan.id}
                  className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                    isSelected 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="insurance"
                    checked={isSelected}
                    onChange={() => setInsurance(plan)}
                    className="w-5 h-5 text-blue-600 focus:ring-blue-500"
                  />
                  <div className="ml-4 flex-1">
                    <p className="font-semibold text-gray-900">{plan.name}</p>
                    <p className="text-sm text-gray-600">
                      Coverage up to ₦{plan.coverage.toLocaleString()}
                    </p>
                  </div>
                  <p className="font-semibold text-gray-900">
                    ₦{plan.monthlyPrice.toLocaleString()}
                    <span className="text-sm text-gray-500 font-normal">/mo</span>
                  </p>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Pricing Summary */}
      {bookingState.pricing && (
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-lg mb-6 border border-blue-200">
          <h4 className="font-semibold text-blue-900 mb-4">Your Total</h4>
          <div className="space-y-3">
            <div className="flex justify-between text-blue-800">
              <span>Unit rental ({bookingState.duration} month{bookingState.duration > 1 ? 's' : ''})</span>
              <span className="font-medium">₦{bookingState.pricing.unitCost?.toLocaleString()}</span>
            </div>
            {bookingState.addOns.length > 0 && (
              <div className="flex justify-between text-blue-800">
                <span>Add-ons ({bookingState.addOns.length})</span>
                <span className="font-medium">₦{bookingState.pricing.addOnsCost?.toLocaleString()}</span>
              </div>
            )}
            {bookingState.insurance && (
              <div className="flex justify-between text-blue-800">
                <span>Insurance</span>
                <span className="font-medium">₦{bookingState.pricing.insuranceCost?.toLocaleString()}</span>
              </div>
            )}
            <div className="border-t-2 border-blue-300 pt-3 flex justify-between">
              <span className="font-bold text-blue-900 text-lg">Total Due Today</span>
              <span className="font-bold text-blue-900 text-lg">₦{bookingState.pricing.total?.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={previousStep}
          className="flex-1 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-semibold transition-colors"
        >
          Back
        </button>
        <button
          onClick={nextStep}
          className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
        >
          Continue to Payment
        </button>
      </div>
    </div>
  );
}

function Step4Payment() {
  const { user, isAuthenticated } = useAuth();
  const { bookingState, processPayment, previousStep } = useBooking();
  const [processing, setProcessing] = useState(false);
  const router = useRouter();

  async function handlePayment() {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/book/${bookingState.selectedUnit?.id}`);
      return;
    }

    setProcessing(true);
    const result = await processPayment(user.email);
    
    if (!result.success) {
      alert('Payment failed: ' + result.error);
    }
    setProcessing(false);
    // Success case is handled by context (moves to step 5)
  }

  if (!isAuthenticated) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">🔒</div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Login Required</h3>
        <p className="text-gray-600 mb-6">
          Please log in or create an account to complete your booking
        </p>
        <div className="flex gap-3 justify-center">
          <Link
            href={`/login?redirect=/book/${bookingState.selectedUnit?.id}`}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
          >
            Log In
          </Link>
          <Link
            href={`/register?redirect=/book/${bookingState.selectedUnit?.id}`}
            className="px-6 py-3 border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 font-semibold"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Complete Your Payment</h2>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
        <h4 className="font-semibold text-blue-900 mb-4">Order Summary</h4>
        <div className="space-y-2 text-blue-800">
          <div className="flex justify-between">
            <span>Unit:</span>
            <span className="font-medium">{bookingState.selectedUnit?.name}</span>
          </div>
          <div className="flex justify-between">
            <span>Location:</span>
            <span className="font-medium">{bookingState.selectedSite?.name}</span>
          </div>
          <div className="flex justify-between">
            <span>Move-in:</span>
            <span className="font-medium">{new Date(bookingState.moveInDate).toLocaleDateString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Duration:</span>
            <span className="font-medium">{bookingState.duration} month(s)</span>
          </div>
          {bookingState.addOns.length > 0 && (
            <div className="flex justify-between">
              <span>Add-ons:</span>
              <span className="font-medium">{bookingState.addOns.length} selected</span>
            </div>
          )}
        </div>
        <div className="border-t-2 border-blue-300 mt-4 pt-4 flex justify-between">
          <span className="font-bold text-blue-900 text-xl">Total Due Today</span>
          <span className="font-bold text-blue-900 text-xl">
            ₦{bookingState.pricing?.total?.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="bg-white border-2 border-gray-200 rounded-lg p-6 mb-6">
        <div className="flex items-center mb-4">
          <img src="https://paystack.com/assets/img/paystack-badge-cards-ngn.svg" alt="Paystack" className="h-8" />
          <span className="ml-3 text-sm text-gray-600">Secure payment powered by Paystack</span>
        </div>
        <p className="text-sm text-gray-600">
          You'll be redirected to Paystack to complete your payment securely. 
          We accept cards, bank transfers, and USSD.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={previousStep}
          disabled={processing}
          className="flex-1 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-semibold disabled:opacity-50 transition-colors"
        >
          Back
        </button>
        <button
          onClick={handlePayment}
          disabled={processing}
          className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold disabled:opacity-50 transition-colors flex items-center justify-center"
        >
          {processing ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Processing...
            </>
          ) : (
            <>
              Pay ₦{bookingState.pricing?.total?.toLocaleString()} with Paystack
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function Step5Confirmation() {
  const { bookingState, resetBooking } = useBooking();
  const router = useRouter();

  function handleGoToDashboard() {
    resetBooking();
    router.push('/dashboard');
  }

  function handleGoHome() {
    resetBooking();
    router.push('/');
  }

  return (
    <div className="text-center py-8">
      <div className="mb-8">
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
          <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Booking Confirmed!</h2>
        <p className="text-gray-600 mb-4">
          Your storage unit has been reserved successfully.
        </p>
        {bookingState.paymentReference && (
          <p className="text-sm text-gray-500">
            Payment Reference: {bookingState.paymentReference}
          </p>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6 max-w-md mx-auto">
        <h3 className="font-semibold text-lg mb-4">Booking Details</h3>
        <div className="space-y-2 text-left">
          <div className="flex justify-between">
            <span className="text-gray-600">Unit:</span>
            <span className="font-medium">{bookingState.selectedUnit?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Location:</span>
            <span className="font-medium">{bookingState.selectedSite?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Move-in Date:</span>
            <span className="font-medium">
              {bookingState.moveInDate ? new Date(bookingState.moveInDate).toLocaleDateString() : 'N/A'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Duration:</span>
            <span className="font-medium">{bookingState.duration} month(s)</span>
          </div>
        </div>
      </div>

      <div className="flex gap-4 justify-center">
        <button
          onClick={handleGoToDashboard}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
        >
          View Dashboard
        </button>
        <button
          onClick={handleGoHome}
          className="px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-semibold"
        >
          Go Home
        </button>
      </div>
    </div>
  );
}