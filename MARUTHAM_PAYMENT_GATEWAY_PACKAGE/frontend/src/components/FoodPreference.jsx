import React from 'react';
import { Check, AlertCircle } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';

const FoodPreference = ({ value, onChange, error }) => (
  <div className="ms-section-block">
    <div className="ms-block-head">
      <div>
        <h3>4. Food Preference *</h3>
        <p>Select one meal preference for the event day.</p>
      </div>
    </div>

    <div className="ms-food-grid" role="radiogroup" aria-label="Food preference">
      {MARUTHAM_CONFIG.foodOptions.map((opt) => {
        const selected = value === opt.value;
        const isVeg = opt.value === 'VEG';
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`ms-food-card ${selected ? 'is-selected' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            <span className={`ms-food-dot ${isVeg ? 'is-veg' : 'is-nonveg'}`} aria-hidden="true">
              <span />
            </span>
            <span className="ms-food-card__text">
              <strong>{opt.label}</strong>
              <small>{opt.subtitle}</small>
            </span>
            <span className="ms-food-card__check" aria-hidden="true">
              {selected && <Check size={14} strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>

    {error && (
      <div className="ms-alert ms-alert--error" role="alert" style={{ marginTop: 12 }}>
        <AlertCircle size={17} aria-hidden="true" />
        <span>{error}</span>
      </div>
    )}
  </div>
);

export default FoodPreference;
