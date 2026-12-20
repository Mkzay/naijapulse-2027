import type { CandidateInfo } from './types';

export const ELECTION_DATE_ISO = '2027-01-16T08:00:00+01:00';

/**
 * All 18 official INEC 2027 Nigerian presidential tickets in neutral alphabetical
 * order by party acronym (AA -> ZLP), plus the neutral Undecided / None option.
 */
export const CANDIDATES: readonly CandidateInfo[] = [
  {
    id: 'aa',
    partyAcronym: 'AA',
    partyName: 'Action Alliance',
    name: 'Rufai Adekunle Omo-Aje',
    runningMate: 'Shehu Hussaini',
    badgeColor: '#0E7490',
  },
  {
    id: 'aac',
    partyAcronym: 'AAC',
    partyName: 'African Action Congress',
    name: 'Omoyele Sowore',
    runningMate: 'Haruna Garba Magashi',
    badgeColor: '#EA580C',
  },
  {
    id: 'adc',
    partyAcronym: 'ADC',
    partyName: 'African Democratic Congress',
    name: 'Atiku Abubakar',
    runningMate: 'Chibuike Rotimi Amaechi',
    badgeColor: '#047857',
  },
  {
    id: 'adp',
    partyAcronym: 'ADP',
    partyName: 'Action Democratic Party',
    name: 'Aliyu Abbas-Bin',
    runningMate: 'Chinazam Ike',
    badgeColor: '#1D4ED8',
  },
  {
    id: 'apc',
    partyAcronym: 'APC',
    partyName: 'All Progressives Congress',
    name: 'Bola Ahmed Tinubu',
    runningMate: 'Kashim Shettima',
    badgeColor: '#0284C7',
  },
  {
    id: 'apm',
    partyAcronym: 'APM',
    partyName: 'Allied Peoples Movement',
    name: 'Oluseyi Abiodun Makinde',
    runningMate: 'Musa Lawal Daura',
    badgeColor: '#15803D',
  },
  {
    id: 'app',
    partyAcronym: 'APP',
    partyName: 'Action Peoples Party',
    name: 'Kabiru Yusuf',
    runningMate: 'Peace Egobia Ofordile',
    badgeColor: '#B45309',
  },
  {
    id: 'bp',
    partyAcronym: 'BP',
    partyName: 'Boot Party',
    name: 'Sunday Adenuga',
    runningMate: 'Usman Turaki Mustapha',
    badgeColor: '#0F766E',
  },
  {
    id: 'dla',
    partyAcronym: 'DLA',
    partyName: 'Democratic Leadership Alliance',
    name: 'Moses Olusoji Adebisi',
    runningMate: 'Nafisat Usaku Abubakar',
    badgeColor: '#4338CA',
  },
  {
    id: 'lp',
    partyAcronym: 'LP',
    partyName: 'Labour Party',
    name: 'Sunday Chibuzo Okereke',
    runningMate: 'Hajja Bintu Konto',
    badgeColor: '#DC2626',
  },
  {
    id: 'ndc',
    partyAcronym: 'NDC',
    partyName: 'Nigerian Democratic Congress',
    name: 'Peter Gregory Obi',
    runningMate: 'Musa Mohammed Rabiu Kwankwaso',
    badgeColor: '#059669',
  },
  {
    id: 'ndp',
    partyAcronym: 'NDP',
    partyName: 'National Democratic Party',
    name: 'Ada Elizabeth Fredrick Okwori',
    runningMate: 'Uchenna Anthony Chukwuemeka',
    badgeColor: '#0D9488',
  },
  {
    id: 'nrm',
    partyAcronym: 'NRM',
    partyName: 'National Rescue Movement',
    name: 'Nkem Esther Okereke',
    runningMate: 'Nasir Muhammed Sulaiman',
    badgeColor: '#D97706',
  },
  {
    id: 'pdp',
    partyAcronym: 'PDP',
    partyName: 'Peoples Democratic Party',
    name: 'Sandy Ojang Onor',
    runningMate: 'Umaru Babangida',
    badgeColor: '#16A34A',
  },
  {
    id: 'prp',
    partyAcronym: 'PRP',
    partyName: 'Peoples Redemption Party',
    name: 'Donald Duke',
    runningMate: 'Kabiru Rabiu',
    badgeColor: '#E11D48',
  },
  {
    id: 'sdp',
    partyAcronym: 'SDP',
    partyName: 'Social Democratic Party',
    name: 'Adewole Ebenezer Adebayo',
    runningMate: 'Usman Muhammed Bugaje',
    badgeColor: '#CA8A04',
  },
  {
    id: 'ypp',
    partyAcronym: 'YPP',
    partyName: 'Young Progressive Party',
    name: 'Peter Ada Agada',
    runningMate: 'Patience Ndidi Key',
    badgeColor: '#0369A1',
  },
  {
    id: 'zlp',
    partyAcronym: 'ZLP',
    partyName: 'Zenith Labour Party',
    name: 'Daniel Daberechukwu Nwanyanwu',
    runningMate: 'Hassan Khalid',
    badgeColor: '#65A30D',
  },
  {
    id: 'undecided',
    partyAcronym: 'NONE',
    partyName: 'Undecided / None',
    name: 'Undecided / None of the Above',
    runningMate: 'Still deciding or sitting out',
    badgeColor: '#64748B',
    isUndecided: true,
  },
];

export const CANDIDATE_MAP: ReadonlyMap<string, CandidateInfo> = new Map(
  CANDIDATES.map((candidate) => [candidate.id, candidate]),
);

export function isValidCandidateId(id: unknown): id is string {
  return typeof id === 'string' && CANDIDATE_MAP.has(id);
}
