// Holidays and Weekly Off Configuration (Master Prompt Sections 16-18)
// Strict JavaScript only

export const OVERALL_WEEKLY_OFF = 'Sunday';

export const MEMBER_WEEKLY_OFFS = [
  { userId: 3, userName: 'Rahul Sharma', weeklyOffs: ['Saturday'] },
  { userId: 4, userName: 'Priya Patel', weeklyOffs: ['Sunday'] },
  { userId: 5, userName: 'Amit Verma', weeklyOffs: ['Saturday', 'Sunday'] },
  { userId: 2, userName: 'Priya Sharma (Manager)', weeklyOffs: ['Sunday'] },
  { userId: 1, userName: 'Rajesh Mehta (Admin)', weeklyOffs: ['Sunday'] }
];

export const HOLIDAY_LIST = [
  {
    id: 'hol-1',
    date: '2026-01-26',
    name: 'Republic Day',
    description: 'National Holiday celebrating the Constitution of India',
    status: 'Upcoming'
  },
  {
    id: 'hol-2',
    date: '2026-03-03',
    name: 'Holi Festival of Colors',
    description: 'Traditional Spring Festival Holiday',
    status: 'Upcoming'
  },
  {
    id: 'hol-3',
    date: '2026-08-15',
    name: 'Independence Day',
    description: 'National Independence Day Holiday',
    status: 'Upcoming'
  },
  {
    id: 'hol-4',
    date: '2026-10-02',
    name: 'Gandhi Jayanti',
    description: 'Mahatma Gandhi Birthday National Observance',
    status: 'Upcoming'
  },
  {
    id: 'hol-5',
    date: '2026-11-08',
    name: 'Diwali Festival of Lights',
    description: 'Corporate Deepawali Holidays',
    status: 'Upcoming'
  },
  {
    id: 'hol-6',
    date: '2026-12-25',
    name: 'Christmas Day',
    description: 'Christmas Celebration & Year-End Holiday',
    status: 'Upcoming'
  }
];
