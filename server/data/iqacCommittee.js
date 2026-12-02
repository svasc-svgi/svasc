const IQAC_COMMITTEE_TITLE = 'IQAC Committee Members';
const IQAC_RECONSTITUTION_NOTE = 'IQAC reconstituted with effect from 04.06.2026.';

const IQAC_MEMBERS = [
    {
        category: 'Chairperson',
        name: 'Dr. R. Ramkumar',
        designation: 'Principal',
        phone: '',
        email: '',
    },
    {
        category: 'Teacher Representatives',
        name: 'Dr. Chi. Nanjappa',
        designation: 'Vice-Principal & Head, PG & Research Department of Commerce',
        phone: '',
        email: '',
    },
    {
        category: 'Teacher Representatives',
        name: 'Dr. R. Senthilrani',
        designation: 'Assistant Professor & Head, Department of Tamil',
        phone: '',
        email: '',
    },
    {
        category: 'Teacher Representatives',
        name: 'Dr. V. Siva Guru Vignesh',
        designation: 'Assistant Professor & Head, Department of English',
        phone: '',
        email: '',
    },
    {
        category: 'Teacher Representatives',
        name: 'Dr. A. Savitha',
        designation: 'Assistant Professor & Head, Department of Commerce',
        phone: '',
        email: '',
    },
    {
        category: 'Management Representative',
        name: 'Thiru. K. C. Karupanan',
        designation: 'Secretary, SVGI',
        phone: '',
        email: '',
    },
    {
        category: 'Senior Administrative Officers',
        name: 'Mr. G. Gowtham',
        designation: 'Chief Executive Officer',
        phone: '',
        email: '',
    },
    {
        category: 'Senior Administrative Officers',
        name: 'Mr. M. Mahesh Kumar',
        designation: 'Senior Administrative Officer',
        phone: '',
        email: '',
    },
    {
        category: 'Senior Administrative Officers',
        name: 'Mr. M. P. Balamurugan',
        designation: 'Administrative Officer',
        phone: '',
        email: '',
    },
    {
        category: 'Nominees from Local Society, Students and Alumni',
        name: 'Dr. P. J. Anoop, BDS',
        designation: 'Local Society – NGO, Nammagobi Foundation, Gobichettipalayam',
        phone: '',
        email: '',
    },
    {
        category: 'Nominees from Local Society, Students and Alumni',
        name: 'S. Abishek Raja (2521F0547)',
        designation: 'Student – II BA English',
        phone: '',
        email: '',
    },
    {
        category: 'Nominees from Local Society, Students and Alumni',
        name: 'Mr. M. Sujith',
        designation: 'Alumni – Software Engineer, Questudio Soft & Digital Studio, Coimbatore',
        phone: '',
        email: '',
    },
    {
        category: 'Nominees from Employers / Industrialists / Stakeholders',
        name: 'Mr. Kannan Shanker',
        designation: 'CEO, Waves Digital Media, Salem',
        phone: '',
        email: '',
    },
    {
        category: 'Nominees from Employers / Industrialists / Stakeholders',
        name: 'Mr. R. Arun',
        designation: 'Associate Director, Cognizant Technology Solutions, Coimbatore',
        phone: '',
        email: '',
    },
    {
        category: 'Nominees from Employers / Industrialists / Stakeholders',
        name: 'Mr. S. Suresh',
        designation: 'Lawyer, Erode',
        phone: '',
        email: '',
    },
    {
        category: 'IQAC Coordinator',
        name: 'Dr. S. Manju',
        designation: 'Assistant Professor & Head, Department of Microbiology',
        phone: '',
        email: '',
    },
    {
        category: 'IQAC Assistant Coordinator',
        name: 'Dr. M. S. Gomathi',
        designation: 'Assistant Professor & Head, Department of Commerce (CA)',
        phone: '',
        email: '',
    },
];

const IQAC_DEFAULT_CARD = {
    title: 'Internal Quality Assurance Cell',
    description:
        'Spearheading continuous quality benchmarks, academic innovations, NAAC excellence and holistic institutional governance.',
    intro:
        'Spearheading continuous quality benchmarks, academic innovations, NAAC excellence and holistic institutional governance.',
    image: '/cell.JPG',
    vision:
        "The Internal Quality Assurance Cell (IQAC) of SVASC College envisions a higher education institution of distinction — one where quality is not a periodic compliance exercise but a deeply embedded institutional value that permeates every classroom, laboratory, administrative office and community engagement activity.",
    mission:
        "Establish and continuously strengthen a robust, multi-layered quality assurance system — from classroom pedagogy to administrative processes — that drives compounding institutional improvement year after year.\nChampion innovative, outcome-based teaching-learning practices that keep SVASC's academic delivery aligned with UGC guidelines, industry requirements and the evolving aspirations of Tamil Nadu's student community.\nFoster and incentivize research productivity, consultancy services, extension activities, entrepreneurship support and meaningful faculty development that elevate SVASC's academic stature.\nStrengthen student-centered services through radical transparency, participatory governance, robust feedback mechanisms and accessible institutional support that places students at the center of every quality decision.\nUphold ethical values, environmental responsibility, social outreach obligations and full compliance with NAAC's seven quality benchmarks — integrating them into the DNA of institutional culture rather than treating them as audit requirements.",
    objectives:
        'Develop, implement, monitor and periodically revise comprehensive quality benchmarks for both academic and administrative functions — ensuring that standards rise consistently rather than stagnate.\nContinuously enhance teaching-learning processes, assessment design, research initiatives, innovation ecosystems and faculty professional development through structured IQAC-led interventions and programmes.\nStrengthen and expand student mentoring systems, counseling services, placement support, progression tracking and alumni engagement through quality-driven, data-backed practices.\nInstitutionalize regular stakeholder feedback collection — from students, faculty, parents, employers and alumni — and translate feedback data into actionable improvements in curriculum, infrastructure and governance.\nMaintain meticulous quality documentation, AQAR submissions, Best Practices reports and benchmark evidence files that support seamless NAAC accreditation processes and drive a culture of institutional pride in quality achievement.',
    showRoles: false,
    roles: [],
    showMembers: true,
    memberFormat: 'table',
    membersTitle: IQAC_COMMITTEE_TITLE,
    membersSubtitle: IQAC_RECONSTITUTION_NOTE,
    coordinator: 'Dr. S. Manju',
    memberList: '',
    members: IQAC_MEMBERS,
};

module.exports = {
    IQAC_COMMITTEE_TITLE,
    IQAC_RECONSTITUTION_NOTE,
    IQAC_MEMBERS,
    IQAC_DEFAULT_CARD,
};
