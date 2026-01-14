'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { storeganiseAPI } from '@/lib/storeganise-api';
import { paystackService } from '@/lib/paystack-service';

const BookingContext = createContext(null);

export function BookingProvider({ children }) {
  const [bookingState, setBookingState] = useState({
    step: 1,
    selectedUnit: null,
    selectedSite: null,
    moveInDate: null,
    duration: 1,
    addOns: [],
    insurance: null,
    pricing: null,
    customerDetails: null,
    reservationId: null,
    paymentReference: null,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const calculatePricing = useCallback(async () => {
    if (!bookingState.selectedUnit) return;

    try {
      const pricing = await storeganiseAPI.calculateTotal(
        bookingState.selectedUnit.id,
        bookingState.addOns.map(a => a.id),
        bookingState.duration
      );

      setBookingState(prev =>
        JSON.stringify(prev.pricing) === JSON.stringify(pricing)
          ? prev
          : { ...prev, pricing }
      );
    } catch (error) {
      console.error('Pricing calculation error:', error);

      const fallbackPricing = {
        unitCost: (bookingState.selectedUnit.monthlyRate || 0) * bookingState.duration,
        addOnsCost:
          bookingState.addOns.reduce((sum, a) => sum + (a.price || 0), 0) *
          bookingState.duration,
        insuranceCost:
          (bookingState.insurance?.monthlyPrice || 0) * bookingState.duration,
        total: 0,
      };

      fallbackPricing.total =
        fallbackPricing.unitCost +
        fallbackPricing.addOnsCost +
        fallbackPricing.insuranceCost;

      setBookingState(prev => ({ ...prev, pricing: fallbackPricing }));
    }
  }, [
    bookingState.selectedUnit?.id,
    bookingState.duration,
    bookingState.addOns,
    bookingState.insurance?.id,
  ]);

  useEffect(() => {
    if (bookingState.selectedUnit && bookingState.moveInDate) {
      calculatePricing();
    }
  }, [calculatePricing, bookingState.moveInDate]);

  async function createReservation() {
    if (!bookingState.selectedUnit) throw new Error('No unit selected');
    if (!bookingState.pricing) throw new Error('Pricing not calculated');

    setLoading(true);
    setError(null);

    try {
      const reservation = await storeganiseAPI.createReservation({
        unitId: bookingState.selectedUnit.id,
        moveInDate: bookingState.moveInDate,
        duration: bookingState.duration,
        addOns: bookingState.addOns,
        insurance: bookingState.insurance,
        customerDetails: bookingState.customerDetails,
        total: bookingState.pricing.total,
      });

      setBookingState(prev => ({ ...prev, reservationId: reservation.id }));
      return { success: true, reservation };
    } catch (error) {
      setError(error.message);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  }

  async function processPayment(userEmail) {
    setLoading(true);
    setError(null);

    try {
      await calculatePricing();

      let reservationId = bookingState.reservationId;
      if (!reservationId) {
        const res = await createReservation();
        if (!res.success) throw new Error(res.error);
        reservationId = res.reservation.id;
      }

      const payment = await paystackService.processBookingPayment(
        {
          pricing: bookingState.pricing,
          selectedUnit: bookingState.selectedUnit,
          reservationId,
          customerDetails: bookingState.customerDetails,
        },
        userEmail
      );

      await storeganiseAPI.confirmReservation(reservationId, payment.reference);

      setBookingState(prev => ({
        ...prev,
        paymentReference: payment.reference,
        step: 5,
      }));

      return { success: true, reference: payment.reference };
    } catch (error) {
      setError(error.message);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  }

  function selectUnit(unit, site) {
    setBookingState(prev => ({
      ...prev,
      selectedUnit: unit,
      selectedSite: site,
      step: 1,
    }));
  }

  function nextStep() {
    setBookingState(prev => ({
      ...prev,
      step: Math.min(prev.step + 1, 5),
    }));
  }

  function previousStep() {
    setBookingState(prev => ({
      ...prev,
      step: Math.max(prev.step - 1, 1),
    }));
  }

  function setMoveInDetails(moveInDate, duration) {
    setBookingState(prev => ({
      ...prev,
      moveInDate,
      duration,
      step: 3,
    }));
  }

  function toggleAddOn(addOn) {
    setBookingState(prev => {
      const isSelected = prev.addOns.some(a => a.id === addOn.id);
      const newAddOns = isSelected
        ? prev.addOns.filter(a => a.id !== addOn.id)
        : [...prev.addOns, addOn];
      return {
        ...prev,
        addOns: newAddOns,
      };
    });
  }

  function setInsurance(insurance) {
    setBookingState(prev => ({
      ...prev,
      insurance,
    }));
  }

  function resetBooking() {
    setBookingState({
      step: 1,
      selectedUnit: null,
      selectedSite: null,
      moveInDate: null,
      duration: 1,
      addOns: [],
      insurance: null,
      pricing: null,
      customerDetails: null,
      reservationId: null,
      paymentReference: null,
    });
    setError(null);
  }

  return (
    <BookingContext.Provider
      value={{
        bookingState,
        loading,
        error,
        calculatePricing,
        createReservation,
        processPayment,
        selectUnit,
        nextStep,
        previousStep,
        setMoveInDetails,
        toggleAddOn,
        setInsurance,
        resetBooking,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBooking must be used within BookingProvider');
  }
  return context;
}
