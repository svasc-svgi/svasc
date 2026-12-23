/**
 * Single source of truth for Marutham – Vibrance 27 settings, copy, and [Confirm]/[TBC] placeholders.
 * Edit this file to update any pending placeholder without touching components.
 */
export const MARUTHAM_CONFIG = {
  festName: 'Marutham – Vibrance 27',
  festHeadline: 'MARUTHAM – VIBRANCE 27',
  festShort: 'Marutham – Vibrance 27',
  label: 'National Level Inter-Collegiate Cultural Fest',
  tagline: 'One Stage. Endless Talents. Unlimited Vibrance!',
  organiserLine:
    'Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobi – 638455',
  collegeName:
    'Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobi – 638455',
  affiliationLine:
    'Recognized with UGC 2(f) Status. Affiliated to Bharathiar University, Coimbatore.',
  dateDisplay: '29 January 2027',
  dateShort: '29 Jan 2027',
  reportingTime: '9:00 AM',
  feePerParticipant: 250,
  currencySymbol: '₹',
  maxEventsPerParticipant: 3,
  maxEventsErrorMessage:
    'Maximum 3 events allowed per student. Please deselect an event before selecting another.',
  onStageEventIds: ['group-dance', 'solo-dance', 'fashion-show'],
  foodOptions: [
    { value: 'VEG', label: 'Veg', description: 'Vegetarian meal preference' },
    { value: 'NON-VEG', label: 'Non-Veg', description: 'Non-vegetarian meal preference' },
  ],

  // Official poster copied from user upload (do not crop or alter)
  posterImage: '/marutham/poster.jpg?v=2k27',

  // Editable placeholders marked [Confirm] / [TBC] from source document
  placeholders: {
    registrationDeadline: '[Confirm — Registration deadline to be announced]',
    fullVenueAddress:
      'Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobi – 638455.',
    mapLink: '', // [Map link to be confirmed]
    mapLinkLabel: '[Map link to be confirmed]',
    prizeAmounts: '[Confirm — Prize amounts to be announced]',
    paymentGatewayName: '[Confirm — Bank payment gateway activation pending credentials]',
    brochurePdfUrl: '', // [Confirm — Brochure PDF to be uploaded]
    brochureLabel: '[Confirm — Brochure PDF pending]',
  },

  quickFacts: [
    { value: '29 Jan 2027', label: 'Festival day' },
    { value: '₹250', label: 'Registration fee per participant' },
    { value: '3 events', label: 'Maximum per participant' },
    { value: '9:00 AM', label: 'Report to the Registration Counter' },
  ],

  aboutHeading: 'About the Fest',
  aboutParagraph:
    "Marutham – Vibrance 27 is a fun-filled inter-collegiate cultural fest that gives students a platform to showcase their hidden talents and experience a sense of freedom. It is organised by Shree Venkateshwara Arts and Science (Co-Education) College on January 29, 2027. The fest features numerous competitions, exciting cash prizes and recognition for the winners, bringing together talented students from many institutions in a competitive yet friendly environment.",

  intelligentFarming: {
    kicker: 'Sangam Heritage · Smart Earth',
    heading: 'MARUTHAM – Intelligent Farming',
    subtitle:
      'Rooted in the fertile agricultural plains of classical Tamil tradition and guided by sustainable innovation.',
    image: '/marutham/intelligent-farming.jpg',
    imageAlt:
      'Vibrant sunlit paddy fields with solar-powered soil sensing and precision irrigation reflecting Marutham intelligent farming heritage',
    paragraphs: [
      'In classical Tamil Sangam heritage, Marutham symbolises lush river-fed agricultural plains, thriving cultivation, and harmony between community and nature — a spirit closely echoed in the verdant rural surroundings of Gobichettipalayam.',
      'Intelligent Farming brings mindful soil care, efficient water stewardship, and eco-conscious agricultural innovation together — celebrating sustainability alongside cultural creativity at Marutham – Vibrance 27.',
    ],
    pillars: [
      {
        title: 'Fertile Plains Heritage',
        detail: 'Inspired by timeless Tamil agricultural harmony',
      },
      {
        title: 'Water & Soil Stewardship',
        detail: 'Mindful irrigation and ecological balance',
      },
      {
        title: 'Sustainable Growth',
        detail: 'Blending tradition with modern awareness',
      },
    ],
  },

  yearsOfStudy: [
    'I Year UG',
    'II Year UG',
    'III Year UG',
    'IV Year UG',
    'I Year PG',
    'II Year PG',
    'Research Scholar',
  ],

  categories: [
    'All',
    'Performing Arts',
    'Art and Craft',
    'Beauty and Styling',
    'Media',
    'Culinary',
  ],

  generalRules: [
    'Our college expects discipline and decent behaviour from every student.',
    'Any number of students may participate from a college.',
    'Students are permitted inside the campus only with their college ID cards.',
    'Registered participants must report to the Registration Counter before 9:00 AM.',
    'The registration fee is ₹250/- per participant.',
    "Each participant may take part in a maximum of three events. Managing the time schedule is the participant's responsibility.",
    'Participants must bring their own materials required for the events.',
    "The judges' decision will be final.",
  ],

  howToRegisterSteps: [
    {
      step: 1,
      title: 'Choose your events.',
      detail: 'Pick up to three from the list above.',
    },
    {
      step: 2,
      title: 'Add your details.',
      detail: 'Enter your college information and your team members.',
    },
    {
      step: 3,
      title: 'Pay ₹250 per participant.',
      detail: 'Use the secure payment gateway.',
    },
    {
      step: 4,
      title: 'Get confirmed.',
      detail:
        'A registration ID and receipt arrive by SMS and email. Show it with your college ID card at the Registration Counter before 9:00 AM on 29 January 2027.',
    },
  ],

  contacts: {
    staff: [
      { name: 'Dr. V. Sivaguruvignesh', phone: '80729 83381', tel: '+918072983381' },
      { name: 'Mr. P. Arokyaraj', phone: '95979 99898', tel: '+919597999898' },
    ],
    students: [
      { name: 'Mr. Sunith Kumar', phone: '96774 79109', tel: '+919677479109' },
      { name: 'Mr. Prajith Kumar', phone: '95970 74992', tel: '+919597074992' },
      { name: 'Mr. Rathinavel', phone: '99525 30383', tel: '+919952530383' },
    ],
  },

  defaultCelebrityReveal: {
    heading: 'A LEGEND IS COMING...',
    promoLine:
      'Six anonymous silhouettes. One unforgettable surprise waiting for the grand reveal.',
    supportingText:
      'A special guest is coming to make MARUTHAM unforgettable. The identity will remain a surprise until the official reveal.',
    ctaLabel: 'THE REVEAL IS COMING SOON',
    celebrityName: '',
    celebrityTitle: '',
    celebrityImage: '',
    revealAnnouncement: '',
    isRevealed: false,
    isVisible: true,
  },

  // Pending-confirm items summary (for admin/docs)
  confirmItemsList: [
    'Fee coverage confirmation: ₹250 per participant covering up to 3 events [Confirm]',
    'Event count discrepancy in source PDF: heading says "14 competitions", while Parts B and C list 15 events [Confirm]',
    'Singing team size: assumed Solo [Confirm]',
    'Photography team size: assumed Solo [Confirm]',
    'Fashion Show team size: Team event, size to be confirmed [Confirm]',
    'Short Film team size: Team event, size to be confirmed [Confirm]',
    'Registration deadline [Confirm]',
    'Map link to campus venue [Map link to be confirmed]',
    'Prize amounts [Confirm]',
    'Payment gateway name and bank merchant credentials [Confirm — Pending bank credentials]',
    'Official brochure PDF [Confirm]',
  ],
};

export default MARUTHAM_CONFIG;
