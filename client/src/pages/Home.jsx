import React, { lazy, useEffect } from 'react';
import { recordHomeVisitOnce } from '../services/statsService';
import HeroSlider from '../components/Home/HeroSlider';
import Marquee from '../components/Home/Marquee';
import Accreditation from '../components/Home/Accreditation';
import AboutHero from '../components/Home/AboutHero';
import LazySection from '../components/Common/LazySection';
import MaruthamPopup from '../components/Marutham/MaruthamPopup';

const StatsCounter = lazy(() => import('../components/Home/StatsCounter'));
const AcademicProgramsHero = lazy(() => import('../components/Home/AcademicProgramsHero'));
const AcademicsCards = lazy(() => import('../components/Home/AcademicsCards'));
const UpcomingEventsSection = lazy(() => import('../components/Home/UpcomingEventsSection'));
const ValuesCarousel = lazy(() => import('../components/Home/ValuesCarousel'));
const CollegeAboutSection = lazy(() => import('../components/Home/CollegeAboutSection'));
const PlacementSections = lazy(() => import('../components/Home/PlacementSections'));
const BlogSection = lazy(() => import('../components/Home/BlogSection'));
const AlumniSlider = lazy(() => import('../components/Home/AlumniSlider'));
const SvascEvents = lazy(() => import('../components/Home/SvascEvents'));

const Home = () => {
  useEffect(() => {
    recordHomeVisitOnce();
  }, []);

  return (
    <div>
      <MaruthamPopup />
      <div className="home-components-wrapper" style={{ overflowX: 'hidden', width: '100%', position: 'relative' }}>
        <HeroSlider />
        <Marquee />
        <Accreditation />
        <AboutHero />
        <LazySection minHeight={220}>
          <StatsCounter />
        </LazySection>
        <LazySection minHeight={420}>
          <AcademicProgramsHero />
        </LazySection>
        <LazySection minHeight={360}>
          <AcademicsCards />
        </LazySection>
        <LazySection minHeight={480}>
          <UpcomingEventsSection />
        </LazySection>
        <LazySection minHeight={660}>
          <ValuesCarousel />
        </LazySection>
        <LazySection minHeight={480}>
          <CollegeAboutSection />
        </LazySection>
        <LazySection minHeight={950}>
          <PlacementSections />
        </LazySection>
        <LazySection minHeight={600}>
          <BlogSection />
        </LazySection>
        <LazySection minHeight={620}>
          <AlumniSlider />
        </LazySection>
        <LazySection minHeight={680}>
          <SvascEvents />
        </LazySection>
      </div>
    </div>
  );
};

export default Home;
