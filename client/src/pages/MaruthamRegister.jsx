import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MARUTHAM_CONFIG } from '../config/maruthamConfig';
import defaultEvents from '../data/maruthamEvents.json';
import { getMaruthamEvents } from '../services/maruthamService';
import MaruthamRegistrationForm from '../components/Marutham/MaruthamRegistrationForm';
import svascLogo from '../components/Home/SVCAS-Logo.jpg';
import './Marutham.css';

const MaruthamRegister = () => {
  const [searchParams] = useSearchParams();
  const preselectedEventId = searchParams.get('event') || '';
  const [events, setEvents] = useState(defaultEvents);

  useEffect(() => {
    let active = true;
    getMaruthamEvents()
      .then((res) => {
        if (active && Array.isArray(res?.data?.events) && res.data.events.length > 0) {
          setEvents(res.data.events);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mv-page mv-single-page" style={{ paddingBottom: 0 }}>
      {/* Navy + Gold Top Banner matching Reference Design */}
      <section className="mv-single-banner">
        <div className="mv-container" style={{ maxWidth: 920 }}>
          <Link to="/marutham" className="mv-back-link">
            <ArrowLeft size={16} aria-hidden="true" /> Back to {MARUTHAM_CONFIG.festName}
          </Link>

          <div className="mv-single-banner__row">
            <div className="mv-single-banner__crest">
              <img src={svascLogo} alt="Shree Venkateshwara Arts and Science College Emblem" />
            </div>
            <div>
              <h1>{MARUTHAM_CONFIG.festHeadline} — EVENT REGISTRATION</h1>
              <p className="mv-single-banner__sub">
                Shree Venkateshwara Arts and Science (Co-Education) College · Single-Screen Registration Form
              </p>
              <span className="mv-single-banner__pill">
                Event Registration · {MARUTHAM_CONFIG.dateDisplay} · Fixed Fee: ₹{MARUTHAM_CONFIG.feePerParticipant}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mv-single-body">
        <div className="mv-container" style={{ maxWidth: 920 }}>
          <MaruthamRegistrationForm
            events={events}
            preselectedEventId={preselectedEventId}
          />
        </div>
      </section>
    </div>
  );
};

export default MaruthamRegister;
