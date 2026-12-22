export const MARUTHAM_CONFIG = {
  festName: 'Marutham – Vibrance 27',
  festHeadline: 'MARUTHAM – VIBRANCE 27',
  label: 'National Level Inter-Collegiate Cultural Fest',
  tagline: 'One Stage. Endless Talents. Unlimited Vibrance!',
  collegeName:
    'Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobi – 638455',
  dateDisplay: '29 January 2027',
  reportingTime: '9:00 AM',
  currencySymbol: '₹',
  currencyCode: 'INR',
  // Editable defaults — synced from backend /api/config when server is reachable
  feePerParticipant: 250,
  bankServiceCharge: 0,
  maxEventsPerStudent: 3,
  maxEventsErrorMessage:
    'You can register for a maximum of 3 events only. Please remove one selected event to choose another.',
  yearsOfStudy: [
    'I Year UG',
    'II Year UG',
    'III Year UG',
    'IV Year UG',
    'I Year PG',
    'II Year PG',
    'Research Scholar',
  ],
  foodOptions: [
    { value: 'VEG', label: 'VEG', subtitle: 'Vegetarian meal preference' },
    { value: 'NON-VEG', label: 'NON-VEG', subtitle: 'Non-vegetarian meal preference' },
  ],
  categories: ['All', 'Performing Arts', 'Art and Craft', 'Beauty and Styling', 'Media', 'Culinary'],
  placeholders: {
    bankChargesNote: '[Pending bank confirmation — ₹0 shown until confirmed]',
    gatewayNote:
      'Bank payment gateway integration is pending merchant credentials. No simulated or fake payment success is enabled.',
  },
};
