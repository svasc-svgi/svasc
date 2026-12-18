/**
 * Authoritative content updates for:
 * - Social Media & Media Cell (Document 1)
 * - Institution Innovation & Entrepreneurial Development Cell / II&EDC (Document 2)
 * - Fine Arts Club 2026–27 (Documents 3 & 4; Roles 6–12 restored from existing site.ts Annual Responsibilities)
 * - Internal Quality Assurance Cell / IQAC Roles & Responsibilities (Document 5)
 * - Eco Club Activities 2026–2027 & mapped photos (Document 6)
 */

const MEDIA_CELL_UPDATE = {
    vision:
        'To create a connected digital world where people can communicate, collaborate, share knowledge, and access information instantly, fostering innovation, learning, and global relationships',
    mission: [
        'To enable seamless communication among people across the world.',
        'To provide a platform for sharing information, ideas, and experiences.',
        'To support learning, collaboration, and community engagement.',
    ].join('\n'),
    objectives: [
        "Promote the college's activities, achievements and events through social media platforms.",
        'Serve as a bridge between the institution, students, alumni, parents and the wider community.',
        'Ensure timely and transparent communication of academic milestones and campus news.',
        "The Social Media Cell aims to promote the college's activities, achievements, and events through various social media platforms. It serves as a bridge between the institution and students, alumni, parents, and the wider community by sharing timely and accurate information. The cell also works to enhance the college's visibility, strengthen its reputation, encourage student engagement, and showcase academic, cultural, and extracurricular accomplishments.",
    ].join('\n'),
    showRoles: true,
    roles: [
        {
            role: 'Content Planning and Management',
            responsibility:
                "Develop and maintain a social media content calendar. Create, schedule, and publish engaging posts related to academics, events, achievements, admissions, and campus life. Ensure content aligns with the college's branding and communication guidelines.",
        },
        {
            role: 'Promotion of College Activities',
            responsibility:
                'Publicize seminars, workshops, cultural events, sports activities, placement drives, and other college programs. Highlight student achievements, faculty accomplishments, and institutional milestones.',
        },
        {
            role: 'Coordination with Departments',
            responsibility:
                'Collect updates, photographs, videos, and announcements from various departments and clubs. Coordinate with faculty, student coordinators, and event organizers to gather promotional content.',
        },
        {
            role: 'Social Media Engagement',
            responsibility:
                'Monitor comments, messages, and mentions on official social media accounts. Respond to queries professionally or forward them to the appropriate department. Encourage positive engagement with students, parents, alumni, and the public.',
        },
        {
            role: 'Brand Representation',
            responsibility:
                'Maintain a positive and professional image of the college on all social media platforms. Ensure consistency in logos, messaging, and visual identity.',
        },
        {
            role: 'Compliance and Ethics',
            responsibility:
                'Adhere to college policies, copyright regulations, and privacy requirements. Obtain necessary permissions before posting photographs, videos, or personal information. Avoid sharing confidential, inaccurate, or inappropriate content.',
        },
        {
            role: 'Performance Monitoring',
            responsibility:
                'Track social media metrics such as reach, engagement, followers, and campaign performance. Prepare periodic reports and suggest improvements to increase audience engagement.',
        },
        {
            role: 'Account Security',
            responsibility:
                'Maintain the confidentiality of account credentials. Report any security issues, unauthorized access, or misuse of social media accounts immediately.',
        },
    ],
    extraSections: [
        {
            kind: 'prose',
            title: 'Role of the Social Media Coordinator',
            body: [
                "The Social Media Coordinator is responsible for managing and promoting the college's presence on social media platforms to enhance visibility, engagement, admissions outreach, and the institution's reputation.",
            ],
            items: [],
        },
        {
            kind: 'list',
            title: 'Expected Outcomes',
            body: [],
            items: [
                'Increased visibility of the college and its programs.',
                'Enhanced engagement with prospective students, parents, alumni, and stakeholders.',
                'Timely dissemination of accurate information.',
                'Strong and positive online reputation for the institution.',
            ],
        },
        {
            kind: 'prose',
            title: 'Resolution',
            body: [
                'The committee approved the above roles and responsibilities for Social Media Coordinators and directed all coordinators to follow these guidelines while promoting college activities through official social media channels.',
            ],
            items: [],
        },
        {
            kind: 'list',
            title: 'Conditions',
            body: [],
            items: [
                'All content shared on social media must be accurate, professional, and approved by principal',
                "Posts should uphold the college's values and maintain the institution's reputation.",
                'Members must respect privacy and obtain permission before sharing photos, videos, or personal information.',
                'No offensive, discriminatory, or misleading content should be posted.',
                'Social media accounts should be used only for official college-related activities and communications.',
                'Members are expected to follow ethical standards and platform policies while creating and sharing content.',
            ],
        },
    ],
};

const IIEDC_UPDATE = {
    vision:
        'To be a premier hub of innovation, creativity, and entrepreneurial excellence that transforms students into visionary leaders and change-makers who drive sustainable economic and social progress.',
    mission: [
        'Cultivating an innovation-driven mindset among students across all disciplines through experiential learning and mentorship.',
        'Promoting awareness of Intellectual Property Rights, digital innovation, and sustainable entrepreneurship practices.',
        'To build an alumni network of entrepreneurs who can inspire and mentor current students.',
    ].join('\n'),
    objectives: [
        'Foster a culture of innovation, creativity, and entrepreneurial thinking among students and faculty.',
        'Identify and nurture student innovators by providing mentorship, resources, and incubation support.',
        'Conduct workshops, seminars, competitions, and exposure visits to bridge the gap between classroom learning and real-world entrepreneurship.',
        'Establish linkages with industry, start-ups, venture capitalists, and government bodies to create opportunities for students.',
        'Provide guidance on Intellectual Property Rights (IPR), patents, and legal frameworks for start-ups.',
        'Support social entrepreneurship and sustainable innovation aligned with national development goals.',
        'Encourage interdisciplinary collaboration to develop holistic and scalable solutions to societal challenges.',
        'Build an alumni network of entrepreneurs who can inspire and mentor current students.',
    ].join('\n'),
    showRoles: true,
    roles: [
        {
            role: 'Promote Innovation Culture',
            responsibility:
                'Create awareness about innovation, creativity, design thinking, and entrepreneurship among students and faculty. Encourage students to identify real-world problems and develop innovative solutions.',
        },
        {
            role: 'Identify and Support Student Innovators',
            responsibility:
                'Recognize students with innovative ideas and entrepreneurial potential. Provide mentorship, guidance, and support to convert ideas into viable projects or start-ups.',
        },
        {
            role: 'Organize Capacity-Building Programs',
            responsibility:
                'Conduct workshops, seminars, hackathons, boot camps, ideathons, and entrepreneurship awareness programs. Invite successful entrepreneurs, industry experts, and innovators for interaction sessions.',
        },
        {
            role: 'Facilitate Incubation and Start-up Development',
            responsibility:
                'Guide students in developing business models, preparing project proposals, and pitching ideas. Connect aspiring entrepreneurs with incubation centers, funding agencies, and start-up ecosystems.',
        },
        {
            role: 'Promote Industry and Institutional Collaboration',
            responsibility:
                'Establish partnerships with industries, start-ups, research organizations, and government agencies. Facilitate internships, industrial visits, and collaborative innovation projects.',
        },
        {
            role: 'Encourage Research and Product Development',
            responsibility:
                'Motivate students and faculty to undertake innovative research projects. Support prototype development and product validation activities.',
        },
    ],
    showMembers: true,
    memberFormat: 'table',
    membersTitle: 'Faculty Details',
    membersSubtitle:
        'The IIEDC is led by a committed team of faculty members from diverse academic backgrounds, ensuring a multidisciplinary approach to innovation and entrepreneurship.',
    coordinator: 'Dr. V. Suresh Kumar',
    members: [
        { name: 'Dr. R. Ramkumar', designation: 'President', category: '', phone: '9600966086', email: 'principal@svasc.org' },
        { name: 'Dr. CHI. Nanjappa', designation: 'Vice President', category: '', phone: '9842761545', email: 'drcn@svasc.org' },
        { name: 'Dr. V. Suresh Kumar', designation: 'Convenor', category: '', phone: '9677621706', email: 'sureshkumar@svasc.org' },
        { name: 'Mrs. S. Ramyadevi', designation: 'Member', category: '', phone: '9095971291', email: 'ramyadevis@svasc.org' },
        { name: 'Mrs. S. Swathi', designation: 'Member', category: '', phone: '96777 80315', email: 'swathis@svasc.org' },
        { name: 'Mrs. S. Devi', designation: 'Member', category: '', phone: '99946 94149', email: 'deviscs14@svasc.org' },
        { name: 'Mrs. S. Ponmozhi', designation: 'Member', category: '', phone: '98437 73001', email: 'sponmozhi@svasc.org' },
        { name: 'Mrs. A. Kowshika', designation: 'Member', category: '', phone: '9025464343', email: 'kowshika@svasc.org' },
        { name: 'Mr. S. Mohamed Yashin', designation: 'Member', category: '', phone: '96293 92692', email: 'mohamedyashin@svasc.org' },
    ],
    extraSections: [
        {
            kind: 'prose',
            title: 'Academic Year 2026–2027 Plan',
            body: [
                'The II&EDC has planned for the academic year 2026–2027, covering entrepreneurship, digital skills, finance, social innovation, and industry exposure. The following six programs are designed to engage students across all departments in meaningful, hands-on learning experiences.',
            ],
            items: [],
        },
    ],
};

const FINE_ARTS_UPDATE = {
    vision:
        'To inspire creativity, nurture artistic talent and promote cultural appreciation by providing a vibrant platform where students can explore, express and excel in diverse forms of art, contributing to personal growth and the enrichment of the college community.',
    mission: [
        "To Identify and nurture students' artistic talents.",
        'To Encourage participation in intercollegiate and national-level art competitions.',
        'To Promote creativity, innovation and aesthetic appreciation.',
        'To Provide opportunities for artistic expression through visual and performing arts.',
        'To Foster teamwork, leadership and communication skills through club activities.',
    ].join('\n'),
    objectives: [
        'To identify, nurture and develop the artistic talents of students in various forms of visual, literary and performing arts.',
        'To provide a creative platform for students to express their ideas, emotions and perspectives through artistic activities.',
        'To promote appreciation of art and culture among students and the college community.',
        'To organize workshops, exhibitions, competitions and cultural events that enhance artistic skills and creativity.',
        "To encourage participation in intercollegiate, state-level and national-level competitions to showcase students' talents and achievements.",
    ].join('\n'),
    showRoles: true,
    roles: [
        {
            role: 'Discover & Develop Artistic Talent',
            responsibility:
                'Through structured talent hunts, department auditions, art appreciation sessions and genre-specific workshops, the club identifies and provides targeted development support for students with exceptional or emerging talent in any artistic form — ensuring no genuine talent goes unnoticed at SVASC.',
        },
        {
            role: 'Ignite and Sustain Creativity',
            responsibility:
                'Create a permission-giving campus culture where creative risk-taking is celebrated, unconventional artistic ideas are welcomed and students feel genuinely free to experiment across artistic boundaries — supported by club mentors, faculty advisors and peer encouragement rather than judgment.',
        },
        {
            role: 'Celebrate Cultural Heritage',
            responsibility:
                'Preserve, promote and celebrate the extraordinary cultural heritage of Tamil Nadu and India — its classical art forms, folk traditions, ancient architectural heritage, regional music and dance styles — while simultaneously exposing students to the best of global contemporary artistic practice.',
        },
        {
            role: 'Drive Holistic Personal Development',
            responsibility:
                'Art does what no textbook can: build emotional intelligence, cultivate empathy, develop creative problem-solving and forge authentic self-expression. The club consciously positions artistic participation as a pathway to holistic personal development that complements academic and professional growth.',
        },
        {
            role: 'Represent SVASC with Distinction',
            responsibility:
                "Prepare, nominate and support SVASC student artists for prestigious intercollegiate competitions, university cultural festivals, state arts competitions and national exhibitions — with dedicated preparation sessions, travel coordination and post-competition celebrations that acknowledge every participant's courage and effort.",
        },
        {
            role: 'Annual Fine Arts Exhibition',
            responsibility:
                'Organize an annual Fine Arts Exhibition showcasing the best student artworks in painting, photography, sculpture, digital art and craft — open to the public and the broader college community.',
        },
        {
            role: 'Regular Art Workshops',
            responsibility:
                'Conduct regular art workshops led by professional artists — covering painting techniques, classical dance forms, musical instrument training, drama exercises and creative writing — across all academic departments.',
        },
        {
            role: 'SVASC Cultural Fest',
            responsibility:
                'Organize the flagship SVASC Cultural Fest — a multi-day celebration featuring competitions, performances, guest artist showcases and cultural exchange activities that draw students and audiences from partner institutions.',
        },
        {
            role: 'Guest Lectures & Live Demonstrations',
            responsibility:
                'Arrange guest lectures and live demonstrations by accomplished working artists, acclaimed cultural performers and creative industry professionals who provide authentic, inspiring insights into creative careers.',
        },
        {
            role: 'Specialized Training Opportunities',
            responsibility:
                'Identify students with exceptional artistic potential and connect them with specialized training opportunities: classical dance academies, music conservatories, art residencies and design mentorship programmes.',
        },
        {
            role: 'State & National Competition Representation',
            responsibility:
                "Represent SVASC at local, regional, state and national art and cultural competitions — maintaining a competitive record that enhances the institution's cultural reputation and enriches students' competitive experience.",
        },
        {
            role: 'Resource & Equipment Management',
            responsibility:
                'Responsibly manage and maintain all club art materials, instruments, performance equipment, costumes, stage sets and exhibition infrastructure — ensuring resources are available, well-maintained and equitably accessible to all club members.',
        },
        {
            role: 'Event Coordinator',
            responsibility:
                'Oversees the end-to-end logistics, scheduling, participant coordination, venue management and post-event documentation for all Fine Arts Club events, exhibitions and festivals — ensuring every programme runs seamlessly and every student participant has a world-class experience.',
        },
        {
            role: 'Public Relations & Communications Coordinator',
            responsibility:
                "Manages the club's complete communications ecosystem — maintaining the SVASC Fine Arts social media presence, designing promotional materials, writing press releases, coordinating photography and videography for all events and building relationships with local media, partner colleges and art communities.",
        },
    ],
    showMembers: true,
    memberFormat: 'table',
    membersTitle: 'Fine Arts Club Staff Members',
    membersSubtitle: 'Fine Arts Club 2026–27',
    coordinator: 'Dr. V. Siva Guru Vignesh',
    members: [
        { name: 'Dr. V. Siva Guru Vignesh', designation: 'Coordinator', category: '', phone: '8072983381', email: 'guruvignesh@svasc.org' },
        { name: 'Mr. V. Ruthrakumar', designation: 'Member', category: '', phone: '9486316074', email: 'ruthrakumarv@svasc.org' },
        { name: 'Mr. P. Nandhakumar', designation: 'Member', category: '', phone: '9600607759', email: 'nandhakumar@svasc.org' },
        { name: 'Mrs. G. Gowrinithya', designation: 'Member', category: '', phone: '8072057084', email: 'gowrinithya@svasc.org' },
        { name: 'Mr. K. Ramani', designation: 'Member', category: '', phone: '9095022779', email: 'ramani@svasc.org' },
        { name: 'Mrs. P. Anitha', designation: 'Member', category: '', phone: '9789911666', email: 'anitha@svasc.org' },
        { name: 'Mrs. B. Karthikeyani', designation: 'Member', category: '', phone: '9600475569', email: 'karthikeyani@svasc.org' },
    ],
};

const IQAC_ROLES_AND_MISSION_UPDATE = {
    mission: [
        'To establish and sustain a robust quality assurance system for continuous institutional improvement.',
        'To promote innovative teaching-learning practices, outcome-based education, and academic excellence.',
        'To foster research, consultancy, extension activities, entrepreneurship, and faculty development.',
        'To strengthen student support services through transparency, accountability, and participatory governance.',
        'To uphold ethical values, environmental sustainability, social responsibility, and compliance with quality benchmarks prescribed by NAAC and other regulatory bodies.',
    ].join('\n'),
    showRoles: true,
    roles: [
        { role: 'Meeting Participation', responsibility: 'Attend all IQAC meetings regularly and actively participate in discussions related to quality enhancement and institutional development.' },
        { role: 'Quality Assurance Initiatives', responsibility: 'Assist the IQAC Coordinator in planning, implementing and monitoring quality assurance initiatives across the institution.' },
        { role: 'Institutional Quality Assurance Plan', responsibility: 'Support the preparation, implementation and review of the Institutional Quality Assurance Plan.' },
        { role: 'Inter-Department Coordination', responsibility: 'Coordinate with departments and committees to ensure the timely execution of quality-related activities.' },
        { role: 'Accreditation Evidence Management', responsibility: 'Collect, verify and maintain documentary evidence required for NAAC accreditation and other quality assessment exercises.' },
        { role: 'Activity Documentation', responsibility: 'Ensure proper documentation of academic, administrative, research, extension and co-curricular activities undertaken by their respective departments or committees.' },
        { role: 'Quality Culture Promotion', responsibility: 'Promote quality culture among faculty, students and other stakeholders by encouraging best practices and continuous improvement.' },
        { role: 'Benchmarks & Policies', responsibility: 'Facilitate the implementation of quality benchmarks, academic standards and institutional policies.' },
        { role: 'OBE & Student-Centric Learning', responsibility: 'Monitor the effective implementation of Outcome-Based Education (OBE), student-centric learning practices and innovative teaching methodologies.' },
        { role: 'Research & Development Encouragement', responsibility: 'Encourage faculty members to participate in research, consultancy, publications, patents, funded projects and professional development programmes.' },
        { role: 'Academic Events & FDPs', responsibility: 'Assist in organizing seminars, workshops, conferences, Faculty Development Programmes (FDPs), Staff Development Programmes (SDPs) and quality awareness programmes.' },
        { role: 'Stakeholder Feedback Analysis', responsibility: 'Participate in the collection, analysis and interpretation of feedback from students, faculty, alumni, employers and parents and recommend quality improvement measures.' },
        { role: 'Action Plan Monitoring', responsibility: 'Monitor the implementation of action plans based on feedback analysis and academic audits.' },
        { role: 'AQAR & SSR Preparation', responsibility: 'Support the preparation and submission of the Annual Quality Assurance Report (AQAR), Self-Study Report (SSR) and other institutional reports.' },
        { role: 'Department Records Maintenance', responsibility: 'Encourage departments to maintain updated records, reports, and supporting documents in the prescribed format.' },
        { role: 'ICT & Digital Documentation', responsibility: 'Promote the use of ICT-enabled teaching-learning methods and digital documentation practices.' },
        { role: 'Best Practices & Green Initiatives', responsibility: 'Monitor institutional best practices, green initiatives, gender equity programmes, extension activities and social responsibility initiatives.' },
        { role: 'Internal Audits & Follow-up', responsibility: 'Assist in conducting internal academic and administrative audits and support follow-up actions for quality improvement.' },
        { role: 'Timely Reporting', responsibility: 'Submit assigned work, reports and documentation within the stipulated timelines.' },
        { role: 'Additional Quality Duties', responsibility: 'Perform any additional duties assigned by the Principal or IQAC Coordinator to strengthen institutional quality and excellence.' },
    ],
};

const ECO_CLUB_GALLERY = [
    {
        title: 'Awareness Program: இயற்கையோடு இணைந்த வாழ்க்கை',
        category: 'Awareness Program',
        date: '05 June 2026',
        image: '/eco-club/image1.jpeg',
        description:
            'Eco Club organized an awareness program entitled இயற்கையோடு இணைந்த வாழ்க்கை on 05.06.2026. Dr. M. Mansoor Ali Ph.D., National Teacher Awardee, Diamond Jubliee HSS, Gobi was the Chief Guest. He explained the causes of environmental pollution, its effects on nature and human life. He also explained the features of nature and how human beings adhere with nature and how to protect nature through his speech.',
    },
    {
        title: 'Swachh Temple Mission',
        category: 'Cleanliness Drive',
        date: '07 July 2026',
        image: '/eco-club/image2.jpeg',
        description:
            'The Eco Club of Shree Venkateshwara Arts and Science (Co-Education) College successfully organized the Swachh Temple Mission on 7 July 2026 at Arulmigu Mathya pureeshwarar Temple, Kugalur. The programme commenced at 10:00 AM in the esteemed presence of the college Principal, Vice Principal, faculty members, and student volunteers. The primary objective of the programme was to promote cleanliness, hygiene, and environmental awareness by organizing a cleaning drive in and around the temple premises.',
    },
    {
        title: 'Vrikshabandhan',
        category: 'Tree Plantation',
        date: '25 August 2026',
        image: '/eco-club/image3.jpeg',
        description:
            'The Eco Club of Shree Venkateshwara Arts and Science (Co-Education) College successfully organized the Vrikshabandhan on 25 August 2026 at Seelampatti Village. The programme commenced at 10:00 AM in the esteemed presence of the college Principal, Vice Principal, faculty members, and student volunteers. The primary objective of the programme was to promote environmental awareness and community participation by involving students in preparing tree pits for tree plantation.',
    },
    {
        title: 'Nursery Visit – A Green Learning Experience',
        category: 'Field Visit',
        date: '19 September 2026',
        image: '/eco-club/image4.jpeg',
        description:
            'The Eco Club of Shree Venkateshwara Arts and Science (Co-Education) College organized a Nursery Visit - A Green Learning Experience on 19 September 2026 at RR Sun Nursery, Kolappalur. The programme was conducted in the presence of the Principal, Vice Principal, faculty members, and student volunteers. The main objective of the visit was to provide students with practical knowledge about plant cultivation, nursery management, and environmental conservation. Students observed different varieties of plants and saplings and learned about seed propagation, soil preparation, watering, transplanting, and plant maintenance.',
    },
];

const ECO_CLUB_UPDATE = {
    galleryTitle: 'Eco Club Activities 2026–2027',
    gallerySubtitle: 'Awareness programmes, cleanliness drives, tree plantation and field learning initiatives organized by the SVASC Eco Club.',
    gallery: ECO_CLUB_GALLERY,
};

module.exports = {
    CLUB_CONTENT_SYNC_KEY: 'club-content-sync-2026-12-18',
    MEDIA_CELL_UPDATE,
    IIEDC_UPDATE,
    FINE_ARTS_UPDATE,
    IQAC_ROLES_AND_MISSION_UPDATE,
    ECO_CLUB_UPDATE,
};
