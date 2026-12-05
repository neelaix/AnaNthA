export type FestivalKind = 'national' | 'religious' | 'regional' | 'observance';
export type FestivalReligion =
  | 'secular'
  | 'hindu'
  | 'islam'
  | 'christian'
  | 'sikh'
  | 'jain'
  | 'buddhist';
export type HolidayType = 'gazetted' | 'restricted' | 'observance';

export interface FestivalDefinition {
  id: string;
  name: string;
  type: FestivalKind;
  religion?: FestivalReligion;
  regions?: string[];
  holidayType: HolidayType;
  /** Fixed Gregorian date (month is 1-12). Used for annually recurring holidays. */
  monthDay?: [number, number];
  /** Year-specific dates for lunar / date-changing festivals (yyyy-MM-dd). */
  dates?: Record<number, string>;
}

const NATIONAL: FestivalDefinition[] = [
  { id: 'new-year', name: "New Year's Day", type: 'national', religion: 'secular', holidayType: 'observance', monthDay: [1, 1] },
  { id: 'republic-day', name: 'Republic Day', type: 'national', religion: 'secular', holidayType: 'gazetted', monthDay: [1, 26] },
  { id: 'labour-day', name: 'Labour Day', type: 'national', religion: 'secular', holidayType: 'restricted', monthDay: [5, 1] },
  { id: 'independence-day', name: 'Independence Day', type: 'national', religion: 'secular', holidayType: 'gazetted', monthDay: [8, 15] },
  { id: 'gandhi-jayanti', name: 'Gandhi Jayanti', type: 'national', religion: 'secular', holidayType: 'gazetted', monthDay: [10, 2] },
  { id: 'christmas', name: 'Christmas Day', type: 'religious', religion: 'christian', holidayType: 'gazetted', monthDay: [12, 25] },
  { id: 'good-friday', name: 'Good Friday', type: 'religious', religion: 'christian', holidayType: 'gazetted', dates: {
    2025: '2025-04-18', 2026: '2026-04-03', 2027: '2027-03-26', 2028: '2028-04-14', 2029: '2029-03-30', 2030: '2030-04-19',
  } },
  { id: 'easter', name: 'Easter Sunday', type: 'religious', religion: 'christian', holidayType: 'observance', dates: {
    2025: '2025-04-20', 2026: '2026-04-05', 2027: '2027-03-28', 2028: '2028-04-16', 2029: '2029-04-01', 2030: '2030-04-21',
  } },
];

const HINDU: FestivalDefinition[] = [
  { id: 'lohri', name: 'Lohri', type: 'regional', religion: 'hindu', regions: ['PB', 'HR', 'DL'], holidayType: 'restricted', monthDay: [1, 13] },
  { id: 'makar-sankranti', name: 'Makar Sankranti', type: 'religious', religion: 'hindu', holidayType: 'restricted', monthDay: [1, 14] },
  { id: 'pongal', name: 'Pongal', type: 'regional', religion: 'hindu', regions: ['TN', 'AP', 'TS', 'KL'], holidayType: 'restricted', monthDay: [1, 14] },
  { id: 'maha-shivratri', name: 'Maha Shivratri', type: 'religious', religion: 'hindu', holidayType: 'gazetted', dates: {
    2025: '2025-02-26', 2026: '2026-02-15', 2027: '2027-03-06', 2028: '2028-02-23', 2029: '2029-03-11', 2030: '2030-02-28',
  } },
  { id: 'holi', name: 'Holi', type: 'religious', religion: 'hindu', holidayType: 'gazetted', dates: {
    2025: '2025-03-14', 2026: '2026-03-04', 2027: '2027-03-22', 2028: '2028-03-11', 2029: '2029-03-01', 2030: '2030-03-20',
  } },
  { id: 'ram-navami', name: 'Ram Navami', type: 'religious', religion: 'hindu', holidayType: 'restricted', dates: {
    2025: '2025-04-06', 2026: '2026-03-26', 2027: '2027-04-15', 2028: '2028-04-03', 2029: '2029-03-24', 2030: '2030-04-12',
  } },
  { id: 'baisakhi', name: 'Baisakhi', type: 'regional', religion: 'sikh', regions: ['PB', 'HR', 'DL'], holidayType: 'restricted', monthDay: [4, 13] },
  { id: 'buddha-purnima', name: 'Buddha Purnima', type: 'religious', religion: 'buddhist', holidayType: 'gazetted', dates: {
    2025: '2025-05-12', 2026: '2026-05-01', 2027: '2027-05-20', 2028: '2028-05-09', 2029: '2029-05-27', 2030: '2030-05-17',
  } },
  { id: 'raksha-bandhan', name: 'Raksha Bandhan', type: 'religious', religion: 'hindu', holidayType: 'restricted', dates: {
    2025: '2025-08-09', 2026: '2026-08-28', 2027: '2027-08-17', 2028: '2028-08-05', 2029: '2029-08-24', 2030: '2030-08-13',
  } },
  { id: 'janmashtami', name: 'Janmashtami', type: 'religious', religion: 'hindu', holidayType: 'gazetted', dates: {
    2025: '2025-08-16', 2026: '2026-09-04', 2027: '2027-08-25', 2028: '2028-08-13', 2029: '2029-09-02', 2030: '2030-08-21',
  } },
  { id: 'ganesh-chaturthi', name: 'Ganesh Chaturthi', type: 'religious', religion: 'hindu', holidayType: 'restricted', dates: {
    2025: '2025-08-27', 2026: '2026-09-14', 2027: '2027-09-04', 2028: '2028-08-23', 2029: '2029-09-12', 2030: '2030-09-01',
  } },
  { id: 'onam', name: 'Onam', type: 'regional', religion: 'hindu', regions: ['KL'], holidayType: 'restricted', dates: {
    2025: '2025-09-05', 2026: '2026-08-26', 2027: '2027-09-15', 2028: '2028-09-03', 2029: '2029-08-24', 2030: '2030-09-12',
  } },
  { id: 'navratri', name: 'Navratri Begins', type: 'religious', religion: 'hindu', holidayType: 'observance', dates: {
    2025: '2025-09-22', 2026: '2026-10-11', 2027: '2027-09-30', 2028: '2028-09-19', 2029: '2029-10-09', 2030: '2030-09-28',
  } },
  { id: 'dussehra', name: 'Dussehra', type: 'religious', religion: 'hindu', holidayType: 'gazetted', dates: {
    2025: '2025-10-02', 2026: '2026-10-20', 2027: '2027-10-09', 2028: '2028-09-27', 2029: '2029-10-16', 2030: '2030-10-06',
  } },
  { id: 'karva-chauth', name: 'Karva Chauth', type: 'religious', religion: 'hindu', holidayType: 'observance', dates: {
    2025: '2025-10-10', 2026: '2026-10-29', 2027: '2027-10-18', 2028: '2028-10-07', 2029: '2029-10-25', 2030: '2030-10-15',
  } },
  { id: 'diwali', name: 'Diwali', type: 'religious', religion: 'hindu', holidayType: 'gazetted', dates: {
    2025: '2025-10-20', 2026: '2026-11-08', 2027: '2027-10-29', 2028: '2028-11-15', 2029: '2029-11-05', 2030: '2030-10-26',
  } },
  { id: 'chhath-puja', name: 'Chhath Puja', type: 'regional', religion: 'hindu', regions: ['BR', 'JH', 'UP'], holidayType: 'restricted', dates: {
    2025: '2025-10-28', 2026: '2026-11-15', 2027: '2027-11-04', 2028: '2028-11-21', 2029: '2029-11-12', 2030: '2030-11-01',
  } },
  { id: 'guru-nanak-jayanti', name: 'Guru Nanak Jayanti', type: 'religious', religion: 'sikh', holidayType: 'gazetted', dates: {
    2025: '2025-11-05', 2026: '2026-11-24', 2027: '2027-11-14', 2028: '2028-11-02', 2029: '2029-11-21', 2030: '2030-11-10',
  } },
  { id: 'mahavir-jayanti', name: 'Mahavir Jayanti', type: 'religious', religion: 'jain', holidayType: 'gazetted', dates: {
    2025: '2025-04-10', 2026: '2026-03-31', 2027: '2027-04-19', 2028: '2028-04-07', 2029: '2029-03-27', 2030: '2030-04-16',
  } },
];

const ISLAMIC: FestivalDefinition[] = [
  { id: 'eid-ul-fitr', name: 'Eid ul-Fitr', type: 'religious', religion: 'islam', holidayType: 'gazetted', dates: {
    2025: '2025-03-31', 2026: '2026-03-20', 2027: '2027-03-09', 2028: '2028-02-26', 2029: '2029-02-14', 2030: '2030-02-04',
  } },
  { id: 'eid-ul-adha', name: 'Eid ul-Adha (Bakrid)', type: 'religious', religion: 'islam', holidayType: 'gazetted', dates: {
    2025: '2025-06-07', 2026: '2026-05-27', 2027: '2027-05-17', 2028: '2028-05-05', 2029: '2029-04-24', 2030: '2030-04-13',
  } },
  { id: 'muharram', name: 'Muharram', type: 'religious', religion: 'islam', holidayType: 'gazetted', dates: {
    2025: '2025-07-06', 2026: '2026-06-25', 2027: '2027-06-15', 2028: '2028-06-03', 2029: '2029-05-23', 2030: '2030-05-13',
  } },
  { id: 'milad-un-nabi', name: 'Milad-un-Nabi', type: 'religious', religion: 'islam', holidayType: 'gazetted', dates: {
    2025: '2025-09-05', 2026: '2026-08-25', 2027: '2027-08-14', 2028: '2028-08-03', 2029: '2029-07-23', 2030: '2030-07-12',
  } },
];

const REGIONAL: FestivalDefinition[] = [
  { id: 'ugadi', name: 'Ugadi', type: 'regional', religion: 'hindu', regions: ['KA', 'AP', 'TS'], holidayType: 'restricted', dates: {
    2025: '2025-03-30', 2026: '2026-03-19', 2027: '2027-04-07', 2028: '2028-03-27', 2029: '2029-04-14', 2030: '2030-04-04',
  } },
  { id: 'bihu', name: 'Bohag Bihu', type: 'regional', religion: 'hindu', regions: ['AS'], holidayType: 'restricted', monthDay: [4, 14] },
  { id: 'shivaji-jayanti', name: 'Chhatrapati Shivaji Maharaj Jayanti', type: 'regional', religion: 'hindu', regions: ['MH'], holidayType: 'restricted', monthDay: [2, 19] },
  { id: 'maharashtra-day', name: 'Maharashtra Day', type: 'regional', religion: 'secular', regions: ['MH'], holidayType: 'restricted', monthDay: [5, 1] },
  { id: 'karnataka-rajyotsava', name: 'Karnataka Rajyotsava', type: 'regional', religion: 'secular', regions: ['KA'], holidayType: 'restricted', monthDay: [11, 1] },
  { id: 'telangana-formation', name: 'Telangana Formation Day', type: 'regional', religion: 'secular', regions: ['TS'], holidayType: 'restricted', monthDay: [6, 2] },
  { id: 'odia-new-year', name: 'Maha Vishuva Sankranti', type: 'regional', religion: 'hindu', regions: ['OD'], holidayType: 'restricted', monthDay: [4, 14] },
  { id: 'tamil-new-year', name: 'Puthandu', type: 'regional', religion: 'hindu', regions: ['TN'], holidayType: 'restricted', monthDay: [4, 14] },
];

export const FESTIVALS: FestivalDefinition[] = [
  ...NATIONAL,
  ...HINDU,
  ...ISLAMIC,
  ...REGIONAL,
];
