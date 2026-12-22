import { MARUTHAM_CONFIG } from '../config/maruthamConfig';

export const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateRegistrationForm = (form) => {
  const errors = {};
  if (!String(form.fullName || '').trim()) errors.fullName = 'Student full name is required.';
  if (!String(form.collegeName || '').trim()) errors.collegeName = 'College name is required.';
  if (!String(form.department || '').trim()) errors.department = 'Department is required.';
  if (!String(form.yearOfStudy || '').trim()) errors.yearOfStudy = 'Select your year of study.';
  if (!String(form.collegeIdNumber || '').trim()) {
    errors.collegeIdNumber = 'College ID / Register number is required.';
  }
  const cleanMobile = String(form.mobile || '').replace(/\D/g, '');
  if (!INDIAN_MOBILE_RE.test(cleanMobile)) {
    errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (!EMAIL_RE.test(String(form.email || '').trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!['VEG', 'NON-VEG'].includes(String(form.foodPreference || '').toUpperCase())) {
    errors.foodPreference = 'Please select your food preference (VEG or NON-VEG).';
  }
  const events = Array.isArray(form.selectedEventIds) ? form.selectedEventIds : [];
  if (events.length === 0) {
    errors.selectedEventIds = 'Select at least 1 event (maximum 3 events).';
  } else if (events.length > MARUTHAM_CONFIG.maxEventsPerStudent) {
    errors.selectedEventIds = MARUTHAM_CONFIG.maxEventsErrorMessage;
  }
  if (!form.acceptedRules) {
    errors.acceptedRules = 'Please confirm that you agree to the General Rules.';
  }
  return errors;
};
