export const SITE_ORIGIN = 'https://svasc.ac.in';

export const COLLEGE_INFO = {
  name: 'Shree Venkateshwara Arts and Science College',
  alternateName: [
    'SVASC',
    'SVASC Erode',
    'SVASC Gobichettipalayam',
    'Shree Venkateshwara Arts and Science (Co-Education) College',
    'Shree Venkateshwara College',
  ],
  shortName: 'SVASC',
  foundingDate: '2019',
  logo: `${SITE_ORIGIN}/SVCAS-Logo.png`,
  image: `${SITE_ORIGIN}/SVCAS-Logo.png`,
  email: 'principal@svasc.org',
  telephones: ['+91-9150868666', '+91-9865066242'],
  address: {
    streetAddress: 'Othakuthirai',
    addressLocality: 'Gobichettipalayam',
    addressRegion: 'Erode District, Tamil Nadu',
    postalCode: '638455',
    addressCountry: 'IN',
  },
  affiliation: 'Bharathiar University, Coimbatore',
  recognition: 'Recognized u/s 2(f) of the UGC Act, 1956',
  sameAs: [
    'https://www.facebook.com/profile.php?id=100090185957856',
    'https://www.instagram.com/sv_asc',
  ],
};

export const DEFAULT_SEO = {
  title: 'Shree Venkateshwara Arts and Science College | SVASC, Erode',
  description:
    'Explore Shree Venkateshwara Arts and Science College (SVASC), located near Gobichettipalayam, Erode District, Tamil Nadu. Discover our UG and PG programmes, campus facilities, departments, admissions and student opportunities.',
  canonicalPath: '/',
  robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  ogType: 'website',
  image: `${SITE_ORIGIN}/SVCAS-Logo.png`,
};

const ROUTE_SEO_MAP = {
  '/': {
    title: 'Shree Venkateshwara Arts and Science College | SVASC, Erode',
    description:
      'Explore Shree Venkateshwara Arts and Science College (SVASC), located near Gobichettipalayam, Erode District, Tamil Nadu. Discover our UG and PG programmes, campus facilities, departments, admissions and student opportunities.',
    breadcrumb: 'Home',
  },
  '/about': {
    title: 'About SVASC | Shree Venkateshwara Arts and Science College, Gobichettipalayam',
    description:
      'Learn about Shree Venkateshwara Arts and Science (Co-Education) College (SVASC), founded in 2019 in Othakuthirai, Gobichettipalayam, Erode District and affiliated to Bharathiar University, Coimbatore.',
    breadcrumb: 'About SVASC',
  },
  '/why-svasc': {
    title: 'Why Choose SVASC | Arts and Science College in Erode & Gobichettipalayam',
    description:
      'Discover why students choose Shree Venkateshwara Arts and Science College (SVASC) in Erode District for UGC-recognized degree programmes, experienced faculty, placement support and campus life.',
    breadcrumb: 'Why SVASC',
  },
  '/vision-mission': {
    title: 'Vision & Mission | Shree Venkateshwara Arts and Science College (SVASC)',
    description:
      'Read the official Vision and Mission of Shree Venkateshwara Arts and Science College (SVASC), Gobichettipalayam, dedicated to accessible, value-based higher education and employability.',
    breadcrumb: 'Vision & Mission',
  },
  '/programms': {
    title: 'UG, PG & Ph.D Programmes | Departments at SVASC Erode',
    description:
      'Explore undergraduate (UG), postgraduate (PG) and Ph.D research programmes offered at Shree Venkateshwara Arts and Science College (SVASC), Gobichettipalayam, Erode District.',
    breadcrumb: 'Academic Programmes',
  },
  '/admission': {
    title: 'Admissions 2026–27 & Contact Us | SVASC Gobichettipalayam, Erode',
    description:
      'Apply for UG and PG degree admissions at Shree Venkateshwara Arts and Science College (SVASC), Othakuthirai, Gobichettipalayam, Erode. Call +91 9150868666 / +91 9865066242 or email principal@svasc.org.',
    breadcrumb: 'Admissions & Contact',
  },
  '/placement': {
    title: 'Placement Cell & Recruiters | SVASC College, Erode',
    description:
      'Explore campus placements, career training, industry recruiters and placement support at Shree Venkateshwara Arts and Science College (SVASC), Erode District.',
    breadcrumb: 'Placement Cell',
  },
  '/placement-training-cell': {
    title: 'Placement & Training Cell | Shree Venkateshwara Arts and Science College',
    description:
      'Career readiness training, mock interviews, soft skills development and campus placement drives at SVASC, Gobichettipalayam, Erode District.',
    breadcrumb: 'Placement & Training Cell',
  },
  '/statistics': {
    title: 'Placement Statistics | SVASC Gobichettipalayam, Erode',
    description:
      'View verified student placement statistics, recruiter highlights and career progression outcomes at Shree Venkateshwara Arts and Science College (SVASC).',
    breadcrumb: 'Placement Statistics',
  },
  '/laboratory': {
    title: 'Laboratories & Research Facilities | SVASC Gobichettipalayam, Erode',
    description:
      'Discover modern computing, microbiology, chemistry, physics and costume design & fashion laboratories at Shree Venkateshwara Arts and Science College (SVASC).',
    breadcrumb: 'Laboratories',
  },
  '/library': {
    title: 'Library Portal & Digital Resources | SVASC Erode',
    description:
      'Explore the SVASC Central Library portal established in 2019, offering textbooks, reference collections, journals and digital learning resources for students and researchers.',
    breadcrumb: 'Library',
  },
  '/hostel': {
    title: 'Hostel & Residential Facilities | SVASC Gobichettipalayam',
    description:
      'Safe, well-maintained campus hostel accommodation and dining facilities for students at Shree Venkateshwara Arts and Science College (SVASC), Othakuthirai.',
    breadcrumb: 'Hostel',
  },
  '/smart-class': {
    title: 'Smart Classrooms & Digital Teaching | SVASC Erode',
    description:
      'Technology-enabled smart classrooms supporting interactive degree learning at Shree Venkateshwara Arts and Science College (SVASC), Gobichettipalayam.',
    breadcrumb: 'Smart Classrooms',
  },
  '/transport': {
    title: 'Free Bus Transport Routes | SVASC Gobichettipalayam, Erode',
    description:
      'Free college bus transport covering Gobichettipalayam, Erode, Tiruppur, Avinashi, Sathyamangalam, Bhavani, Anthiyur, Chennimalai, Tiruchengode and nearby towns.',
    breadcrumb: 'Free Bus Transport',
  },
  '/cafeteria': {
    title: 'Campus Cafeteria & Dining | SVASC Erode',
    description:
      'Hygienic student cafeteria and refreshment facilities inside Shree Venkateshwara Arts and Science College (SVASC), Gobichettipalayam.',
    breadcrumb: 'Cafeteria',
  },
  '/lms': {
    title: 'Learning Management System (LMS) | SVASC College, Erode',
    description:
      'Digital Learning Management System and academic resources for undergraduate and postgraduate students at SVASC, Gobichettipalayam.',
    breadcrumb: 'LM System',
  },
  '/events': {
    title: 'Events, Seminars & Celebrations | SVASC Gobichettipalayam, Erode',
    description:
      'Stay updated with academic seminars, cultural festivals, workshops and college celebrations at Shree Venkateshwara Arts and Science College (SVASC).',
    breadcrumb: 'Events',
  },
  '/blogs': {
    title: 'Blogs, News & Campus Articles | SVASC Erode',
    description:
      'Read insightful articles on academics, student achievements, cultural programmes, MoUs and campus initiatives at Shree Venkateshwara Arts and Science College.',
    breadcrumb: 'Blogs',
  },
  '/campus-life': {
    title: 'Campus Life & Student Culture | SVASC Gobichettipalayam, Erode',
    description:
      'Experience vibrant campus life, student clubs, festivals, green campus surroundings and co-curricular growth at SVASC, Othakuthirai, Erode.',
    breadcrumb: 'Campus Life',
  },
  '/sports': {
    title: 'Sports & Physical Education | SVASC Erode',
    description:
      'Explore sports houses, athletic achievements, indoor/outdoor games and Physical Education programmes at Shree Venkateshwara Arts and Science College (SVASC).',
    breadcrumb: 'Sports & Physical Education',
  },
  '/exam': {
    title: 'Examinations & Academic Schedules | SVASC Gobichettipalayam',
    description:
      'Access examination schedules, assessment guidelines and Bharathiar University affiliated exam cell updates for SVASC students.',
    breadcrumb: 'Examinations',
  },
  '/alumni': {
    title: 'Alumni Association & Achievers | SVASC Erode',
    description:
      'Meet rank holders, successful graduates and the Alumni Association of Shree Venkateshwara Arts and Science College (SVASC), Gobichettipalayam.',
    breadcrumb: 'Alumni',
  },
  '/activities': {
    title: 'Clubs, Cells & Committees | SVASC Erode',
    description:
      'Explore student clubs, NSS, Youth Red Cross, Women Empowerment Cell, Eco Club, Anti-Ragging Cell and institutional committees at SVASC.',
    breadcrumb: 'Clubs & Committees',
  },
  '/iqac': {
    title: 'IQAC – Internal Quality Assurance Cell | SVASC Erode',
    description:
      'Information on the Internal Quality Assurance Cell (IQAC), quality benchmarks and reconstituted committee members at Shree Venkateshwara Arts and Science College.',
    breadcrumb: 'IQAC',
  },
  '/internal-grievances-committee': {
    title: 'Internal Grievances Committee | SVASC Gobichettipalayam',
    description:
      'Student support and grievance redressal framework of Shree Venkateshwara Arts and Science College (SVASC), Erode District.',
    breadcrumb: 'Internal Grievances Committee',
  },
  '/awards': {
    title: 'Awards, Accreditations & Achievements | SVASC Erode',
    description:
      'View faculty recognitions, institutional awards and academic milestones earned by Shree Venkateshwara Arts and Science College (SVASC).',
    breadcrumb: 'Awards & Achievements',
  },
  '/milestones': {
    title: 'Historical Milestones | Shree Venkateshwara Group & SVASC',
    description:
      'Explore the educational journey and milestones of Shree Venkateshwara Educational and Charitable Trust and SVASC in Gobichettipalayam, Erode District.',
    breadcrumb: 'Milestones',
  },
  '/chairman': {
    title: 'Chairman Message | Shree Venkateshwara Arts and Science College',
    description:
      'Read the Chairman message on institutional vision, rural higher education empowerment and student success at SVASC, Gobichettipalayam.',
    breadcrumb: 'Chairman Message',
  },
  '/secretary': {
    title: 'Secretary Message | Shree Venkateshwara Arts and Science College',
    description:
      'Read the Secretary message highlighting holistic education, campus infrastructure and values at SVASC, Erode District.',
    breadcrumb: 'Secretary Message',
  },
  '/ceo': {
    title: 'CEO Message | Shree Venkateshwara Arts and Science College',
    description:
      'Read the executive leadership message on academic innovation, industry readiness and institutional growth at SVASC.',
    breadcrumb: 'CEO Message',
  },
  '/principal': {
    title: 'Principal Message | Shree Venkateshwara Arts and Science College',
    description:
      'Read the Principal message from Dr. R. Ramkumar on academic culture, student mentoring and excellence at SVASC, Gobichettipalayam.',
    breadcrumb: 'Principal Message',
  },
  '/news': {
    title: 'College Newsletter | Shree Venkateshwara Arts and Science College',
    description:
      'Read the official SVASC college newsletters showcasing departmental events, research initiatives and campus achievements.',
    breadcrumb: 'Newsletter',
  },
  '/newsletter': {
    title: 'College Newsletter | Shree Venkateshwara Arts and Science College',
    description:
      'Read the official SVASC college newsletters showcasing departmental events, research initiatives and campus achievements.',
    canonicalPath: '/news',
    breadcrumb: 'Newsletter',
  },
  '/admin': {
    title: 'SVASC Admin Dashboard',
    description: 'Administrative portal for Shree Venkateshwara Arts and Science College.',
    canonicalPath: '/admin',
    robots: 'noindex, nofollow',
    breadcrumb: 'Admin',
  },
};

const humanizeSlug = (slug = '') =>
  decodeURIComponent(slug)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

export const resolveRouteSeo = (pathname = '/', search = '') => {
  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  // Handle /programms?type=ug|pg|phd cleanly while keeping canonical consistent
  if (normalizedPath === '/programms') {
    const type = new URLSearchParams(search).get('type')?.toLowerCase();
    if (type === 'ug') {
      return {
        ...DEFAULT_SEO,
        ...ROUTE_SEO_MAP['/programms'],
        title: 'UG Programmes & Courses in Erode | SVASC Gobichettipalayam',
        description:
          'Explore undergraduate (UG) degree courses including B.Sc Computer Science, AI & DS, Cyber Security, IT, BCA, B.Com, BBA, Mathematics, Chemistry, Microbiology and English at SVASC, Erode.',
        canonicalPath: '/programms',
        breadcrumb: 'UG Programmes',
      };
    }
    if (type === 'pg') {
      return {
        ...DEFAULT_SEO,
        ...ROUTE_SEO_MAP['/programms'],
        title: 'PG Programmes & Postgraduate Courses in Erode | SVASC',
        description:
          'Explore postgraduate (PG) degree courses including M.Sc Computer Science, M.Sc Microbiology, M.Com and M.A. English at Shree Venkateshwara Arts and Science College, Gobichettipalayam.',
        canonicalPath: '/programms',
        breadcrumb: 'PG Programmes',
      };
    }
    if (type === 'phd') {
      return {
        ...DEFAULT_SEO,
        ...ROUTE_SEO_MAP['/programms'],
        title: 'Ph.D Research Programmes | Shree Venkateshwara Arts and Science College',
        description:
          'Discover Ph.D research programmes in Commerce, English, Tamil, Microbiology and Management at SVASC, Gobichettipalayam, Erode District.',
        canonicalPath: '/programms',
        breadcrumb: 'Ph.D Programmes',
      };
    }
  }

  if (ROUTE_SEO_MAP[normalizedPath]) {
    return {
      ...DEFAULT_SEO,
      canonicalPath: normalizedPath,
      ...ROUTE_SEO_MAP[normalizedPath],
    };
  }

  if (normalizedPath.startsWith('/program/')) {
    const slug = normalizedPath.replace('/program/', '');
    const readable = humanizeSlug(slug);
    return {
      ...DEFAULT_SEO,
      title: `${readable} | Department & Course at SVASC Erode`,
      description: `Study ${readable} at Shree Venkateshwara Arts and Science College (SVASC), Gobichettipalayam, Erode District. View curriculum highlights, eligibility, faculty and career scope.`,
      canonicalPath: normalizedPath,
      breadcrumb: readable,
      parentCrumb: { name: 'Academic Programmes', path: '/programms' },
    };
  }

  if (normalizedPath.startsWith('/activities/')) {
    const tail = normalizedPath.split('/').filter(Boolean).pop();
    const readable = humanizeSlug(tail);
    return {
      ...DEFAULT_SEO,
      title: `${readable} | Student Activities & Cells at SVASC Erode`,
      description: `Learn about ${readable} at Shree Venkateshwara Arts and Science College (SVASC), Othakuthirai, Gobichettipalayam, Erode District.`,
      canonicalPath: normalizedPath,
      breadcrumb: readable,
      parentCrumb: { name: 'Clubs & Committees', path: '/activities' },
    };
  }

  // Fallback for dynamic /:slug pages (clubs, cells, committees)
  const slugName = humanizeSlug(normalizedPath.slice(1));
  return {
    ...DEFAULT_SEO,
    title: `${slugName} | Shree Venkateshwara Arts and Science College (SVASC)`,
    description: `${slugName} at Shree Venkateshwara Arts and Science College (SVASC), Othakuthirai, Gobichettipalayam, Erode District, Tamil Nadu.`,
    canonicalPath: normalizedPath,
    breadcrumb: slugName,
  };
};
