import type { CompanyTypeEntry } from '../core/types.ts';

const CHECKED_ON = '2026-12-29';
const SOURCE_FALCON_MCA = 'Falcon Ebiz CIN guide & standard MCA classification';
const SOURCE_SECONDARY_GUIDES = 'Falcon Ebiz CIN guide vs. secondary CA/tax guides (no official MCA master table published)';

const COMPANY_TYPE_LIST: readonly CompanyTypeEntry[] = [
  {
    code: 'PTC',
    label: 'Private Limited Company',
    shortLabel: 'private company',
    privateOnly: true,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
  },
  {
    code: 'PLC',
    label: 'Public Limited Company',
    shortLabel: 'public company',
    privateOnly: false,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
  },
  {
    code: 'OPC',
    label: 'One Person Company',
    shortLabel: 'one person company',
    privateOnly: true,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
    notes: 'Introduced under the Companies Act, 2013.',
  },
  {
    code: 'NPL',
    label: 'Section 8 / Not-for-Profit Company',
    shortLabel: 'Section 8 not-for-profit company',
    privateOnly: false,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
    notes: 'Licensed under Section 8 of the Companies Act, 2013 (formerly Section 25 of the 1956 Act).',
  },
  {
    code: 'GOI',
    label: 'Government of India Company',
    shortLabel: 'Government of India company',
    privateOnly: false,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
  },
  {
    code: 'SGC',
    label: 'State Government Company',
    shortLabel: 'state government company',
    privateOnly: false,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
  },
  {
    code: 'FTC',
    label: 'Subsidiary of a Foreign Company (Private)',
    shortLabel: 'private foreign subsidiary',
    privateOnly: true,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
  },
  {
    code: 'FLC',
    label: 'Foreign Subsidiary (Public) / Financial Lease Company (Public)',
    shortLabel: 'public foreign subsidiary or financial lease company',
    privateOnly: false,
    source: SOURCE_SECONDARY_GUIDES,
    confidence: 'medium',
    checkedOn: CHECKED_ON,
    sourcesDiffer: true,
    notes: 'Secondary sources disagree: Falcon Ebiz lists FLC as a public subsidiary of a foreign company, whereas several CA/tax guides list it as Financial Lease Company (Public Limited). Verify on MCA Master Data.',
  },
  {
    code: 'GAP',
    label: 'Public Company Limited by Guarantee / General Association Public',
    shortLabel: 'public guarantee company',
    privateOnly: false,
    source: SOURCE_SECONDARY_GUIDES,
    confidence: 'medium',
    checkedOn: CHECKED_ON,
    sourcesDiffer: true,
    notes: 'Secondary sources disagree: Falcon Ebiz lists GAP as a public company limited by guarantee, whereas other secondary guides list it as General Association Public. Verify on MCA Master Data.',
  },
  {
    code: 'GAT',
    label: 'Private Company Limited by Guarantee / General Association Private',
    shortLabel: 'private guarantee company',
    privateOnly: true,
    source: SOURCE_SECONDARY_GUIDES,
    confidence: 'medium',
    checkedOn: CHECKED_ON,
    sourcesDiffer: true,
    notes: 'Secondary sources disagree: Falcon Ebiz lists GAT as a private company limited by guarantee, whereas other secondary guides list it as General Association Private. Verify on MCA Master Data.',
  },
  {
    code: 'ULL',
    label: 'Public Unlimited Company',
    shortLabel: 'public unlimited company',
    privateOnly: false,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
  },
  {
    code: 'ULT',
    label: 'Private Unlimited Company',
    shortLabel: 'private unlimited company',
    privateOnly: true,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
  },
  {
    code: 'PLN',
    label: 'Public Nidhi Company',
    shortLabel: 'public Nidhi company',
    privateOnly: false,
    source: SOURCE_FALCON_MCA,
    confidence: 'high',
    checkedOn: CHECKED_ON,
  },
];

export const COMPANY_TYPES: Record<string, CompanyTypeEntry> = Object.fromEntries(
  COMPANY_TYPE_LIST.map((entry) => [entry.code, entry]),
);

export function getCompanyTypeEntry(code: string): CompanyTypeEntry | undefined {
  const normalized = code.trim().toUpperCase();
  return Object.hasOwn(COMPANY_TYPES, normalized) ? COMPANY_TYPES[normalized] : undefined;
}
