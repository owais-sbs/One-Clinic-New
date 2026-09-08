'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, ChevronLeft, ChevronRight, Calendar, Package, Headphones, X, ScrollText, UserPlus, UserCheck } from 'lucide-react';
import { CountryPhoneInput } from '@/components/ui/country-phone-input';
import { isFreeConsultationServiceName } from '@/lib/free-consultation-service';
import { useNotification } from '@/lib/notification-context';
import { StripePaymentModal } from '@/components/stripe-payment-modal';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface Service {
  id: number;
  service_name: string;
  price?: number;
  usd_price?: number;
  status: boolean;
}

interface DoctorService {
  service_id: number;
  fee: number;
  fee_usd: number;
  service_name: string;
}

interface Doctor {
  id: number;
  doctor_name: string;
  specialization: string;
  status: boolean;
  profile_photo?: string | null;
  services: DoctorService[];
}

interface TimeSlot {
  start_time: string;
  end_time: string;
  available: boolean;
}

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

type Flow = 'initial' | 'booking_options' | 'services' | 'packages' | 'free_consultation';
type ServiceStep = 'service' | 'doctor' | 'calendar' | 'time' | 'form' | 'summary' | 'success';
type PatientFlow = 'new' | 'existing' | null;
type PatientSelectionView = 'choice' | 'existing_search' | 'existing_found' | 'existing_not_found';
type BookingSource = 'service' | 'package' | 'consultation' | null;

interface Customer {
  id: number;
  name: string;
  email?: string;
  mobile?: string;
  age?: number;
  gender?: string;
}

export default function AppointmentPage() {
  const [currentFlow, setCurrentFlow] = useState<Flow>('initial');
  const [serviceStep, setServiceStep] = useState<ServiceStep>('service');
  const [patientFlow, setPatientFlow] = useState<PatientFlow>(null);
  const [patientSelectionView, setPatientSelectionView] = useState<PatientSelectionView>('choice');
  const [selectedPatient, setSelectedPatient] = useState<Customer | null>(null);
  const [bookingSource, setBookingSource] = useState<BookingSource>(null);
  const [foundPatient, setFoundPatient] = useState<Customer | null>(null);
  const [duplicatePatient, setDuplicatePatient] = useState<Customer | null>(null);
  const [showDuplicatePatientModal, setShowDuplicatePatientModal] = useState(false);
  const [duplicatePatientMessage, setDuplicatePatientMessage] = useState('');
  const [phoneDuplicatePatient, setPhoneDuplicatePatient] = useState<Customer | null>(null);
  const [phoneDuplicateMessage, setPhoneDuplicateMessage] = useState('');
  const [checkingPhoneDuplicate, setCheckingPhoneDuplicate] = useState(false);
  const [emailDuplicatePatient, setEmailDuplicatePatient] = useState<Customer | null>(null);
  const [emailDuplicateMessage, setEmailDuplicateMessage] = useState('');
  const [checkingEmailDuplicate, setCheckingEmailDuplicate] = useState(false);

  // Terms & Conditions modal
  const [showTnC, setShowTnC] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const [showCustomerTypeModal, setShowCustomerTypeModal] = useState(false);
  const [customerSearchPhone, setCustomerSearchPhone] = useState('');
  const [customerSearchDialCode, setCustomerSearchDialCode] = useState('+91');
  const [customerSearchLoading, setCustomerSearchLoading] = useState(false);
  const [customerSearchError, setCustomerSearchError] = useState('');
  const [customerSearchResults, setCustomerSearchResults] = useState<Customer[]>([]);

  const patientContext = {
    patientType: patientFlow,
    patientId: selectedPatient?.id ?? null,
    patientData: selectedPatient,
    bookingSource,
  };

  const openWithTnC = (action: () => void) => {
    setPendingAction(() => action);
    setShowTnC(true);
  };

  const acceptTnC = () => {
    setShowTnC(false);
    pendingAction?.();
    setPendingAction(null);
  };
  const [selectedService, setSelectedService] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedServicePrice, setSelectedServicePrice] = useState(0);
  const [selectedServicePriceInr, setSelectedServicePriceInr] = useState(0);
  const [serviceFeeInr, setServiceFeeInr] = useState(0);
  const [serviceFeeDisplay, setServiceFeeDisplay] = useState(0);
  const [isFreeConsultationMode, setIsFreeConsultationMode] = useState(false);
  const [displayCurrency, setDisplayCurrency] = useState<'INR' | 'USD'>('INR');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [serviceSearch, setServiceSearch] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<TimeSlot | null>(null);
  const [bookingReference, setBookingReference] = useState('');
  
  // Form data
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneDialCode, setPhoneDialCode] = useState('+91');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [patientIssue, setPatientIssue] = useState('');
  
  // Package flow
  const [showPackageForm, setShowPackageForm] = useState(false);
  const [packageFirstName, setPackageFirstName] = useState('');
  const [packageLastName, setPackageLastName] = useState('');
  const [packagePhone, setPackagePhone] = useState('');
  const [packagePhoneDialCode, setPackagePhoneDialCode] = useState('+91');
  
  // Free consultation flow
  const [showFreeConsultation, setShowFreeConsultation] = useState(false);
  const [freeFirstName, setFreeFirstName] = useState('');
  const [freeLastName, setFreeLastName] = useState('');
  const [freeEmail, setFreeEmail] = useState('');
  const [freePhone, setFreePhone] = useState('');
  const [freeAge, setFreeAge] = useState('');
  const [freeGender, setFreeGender] = useState('');
  const [freeAddress, setFreeAddress] = useState('');
  const [freeReason, setFreeReason] = useState('');
  const [freeConsultationSuccess, setFreeConsultationSuccess] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [bookingCompleted, setBookingCompleted] = useState(false);

  const checkoutSessionIdRef = useRef<string>(
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
  );

  const funnelCaptureRef = useRef({
    sessionId: "",
    bookingCompleted: false,
    currentFlow: "initial" as Flow,
    serviceStep: "service" as ServiceStep,
    selectedServiceId: null as number | null,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    phoneDialCode: "+91",
    selectedDoctorId: null as number | null,
    selectedDate: null as Date | null,
    selectedTimeSlot: null as TimeSlot | null,
  });

  // API data
  const [services, setServices] = useState<Service[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingFreeDoctorAvailability, setLoadingFreeDoctorAvailability] = useState(false);
  const [freeAvailableDoctorIds, setFreeAvailableDoctorIds] = useState<number[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
  const [selectedDoctorName, setSelectedDoctorName] = useState('');
  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);
  const [stripeClientSecret, setStripeClientSecret] = useState('');
  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const { success: notifySuccess, error: notifyError, warning: notifyWarning } = useNotification();

  // Fetch services on mount
  useEffect(() => {
    fetchServices();
    detectCurrencyByIp();
  }, []);
  const detectCurrencyByIp = async () => {
    try {
      const response = await fetch('/api/location/currency');
      if (!response.ok) {
        console.warn('Currency detection request failed, defaulting to INR');
        setDisplayCurrency('INR');
        return;
      }
      const result = await response.json();
      const country = result?.country_code || 'unknown';
      const currency: 'INR' | 'USD' = result?.currency === 'USD' ? 'USD' : 'INR';
      console.log('Country:', country);
      console.log('Currency:', currency);
      setDisplayCurrency(currency);
    } catch (err) {
      console.error('Currency detection error:', err);
      setDisplayCurrency('INR');
    }
  };

  const formatDateForApi = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const buildFunnelPayload = (
    stage: string,
    extra?: {
      razorpay_order_id?: string | null;
      meta?: Record<string, unknown> | null;
    },
  ) => {
    const dateStr = selectedDate ? formatDateForApi(selectedDate) : null;
    const fullPhone = `${phoneDialCode}${phone}`;
    return {
      client_session_id: checkoutSessionIdRef.current,
      stage,
      email: email.trim() || null,
      phone: fullPhone,
      patient_name: `${firstName} ${lastName || ""}`.trim() || null,
      doctor_id: selectedDoctorId,
      service_id: selectedServiceId,
      appointment_date: dateStr,
      appointment_time: selectedTimeSlot?.start_time ?? null,
      appointment_end_time: selectedTimeSlot?.end_time ?? null,
      razorpay_order_id: extra?.razorpay_order_id ?? null,
      meta: extra?.meta ?? null,
    };
  };

  const logCheckoutFunnel = (
    stage: string,
    extra?: {
      razorpay_order_id?: string | null;
      meta?: Record<string, unknown> | null;
    },
  ) => {
    void fetch("/api/checkout-funnel/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildFunnelPayload(stage, extra)),
    }).catch(() => {});
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPageHide = () => {
      const f = funnelCaptureRef.current;
      if (f.bookingCompleted) return;
      if (f.currentFlow !== "services") return;
      if (f.serviceStep === "success") return;
      const hasProgress =
        f.selectedServiceId != null ||
        f.serviceStep !== "service" ||
        f.firstName.trim() !== "" ||
        f.phone.trim() !== "" ||
        f.email.trim() !== "";
      if (!hasProgress) return;
      try {
        const dateStr = f.selectedDate ? formatDateForApi(f.selectedDate) : null;
        const payload = {
          client_session_id: f.sessionId,
          stage: "page_exit_before_confirm",
          email: f.email.trim() || null,
          phone: `${f.phoneDialCode}${f.phone}`,
          patient_name: `${f.firstName} ${f.lastName || ""}`.trim() || null,
          doctor_id: f.selectedDoctorId,
          service_id: f.selectedServiceId,
          appointment_date: dateStr,
          appointment_time: f.selectedTimeSlot?.start_time ?? null,
          appointment_end_time: f.selectedTimeSlot?.end_time ?? null,
          razorpay_order_id: null,
          meta: { reason: "pagehide" },
        };
        const blob = new Blob([JSON.stringify(payload)], {
          type: "application/json",
        });
        navigator.sendBeacon("/api/checkout-funnel/log", blob);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, []);

  useEffect(() => {
    if (currentFlow !== "services") return;
    if (serviceStep === "success") return;
    if (bookingCompleted) return;
    const hasProgress =
      selectedServiceId != null || serviceStep !== "service";
    if (!hasProgress) return;
    logCheckoutFunnel("flow_progress", { meta: { step: serviceStep } });
  }, [serviceStep, currentFlow, selectedServiceId, bookingCompleted]);

  const getFreeConsultationService = () =>
    services.find((service) => isFreeConsultationServiceName(service.service_name || ""));

  const resetPatientSelectionState = () => {
    setPatientFlow(null);
    setPatientSelectionView('choice');
    setSelectedPatient(null);
    setBookingSource(null);
    setFoundPatient(null);
    setDuplicatePatient(null);
    setShowDuplicatePatientModal(false);
    setDuplicatePatientMessage('');
    setPhoneDuplicatePatient(null);
    setPhoneDuplicateMessage('');
    setCheckingPhoneDuplicate(false);
    setEmailDuplicatePatient(null);
    setEmailDuplicateMessage('');
    setCheckingEmailDuplicate(false);
    setCustomerSearchPhone('');
    setCustomerSearchDialCode('+91');
    setCustomerSearchLoading(false);
    setCustomerSearchError('');
  };

  const resetServiceFlowState = () => {
    setBookingCompleted(false);
    setServiceStep('service');
    setSelectedService('');
    setSelectedServiceId(null);
    setSelectedServicePrice(0);
    setSelectedServicePriceInr(0);
    setServiceFeeInr(0);
    setServiceFeeDisplay(0);
    setSelectedDate(null);
    setSelectedTime('');
    setSelectedTimeSlot(null);
    setSelectedDoctorId(null);
    setSelectedDoctorName('');
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setAge('');
    setGender('');
    setPatientIssue('');
    setTimeSlots([]);
    setDoctors([]);
    setFreeAvailableDoctorIds([]);
    setIsFreeConsultationMode(false);
  };

  const resetPatientFormFields = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setPhoneDialCode('+91');
    setAge('');
    setGender('');
    setPatientIssue('');
  };

  const goToPatientSelection = () => {
    resetServiceFlowState();
    resetPatientSelectionState();
    resetPatientFormFields();
    setCurrentFlow('initial');
  };

  const startNewRegistrationFlow = () => {
    resetServiceFlowState();
    resetPatientFormFields();
    setPatientFlow('new');
    setSelectedPatient(null);
    setPatientSelectionView('choice');
    setCurrentFlow('booking_options');
  };

  const startExistingPatientLookup = () => {
    resetServiceFlowState();
    resetPatientFormFields();
    setPatientFlow('existing');
    setSelectedPatient(null);
    setFoundPatient(null);
    setCustomerSearchPhone('');
    setCustomerSearchDialCode('+91');
    setCustomerSearchError('');
    setPatientSelectionView('existing_search');
  };

  const openBookingSource = (source: BookingSource, action: () => void) => {
    setBookingSource(source);
    openWithTnC(action);
  };

  const startFreeConsultationBookingFlow = () => {
    const freeService = getFreeConsultationService();
    if (!freeService) {
      notifyWarning('Free Consultation service is not configured yet. Please contact admin.');
      return;
    }

    setCurrentFlow('services');
    setIsFreeConsultationMode(true);
    setSelectedServiceId(freeService.id);
    setSelectedService(freeService.service_name);
    setSelectedServicePrice(0);
    setSelectedServicePriceInr(0);
    setServiceFeeInr(0);
    setServiceFeeDisplay(0);
    setIsDropdownOpen(false);
    setServiceSearch('');
    setSelectedDate(null);
    setSelectedTime('');
    setSelectedTimeSlot(null);
    setTimeSlots([]);
    setSelectedDoctorId(null);
    setSelectedDoctorName('');
    setDoctors([]);
    setFreeAvailableDoctorIds([]);
    setServiceStep('calendar');
  };


  // Fetch doctors when service is selected
  useEffect(() => {
    if (selectedServiceId) {
      fetchDoctorsByService();
    }
  }, [selectedServiceId]);

  // Fetch time slots when date and doctor are available
  useEffect(() => {
    if (selectedDate && selectedDoctorId) {
      fetchTimeSlots();
    }
  }, [selectedDate, selectedDoctorId]);

  useEffect(() => {
    if (!isFreeConsultationMode || !selectedDate || doctors.length === 0) {
      setFreeAvailableDoctorIds([]);
      return;
    }

    let isCancelled = false;

    const fetchFreeDoctorAvailability = async () => {
      setLoadingFreeDoctorAvailability(true);
      try {
        const dateStr = formatDateForApi(selectedDate);
        const checks = await Promise.all(
          doctors.map(async (doctor) => {
            try {
              const response = await fetch(
                `/api/booking/available-slots?doctor_id=${doctor.id}&date=${dateStr}`
              );
              if (!response.ok) {
                return null;
              }
              const result = await response.json();
              const hasAnyAvailableSlot = Array.isArray(result.data)
                ? result.data.some((slot: TimeSlot) => Boolean(slot.available))
                : false;
              return hasAnyAvailableSlot ? doctor.id : null;
            } catch {
              return null;
            }
          })
        );

        if (!isCancelled) {
          const availableIds = checks.filter((id): id is number => Number.isFinite(id as number));
          setFreeAvailableDoctorIds(availableIds);
          if (selectedDoctorId && !availableIds.includes(selectedDoctorId)) {
            setSelectedDoctorId(null);
            setSelectedDoctorName('');
            setTimeSlots([]);
            setSelectedTime('');
            setSelectedTimeSlot(null);
          }
        }
      } finally {
        if (!isCancelled) {
          setLoadingFreeDoctorAvailability(false);
        }
      }
    };

    fetchFreeDoctorAvailability();

    return () => {
      isCancelled = true;
    };
  }, [isFreeConsultationMode, selectedDate, doctors, selectedDoctorId]);

  funnelCaptureRef.current = {
    sessionId: checkoutSessionIdRef.current,
    bookingCompleted,
    currentFlow,
    serviceStep,
    selectedServiceId,
    firstName,
    lastName,
    email,
    phone,
    phoneDialCode,
    selectedDoctorId,
    selectedDate,
    selectedTimeSlot,
  };

  const fetchServices = async () => {
    try {
      const response = await fetch('/api/service/servicegetall');
      if (response.ok) {
        const data = await response.json();
        // Filter only active services
        const activeServices = data.filter((s: Service) => s.status === true);
        setServices(activeServices);
      }
    } catch (error) {
      console.error('Failed to fetch services:', error);
    }
  };

  const fetchDoctorsByService = async () => {
    if (!selectedServiceId) return;

    setLoadingDoctors(true);
    try {
      console.log('Fetching doctors for service_id:', selectedServiceId);
      
      // Fetch all doctors who provide this service
      const response = await fetch(`/api/doctor/getall?service_id=${selectedServiceId}`);
      if (response.ok) {
        const result = await response.json();
        const availableDoctors = (result.data || []).filter((d: Doctor) => d.status === true);
        
        console.log('Found doctors:', availableDoctors);
        setDoctors(availableDoctors);
        
        if (availableDoctors.length === 0) {
          notifyWarning('No doctors available for this service at the moment.');
        }
      }
    } catch (error) {
      console.error('Failed to fetch doctors:', error);
      setDoctors([]);
    } finally {
      setLoadingDoctors(false);
    }
  };

  const fetchTimeSlots = async () => {
    if (!selectedDate || !selectedDoctorId) return;

    setLoadingSlots(true);
    try {
      const dateStr = formatDateForApi(selectedDate);
      
      console.log('Fetching slots for:', { 
        doctorId: selectedDoctorId, 
        dateStr, 
        serviceId: selectedServiceId,
        selectedDate: selectedDate.toDateString(),
        dayOfWeek: selectedDate.getDay()
      });
      
      const response = await fetch(`/api/booking/available-slots?doctor_id=${selectedDoctorId}&date=${dateStr}`);
      if (response.ok) {
        const result = await response.json();
        console.log('Slots response:', result);
        
        if (result.debug) {
          console.log('Debug info:', result.debug);
        }
        
        setTimeSlots(result.data || []);
        
        if (!result.data || result.data.length === 0) {
          console.warn('No slots available. Doctor may not have schedule set for this day.');
        }
      } else {
        console.error('Failed to fetch slots:', response.status);
        setTimeSlots([]);
      }
    } catch (error) {
      console.error('Failed to fetch time slots:', error);
      setTimeSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleServiceSelect = (serviceId: number, serviceName: string) => {
    setSelectedServiceId(serviceId);
    setSelectedService(serviceName);
    setSelectedServicePrice(0);
    setSelectedServicePriceInr(0);
    // Capture service fee from the services list
    const svc = services.find((s) => s.id === serviceId);
    const svcFeeInr = svc?.price || 0;
    const svcFeeUsd = svc?.usd_price || 0;
    setServiceFeeInr(svcFeeInr);
    setServiceFeeDisplay(displayCurrency === 'USD' && svcFeeUsd > 0 ? svcFeeUsd : svcFeeInr);
    setIsDropdownOpen(false);
    // Reset dependent selections
    setSelectedDate(null);
    setSelectedTime('');
    setSelectedTimeSlot(null);
    setTimeSlots([]);
    setSelectedDoctorId(null);
    setSelectedDoctorName('');
    setDoctors([]);
    setTimeout(() => setServiceStep('doctor'), 300);
  };

  const handleDoctorSelect = (doctorId: number, doctorName: string, serviceFeeInr: number, serviceFeeUsd: number) => {
    setSelectedDoctorId(doctorId);
    setSelectedDoctorName(doctorName);
    if (isFreeConsultationMode) {
      setSelectedServicePrice(0);
      setSelectedServicePriceInr(0);
      setServiceStep('form');
      return;
    }
    const displayAmount =
      displayCurrency === 'USD'
        ? (serviceFeeUsd > 0 ? serviceFeeUsd : serviceFeeInr)
        : serviceFeeInr;
    setSelectedServicePrice(displayAmount);
    setSelectedServicePriceInr(serviceFeeInr);
    setTimeout(() => setServiceStep('calendar'), 300);
  };

  const handleSearchReturningCustomer = async () => {
    if (!customerSearchPhone.trim()) {
      setCustomerSearchError('Please enter your phone number');
      return;
    }
    setCustomerSearchLoading(true);
    setCustomerSearchError('');
    setFoundPatient(null);
    try {
      const fullPhone = `${customerSearchDialCode}${customerSearchPhone.trim()}`;
      const response = await fetch(`/api/patients/search?phone=${encodeURIComponent(fullPhone)}`);
      if (response.ok) {
        const result = await response.json();
        const customer: Customer | null = result.data || null;
        if (!customer) {
          setPatientSelectionView('existing_not_found');
        } else {
          setFoundPatient(customer);
          setPatientSelectionView('existing_found');
        }
      } else {
        setCustomerSearchError('Failed to search. Please try again.');
      }
    } catch {
      setCustomerSearchError('Failed to search. Please try again.');
    } finally {
      setCustomerSearchLoading(false);
    }
  };

  const handleFillCustomerData = (customer: Customer) => {
    setSelectedPatient(customer);
    const nameParts = (customer.name || '').trim().split(' ');
    const first = nameParts[0] || '';
    const last = nameParts.slice(1).join(' ') || '';
    setFirstName(first);
    setLastName(last);
    setEmail(customer.email || '');
    setAge(customer.age ? String(customer.age) : '');
    setGender(customer.gender || '');
    setPackageFirstName(first);
    setPackageLastName(last);
    setFreeFirstName(first);
    setFreeLastName(last);
    setFreeEmail(customer.email || '');
    setFreeAge(customer.age ? String(customer.age) : '');
    setFreeGender(customer.gender || '');
    // Parse phone: strip dial code if present
    if (customer.mobile) {
      const mobile = customer.mobile;
      // Try to match known dial codes
      const dialCodes = ['+91', '+1', '+44', '+61', '+971', '+92', '+880', '+94'];
      let matched = false;
      for (const code of dialCodes) {
        if (mobile.startsWith(code)) {
          setPhoneDialCode(code);
          setPhone(mobile.slice(code.length));
          setPackagePhoneDialCode(code);
          setPackagePhone(mobile.slice(code.length));
          setFreePhone(mobile);
          matched = true;
          break;
        }
      }
      if (!matched) {
        setPhone(mobile);
        setPackagePhone(mobile);
        setFreePhone(mobile);
      }
    }
  };

  const handleConfirmExistingPatient = () => {
    if (!foundPatient) return;
    handleFillCustomerData(foundPatient);
    setPatientFlow('existing');
    setPatientSelectionView('choice');
    setCurrentFlow('booking_options');
    setServiceStep('service');
  };

  const handleUseDuplicatePatient = () => {
    if (!duplicatePatient) return;
    handleFillCustomerData(duplicatePatient);
    setPatientFlow('existing');
    setFoundPatient(duplicatePatient);
    setShowDuplicatePatientModal(false);
    setDuplicatePatient(null);
    setDuplicatePatientMessage('');
    if (currentFlow === 'services') {
      setServiceStep('form');
    }
  };

  const acceptExistingPhonePatient = () => {
    if (!phoneDuplicatePatient) return;
    handleFillCustomerData(phoneDuplicatePatient);
    setPatientFlow('existing');
    setSelectedPatient(phoneDuplicatePatient);
    setPhoneDuplicatePatient(null);
    setPhoneDuplicateMessage('');
  };

  const acceptExistingEmailPatient = () => {
    if (!emailDuplicatePatient) return;
    handleFillCustomerData(emailDuplicatePatient);
    setPatientFlow('existing');
    setSelectedPatient(emailDuplicatePatient);
    setEmailDuplicatePatient(null);
    setEmailDuplicateMessage('');
  };

  useEffect(() => {
    if (serviceStep !== 'form' || patientFlow !== 'existing' || !selectedPatient) return;
    if (firstName || phone || email) return;
    handleFillCustomerData(selectedPatient);
  }, [serviceStep, patientFlow, selectedPatient, firstName, phone, email, handleFillCustomerData]);

  useEffect(() => {
    if (serviceStep !== 'form' || patientFlow !== 'new') {
      setPhoneDuplicatePatient(null);
      setPhoneDuplicateMessage('');
      setCheckingPhoneDuplicate(false);
      return;
    }

    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 8) {
      setPhoneDuplicatePatient(null);
      setPhoneDuplicateMessage('');
      setCheckingPhoneDuplicate(false);
      return;
    }

    let isCancelled = false;
    const fullPhone = `${phoneDialCode}${phone}`;
    setCheckingPhoneDuplicate(true);

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/patients/search?phone=${encodeURIComponent(fullPhone)}`);
        const result = await response.json();
        if (isCancelled) return;

        if (response.ok && result.data) {
          setPhoneDuplicatePatient(result.data as Customer);
          setPhoneDuplicateMessage('This phone number is already registered with an existing patient.');
        } else {
          setPhoneDuplicatePatient(null);
          setPhoneDuplicateMessage('');
        }
      } catch {
        if (!isCancelled) {
          setPhoneDuplicatePatient(null);
          setPhoneDuplicateMessage('');
        }
      } finally {
        if (!isCancelled) {
          setCheckingPhoneDuplicate(false);
        }
      }
    }, 500);

    return () => {
      isCancelled = true;
      window.clearTimeout(timer);
    };
  }, [serviceStep, patientFlow, phoneDialCode, phone]);

  useEffect(() => {
    if (serviceStep !== 'form' || patientFlow !== 'new') {
      setEmailDuplicatePatient(null);
      setEmailDuplicateMessage('');
      setCheckingEmailDuplicate(false);
      return;
    }

    const emailValue = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(emailValue)) {
      setEmailDuplicatePatient(null);
      setEmailDuplicateMessage('');
      setCheckingEmailDuplicate(false);
      return;
    }

    let isCancelled = false;
    setCheckingEmailDuplicate(true);

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/patients/search?email=${encodeURIComponent(emailValue)}`);
        const result = await response.json();
        if (isCancelled) return;

        if (response.ok && result.data) {
          setEmailDuplicatePatient(result.data as Customer);
          setEmailDuplicateMessage('This email is already registered with an existing patient.');
        } else {
          setEmailDuplicatePatient(null);
          setEmailDuplicateMessage('');
        }
      } catch {
        if (!isCancelled) {
          setEmailDuplicatePatient(null);
          setEmailDuplicateMessage('');
        }
      } finally {
        if (!isCancelled) {
          setCheckingEmailDuplicate(false);
        }
      }
    }, 500);

    return () => {
      isCancelled = true;
      window.clearTimeout(timer);
    };
  }, [serviceStep, patientFlow, email]);

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay();
  };

  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentMonth, currentYear);
    const firstDay = getFirstDayOfMonth(currentMonth, currentYear);
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(currentYear, currentMonth, i));
    }

    return days;
  };

  const calendarDays = generateCalendarDays();

  const handleDateSelect = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Don't allow selecting past dates
    if (date < today) {
      return;
    }
    
    setSelectedDate(date);
    setSelectedTime('');
    setSelectedTimeSlot(null);
  };

  const isPastDate = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const handleContinueFromCalendar = () => {
    if (selectedDate) {
      setServiceStep(isFreeConsultationMode ? 'doctor' : 'time');
    }
  };

  const handleTimeSelect = (slot: TimeSlot) => {
    if (!slot.available) return;
    
    setSelectedTimeSlot(slot);
    setSelectedTime(`${formatTime(slot.start_time)} - ${formatTime(slot.end_time)}`);
    setServiceStep('form');
  };

  const formatTime = (time: string) => {
    // Convert 24-hour format to 12-hour format
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const formatCurrency = (amount: number) =>
    displayCurrency === 'USD' ? `USD ${amount.toFixed(2)}` : `INR ${amount.toFixed(2)}`;

  const verifyNewPatientDoesNotExist = async (
    contactPhone = `${phoneDialCode}${phone}`,
    contactEmail: string | null = email.trim(),
  ) => {
    if (patientFlow !== 'new') return true;

    setIsLoading(true);
    try {
      const response = await fetch('/api/patients/verify-existing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: contactPhone,
          email: contactEmail || '',
        }),
      });
      const result = await response.json();

      if (response.ok && result.exists) {
        const patient = result.data as Customer;
        setDuplicatePatient(patient);
        setDuplicatePatientMessage(
          'We found an existing patient profile associated with these details.'
        );
        setShowDuplicatePatientModal(true);
        return false;
      }

      if (!response.ok) {
        notifyError(result.error || 'Failed to verify patient details. Please try again.');
        return false;
      }

      return true;
    } catch {
      notifyError('Failed to verify patient details. Please try again.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinueFromPatientDetails = async () => {
    if (patientFlow === 'new' && checkingPhoneDuplicate) {
      notifyWarning('Please wait while we check this phone number');
      return;
    }
    if (patientFlow === 'new' && checkingEmailDuplicate) {
      notifyWarning('Please wait while we check this email');
      return;
    }
    if (patientFlow === 'new' && phoneDuplicatePatient) {
      notifyWarning('This phone number is already registered with an existing patient.');
      return;
    }
    if (patientFlow === 'new' && emailDuplicatePatient) {
      notifyWarning('This email is already registered with an existing patient.');
      return;
    }
    if (!firstName || !lastName || !age || !gender || !phone) {
      notifyWarning('Please fill in all required fields');
      return;
    }
    if (!email.trim()) {
      notifyWarning('Please fill in your email');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      notifyWarning('Please enter a valid email');
      return;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      notifyWarning('Please enter a valid phone number');
      return;
    }
    if (!patientIssue.trim()) {
      notifyWarning('Please fill in your patient issue / chief complaint');
      return;
    }

    const canContinue = await verifyNewPatientDoesNotExist();
    if (canContinue) {
      setServiceStep('summary');
    }
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedServiceId || !selectedDate || (!isFreeConsultationMode && !selectedTimeSlot) || !firstName || !phone || !selectedDoctorId || !age || !gender || !email.trim() || !patientIssue.trim()) {
      notifyWarning('Please fill in all required fields');
      return;
    }

    if (isFreeConsultationMode) {
      setIsLoading(true);
      try {
        const response = await fetch('/api/free-appointment/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            first_name: firstName,
            last_name: lastName,
            email: email.trim() || null,
          phone: `${phoneDialCode}${phone}`,
          age: age ? parseInt(age) : null,
          gender: gender || null,
          customer_id: patientContext.patientId,
          patient_flow: patientContext.patientType,
          consultation_reason: patientIssue.trim() || null,
        }),
        });
        const result = await response.json();
        if (response.ok && result.success) {
          setBookingReference(result.data?.id?.toString() || 'FREE');
          setBookingCompleted(true);
          setServiceStep('success');
        } else {
          notifyError(`Booking failed: ${result.error}`);
        }
      } catch (err) {
        console.error('Free consultation booking error:', err);
        notifyError('Failed to submit free consultation. Please try again.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);

    try {
      logCheckoutFunnel("confirm_clicked");

      // Create Stripe PaymentIntent
      const orderResponse = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: selectedServicePrice + serviceFeeDisplay,
          currency: displayCurrency,
          receipt: `receipt_${Date.now()}`,
        }),
      });

      if (!orderResponse.ok) {
        throw new Error('Failed to create payment order');
      }

      const orderResult = await orderResponse.json();
      const clientSecret = orderResult.clientSecret || orderResult.order?.client_secret;

      if (!clientSecret) {
        throw new Error('No client secret returned from payment server');
      }

      setStripeClientSecret(clientSecret);
      setIsStripeModalOpen(true);
      setIsLoading(false);
      logCheckoutFunnel("order_created", { razorpay_order_id: orderResult.order?.id });
    } catch (err) {
      console.error('Payment error:', err);
      notifyError('Failed to initiate payment. Please try again.');
      setIsLoading(false);
    }
  };

  const handleStripePaymentSuccess = async (paymentIntentId: string) => {
    try {
      setIsLoading(true);
      const verifyResponse = await fetch('/api/payment/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          payment_intent_id: paymentIntentId,
        }),
      });

      if (verifyResponse.ok) {
        setIsStripeModalOpen(false);
        await createBookingWithPayment(paymentIntentId, paymentIntentId);
      } else {
        notifyError('Payment verification failed');
        setIsLoading(false);
      }
    } catch (err) {
      console.error('Payment completion error:', err);
      notifyError('Failed to complete booking after payment.');
      setIsLoading(false);
    }
  };

  const createBookingWithPayment = async (paymentId: string, orderId: string) => {
    try {
      const dateStr = formatDateForApi(selectedDate!);

      const response = await fetch('/api/booking/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email: email.trim() || null,
          phone: `${phoneDialCode}${phone}`,
          age: age ? parseInt(age) : null,
          gender: gender || null,
          customer_id: patientContext.patientId,
          patient_flow: patientContext.patientType,
          doctor_id: selectedDoctorId,
          service_id: selectedServiceId,
          appointment_date: dateStr,
          appointment_time: selectedTimeSlot!.start_time,
          appointment_end_time: selectedTimeSlot!.end_time,
          razorpay_payment_id: paymentId,
          razorpay_order_id: orderId,
          amount: selectedServicePrice + serviceFeeDisplay,
          currency: displayCurrency,
          is_free_consultation: isFreeConsultationMode,
          patient_issue: patientIssue.trim() || null,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        setBookingReference(result.data.booking_reference);
        setBookingCompleted(true);
        setServiceStep("success");
        logCheckoutFunnel("booking_completed", { razorpay_order_id: orderId });
      } else {
        const errorData = await response.json();
        notifyError(`Booking failed: ${errorData.error}`);
      }
    } catch (err) {
      console.error('Booking error:', err);
      notifyError('Failed to create booking. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatSelectedDate = () => {
    if (!selectedDate) return '';
    return selectedDate.toLocaleDateString('en-US', { 
      weekday: 'long',
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const handlePackageSubmit = async () => {
    if (!packageFirstName || !packageLastName || !packagePhone) {
      notifyWarning('Please fill in all required fields');
      return;
    }

    if (packagePhone.replace(/\D/g, '').length < 8) {
      notifyWarning('Please enter a valid phone number');
      return;
    }

    const canContinue = await verifyNewPatientDoesNotExist(`${packagePhoneDialCode}${packagePhone}`, null);
    if (!canContinue) return;

    setIsLoading(true);
    
    try {
      const response = await fetch('/api/customer/addorupdate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: patientContext.patientId,
          name: `${packageFirstName} ${packageLastName}`,
          mobile: `${packagePhoneDialCode}${packagePhone}`,
          email: null,
          age: null,
          gender: null,
          address: null,
          patient_flow: patientContext.patientType,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setShowSuccess(true);
        setPackageFirstName('');
        setPackageLastName('');
        setPackagePhone('');
        setPackagePhoneDialCode('+91');
      } else if (response.status === 409 && result.duplicate_patient) {
        setDuplicatePatient(result.duplicate_patient);
        setDuplicatePatientMessage('We found an existing patient profile associated with these details.');
        setShowDuplicatePatientModal(true);
      } else {
        notifyError(`Failed to submit: ${result.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error('Error submitting package inquiry:', err);
      notifyError('Failed to submit package inquiry. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFreeConsultationSubmit = async () => {
    if (!freeFirstName || !freeLastName || !freePhone) {
      notifyWarning('Please fill in all required fields (email is optional)');
      return;
    }

    if (freePhone.replace(/\D/g, '').length < 8) {
      notifyWarning('Please enter a valid phone number');
      return;
    }

    const canContinue = await verifyNewPatientDoesNotExist(freePhone, freeEmail.trim() || null);
    if (!canContinue) return;

    setIsLoading(true);
    
    try {
      const response = await fetch('/api/free-appointment/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          first_name: freeFirstName,
          last_name: freeLastName,
          email: freeEmail.trim() || null,
          phone: freePhone,
          customer_id: patientContext.patientId,
          patient_flow: patientContext.patientType,
          age: freeAge ? parseInt(freeAge) : null,
          gender: freeGender || null,
          address: freeAddress || null,
          consultation_reason: freeReason,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setFreeConsultationSuccess(true);
        setFreeFirstName('');
        setFreeLastName('');
        setFreeEmail('');
        setFreePhone('');
        setFreeAge('');
        setFreeGender('');
        setFreeAddress('');
        setFreeReason('');
      } else if (response.status === 409 && result.duplicate_patient) {
        setDuplicatePatient(result.duplicate_patient);
        setDuplicatePatientMessage('We found an existing patient profile associated with these details.');
        setShowDuplicatePatientModal(true);
      } else {
        notifyError(`Failed to submit: ${result.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error('Error submitting free consultation:', err);
      notifyError('Failed to submit free consultation. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50/30 to-pink-50/20 flex items-center justify-center p-4 lg:p-8 relative overflow-hidden">
      {/* Ambient Background Glow */}
      <div className="absolute inset-0 bg-gradient-radial from-blue-100/20 via-transparent to-transparent pointer-events-none" />
      
      <AnimatePresence mode="wait">
        {/* Booking Options Screen - Existing Cards */}
        {currentFlow === 'booking_options' && (
          <motion.div
            key="booking-options"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-6xl relative z-10"
          >
            {/* Decorative Elements */}
            <div className="absolute inset-0 pointer-events-none">
              {/* Top Left Blob */}
              <motion.div
                animate={{ 
                  y: [0, -20, 0],
                  x: [0, 10, 0],
                  rotate: [0, 5, 0]
                }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-20 -left-20 w-64 h-64 bg-gradient-to-br from-pink-200/30 to-pink-300/20 rounded-full blur-3xl"
              />
              
              {/* Top Right Curved Shape */}
              <motion.div
                animate={{ 
                  y: [0, 15, 0],
                  x: [0, -10, 0],
                  rotate: [0, -5, 0]
                }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-16 -right-16 w-56 h-56 bg-gradient-to-bl from-purple-200/25 to-blue-200/20 rounded-full blur-2xl"
              />

              {/* Bottom Right Blob + Sparkles */}
              <motion.div
                animate={{ 
                  y: [0, -15, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-24 -right-24 w-72 h-72 bg-gradient-to-tl from-pink-300/30 to-rose-200/20 rounded-full blur-3xl"
              />

              {/* Sparkle Icons */}
              <motion.svg
                animate={{ 
                  rotate: [0, 360],
                  scale: [1, 1.2, 1]
                }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="absolute top-32 right-32 w-8 h-8 text-pink-300/40"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 0l1.545 7.455L21 9l-7.455 1.545L12 18l-1.545-7.455L3 9l7.455-1.545L12 0z" />
              </motion.svg>

              <motion.svg
                animate={{ 
                  rotate: [360, 0],
                  scale: [1, 1.3, 1]
                }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                className="absolute bottom-40 left-24 w-6 h-6 text-purple-300/40"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 0l1.545 7.455L21 9l-7.455 1.545L12 18l-1.545-7.455L3 9l7.455-1.545L12 0z" />
              </motion.svg>

              {/* Minimal Line Doodles */}
              <motion.svg
                animate={{ 
                  y: [0, 10, 0],
                  rotate: [0, 5, 0]
                }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-1/4 left-12 w-16 h-16 text-gray-800/10 hidden lg:block"
                viewBox="0 0 100 100"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M10 50 Q 30 20, 50 50 T 90 50" strokeLinecap="round" />
              </motion.svg>

              <motion.svg
                animate={{ 
                  y: [0, -10, 0],
                  x: [0, 5, 0]
                }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="absolute bottom-32 right-16 w-20 h-20 text-gray-800/10 hidden lg:block"
                viewBox="0 0 100 100"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="50" cy="50" r="30" strokeDasharray="5,5" />
                <circle cx="50" cy="50" r="15" />
              </motion.svg>
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
              {/* Services Card */}
              <motion.div
                whileHover={{ scale: 1.03, y: -5 }}
                transition={{ duration: 0.3 }}
                className="group relative bg-white/80 backdrop-blur-sm rounded-[32px] shadow-xl hover:shadow-2xl p-8 flex flex-col items-center text-center space-y-6 cursor-pointer overflow-visible"
                onClick={() => openBookingSource('service', () => setCurrentFlow('services'))}
              >
                {/* Decorative Shapes for Services Card */}
                <div className="absolute inset-0 pointer-events-none overflow-visible">
                  {/* Top-Left Blue Blob */}
                  <motion.div
                    animate={{ 
                      y: [0, -10, 0],
                      x: [0, -5, 0],
                      rotate: [0, 5, 0]
                    }}
                    transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -top-12 -left-12 w-32 h-32 md:w-40 md:h-40 bg-gradient-to-br from-blue-300/20 to-blue-400/15 rounded-full blur-2xl"
                  />
                  
                  {/* Bottom-Left Pink Blob */}
                  <motion.div
                    animate={{ 
                      y: [0, 10, 0],
                      x: [0, 5, 0],
                      scale: [1, 1.1, 1]
                    }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -bottom-16 -left-16 w-36 h-36 md:w-48 md:h-48 bg-gradient-to-tr from-pink-300/15 to-blue-300/10 rounded-full blur-2xl"
                  />

                  {/* Top-Left Black Line Doodle */}
                  <motion.svg
                    animate={{ 
                      rotate: [0, 5, 0],
                      y: [0, -5, 0]
                    }}
                    transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -top-8 -left-6 w-16 h-16 md:w-20 md:h-20 text-black/20 hidden md:block"
                    viewBox="0 0 100 100"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M20 30 Q 40 10, 60 30 T 80 30" strokeLinecap="round" />
                    <circle cx="30" cy="50" r="8" />
                  </motion.svg>

                  {/* Bottom-Right Black Line Doodle */}
                  <motion.svg
                    animate={{ 
                      rotate: [0, -5, 0],
                      x: [0, 5, 0]
                    }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -bottom-6 -right-6 w-14 h-14 md:w-18 md:h-18 text-black/15 hidden md:block"
                    viewBox="0 0 100 100"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M10 50 L30 30 L50 50 L70 30" strokeLinecap="round" strokeLinejoin="round" />
                  </motion.svg>
                </div>

                {/* Background Image */}
                <div 
                  className="absolute inset-0 opacity-10 bg-cover bg-left-top rounded-[32px]"
                  style={{
                    backgroundImage: 'url(https://i.pinimg.com/originals/23/dc/4f/23dc4f6ecb5c6a8fcf594309ffad6a51.jpg)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'left top'
                  }}
                />
                
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-transparent to-purple-50/30 rounded-[32px]" />
                
                {/* Inner Glow */}
                <div className="absolute inset-0 rounded-[32px] opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="absolute inset-0 rounded-[32px] shadow-inner shadow-blue-200/50" />
                </div>

                {/* Content */}
                <div className="relative z-10 w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Calendar className="w-10 h-10 text-blue-600" />
                </div>
                <div className="relative z-10">
                  <h2 className="text-[28px] font-semibold text-gray-900 mb-2">
                    Services
                  </h2>
                  <p className="text-[14px] text-gray-600">
                    Book an appointment with our specialist doctors
                  </p>
                </div>
                <button className="relative z-10 w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold text-[16px] py-3.5 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
                  Book Services
                </button>
              </motion.div>

              {/* Packages Card */}
              <motion.div
                whileHover={{ scale: 1.03, y: -5 }}
                transition={{ duration: 0.3 }}
                className="group relative bg-white/80 backdrop-blur-sm rounded-[32px] shadow-xl hover:shadow-2xl p-8 flex flex-col items-center text-center space-y-6 cursor-pointer overflow-visible"
                onClick={() => openBookingSource('package', () => {
                  setCurrentFlow('packages');
                  setShowPackageForm(true);
                })}
              >
                {/* Decorative Shapes for Packages Card */}
                <div className="absolute inset-0 pointer-events-none overflow-visible">
                  {/* Top-Right Pink Blob */}
                  <motion.div
                    animate={{ 
                      y: [0, -10, 0],
                      x: [0, 5, 0],
                      rotate: [0, -5, 0]
                    }}
                    transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -top-12 -right-12 w-32 h-32 md:w-40 md:h-40 bg-gradient-to-bl from-pink-300/20 to-purple-400/15 rounded-full blur-2xl"
                  />
                  
                  {/* Bottom-Right Blue-Pink Blob */}
                  <motion.div
                    animate={{ 
                      y: [0, 10, 0],
                      x: [0, -5, 0],
                      scale: [1, 1.1, 1]
                    }}
                    transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -bottom-16 -right-16 w-36 h-36 md:w-48 md:h-48 bg-gradient-to-tl from-blue-300/15 to-pink-300/10 rounded-full blur-2xl"
                  />

                  {/* Top-Right Black Line Doodle */}
                  <motion.svg
                    animate={{ 
                      rotate: [0, -5, 0],
                      y: [0, -5, 0]
                    }}
                    transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -top-8 -right-6 w-16 h-16 md:w-20 md:h-20 text-black/20 hidden md:block"
                    viewBox="0 0 100 100"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <circle cx="50" cy="50" r="20" strokeDasharray="5,5" />
                    <path d="M30 70 Q 50 60, 70 70" strokeLinecap="round" />
                  </motion.svg>

                  {/* Bottom-Left Black Line Doodle */}
                  <motion.svg
                    animate={{ 
                      rotate: [0, 5, 0],
                      x: [0, -5, 0]
                    }}
                    transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -bottom-6 -left-6 w-14 h-14 md:w-18 md:h-18 text-black/15 hidden md:block"
                    viewBox="0 0 100 100"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <rect x="20" y="20" width="30" height="30" rx="5" />
                    <path d="M60 35 L80 35 L70 50 Z" strokeLinejoin="round" />
                  </motion.svg>
                </div>

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-br from-purple-50/50 via-transparent to-pink-50/30 rounded-[32px]" />
                
                {/* Inner Glow */}
                <div className="absolute inset-0 rounded-[32px] opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="absolute inset-0 rounded-[32px] shadow-inner shadow-purple-200/50" />
                </div>

                {/* Content */}
                <div className="relative z-10 w-20 h-20 bg-gradient-to-br from-purple-100 to-pink-200 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Package className="w-10 h-10 text-purple-600" />
                </div>
                <div className="relative z-10">
                  <h2 className="text-[28px] font-semibold text-gray-900 mb-2">
                    Packages
                  </h2>
                  <p className="text-[14px] text-gray-600">
                    Not sure what to select? We&apos;ll help you find the right package
                  </p>
                </div>
                <button className="relative z-10 w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold text-[16px] py-3.5 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
                  Explore Packages
                </button>
              </motion.div>

              {/* Free Consultation Card */}
              <motion.div
                whileHover={{ scale: 1.03, y: -5 }}
                transition={{ duration: 0.3 }}
                className="group relative bg-white/80 backdrop-blur-sm rounded-[32px] shadow-xl hover:shadow-2xl p-8 flex flex-col items-center text-center space-y-6 cursor-pointer overflow-visible"
                onClick={() => openBookingSource('consultation', startFreeConsultationBookingFlow)}
              >
                {/* Decorative Shapes for Free Consultation Card */}
                <div className="absolute inset-0 pointer-events-none overflow-visible">
                  {/* Top-Right Green Blob */}
                  <motion.div
                    animate={{ 
                      y: [0, -10, 0],
                      x: [0, 5, 0],
                      rotate: [0, -5, 0]
                    }}
                    transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -top-12 -right-12 w-32 h-32 md:w-40 md:h-40 bg-gradient-to-bl from-green-300/20 to-teal-400/15 rounded-full blur-2xl"
                  />
                  
                  {/* Bottom-Right Blue-Green Blob */}
                  <motion.div
                    animate={{ 
                      y: [0, 10, 0],
                      x: [0, -5, 0],
                      scale: [1, 1.1, 1]
                    }}
                    transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute -bottom-16 -right-16 w-36 h-36 md:w-48 md:h-48 bg-gradient-to-tl from-teal-300/15 to-green-300/10 rounded-full blur-2xl"
                  />
                </div>

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-br from-teal-50/50 via-transparent to-green-50/30 rounded-[32px]" />
                
                {/* Inner Glow */}
                <div className="absolute inset-0 rounded-[32px] opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="absolute inset-0 rounded-[32px] shadow-inner shadow-teal-200/50" />
                </div>

                {/* Content */}
                <div className="relative z-10 w-20 h-20 bg-gradient-to-br from-teal-100 to-green-200 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Headphones className="w-10 h-10 text-teal-600" />
                </div>
                <div className="relative z-10">
                  <h2 className="text-[28px] font-semibold text-gray-900 mb-2">
                    Free Consultation
                  </h2>
                  <p className="text-[14px] text-gray-600">
                    Get expert advice at no cost. We&apos;ll call you back!
                  </p>
                </div>
                <button className="relative z-10 w-full bg-gradient-to-r from-teal-500 to-green-500 hover:from-teal-600 hover:to-green-600 text-white font-semibold text-[16px] py-3.5 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
                  Get Free Consultation
                </button>
              </motion.div>
            </div>
          </motion.div>
        )}

        {currentFlow === 'initial' && (
          <motion.div
            key="patient-type"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-3xl relative z-10"
          >
            <div className="bg-white/90 backdrop-blur-sm rounded-[24px] shadow-xl p-8 lg:p-10 relative">
              <div className="text-center mb-8">
                <div>
                  <h1 className="text-[34px] lg:text-[40px] font-bold text-gray-900">Welcome to Your OneClinic</h1>
                  <p className="text-[15px] text-gray-500 mt-2">Help us identify you so we can personalize your consultation, services, and booking experience.</p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {patientSelectionView === 'choice' && (
                  <motion.div
                    key="patient-choice"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-5"
                  >
                    <button
                      onClick={startNewRegistrationFlow}
                      className={`group text-left rounded-2xl border-2 bg-white p-7 transition-all shadow-md hover:shadow-xl ${
                        patientFlow === 'new' ? 'border-blue-500 bg-blue-50/80' : 'border-gray-200 hover:border-blue-400 hover:bg-blue-50/50'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mb-5 group-hover:bg-blue-200 transition-colors">
                        <UserPlus className="w-7 h-7 text-blue-600" />
                      </div>
                      <h2 className="text-[23px] font-bold text-gray-900">New Registration</h2>
                      <p className="text-[14px] text-gray-500 mt-2 min-h-10">Visiting us for the first time? Create your profile to access consultations, service packages, and faster future bookings.</p>
                      <span className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-blue-500 px-4 py-3 text-[15px] font-semibold text-white shadow transition-colors group-hover:bg-blue-600">
                        Continue as New Patient
                      </span>
                    </button>

                    <button
                      onClick={startExistingPatientLookup}
                      className={`group text-left rounded-2xl border-2 bg-white p-7 transition-all shadow-md hover:shadow-xl ${
                        patientFlow === 'existing' ? 'border-green-500 bg-green-50/80' : 'border-gray-200 hover:border-green-400 hover:bg-green-50/50'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mb-5 group-hover:bg-green-200 transition-colors">
                        <UserCheck className="w-7 h-7 text-green-600" />
                      </div>
                      <h2 className="text-[23px] font-bold text-gray-900">Already Registered </h2>
                      <p className="text-[14px] text-gray-500 mt-2 min-h-10">Already registered with us? Retrieve your details and continue with consultations, packages, and appointments faster.</p>
                      <span className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-green-500 px-4 py-3 text-[15px] font-semibold text-white shadow transition-colors group-hover:bg-green-600">
                        Find My Details
                      </span>
                    </button>
                  </motion.div>
                )}

                {patientSelectionView === 'existing_search' && (
                  <motion.div
                    key="existing-search"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="space-y-5"
                  >
                    <div>
                      <label className="block text-[14px] font-medium text-gray-700 mb-2">
                        Registered phone number
                      </label>
                      <CountryPhoneInput
                        countryDial={customerSearchDialCode}
                        phoneNumber={customerSearchPhone}
                        onCountryDialChange={setCustomerSearchDialCode}
                        onPhoneNumberChange={(v) => {
                          setCustomerSearchPhone(v);
                          setCustomerSearchError('');
                          setFoundPatient(null);
                        }}
                        placeholder="Enter registered phone number"
                      />
                    </div>

                    {customerSearchError && (
                      <p className="text-[13px] text-red-500">{customerSearchError}</p>
                    )}

                    <button
                      onClick={handleSearchReturningCustomer}
                      disabled={customerSearchLoading}
                      className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-semibold text-[15px] py-3 rounded-xl shadow transition-all"
                    >
                      {customerSearchLoading ? 'Searching...' : 'Search Patient'}
                    </button>

                    <button
                      onClick={() => {
                        setPatientSelectionView('choice');
                        setCustomerSearchError('');
                      }}
                      className="w-full py-3 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors text-[14px]"
                    >
                      Back
                    </button>
                  </motion.div>
                )}

                {patientSelectionView === 'existing_found' && foundPatient && (
                  <motion.div
                    key="existing-found"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="space-y-5"
                  >
                    <div className="rounded-2xl border border-green-200 bg-green-50 p-5 space-y-2">
                      <h2 className="text-[20px] font-semibold text-gray-900">Is this you?</h2>
                      <p className="text-[15px] font-medium text-gray-900">{foundPatient.name || 'Patient'}</p>
                      <p className="text-[13px] text-gray-600">Phone: {foundPatient.mobile || '-'}</p>
                      <p className="text-[13px] text-gray-600">Email: {foundPatient.email || '-'}</p>
                      <p className="text-[13px] text-gray-600">Age: {foundPatient.age ?? '-'}</p>
                      <p className="text-[13px] text-gray-600">Gender: {foundPatient.gender || '-'}</p>
                    </div>

                    <button
                      onClick={handleConfirmExistingPatient}
                      className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold text-[15px] py-3 rounded-xl shadow transition-all"
                    >
                      Yes, This is Me
                    </button>
                    <button
                      onClick={() => {
                        setPatientSelectionView('existing_search');
                        setFoundPatient(null);
                      }}
                      className="w-full py-3 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors text-[14px]"
                    >
                      Back
                    </button>
                  </motion.div>
                )}

                {patientSelectionView === 'existing_not_found' && (
                  <motion.div
                    key="existing-not-found"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="space-y-5"
                  >
                    <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
                      <h2 className="text-[20px] font-semibold text-gray-900">No patient found</h2>
                      <p className="text-[14px] text-gray-600 mt-1">Try another number or register as a new patient.</p>
                    </div>
                    <button
                      onClick={() => {
                        setPatientSelectionView('existing_search');
                        setCustomerSearchPhone('');
                        setCustomerSearchError('');
                      }}
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold text-[15px] py-3 rounded-xl shadow transition-all"
                    >
                      Try Again
                    </button>
                    <button
                      onClick={startNewRegistrationFlow}
                      className="w-full py-3 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors text-[14px]"
                    >
                      Register as New Patient
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Services Flow - Full Screen Center */}
        {currentFlow === 'services' && (
          <motion.div
            key="services"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-3xl relative z-10"
          >
            {/* Enhanced Background Elements */}
            <div className="absolute inset-0 pointer-events-none overflow-visible">
              {/* Soft Gradient Glow Behind Card */}
              <div className="absolute inset-0 bg-gradient-radial from-blue-100/30 via-purple-50/20 to-transparent blur-3xl -z-10" />
              
              {/* Top-Left Soft Blue Blob */}
              <motion.div
                animate={{ 
                  y: [0, -30, 0],
                  x: [0, -20, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-200/20 to-blue-300/10 rounded-full blur-3xl"
              />
              
              {/* Top-Right Soft Purple Blob */}
              <motion.div
                animate={{ 
                  y: [0, 20, 0],
                  x: [0, 15, 0],
                  scale: [1, 1.15, 1]
                }}
                transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-32 -right-32 w-72 h-72 bg-gradient-to-bl from-purple-200/15 to-pink-200/10 rounded-full blur-3xl"
              />
              
              {/* Bottom-Left Soft Blob */}
              <motion.div
                animate={{ 
                  y: [0, -25, 0],
                  x: [0, 10, 0],
                  scale: [1, 1.2, 1]
                }}
                transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-36 -left-36 w-96 h-96 bg-gradient-to-tr from-blue-300/15 to-cyan-200/10 rounded-full blur-3xl"
              />
              
              {/* Bottom-Right Accent Blob */}
              <motion.div
                animate={{ 
                  y: [0, 15, 0],
                  x: [0, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-28 -right-28 w-64 h-64 bg-gradient-to-tl from-indigo-200/12 to-blue-200/8 rounded-full blur-3xl"
              />
              
              {/* Subtle Noise Texture Overlay */}
              <div className="absolute inset-0 opacity-[0.015] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJhIiB4PSIwIiB5PSIwIj48ZmVUdXJidWxlbmNlIGJhc2VGcmVxdWVuY3k9Ii43NSIgc3RpdGNoVGlsZXM9InN0aXRjaCIgdHlwZT0iZnJhY3RhbE5vaXNlIi8+PGZlQ29sb3JNYXRyaXggdHlwZT0ic2F0dXJhdGUiIHZhbHVlcz0iMCIvPjwvZmlsdGVyPjxwYXRoIGQ9Ik0wIDBoMzAwdjMwMEgweiIgZmlsdGVyPSJ1cmwoI2EpIiBvcGFjaXR5PSIuMDUiLz48L3N2Zz4=')] pointer-events-none" />
            </div>

            <div className="bg-white/90 backdrop-blur-sm rounded-[24px] shadow-xl p-8 lg:p-10 min-h-[500px] relative">
              <div className="flex items-center justify-between mb-8">
                <h1 className="text-[32px] lg:text-[36px] font-semibold text-gray-900">
                  {isFreeConsultationMode ? 'Book Free Consultation' : 'Book an Appointment'}
                </h1>
                <button
                  onClick={() => {
                    if (serviceStep === 'service') {
                      logCheckoutFunnel("back_to_landing", { meta: { from_step: serviceStep } });
                      setCurrentFlow('booking_options');
                      resetServiceFlowState();
                    } else if (serviceStep === 'doctor') {
                      if (isFreeConsultationMode) {
                        // free consultation: calendar → doctor, so back from doctor goes to calendar
                        setServiceStep('calendar');
                      } else {
                        setServiceStep('service');
                      }
                    } else if (serviceStep === 'calendar') {
                      if (isFreeConsultationMode) {
                        setCurrentFlow('booking_options');
                        resetServiceFlowState();
                      } else {
                        setServiceStep('doctor');
                      }
                    } else if (serviceStep === 'time') {
                      setServiceStep('calendar');
                    } else if (serviceStep === 'form') {
                      if (isFreeConsultationMode) {
                        setServiceStep('doctor');
                      } else {
                        setServiceStep('time');
                      }
                    } else if (serviceStep === 'summary') {
                      setServiceStep('form');
                    } else {
                      setCurrentFlow('initial');
                      resetPatientSelectionState();
                      resetPatientFormFields();
                      resetServiceFlowState();
                    }
                  }}
                  className="text-[14px] text-gray-600 hover:text-gray-900 transition-colors"
                >
                  ← Back
                </button>
              </div>

              <AnimatePresence mode="wait">
                {/* Step 1: Service Selection */}
                {serviceStep === 'service' && (
                  <motion.div
                    key="service-select"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-3 relative"
                  >
                    {/* Background SVG */}
                    <div 
                      className="absolute inset-0 opacity-5 bg-contain bg-center bg-no-repeat pointer-events-none rounded-xl"
                      style={{
                        backgroundImage: 'url(https://i.pinimg.com/564x/b3/9f/74/b39f7479e1117773bd834a0353c04fd2.png)',
                        backgroundSize: '80%',
                        backgroundPosition: 'center'
                      }}
                    />
                    
                    <label className="block text-[14px] font-medium text-gray-700 mb-3 relative z-10">
                      Select Service
                    </label>
                    <div className="relative z-10">
                      <div className="relative">
                        <input
                          type="text"
                          value={serviceSearch || selectedService}
                          onChange={(e) => {
                            setServiceSearch(e.target.value);
                            setSelectedService('');
                            setIsDropdownOpen(true);
                          }}
                          onFocus={() => setIsDropdownOpen(true)}
                          onBlur={() => setTimeout(() => setIsDropdownOpen(false), 150)}
                          placeholder="Type to search a service..."
                          className="w-full px-4 py-3.5 pr-10 rounded-xl border border-gray-300 hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none bg-white transition-all text-[14px] text-gray-900 placeholder:text-gray-400"
                        />
                        <ChevronDown className={`absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 transition-transform pointer-events-none ${isDropdownOpen ? 'rotate-180' : ''}`} />
                      </div>

                      <AnimatePresence>
                        {isDropdownOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="absolute z-50 w-full mt-2 bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden"
                          >
                            {(() => {
                              const paidServices = services.filter(
                                (service) => !isFreeConsultationServiceName(service.service_name || "")
                              );

                              if (paidServices.length === 0) {
                                return (
                                  <div className="px-4 py-3 text-[14px] text-gray-500">
                                    No services available
                                  </div>
                                );
                              }

                              const filtered = paidServices.filter((s) =>
                                s.service_name.toLowerCase().includes(serviceSearch.toLowerCase())
                              );

                              if (filtered.length === 0) {
                                return (
                                  <div className="px-4 py-6 text-center text-[14px] text-gray-400">
                                    No services found for &quot;{serviceSearch}&quot;
                                  </div>
                                );
                              }

                              return (
                                <div className="max-h-[320px] overflow-y-auto">
                                  {filtered.map((service, idx) => (
                                    <motion.button
                                      key={service.id}
                                      initial={{ opacity: 0, x: -10 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ delay: idx * 0.04, duration: 0.3 }}
                                      onMouseDown={() => {
                                        handleServiceSelect(service.id, service.service_name);
                                        setServiceSearch('');
                                        setIsDropdownOpen(false);
                                      }}
                                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-all text-left border-b border-gray-100 last:border-b-0 group"
                                    >
                                      <div className="w-2 h-2 rounded-full bg-blue-300 group-hover:bg-blue-500 transition-colors flex-shrink-0" />
                                      <span className="text-[14px] text-gray-900 font-medium group-hover:text-blue-700 transition-colors">
                                        {service.service_name}
                                      </span>
                                    </motion.button>
                                  ))}
                                </div>
                              );
                            })()}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}

                {/* Step 2: Doctor Selection */}
                {serviceStep === 'doctor' && (
                  <motion.div
                    key="doctor-select"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-4 relative"
                  >
                    <div 
                      className="absolute inset-0 opacity-5 bg-contain bg-center bg-no-repeat pointer-events-none rounded-xl"
                      style={{
                        backgroundImage: 'url(https://i.pinimg.com/564x/b3/9f/74/b39f7479e1117773bd834a0353c04fd2.png)',
                        backgroundSize: '80%',
                        backgroundPosition: 'center'
                      }}
                    />
                    
                    <label className="block text-[14px] font-medium text-gray-700 mb-3 relative z-10">
                      {isFreeConsultationMode ? 'Select Available Doctor (for selected date)' : 'Select Doctor'}
                    </label>
                    {isFreeConsultationMode && selectedDate && (
                      <div className="bg-teal-50 border border-teal-100 rounded-xl p-3 mb-3 relative z-10">
                        <p className="text-[13px] font-medium text-teal-900">
                          Date: {formatSelectedDate()}
                        </p>
                        <button
                          onClick={() => setServiceStep('calendar')}
                          className="text-[12px] text-teal-700 hover:text-teal-900 mt-1 underline"
                        >
                          Change date
                        </button>
                      </div>
                    )}
                    
                    {loadingDoctors ? (
                      <div className="flex items-center justify-center py-8">
                        <svg className="animate-spin h-8 w-8 text-blue-500" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                      </div>
                    ) : loadingFreeDoctorAvailability && isFreeConsultationMode ? (
                      <div className="flex items-center justify-center py-8 text-gray-500">
                        Checking doctor availability...
                      </div>
                    ) : (
                      (() => {
                        const doctorsForSelection = doctors.filter((doctor) => {
                          const offersService = doctor.services.some((s) => s.service_id === selectedServiceId);
                          if (!offersService) return false;
                          if (isFreeConsultationMode) {
                            return freeAvailableDoctorIds.includes(doctor.id);
                          }
                          return true;
                        });

                        if (doctorsForSelection.length === 0) {
                          return (
                            <div className="text-center py-8 text-gray-500">
                              {isFreeConsultationMode
                                ? 'No doctors are available for Free Consultation on the selected date'
                                : 'No doctors available for this service'}
                            </div>
                          );
                        }

                        return (
                          <div className="grid grid-cols-1 gap-3 relative z-10">
                            {doctorsForSelection.map((doctor, idx) => {
                              const selectedDoctorService = doctor.services.find((s) => s.service_id === selectedServiceId);
                              const doctorFeeInr = selectedDoctorService?.fee ?? 0;
                              const doctorFeeUsd = selectedDoctorService?.fee_usd ?? 0;
                              return (
                              <motion.button
                                key={doctor.id}
                                initial={{ opacity: 0, x: -15 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.1, duration: 0.4 }}
                                onClick={() => handleDoctorSelect(doctor.id, doctor.doctor_name, doctorFeeInr, doctorFeeUsd)}
                                className={`w-full flex items-center justify-between px-5 py-4 rounded-xl border-2 transition-all text-left ${
                                  selectedDoctorId === doctor.id
                                    ? 'border-blue-500 bg-blue-50'
                                    : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/50'
                                }`}
                              >
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center overflow-hidden">
                                    {doctor.profile_photo ? (
                                      <img
                                        src={doctor.profile_photo}
                                        alt={doctor.doctor_name}
                                        className="h-full w-full object-contain object-center"
                                      />
                                    ) : (
                                      <span className="text-blue-600 font-semibold text-lg">
                                        {doctor.doctor_name.charAt(0)}
                                      </span>
                                    )}
                                  </div>
                                  <div>
                                    <p className="text-[15px] font-semibold text-gray-900">
                                      {doctor.doctor_name}
                                    </p>
                                    <p className="text-[13px] text-gray-600">
                                      {doctor.specialization}
                                    </p>
                                  </div>
                                </div>
                                {selectedDoctorId === doctor.id && (
                                  <Check className="w-6 h-6 text-blue-500" />
                                )}
                              </motion.button>
                            )})}
                          </div>
                        );
                      })()
                    )}
                  </motion.div>
                )}

                {/* Step 3: Calendar */}
                {serviceStep === 'calendar' && (
                  <motion.div
                    key="calendar"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-6 relative"
                  >
                    {/* Background Image for Calendar */}
                    <div 
                      className="absolute inset-0 opacity-[0.08] bg-cover bg-center bg-no-repeat pointer-events-none rounded-xl z-0"
                      style={{
                        backgroundImage: 'url(https://i.pinimg.com/564x/6e/ec/1c/6eec1ca916d7cd82702345ef59b733c7.jpg)',
                      }}
                    />
                    
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-4">
                        <button
                          onClick={handlePrevMonth}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <ChevronLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <div className="text-center">
                          <h3 className="text-[16px] font-semibold text-gray-900">
                            {months[currentMonth]} {currentYear}
                          </h3>
                        </div>
                        <button
                          onClick={handleNextMonth}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <ChevronRight className="w-5 h-5 text-gray-600" />
                        </button>
                      </div>

                      <div className="grid grid-cols-7 gap-1 mb-2">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                          <div key={day} className="text-center text-[11px] font-medium text-gray-500 py-2">
                            {day}
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-1.5">
                        {calendarDays.map((date, idx) => {
                          const isPast = date ? isPastDate(date) : false;
                          return (
                            <motion.button
                              key={idx}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: idx * 0.04, duration: 0.4, ease: "easeOut" }}
                              onClick={() => date && !isPast && handleDateSelect(date)}
                              disabled={!date || isPast}
                              className={`aspect-square p-2 rounded-lg text-[14px] font-medium transition-all ${
                                date && selectedDate?.toDateString() === date.toDateString()
                                  ? 'bg-blue-500 text-white shadow-md'
                                  : date && !isPast
                                  ? 'hover:bg-blue-50 text-gray-700'
                                  : date && isPast
                                  ? 'text-gray-300 cursor-not-allowed opacity-40'
                                  : 'invisible'
                              }`}
                            >
                              {date?.getDate()}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {selectedDate && (
                      <motion.button
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleContinueFromCalendar}
                        className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold text-[16px] py-3.5 rounded-xl shadow-lg transition-all relative z-10"
                      >
                        Continue
                      </motion.button>
                    )}
                  </motion.div>
                )}

                {/* Step 4: Time Selection */}
                {serviceStep === 'time' && (
                  <motion.div
                    key="time"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-4 relative"
                  >
                    {/* Background Image for Time */}
                    <div 
                      className="absolute inset-0 opacity-[0.06] bg-cover bg-center bg-no-repeat pointer-events-none rounded-xl z-0"
                      style={{
                        backgroundImage: 'url(https://i.pinimg.com/564x/55/81/80/558180f961f4da7db384c55903ae464c.jpg)',
                      }}
                    />
                    
                    <div className="relative z-10">
                      {selectedDate && (
                        <div className="bg-blue-50 rounded-xl p-3 border border-blue-100 mb-4">
                          <p className="text-[13px] font-medium text-blue-900">
                            {formatSelectedDate()}
                          </p>
                        </div>
                      )}

                      <label className="block text-[14px] font-medium text-gray-700 mb-3">
                        Select Time Slot
                      </label>
                      
                      {loadingSlots ? (
                        <div className="flex items-center justify-center py-8">
                          <svg className="animate-spin h-8 w-8 text-blue-500" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        </div>
                      ) : timeSlots.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          No available time slots for this date
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {timeSlots.map((slot, idx) => (
                            <motion.button
                              key={`${slot.start_time}-${slot.end_time}`}
                              initial={{ opacity: 0, y: 15 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.08, duration: 0.5, ease: "easeOut" }}
                              onClick={() => handleTimeSelect(slot)}
                              disabled={!slot.available}
                              className={`py-3 px-3 rounded-xl text-[13px] font-medium transition-all ${
                                selectedTimeSlot?.start_time === slot.start_time && selectedTimeSlot?.end_time === slot.end_time
                                  ? 'bg-blue-500 text-white shadow-md'
                                  : slot.available
                                  ? 'bg-gray-50 text-gray-700 hover:bg-blue-50 hover:text-blue-600'
                                  : 'bg-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                              }`}
                            >
                              {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                            </motion.button>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Step 5: Form */}
                {serviceStep === 'form' && (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-4 relative"
                  >
                    {/* Background Image for Form */}
                    <div 
                      className="absolute inset-0 opacity-[0.05] bg-cover bg-center bg-no-repeat pointer-events-none rounded-xl z-0"
                      style={{
                        backgroundImage: 'url(https://i.pinimg.com/564x/a9/83/46/a98346c39932edee2f3c0b9c80fed13e.jpg)',
                      }}
                    />
                    
                    <div className="relative z-10 space-y-4">
                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 0.5 }}
                        className="grid grid-cols-2 gap-4"
                      >
                        <div>
                          <label className="block text-[14px] font-medium text-gray-700 mb-2">
                            First Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="First name"
                            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none text-[14px] transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-[14px] font-medium text-gray-700 mb-2">
                            Last Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Last name"
                            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none text-[14px] transition-all"
                          />
                        </div>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3, duration: 0.5 }}
                        className="grid grid-cols-2 gap-4"
                      >
                        <div>
                          <label className="block text-[14px] font-medium text-gray-700 mb-2">
                            Age <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="150"
                            value={age}
                            onChange={(e) => setAge(e.target.value)}
                            placeholder="Age"
                            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none text-[14px] transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-[14px] font-medium text-gray-700 mb-2">
                            Gender <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none text-[14px] transition-all bg-white"
                          >
                            <option value="">Select gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                        </div>
                      </motion.div>
                      
                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4, duration: 0.5 }}
                      >
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          Email <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setEmailDuplicatePatient(null);
                            setEmailDuplicateMessage('');
                          }}
                          placeholder="Enter your email"
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none text-[14px] transition-all"
                        />
                        {patientFlow === 'new' && checkingEmailDuplicate && (
                          <p className="mt-2 text-[13px] text-blue-600">Checking email...</p>
                        )}
                        {patientFlow === 'new' && emailDuplicateMessage && emailDuplicatePatient && (
                          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                            <p className="text-[13px] font-semibold text-red-700">{emailDuplicateMessage}</p>
                            <p className="mt-1 text-[12px] text-red-600">
                              Found patient: {emailDuplicatePatient.name || 'Patient'}
                              {emailDuplicatePatient.mobile ? ` (${emailDuplicatePatient.mobile})` : ''}
                            </p>
                            <button
                              type="button"
                              onClick={acceptExistingEmailPatient}
                              className="mt-3 rounded-lg bg-red-600 px-3 py-2 text-[12px] font-semibold text-white hover:bg-red-700"
                            >
                              Yes, This Is Me
                            </button>
                          </div>
                        )}
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6, duration: 0.5 }}
                      >
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          Phone Number <span className="text-red-500">*</span>
                        </label>
                        <CountryPhoneInput
                          countryDial={phoneDialCode}
                          phoneNumber={phone}
                          onCountryDialChange={(value) => {
                            setPhoneDialCode(value);
                            setPhoneDuplicatePatient(null);
                            setPhoneDuplicateMessage('');
                          }}
                          onPhoneNumberChange={(value) => {
                            setPhone(value);
                            setPhoneDuplicatePatient(null);
                            setPhoneDuplicateMessage('');
                          }}
                          placeholder="Enter your phone number"
                        />
                        {patientFlow === 'new' && checkingPhoneDuplicate && (
                          <p className="mt-2 text-[13px] text-blue-600">Checking phone number...</p>
                        )}
                        {patientFlow === 'new' && phoneDuplicateMessage && phoneDuplicatePatient && (
                          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                            <p className="text-[13px] font-semibold text-red-700">{phoneDuplicateMessage}</p>
                            <p className="mt-1 text-[12px] text-red-600">
                              Found patient: {phoneDuplicatePatient.name || 'Patient'}
                              {phoneDuplicatePatient.email ? ` (${phoneDuplicatePatient.email})` : ''}
                            </p>
                            <button
                              type="button"
                              onClick={acceptExistingPhonePatient}
                              className="mt-3 rounded-lg bg-red-600 px-3 py-2 text-[12px] font-semibold text-white hover:bg-red-700"
                            >
                              Yes, This Is Me
                            </button>
                          </div>
                        )}
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 0.5 }}
                      >
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          Patient Issue / Chief Complaint <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={patientIssue}
                          onChange={(e) => setPatientIssue(e.target.value)}
                          placeholder="Briefly describe your symptoms or reason for visit..."
                          rows={3}
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none text-[14px] transition-all resize-none"
                        />
                      </motion.div>

                      <motion.button
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 1.0, duration: 0.5 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          void handleContinueFromPatientDetails();
                        }}
                        disabled={isLoading}
                        className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-semibold text-[16px] py-3.5 rounded-xl shadow-lg transition-all mt-2"
                      >
                        {isLoading ? 'Checking...' : 'Continue'}
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* Step 6: Summary */}
                {serviceStep === 'summary' && (
                  <motion.div
                    key="summary"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                    className="space-y-6"
                  >
                    <h2 className="text-[28px] font-semibold text-gray-900 mb-6">Summary</h2>
                    
                    {/* Service Details Card */}
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2, duration: 0.5 }}
                      className="bg-gray-50 rounded-2xl p-6 border border-gray-200"
                    >
                      <motion.div
                        initial={{ opacity: 0, x: -15 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3, duration: 0.5 }}
                      >
                        <p className="text-[13px] font-medium text-gray-500 mb-3">Fee Breakdown</p>
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[15px] text-gray-700">Doctor Consultation Fee</p>
                          <p className="text-[15px] font-semibold text-gray-900">
                            {formatCurrency(selectedServicePrice)}
                          </p>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-[15px] text-gray-700">Service Fee</p>
                          <p className="text-[15px] font-semibold text-gray-900">
                            {formatCurrency(serviceFeeDisplay)}
                          </p>
                        </div>
                      </motion.div>
                    </motion.div>

                    {/* Coupon Section */}
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4, duration: 0.5 }}
                      className="flex gap-3"
                    >
                      <div className="flex-1 relative">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2">
                          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                          </svg>
                        </div>
                        <input
                          type="text"
                          placeholder="Enter coupon code"
                          className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-gray-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none text-[14px] transition-all"
                        />
                      </div>
                      <button className="px-8 py-3.5 bg-cyan-400 hover:bg-cyan-500 text-white font-semibold rounded-xl transition-all text-[15px] shadow-md">
                        Add
                      </button>
                    </motion.div>

                    {/* Total Amount */}
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5, duration: 0.5 }}
                      className="flex items-center justify-between pt-4 border-t border-gray-200"
                    >
                      <p className="text-[20px] font-semibold text-gray-900">Total Amount:</p>
                      <p className="text-[28px] font-bold text-blue-600">{formatCurrency(selectedServicePrice + serviceFeeDisplay)}</p>
                    </motion.div>

                    {/* Payment Note */}
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.6, duration: 0.5 }}
                      className="text-[14px] text-gray-500 text-center py-3"
                    >
                      {isFreeConsultationMode
                        ? 'No payment required for Free Consultation.'
                        : 'Payment will be processed securely via Stripe.'}
                    </motion.p>

                    {/* Confirm Button */}
                    <motion.button
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.7, duration: 0.5 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleConfirmBooking}
                      disabled={isLoading}
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold text-[16px] py-4 rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Processing...
                        </span>
                      ) : (
                        isFreeConsultationMode ? 'Confirm Free Consultation' : 'Confirm Booking'
                      )}
                    </motion.button>
                  </motion.div>
                )}

                {/* Step 7: Success */}
                {serviceStep === 'success' && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col items-center justify-center text-center space-y-6 py-8"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                      className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center"
                    >
                      <Check className="w-10 h-10 text-green-600" />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <h2 className="text-[28px] font-bold text-gray-900 mb-2">Congratulations!</h2>
                      <p className="text-[15px] text-gray-600">Your appointment has been booked successfully</p>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                      className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 w-full border border-blue-200"
                    >
                      <p className="text-[13px] font-medium text-blue-700 mb-2">Booking Reference</p>
                      <p className="text-[24px] font-bold text-blue-600 break-all">{bookingReference}</p>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                      className="bg-gray-50 rounded-2xl p-5 w-full border border-gray-100 text-left space-y-3"
                    >
                      <h3 className="text-[16px] font-semibold text-gray-900 mb-3">Appointment Details</h3>
                      
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 }}
                        className="flex justify-between"
                      >
                        <span className="text-[13px] text-gray-600">Date:</span>
                        <span className="text-[13px] font-medium text-gray-900">
                          {selectedDate?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                        </span>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.7 }}
                        className="flex justify-between"
                      >
                        <span className="text-[13px] text-gray-600">Local Time:</span>
                        <span className="text-[13px] font-medium text-gray-900">{selectedTime}</span>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.8 }}
                        className="flex justify-between"
                      >
                        <span className="text-[13px] text-gray-600">Service:</span>
                        <span className="text-[13px] font-medium text-gray-900">{selectedService}</span>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.9 }}
                        className="flex justify-between"
                      >
                        <span className="text-[13px] text-gray-600">Payment:</span>
                        <span className="text-[13px] font-medium text-green-600">
                          {isFreeConsultationMode
                            ? 'Free Consultation - No payment required'
                            : `${formatCurrency(selectedServicePrice + serviceFeeDisplay)} - Paid via Stripe`}
                        </span>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1.0 }}
                        className="flex justify-between"
                      >
                        <span className="text-[13px] text-gray-600">Your Name:</span>
                        <span className="text-[13px] font-medium text-gray-900">{firstName} {lastName}</span>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1.1 }}
                        className="flex justify-between"
                      >
                        <span className="text-[13px] text-gray-600">Email Address:</span>
                        <span className="text-[13px] font-medium text-gray-900">{email.trim() ? email : '—'}</span>
                      </motion.div>

                      {patientIssue.trim() && (
                        <motion.div
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 1.2 }}
                          className="flex justify-between gap-4"
                        >
                          <span className="text-[13px] text-gray-600 shrink-0">Patient Issue:</span>
                          <span className="text-[13px] font-medium text-gray-900 text-right">{patientIssue.trim()}</span>
                        </motion.div>
                      )}
                    </motion.div>

                    <motion.button
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => window.location.reload()}
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold text-[16px] py-3.5 rounded-xl shadow-lg transition-all"
                    >
                      Book Another Appointment
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Packages Flow */}
        {currentFlow === 'packages' && (
          <motion.div
            key="packages"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-2xl mx-auto relative z-10"
          >
            <div className="bg-white/90 backdrop-blur-sm rounded-[24px] shadow-lg p-8">
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-[28px] font-semibold text-gray-900">
                  Package Inquiry
                </h1>
                <button
                  onClick={() => {
                    setCurrentFlow('booking_options');
                    setShowPackageForm(false);
                    setShowSuccess(false);
                    setPackageFirstName('');
                    setPackageLastName('');
                    setPackagePhone('');
                  }}
                  className="text-[14px] text-gray-600 hover:text-gray-900 transition-colors"
                >
                  ← Back
                </button>
              </div>

              <AnimatePresence mode="wait">
                {!showSuccess ? (
                  <motion.div
                    key="package-form"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-4"
                  >
                    <p className="text-[14px] text-gray-600 mb-6">
                      Not sure what to select? Fill in your details and our team will contact you to help find the perfect package.
                    </p>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          First Name
                        </label>
                        <input
                          type="text"
                          value={packageFirstName}
                          onChange={(e) => setPackageFirstName(e.target.value)}
                          placeholder="First name"
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 focus:outline-none text-[14px] transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          Last Name
                        </label>
                        <input
                          type="text"
                          value={packageLastName}
                          onChange={(e) => setPackageLastName(e.target.value)}
                          placeholder="Last name"
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 focus:outline-none text-[14px] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[14px] font-medium text-gray-700 mb-2">
                        Phone Number
                      </label>
                      <CountryPhoneInput
                        countryDial={packagePhoneDialCode}
                        phoneNumber={packagePhone}
                        onCountryDialChange={setPackagePhoneDialCode}
                        onPhoneNumberChange={setPackagePhone}
                        placeholder="Enter your phone number"
                      />
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      onClick={handlePackageSubmit}
                      disabled={isLoading}
                      className="w-full bg-purple-500 hover:bg-purple-600 text-white font-semibold text-[16px] py-3.5 rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-6"
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Submitting...
                        </span>
                      ) : (
                        'Submit'
                      )}
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center py-12 space-y-4"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                      className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center"
                    >
                      <Check className="w-10 h-10 text-green-600" />
                    </motion.div>
                    <h2 className="text-[28px] font-semibold text-gray-900">
                      Successfully Submitted!
                    </h2>
                    <p className="text-[14px] text-gray-600 text-center max-w-sm">
                      Thank you for your inquiry. Our team will contact you shortly to help you find the perfect package.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Free Consultation Flow */}
        {showFreeConsultation && (
          <motion.div
            key="free-consultation"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-2xl mx-auto relative z-10"
          >
            <div className="bg-white/90 backdrop-blur-sm rounded-[24px] shadow-lg p-8">
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-[28px] font-semibold text-gray-900">
                  Free Consultation
                </h1>
                <button
                  onClick={() => {
                    setCurrentFlow('booking_options');
                    setShowFreeConsultation(false);
                    setFreeConsultationSuccess(false);
                    setFreeFirstName('');
                    setFreeLastName('');
                    setFreeEmail('');
                    setFreePhone('');
                    setFreeAge('');
                    setFreeGender('');
                    setFreeAddress('');
                    setFreeReason('');
                  }}
                  className="text-[14px] text-gray-600 hover:text-gray-900 transition-colors"
                >
                  ← Back
                </button>
              </div>

              <AnimatePresence mode="wait">
                {!freeConsultationSuccess ? (
                  <motion.div
                    key="free-form"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-4"
                  >
                    <p className="text-[14px] text-gray-600 mb-6">
                      Fill in your details and our team will contact you for a free consultation.
                    </p>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          First Name *
                        </label>
                        <input
                          type="text"
                          value={freeFirstName}
                          onChange={(e) => setFreeFirstName(e.target.value)}
                          placeholder="First name"
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none text-[14px] transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          value={freeLastName}
                          onChange={(e) => setFreeLastName(e.target.value)}
                          placeholder="Last name"
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none text-[14px] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[14px] font-medium text-gray-700 mb-2">
                        Email 
                      </label>
                      <input
                        type="email"
                        value={freeEmail}
                        onChange={(e) => setFreeEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none text-[14px] transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[14px] font-medium text-gray-700 mb-2">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={freePhone}
                        onChange={(e) => setFreePhone(e.target.value)}
                        placeholder="Enter your phone number"
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none text-[14px] transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          Age
                        </label>
                        <input
                          type="number"
                          value={freeAge}
                          onChange={(e) => setFreeAge(e.target.value)}
                          placeholder="Age"
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none text-[14px] transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[14px] font-medium text-gray-700 mb-2">
                          Gender
                        </label>
                        <select
                          value={freeGender}
                          onChange={(e) => setFreeGender(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none text-[14px] transition-all"
                        >
                          <option value="">Select gender</option>
                          <option value="female">Female</option>
                          <option value="male">Male</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[14px] font-medium text-gray-700 mb-2">
                        Address
                      </label>
                      <textarea
                        value={freeAddress}
                        onChange={(e) => setFreeAddress(e.target.value)}
                        placeholder="Enter your address"
                        rows={2}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none text-[14px] transition-all resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[14px] font-medium text-gray-700 mb-2">
                        What would you like to consult about?
                      </label>
                      <textarea
                        value={freeReason}
                        onChange={(e) => setFreeReason(e.target.value)}
                        placeholder="Describe your concern or question..."
                        rows={3}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 focus:outline-none text-[14px] transition-all resize-none"
                      />
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      onClick={handleFreeConsultationSubmit}
                      disabled={isLoading}
                      className="w-full bg-gradient-to-r from-teal-500 to-green-500 hover:from-teal-600 hover:to-green-600 text-white font-semibold text-[16px] py-3.5 rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-6"
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Submitting...
                        </span>
                      ) : (
                        'Request Free Consultation'
                      )}
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center py-12 space-y-4"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                      className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center"
                    >
                      <Check className="w-10 h-10 text-green-600" />
                    </motion.div>
                    <h2 className="text-[28px] font-semibold text-gray-900">
                      Request Submitted!
                    </h2>
                    <p className="text-[14px] text-gray-600 text-center max-w-sm">
                      Thank you! Our team will contact you shortly for your free consultation.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>

    {/* Terms & Conditions Modal */}
    <AnimatePresence>
      {showTnC && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setShowTnC(false); }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-xl">
                  <ScrollText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Terms and Conditions</h2>
                  <p className="text-xs text-gray-400">Please read before continuing</p>
                </div>
              </div>
              <button
                onClick={() => setShowTnC(false)}
                className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="overflow-y-auto flex-1 px-6 py-5 text-sm text-gray-600 leading-relaxed space-y-4">
              <p>Welcome to <strong>OneClinic!</strong></p>
              <p>These terms and conditions outline the rules and regulations for the use of OneClinic's Website, located at <a href="https://oneclinic.org/" className="text-blue-600 underline" target="_blank" rel="noopener noreferrer">https://oneclinic.org/</a>.</p>
              <p>By accessing this website we assume you accept these terms and conditions. Do not continue to use OneClinic if you do not agree to take all of the terms and conditions stated on this page.</p>
              <p>The following terminology applies to these Terms and Conditions, Privacy Statement and Disclaimer Notice and all Agreements: "Client", "You" and "Your" refers to you, the person log on this website and compliant to the Company's terms and conditions. "The Company", "Ourselves", "We", "Our" and "Us", refers to our Company. "Party", "Parties", or "Us", refers to both the Client and ourselves.</p>

              <h3 className="font-semibold text-gray-800 pt-2">Cookies</h3>
              <p>We employ the use of cookies. By accessing OneClinic, you agreed to use cookies in agreement with the OneClinic's Privacy Policy. Most interactive websites use cookies to let us retrieve the user's details for each visit.</p>

              <h3 className="font-semibold text-gray-800 pt-2">License</h3>
              <p>Unless otherwise stated, OneClinic and/or its licensors own the intellectual property rights for all material on OneClinic. All intellectual property rights are reserved.</p>
              <p>You must not:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Republish material from OneClinic</li>
                <li>Sell, rent or sub-license material from OneClinic</li>
                <li>Reproduce, duplicate or copy material from OneClinic</li>
                <li>Redistribute content from OneClinic</li>
              </ul>

              <h3 className="font-semibold text-gray-800 pt-2">Comments</h3>
              <p>Parts of this website offer an opportunity for users to post and exchange opinions and information in certain areas of the website. OneClinic does not filter, edit, publish or review Comments prior to their presence on the website. Comments do not reflect the views and opinions of OneClinic, its agents and/or affiliates.</p>
              <p>OneClinic reserves the right to monitor all Comments and to remove any Comments which can be considered inappropriate, offensive or causes breach of these Terms and Conditions.</p>

              <h3 className="font-semibold text-gray-800 pt-2">Hyperlinking to our Content</h3>
              <p>The following organizations may link to our Website without prior written approval: Government agencies; Search engines; News organizations; Online directory distributors; and System wide Accredited Businesses.</p>

              <h3 className="font-semibold text-gray-800 pt-2">iFrames</h3>
              <p>Without prior approval and written permission, you may not create frames around our Webpages that alter in any way the visual presentation or appearance of our Website.</p>

              <h3 className="font-semibold text-gray-800 pt-2">Content Liability</h3>
              <p>We shall not be held responsible for any content that appears on your Website. You agree to protect and defend us against all claims that is rising on your Website.</p>

              <h3 className="font-semibold text-gray-800 pt-2">Reservation of Rights</h3>
              <p>We reserve the right to request that you remove all links or any particular link to our Website. We also reserve the right to amend these terms and conditions and its linking policy at any time.</p>

              <h3 className="font-semibold text-gray-800 pt-2">Disclaimer</h3>
              <p>To the maximum extent permitted by applicable law, we exclude all representations, warranties and conditions relating to our website and the use of this website. As long as the website and the information and services on the website are provided free of charge, we will not be liable for any loss or damage of any nature.</p>
            </div>

            {/* Footer actions */}
            <div className="px-6 py-5 border-t border-gray-100 shrink-0 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowTnC(false)}
                className="flex-1 py-3 rounded-2xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors text-sm"
              >
                Decline
              </button>
              <button
                onClick={acceptTnC}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold shadow-lg hover:shadow-xl transition-all text-sm"
              >
                I Accept — Continue
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    {/* Duplicate Patient Modal */}
    <AnimatePresence>
      {showDuplicatePatientModal && duplicatePatient && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
          >
            <div className="px-6 pt-6 pb-4 border-b border-gray-100">
              <h2 className="text-[22px] font-semibold text-gray-900">Existing Patient Found</h2>
              <p className="text-[13px] text-gray-500 mt-1">{duplicatePatientMessage}</p>
            </div>

            <div className="px-6 py-5">
              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 space-y-1">
                <p className="text-[15px] font-semibold text-gray-900">{duplicatePatient.name || 'Patient'}</p>
                <p className="text-[13px] text-gray-600">Phone: {duplicatePatient.mobile || '-'}</p>
                <p className="text-[13px] text-gray-600">Email: {duplicatePatient.email || '-'}</p>
                <p className="text-[13px] text-gray-600">Age: {duplicatePatient.age ?? '-'}</p>
              </div>
            </div>

            <div className="px-6 pb-6 space-y-3">
              <button
                onClick={handleUseDuplicatePatient}
                className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold text-[15px] py-3 rounded-xl shadow transition-all"
              >
                Yes, This Is Me
              </button>
              <button
                onClick={() => {
                  setShowDuplicatePatientModal(false);
                  setDuplicatePatient(null);
                  setDuplicatePatientMessage('');
                }}
                className="w-full py-3 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors text-[14px]"
              >
                Back
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    {/* Returning Customer Modal */}
    <AnimatePresence>
      {showCustomerTypeModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 pt-6 pb-4 border-b border-gray-100">
              <h2 className="text-[22px] font-semibold text-gray-900">Are you a returning patient?</h2>
              <p className="text-[13px] text-gray-500 mt-1">We can auto-fill your details if you've visited us before.</p>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Phone search */}
              <div>
                <label className="block text-[13px] font-medium text-gray-700 mb-2">
                  Enter your registered phone number
                </label>
                <CountryPhoneInput
                  countryDial={customerSearchDialCode}
                  phoneNumber={customerSearchPhone}
                  onCountryDialChange={setCustomerSearchDialCode}
                  onPhoneNumberChange={(v) => {
                    setCustomerSearchPhone(v);
                    setCustomerSearchError('');
                    setCustomerSearchResults([]);
                  }}
                  placeholder="Enter phone number"
                />
              </div>

              {customerSearchError && (
                <p className="text-[13px] text-red-500">{customerSearchError}</p>
              )}

              {/* Search results */}
              {customerSearchResults.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[13px] font-medium text-gray-700">Select your profile:</p>
                  {customerSearchResults.map((customer) => (
                    <button
                      key={customer.id}
                      onClick={() => handleFillCustomerData(customer)}
                      className="w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
                    >
                      <p className="text-[14px] font-semibold text-gray-900">{customer.name}</p>
                      <p className="text-[12px] text-gray-500 mt-0.5">
                        {customer.mobile || ''}
                        {customer.email ? ` · ${customer.email}` : ''}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {/* Search button */}
              <button
                onClick={handleSearchReturningCustomer}
                disabled={customerSearchLoading}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white font-semibold text-[15px] py-3 rounded-xl shadow transition-all flex items-center justify-center gap-2"
              >
                {customerSearchLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Searching...
                  </>
                ) : 'Search My Details'}
              </button>
            </div>

            {/* Footer */}
            <div className="px-6 pb-6">
              <button
                onClick={() => {
                  setShowCustomerTypeModal(false);
                  setServiceStep('form');
                }}
                className="w-full py-3 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors text-[14px]"
              >
                I'm a new patient — fill manually
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

      <StripePaymentModal
        isOpen={isStripeModalOpen}
        clientSecret={stripeClientSecret}
        amount={selectedServicePrice + serviceFeeDisplay}
        currency={displayCurrency}
        serviceName={selectedService}
        customerName={`${firstName} ${lastName}`}
        customerEmail={email}
        onSuccess={handleStripePaymentSuccess}
        onClose={() => {
          setIsStripeModalOpen(false);
          setIsLoading(false);
        }}
      />
    </>
  );
}
