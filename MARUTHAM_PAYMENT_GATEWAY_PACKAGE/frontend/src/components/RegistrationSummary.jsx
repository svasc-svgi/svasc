import React from 'react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';

const RegistrationSummary = ({ form, events, fee, serviceCharge }) => {
  const selectedObjects = form.selectedEventIds
    .map((id) => events.find((e) => e.id === id))
    .filter(Boolean);
  const totalPayable = fee + serviceCharge;

  return (
    <div className="ms-summary-card">
      <h3>5. Registration &amp; Payment Summary</h3>
      <div className="ms-summary-grid">
        <div><small>Student Name</small><strong>{form.fullName || '—'}</strong></div>
        <div><small>College Name</small><strong>{form.collegeName || '—'}</strong></div>
        <div><small>Department</small><strong>{form.department || '—'}</strong></div>
        <div><small>Year of Study</small><strong>{form.yearOfStudy || '—'}</strong></div>
        <div><small>College ID / Reg. No.</small><strong>{form.collegeIdNumber || '—'}</strong></div>
        <div><small>Mobile Number</small><strong>{form.mobile || '—'}</strong></div>
        <div><small>Email Address</small><strong>{form.email || '—'}</strong></div>
        <div>
          <small>Food Preference</small>
          <strong>{form.foodPreference || 'Not selected'}</strong>
        </div>
        <div className="ms-summary-grid__full">
          <small>Selected Events ({selectedObjects.length} / {MARUTHAM_CONFIG.maxEventsPerStudent})</small>
          <strong>
            {selectedObjects.length > 0
              ? selectedObjects.map((e) => e.name).join(', ')
              : 'None selected yet'}
          </strong>
        </div>
      </div>

      <div className="ms-fee-box">
        <div className="ms-fee-row">
          <span>Registration Fee ({MARUTHAM_CONFIG.currencyCode})</span>
          <strong>{MARUTHAM_CONFIG.currencySymbol}{fee}</strong>
        </div>
        <div className="ms-fee-row">
          <span>
            Bank / Payment Gateway Charges
            <small> {MARUTHAM_CONFIG.placeholders.bankChargesNote}</small>
          </span>
          <strong>{MARUTHAM_CONFIG.currencySymbol}{serviceCharge}</strong>
        </div>
        <div className="ms-fee-row ms-fee-row--total">
          <span>Total Payable Amount</span>
          <strong>{MARUTHAM_CONFIG.currencySymbol}{totalPayable}</strong>
        </div>
      </div>
    </div>
  );
};

export default RegistrationSummary;
