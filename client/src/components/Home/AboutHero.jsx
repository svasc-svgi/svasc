import React from 'react';
import { Link } from 'react-router-dom';
import './AboutHero.css';
import img1 from '../../assets/home1.jpg';
import img2 from '../../assets/home3.jpg';
import img3 from '../../assets/DJI_0216 copy 4.JPG';

const AboutHero = () => {
    return (
        <section className="section-hero">
            <div className="hero">
                <h2 className="heading-primary">
                    <span className="welcome">Welcome to</span>
                    <span className="college-name">SVASC</span>
                </h2>
                <div className="hero-text-box">
                    <p className="hero-description" style={{ textAlign: 'justify' }}>
                        Shree Venkateshwara Arts and Science (Co-Education) College (SVASC) is an institution for achievers located in the serene surroundings of Othakuthirai near Gobichettipalayam. Founded in 2019 by the Shree Venkateshwara Educational and Charitable Trust, the institution is committed to providing quality education and fostering academic excellence, holistic development and the empowerment of young minds.
                        We strive to create an inspiring, inclusive and supportive learning environment where students can discover their potential, develop essential skills, nurture their talents and prepare confidently for a successful future.
                    </p>
                    <Link to="/about" className="btn btn--outline">Learn more ↓</Link>
                </div>
                <div className="hero-img-box">
                    <img src={img1} alt="Shree Venkateshwara Arts and Science College classroom teaching in Gobichettipalayam" className="hero-img-1" decoding="async" />

                    {/* Top-right whitespace: minimal 2D black graduation cap with red accent */}
                    <div className="hero-deco hero-deco--cap" aria-hidden="true">
                        <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="hero-deco-svg hero-deco-svg--cap">
                            {/* Mortarboard flat diamond */}
                            <polygon points="60,12 112,34 60,56 8,34" fill="#141418" />
                            {/* Skullcap crown */}
                            <path d="M26 42V61C26 68 41 76 60 76C79 76 94 68 94 61V42L60 56L26 42Z" fill="#1f2026" />
                            {/* Distinctive red accent band */}
                            <path d="M26 54C26 61 41 69 60 69C79 69 94 61 94 54V60C94 67 79 75 60 75C41 75 26 67 26 60V54Z" fill="#dc2626" />
                            {/* Top button & red tassel cord */}
                            <circle cx="60" cy="34" r="3" fill="#dc2626" />
                            <path d="M60 34L98 42V66" stroke="#dc2626" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M94 66H102L104 82H92L94 66Z" fill="#dc2626" />
                        </svg>
                    </div>

                    <img src={img2} alt="SVASC Campus aerial view at Othakuthirai, Gobichettipalayam, Erode" className="hero-img-2" decoding="async" />

                    {/* Lower-left whitespace: paper airplane in flight + rolled white degree certificate with red ribbon */}
                    <div className="hero-deco hero-deco--lower-left" aria-hidden="true">
                        {/* Rolled White Certificate with Red Ribbon */}
                        <svg viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg" className="hero-deco-svg hero-deco-svg--cert">
                            <g transform="rotate(-18 70 48)">
                                {/* Main rolled paper body */}
                                <rect x="18" y="28" width="96" height="32" rx="16" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
                                {/* Subtle left roll edge */}
                                <path d="M32 28C24 28 18 35.16 18 44C18 52.84 24 60 32 60" stroke="#cbd5e1" strokeWidth="1.8" />
                                {/* Right spiral roll opening */}
                                <ellipse cx="105" cy="44" rx="9" ry="16" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.2" />
                                <path d="M105 35C101 35 99 39 99 44C99 49 102 52 106 52C109 52 110 48 110 45" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
                                {/* Red ribbon band */}
                                <rect x="57" y="26.5" width="16" height="35" rx="2" fill="#dc2626" />
                                <line x1="65" y1="26.5" x2="65" y2="61.5" stroke="#b91c1c" strokeWidth="1.2" />
                                {/* Ribbon tails */}
                                <polygon points="59,61 50,82 60,76 66,83 66,61" fill="#dc2626" />
                                <polygon points="65,61 70,83 75,76 84,81 71,61" fill="#b91c1c" />
                            </g>
                        </svg>

                        {/* Flying White Paper Airplane + Curved Motion Trail */}
                        <svg viewBox="0 0 130 90" fill="none" xmlns="http://www.w3.org/2000/svg" className="hero-deco-svg hero-deco-svg--plane">
                            {/* Subtle curved dashed trail */}
                            <path
                                d="M8 76C28 74 44 61 57 44"
                                stroke="#94a3b8"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeDasharray="4 5"
                            />
                            {/* Angled white paper airplane */}
                            <g transform="translate(56, 12) rotate(-14 26 24)">
                                <polygon points="4,22 52,8 22,31" fill="#ffffff" stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />
                                <polygon points="22,31 52,8 29,40" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />
                                <polygon points="22,31 29,40 20,44" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
                                <polygon points="52,8 29,40 42,46" fill="#ffffff" stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />
                            </g>
                        </svg>
                    </div>

                    <img src={img3} alt="SVASC college students studying in campus courtyard" className="hero-img-3" decoding="async" />
                </div>
            </div>
        </section>
    );
};

export default AboutHero;
