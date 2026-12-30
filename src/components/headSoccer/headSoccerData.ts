export interface HeadTeam {
  id: string;
  nameAr: string;
  nameEn: string;
  short: string;
  flag: string;
  jersey: string;
  jerseyAlt: string;
  shorts: string;
  skin: string;
  hair: string;
  hairStyle: 'spiky' | 'fade' | 'curly' | 'bandana' | 'mohawk';
  skill: number; // 1..5
}

type RawCountry = [
  id: string,
  nameAr: string,
  nameEn: string,
  short: string,
  flag: string,
  jersey: string,
  jerseyAlt: string,
  shorts: string,
  skill: number,
  skin?: string,
];

const HAIR_STYLES: HeadTeam['hairStyle'][] = ['spiky', 'fade', 'curly', 'bandana', 'mohawk'];
const HAIR_COLORS = ['#18181b', '#271c19', '#3b2416', '#111827', '#6b4728', '#92400e'];

const RAW_COUNTRIES: RawCountry[] = [
  // Arab World & MENA
  ['ksa', 'السعودية', 'Saudi Arabia', 'KSA', '🇸🇦', '#16a34a', '#f8fafc', '#f8fafc', 4, '#c68d63'],
  ['jor', 'الأردن', 'Jordan', 'JOR', '🇯🇴', '#e11d48', '#f8fafc', '#18181b', 4, '#d29b74'],
  ['pse', 'فلسطين', 'Palestine', 'PLE', '🇵🇸', '#dc2626', '#15803d', '#0f172a', 3, '#cf9871'],
  ['egy', 'مصر', 'Egypt', 'EGY', '🇪🇬', '#ef4444', '#f8fafc', '#0f172a', 4, '#bc835a'],
  ['mar', 'المغرب', 'Morocco', 'MAR', '🇲🇦', '#be123c', '#16a34a', '#15803d', 5, '#c48c64'],
  ['alg', 'الجزائر', 'Algeria', 'ALG', '🇩🇿', '#16a34a', '#f8fafc', '#f8fafc', 4, '#c9926a'],
  ['tun', 'تونس', 'Tunisia', 'TUN', '🇹🇳', '#dc2626', '#f8fafc', '#dc2626', 4, '#d09972'],
  ['irq', 'العراق', 'Iraq', 'IRQ', '🇮🇶', '#15803d', '#f8fafc', '#f8fafc', 3, '#c48b63'],
  ['uae', 'الإمارات', 'UAE', 'UAE', '🇦🇪', '#f8fafc', '#dc2626', '#f8fafc', 3, '#c99068'],
  ['qat', 'قطر', 'Qatar', 'QAT', '🇶🇦', '#881337', '#f8fafc', '#881337', 4, '#c88e64'],
  ['kwt', 'الكويت', 'Kuwait', 'KUW', '🇰🇼', '#1d4ed8', '#f8fafc', '#1d4ed8', 3, '#c88f66'],
  ['bhr', 'البحرين', 'Bahrain', 'BHR', '🇧🇭', '#dc2626', '#f8fafc', '#dc2626', 3, '#c68d65'],
  ['omn', 'عمان', 'Oman', 'OMA', '🇴🇲', '#dc2626', '#16a34a', '#f8fafc', 3, '#c58c63'],
  ['syr', 'سوريا', 'Syria', 'SYR', '🇸🇾', '#dc2626', '#f8fafc', '#0f172a', 3, '#d49f78'],
  ['lbn', 'لبنان', 'Lebanon', 'LBN', '🇱🇧', '#dc2626', '#f8fafc', '#f8fafc', 2, '#d8a580'],
  ['yem', 'اليمن', 'Yemen', 'YEM', '🇾🇪', '#dc2626', '#18181b', '#f8fafc', 2, '#b97f57'],
  ['lby', 'ليبيا', 'Libya', 'LBY', '🇱🇾', '#dc2626', '#16a34a', '#18181b', 2, '#be855c'],
  ['sdn', 'السودان', 'Sudan', 'SDN', '🇸🇩', '#dc2626', '#f8fafc', '#0f172a', 2, '#8b5739'],
  ['mrt', 'موريتانيا', 'Mauritania', 'MTN', '🇲🇷', '#15803d', '#facc15', '#15803d', 2, '#8d593b'],
  ['som', 'الصومال', 'Somalia', 'SOM', '🇸🇴', '#38bdf8', '#f8fafc', '#f8fafc', 1, '#7c4c30'],
  ['dji', 'جيبوتي', 'Djibouti', 'DJI', '🇩🇯', '#38bdf8', '#16a34a', '#f8fafc', 1, '#7e4e32'],
  ['com', 'جزر القمر', 'Comoros', 'COM', '🇰🇲', '#16a34a', '#facc15', '#f8fafc', 2, '#855336'],

  // Europe
  ['fra', 'فرنسا', 'France', 'FRA', '🇫🇷', '#1d4ed8', '#ef4444', '#f8fafc', 5, '#8d5b3c'],
  ['esp', 'إسبانيا', 'Spain', 'ESP', '🇪🇸', '#dc2626', '#facc15', '#1e3a8a', 5, '#e2b294'],
  ['eng', 'إنجلترا', 'England', 'ENG', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', '#f1f5f9', '#dc2626', '#1e3a8a', 5, '#ebc1a7'],
  ['ger', 'ألمانيا', 'Germany', 'GER', '🇩🇪', '#f8fafc', '#18181b', '#18181b', 5, '#ecc2a6'],
  ['por', 'البرتغال', 'Portugal', 'POR', '🇵🇹', '#b91c1c', '#15803d', '#15803d', 5, '#d49d77'],
  ['ita', 'إيطاليا', 'Italy', 'ITA', '🇮🇹', '#2563eb', '#f8fafc', '#f8fafc', 4, '#dfb191'],
  ['ned', 'هولندا', 'Netherlands', 'NED', '🇳🇱', '#f97316', '#0f172a', '#f8fafc', 4, '#ecc3a7'],
  ['bel', 'بلجيكا', 'Belgium', 'BEL', '🇧🇪', '#dc2626', '#facc15', '#0f172a', 4, '#e6bda2'],
  ['cro', 'كرواتيا', 'Croatia', 'CRO', '🇭🇷', '#dc2626', '#f8fafc', '#f8fafc', 4, '#e8bf9f'],
  ['sui', 'سويسرا', 'Switzerland', 'SUI', '🇨🇭', '#dc2626', '#f8fafc', '#f8fafc', 4, '#e6bda0'],
  ['den', 'الدنمارك', 'Denmark', 'DEN', '🇩🇰', '#dc2626', '#f8fafc', '#f8fafc', 4, '#edc5a9'],
  ['swe', 'السويد', 'Sweden', 'SWE', '🇸🇪', '#facc15', '#1d4ed8', '#1d4ed8', 3, '#f0c9ae'],
  ['nor', 'النرويج', 'Norway', 'NOR', '🇳🇴', '#dc2626', '#1e3a8a', '#f8fafc', 4, '#efc7ac'],
  ['pol', 'بولندا', 'Poland', 'POL', '🇵🇱', '#f8fafc', '#dc2626', '#dc2626', 3, '#ebc2a7'],
  ['aut', 'النمسا', 'Austria', 'AUT', '🇦🇹', '#dc2626', '#f8fafc', '#f8fafc', 3, '#ecc3a7'],
  ['tur', 'تركيا', 'Turkey', 'TUR', '🇹🇷', '#dc2626', '#f8fafc', '#dc2626', 4, '#dfae8c'],
  ['srb', 'صربيا', 'Serbia', 'SRB', '🇷🇸', '#b91c1c', '#f8fafc', '#b91c1c', 3, '#e5b899'],
  ['ukr', 'أوكرانيا', 'Ukraine', 'UKR', '🇺🇦', '#facc15', '#2563eb', '#2563eb', 3, '#ecc3a6'],
  ['rus', 'روسيا', 'Russia', 'RUS', '🇷🇺', '#dc2626', '#f8fafc', '#1e3a8a', 3, '#ebc3a8'],
  ['cze', 'التشيك', 'Czechia', 'CZE', '🇨🇿', '#dc2626', '#1e3a8a', '#f8fafc', 3, '#e9c0a5'],
  ['hun', 'المجر', 'Hungary', 'HUN', '🇭🇺', '#dc2626', '#16a34a', '#f8fafc', 3, '#e7bc9f'],
  ['gre', 'اليونان', 'Greece', 'GRE', '🇬🇷', '#2563eb', '#f8fafc', '#f8fafc', 3, '#dfae8d'],
  ['sco', 'اسكتلندا', 'Scotland', 'SCO', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', '#1e3a8a', '#f8fafc', '#1e3a8a', 3, '#edc4a8'],
  ['wal', 'ويلز', 'Wales', 'WAL', '🏴󠁧󠁢󠁷󠁬󠁳󠁿', '#dc2626', '#16a34a', '#dc2626', 3, '#ebc1a6'],
  ['nir', 'أيرلندا الشمالية', 'Northern Ireland', 'NIR', '🇬🇧', '#15803d', '#f8fafc', '#f8fafc', 2, '#ecc3a7'],
  ['irl', 'أيرلندا', 'Ireland', 'IRL', '🇮🇪', '#16a34a', '#f8fafc', '#f8fafc', 3, '#efc8ad'],
  ['rou', 'رومانيا', 'Romania', 'ROU', '🇷🇴', '#facc15', '#1d4ed8', '#facc15', 3, '#e3b596'],
  ['svk', 'سلوفاكيا', 'Slovakia', 'SVK', '🇸🇰', '#1d4ed8', '#f8fafc', '#1d4ed8', 3, '#e8bf9f'],
  ['svn', 'سلوفينيا', 'Slovenia', 'SVN', '🇸🇮', '#f8fafc', '#2563eb', '#f8fafc', 3, '#e9c1a5'],
  ['bul', 'بلغاريا', 'Bulgaria', 'BUL', '🇧🇬', '#f8fafc', '#16a34a', '#16a34a', 2, '#e2b494'],
  ['fin', 'فنلندا', 'Finland', 'FIN', '🇫🇮', '#f8fafc', '#1e40af', '#f8fafc', 3, '#f0cab0'],
  ['isl', 'آيسلندا', 'Iceland', 'ISL', '🇮🇸', '#1d4ed8', '#dc2626', '#1d4ed8', 3, '#f2ccaf'],
  ['alb', 'ألبانيا', 'Albania', 'ALB', '🇦🇱', '#dc2626', '#18181b', '#18181b', 3, '#dfaf8d'],
  ['bih', 'البوسنة والهرسك', 'Bosnia & Herzegovina', 'BIH', '🇧🇦', '#1d4ed8', '#facc15', '#1d4ed8', 3, '#e6baa0'],
  ['mne', 'الجبل الأسود', 'Montenegro', 'MNE', '🇲🇪', '#dc2626', '#facc15', '#dc2626', 2, '#e4b798'],
  ['mkd', 'مقدونيا الشمالية', 'North Macedonia', 'MKD', '🇲🇰', '#dc2626', '#facc15', '#dc2626', 2, '#e2b394'],
  ['xkx', 'كوسوفو', 'Kosovo', 'KOS', '🇽🇰', '#1d4ed8', '#facc15', '#1d4ed8', 2, '#e4b797'],
  ['geo', 'جورجيا', 'Georgia', 'GEO', '🇬🇪', '#f8fafc', '#dc2626', '#f8fafc', 3, '#dfaf8d'],
  ['arm', 'أرمينيا', 'Armenia', 'ARM', '🇦🇲', '#dc2626', '#2563eb', '#f59e0b', 2, '#dba886'],
  ['aze', 'أذربيجان', 'Azerbaijan', 'AZE', '🇦🇿', '#2563eb', '#dc2626', '#16a34a', 2, '#dba986'],
  ['blr', 'بيلاروسيا', 'Belarus', 'BLR', '🇧🇾', '#dc2626', '#16a34a', '#f8fafc', 2, '#ebc3a8'],
  ['est', 'إستونيا', 'Estonia', 'EST', '🇪🇪', '#2563eb', '#18181b', '#18181b', 2, '#efc8ae'],
  ['lva', 'لاتفيا', 'Latvia', 'LVA', '🇱🇻', '#881337', '#f8fafc', '#881337', 2, '#eec7ad'],
  ['ltu', 'ليتوانيا', 'Lithuania', 'LTU', '🇱🇹', '#facc15', '#16a34a', '#dc2626', 2, '#edc6ab'],
  ['mda', 'مولدوفا', 'Moldova', 'MDA', '🇲🇩', '#1d4ed8', '#facc15', '#dc2626', 1, '#e6baa0'],
  ['cyp', 'قبرص', 'Cyprus', 'CYP', '🇨🇾', '#1d4ed8', '#f8fafc', '#1d4ed8', 2, '#dfb08e'],
  ['lux', 'لوكسمبورغ', 'Luxembourg', 'LUX', '🇱🇺', '#dc2626', '#38bdf8', '#f8fafc', 2, '#ebc3a8'],
  ['mlt', 'مالطا', 'Malta', 'MLT', '🇲🇹', '#dc2626', '#f8fafc', '#dc2626', 1, '#e2b292'],
  ['and', 'أندورا', 'Andorra', 'AND', '🇦🇩', '#dc2626', '#facc15', '#1d4ed8', 1, '#e5b798'],
  ['smr', 'سان مارينو', 'San Marino', 'SMR', '🇸🇲', '#38bdf8', '#f8fafc', '#f8fafc', 1, '#e6b89a'],
  ['lie', 'ليختنشتاين', 'Liechtenstein', 'LIE', '🇱🇮', '#1d4ed8', '#dc2626', '#1d4ed8', 1, '#ecc3a7'],
  ['mco', 'موناكو', 'Monaco', 'MON', '🇲🇨', '#dc2626', '#f8fafc', '#f8fafc', 2, '#e6b99a'],
  ['vat', 'الفاتيكان', 'Vatican City', 'VAT', '🇻🇦', '#facc15', '#f8fafc', '#f8fafc', 1, '#e8be9f'],

  // South America
  ['bra', 'البرازيل', 'Brazil', 'BRA', '🇧🇷', '#facc15', '#16a34a', '#1d4ed8', 5, '#b57b52'],
  ['arg', 'الأرجنتين', 'Argentina', 'ARG', '🇦🇷', '#38bdf8', '#f8fafc', '#0f172a', 5, '#e6b89c'],
  ['uru', 'أوروغواي', 'Uruguay', 'URU', '🇺🇾', '#38bdf8', '#0f172a', '#0f172a', 4, '#e2b292'],
  ['col', 'كولومبيا', 'Colombia', 'COL', '🇨🇴', '#facc15', '#1d4ed8', '#dc2626', 4, '#c68d64'],
  ['chi', 'تشيلي', 'Chile', 'CHI', '🇨🇱', '#dc2626', '#f8fafc', '#1e3a8a', 4, '#d9a480'],
  ['ecu', 'الإكوادور', 'Ecuador', 'ECU', '🇪🇨', '#facc15', '#1e3a8a', '#1e3a8a', 3, '#b87d54'],
  ['per', 'بيرو', 'Peru', 'PER', '🇵🇪', '#f8fafc', '#dc2626', '#f8fafc', 3, '#c89066'],
  ['par', 'باراغواي', 'Paraguay', 'PAR', '🇵🇾', '#dc2626', '#f8fafc', '#1e3a8a', 3, '#d7a17c'],
  ['ven', 'فنزويلا', 'Venezuela', 'VEN', '🇻🇪', '#881337', '#facc15', '#881337', 3, '#c99068'],
  ['bol', 'بوليفيا', 'Bolivia', 'BOL', '🇧🇴', '#15803d', '#facc15', '#15803d', 2, '#be845b'],
  ['guy', 'غيانا', 'Guyana', 'GUY', '🇬🇾', '#facc15', '#15803d', '#dc2626', 1, '#8c5739'],
  ['sur', 'سورينام', 'Suriname', 'SUR', '🇸🇷', '#15803d', '#dc2626', '#f8fafc', 2, '#865235'],

  // North & Central America + Caribbean
  ['usa', 'أمريكا', 'United States', 'USA', '🇺🇸', '#f8fafc', '#1d4ed8', '#1d4ed8', 4, '#d8a682'],
  ['mex', 'المكسيك', 'Mexico', 'MEX', '🇲🇽', '#047857', '#dc2626', '#f8fafc', 4, '#c89066'],
  ['can', 'كندا', 'Canada', 'CAN', '🇨🇦', '#dc2626', '#f8fafc', '#dc2626', 3, '#e4b898'],
  ['crc', 'كوستاريكا', 'Costa Rica', 'CRC', '🇨🇷', '#dc2626', '#1d4ed8', '#1d4ed8', 3, '#d09770'],
  ['pan', 'بنما', 'Panama', 'PAN', '🇵🇦', '#dc2626', '#1d4ed8', '#dc2626', 3, '#9a6443'],
  ['jam', 'جامايكا', 'Jamaica', 'JAM', '🇯🇲', '#facc15', '#16a34a', '#18181b', 3, '#6e4228'],
  ['hon', 'هندوراس', 'Honduras', 'HON', '🇭🇳', '#f8fafc', '#1d4ed8', '#f8fafc', 2, '#c58b62'],
  ['slv', 'السلفادور', 'El Salvador', 'SLV', '🇸🇻', '#1d4ed8', '#f8fafc', '#1d4ed8', 2, '#c99067'],
  ['gtm', 'غواتيمالا', 'Guatemala', 'GUA', '🇬🇹', '#f8fafc', '#38bdf8', '#f8fafc', 2, '#c88e64'],
  ['nic', 'نيكاراغوا', 'Nicaragua', 'NCA', '🇳🇮', '#1d4ed8', '#f8fafc', '#1d4ed8', 1, '#c68c63'],
  ['blz', 'بليز', 'Belize', 'BLZ', '🇧🇿', '#1d4ed8', '#dc2626', '#1d4ed8', 1, '#986342'],
  ['cub', 'كوبا', 'Cuba', 'CUB', '🇨🇺', '#1d4ed8', '#dc2626', '#f8fafc', 2, '#b67c55'],
  ['dom', 'الدومينيكان', 'Dominican Republic', 'DOM', '🇩🇴', '#dc2626', '#1d4ed8', '#1d4ed8', 2, '#9e6847'],
  ['hti', 'هايتي', 'Haiti', 'HAI', '🇭🇹', '#1d4ed8', '#dc2626', '#1d4ed8', 2, '#6c4026'],
  ['tto', 'ترينيداد وتوباغو', 'Trinidad & Tobago', 'TRI', '🇹🇹', '#dc2626', '#18181b', '#18181b', 2, '#7d4d30'],
  ['brb', 'باربادوس', 'Barbados', 'BRB', '🇧🇧', '#facc15', '#1d4ed8', '#1d4ed8', 1, '#75462b'],
  ['bhs', 'الباهاماس', 'Bahamas', 'BAH', '🇧🇸', '#06b6d4', '#facc15', '#18181b', 1, '#78492e'],
  ['atg', 'أنتيغوا وبربودا', 'Antigua & Barbuda', 'ATG', '🇦🇬', '#dc2626', '#18181b', '#1d4ed8', 1, '#77482d'],
  ['dma', 'دومينيكا', 'Dominica', 'DMA', '🇩🇲', '#15803d', '#facc15', '#dc2626', 1, '#7a4b2f'],
  ['grd', 'غرينادا', 'Grenada', 'GRN', '🇬🇩', '#dc2626', '#facc15', '#15803d', 1, '#75472c'],
  ['kna', 'سانت كيتس ونيفيس', 'Saint Kitts & Nevis', 'SKN', '🇰🇳', '#16a34a', '#dc2626', '#facc15', 1, '#76482c'],
  ['lca', 'سانت لوسيا', 'Saint Lucia', 'LCA', '🇱🇨', '#38bdf8', '#facc15', '#18181b', 1, '#77492d'],
  ['vct', 'سانت فنسنت', 'St. Vincent & Grenadines', 'VIN', '🇻🇨', '#1d4ed8', '#facc15', '#16a34a', 1, '#794a2e'],

  // Africa
  ['sen', 'السنغال', 'Senegal', 'SEN', '🇸🇳', '#f8fafc', '#16a34a', '#f8fafc', 5, '#6b3f25'],
  ['nga', 'نيجيريا', 'Nigeria', 'NGA', '🇳🇬', '#16a34a', '#f8fafc', '#16a34a', 4, '#6e4228'],
  ['cmr', 'الكاميرون', 'Cameroon', 'CMR', '🇨🇲', '#16a34a', '#dc2626', '#facc15', 4, '#6c4026'],
  ['civ', 'ساحل العاج', 'Ivory Coast', 'CIV', '🇨🇮', '#f97316', '#f8fafc', '#16a34a', 4, '#6d4127'],
  ['gha', 'غانا', 'Ghana', 'GHA', '🇬🇭', '#f8fafc', '#18181b', '#f8fafc', 4, '#6e4227'],
  ['mli', 'مالي', 'Mali', 'MLI', '🇲🇱', '#16a34a', '#facc15', '#dc2626', 3, '#6c4026'],
  ['bfa', 'بوركينا فاسو', 'Burkina Faso', 'BFA', '🇧🇫', '#dc2626', '#16a34a', '#16a34a', 3, '#6f4329'],
  ['gui', 'غينيا', 'Guinea', 'GUI', '🇬🇳', '#dc2626', '#facc15', '#16a34a', 3, '#72462b'],
  ['zaf', 'جنوب أفريقيا', 'South Africa', 'RSA', '🇿🇦', '#facc15', '#15803d', '#15803d', 3, '#7c4d31'],
  ['cod', 'الكونغو الديمقراطية', 'DR Congo', 'COD', '🇨🇩', '#2563eb', '#dc2626', '#2563eb', 3, '#6e4228'],
  ['cog', 'الكونغو', 'Congo', 'CGO', '🇨🇬', '#dc2626', '#facc15', '#16a34a', 2, '#6f4328'],
  ['gab', 'الغابون', 'Gabon', 'GAB', '🇬🇦', '#facc15', '#1d4ed8', '#1d4ed8', 3, '#704429'],
  ['cpv', 'الرأس الأخضر', 'Cape Verde', 'CPV', '🇨🇻', '#1d4ed8', '#dc2626', '#f8fafc', 3, '#9a6544'],
  ['ago', 'أنغولا', 'Angola', 'ANG', '🇦🇴', '#dc2626', '#18181b', '#18181b', 3, '#71452a'],
  ['zmb', 'زامبيا', 'Zambia', 'ZAM', '🇿🇲', '#f97316', '#15803d', '#f97316', 3, '#70442a'],
  ['zwe', 'زيمبابوي', 'Zimbabwe', 'ZIM', '🇿🇼', '#facc15', '#15803d', '#15803d', 2, '#6e4228'],
  ['ken', 'كينيا', 'Kenya', 'KEN', '🇰🇪', '#dc2626', '#18181b', '#16a34a', 2, '#6d4127'],
  ['uga', 'أوغندا', 'Uganda', 'UGA', '🇺🇬', '#dc2626', '#facc15', '#18181b', 2, '#6b3f25'],
  ['tza', 'تنزانيا', 'Tanzania', 'TAN', '🇹🇿', '#1d4ed8', '#16a34a', '#1d4ed8', 2, '#704429'],
  ['eth', 'إثيوبيا', 'Ethiopia', 'ETH', '🇪🇹', '#16a34a', '#facc15', '#dc2626', 2, '#8b5739'],
  ['eri', 'إريتريا', 'Eritrea', 'ERI', '🇪🇷', '#1d4ed8', '#dc2626', '#1d4ed8', 1, '#845235'],
  ['ben', 'بنين', 'Benin', 'BEN', '🇧🇯', '#facc15', '#16a34a', '#facc15', 2, '#6c4026'],
  ['tgo', 'توغو', 'Togo', 'TOG', '🇹🇬', '#facc15', '#16a34a', '#16a34a', 2, '#6d4127'],
  ['ner', 'النيجر', 'Niger', 'NIG', '🇳🇪', '#f97316', '#16a34a', '#f8fafc', 2, '#78492e'],
  ['tcd', 'تشاد', 'Chad', 'CHA', '🇹🇩', '#1d4ed8', '#facc15', '#dc2626', 1, '#71452a'],
  ['caf', 'أفريقيا الوسطى', 'Central African Rep.', 'CTA', '🇨🇫', '#2563eb', '#dc2626', '#facc15', 1, '#6f4329'],
  ['gnq', 'غينيا الاستوائية', 'Equatorial Guinea', 'EQG', '🇬🇶', '#dc2626', '#f8fafc', '#dc2626', 2, '#73462c'],
  ['gnb', 'غينيا بيساو', 'Guinea-Bissau', 'GNB', '🇬🇼', '#dc2626', '#facc15', '#16a34a', 2, '#72462b'],
  ['gmb', 'غامبيا', 'Gambia', 'GAM', '🇬🇲', '#dc2626', '#1d4ed8', '#15803d', 2, '#6d4127'],
  ['sle', 'سيراليون', 'Sierra Leone', 'SLE', '🇸🇱', '#16a34a', '#1d4ed8', '#f8fafc', 2, '#6f4329'],
  ['lbr', 'ليبيريا', 'Liberia', 'LBR', '🇱🇷', '#1d4ed8', '#dc2626', '#1d4ed8', 2, '#6d4127'],
  ['bwa', 'بوتسوانا', 'Botswana', 'BOT', '🇧🇼', '#38bdf8', '#18181b', '#f8fafc', 2, '#74472c'],
  ['nam', 'ناميبيا', 'Namibia', 'NAM', '🇳🇦', '#1d4ed8', '#dc2626', '#15803d', 2, '#75482d'],
  ['moz', 'موزمبيق', 'Mozambique', 'MOZ', '🇲🇿', '#dc2626', '#18181b', '#facc15', 2, '#71452a'],
  ['mwi', 'مالاوي', 'Malawi', 'MWI', '🇲🇼', '#dc2626', '#18181b', '#16a34a', 2, '#704429'],
  ['mdg', 'مدغشقر', 'Madagascar', 'MAD', '🇲🇬', '#dc2626', '#16a34a', '#f8fafc', 2, '#8b5739'],
  ['mus', 'موريشيوس', 'Mauritius', 'MRI', '🇲🇺', '#dc2626', '#facc15', '#1d4ed8', 1, '#9c6645'],
  ['syc', 'سيشل', 'Seychelles', 'SEY', '🇸🇨', '#1d4ed8', '#dc2626', '#facc15', 1, '#905c3c'],
  ['rwa', 'رواندا', 'Rwanda', 'RWA', '🇷🇼', '#facc15', '#38bdf8', '#15803d', 2, '#6e4228'],
  ['bdi', 'بوروندي', 'Burundi', 'BDI', '🇧🇮', '#dc2626', '#16a34a', '#f8fafc', 1, '#6f4329'],
  ['lso', 'ليسوتو', 'Lesotho', 'LES', '🇱🇸', '#1d4ed8', '#16a34a', '#f8fafc', 1, '#75482d'],
  ['swz', 'إسواتيني', 'Eswatini', 'SWZ', '🇸🇿', '#1d4ed8', '#dc2626', '#facc15', 1, '#74472c'],
  ['ssd', 'جنوب السودان', 'South Sudan', 'SSD', '🇸🇸', '#1d4ed8', '#dc2626', '#18181b', 1, '#5e351e'],
  ['stp', 'ساو تومي وبرينسيبي', 'São Tomé & Príncipe', 'STP', '🇸🇹', '#facc15', '#16a34a', '#18181b', 1, '#72462b'],

  // Asia
  ['jpn', 'اليابان', 'Japan', 'JPN', '🇯🇵', '#1e40af', '#f43f5e', '#0f172a', 5, '#e5be9e'],
  ['kor', 'كوريا الجنوبية', 'South Korea', 'KOR', '🇰🇷', '#dc2626', '#1e3a8a', '#18181b', 4, '#e6bfa0'],
  ['irn', 'إيران', 'Iran', 'IRN', '🇮🇷', '#f8fafc', '#dc2626', '#f8fafc', 4, '#d39c76'],
  ['aus', 'أستراليا', 'Australia', 'AUS', '🇦🇺', '#facc15', '#15803d', '#15803d', 4, '#eac1a6'],
  ['uzb', 'أوزبكستان', 'Uzbekistan', 'UZB', '🇺🇿', '#38bdf8', '#f8fafc', '#f8fafc', 3, '#dfb08e'],
  ['chn', 'الصين', 'China', 'CHN', '🇨🇳', '#dc2626', '#facc15', '#dc2626', 3, '#e5be9d'],
  ['ind', 'الهند', 'India', 'IND', '🇮🇳', '#2563eb', '#f97316', '#2563eb', 2, '#b88058'],
  ['tha', 'تايلاند', 'Thailand', 'THA', '🇹🇭', '#1d4ed8', '#dc2626', '#1d4ed8', 2, '#d9a784'],
  ['vie', 'فيتنام', 'Vietnam', 'VIE', '🇻🇳', '#dc2626', '#facc15', '#dc2626', 2, '#dfc0a0'],
  ['idn', 'إندونيسيا', 'Indonesia', 'IDN', '🇮🇩', '#dc2626', '#f8fafc', '#f8fafc', 2, '#cb936b'],
  ['mys', 'ماليزيا', 'Malaysia', 'MAS', '🇲🇾', '#facc15', '#18181b', '#18181b', 2, '#cfa078'],
  ['phl', 'الفلبين', 'Philippines', 'PHI', '🇵🇭', '#1d4ed8', '#dc2626', '#1d4ed8', 2, '#d4a07a'],
  ['sgp', 'سنغافورة', 'Singapore', 'SGP', '🇸🇬', '#dc2626', '#f8fafc', '#dc2626', 2, '#e2b997'],
  ['prk', 'كوريا الشمالية', 'North Korea', 'PRK', '🇰🇵', '#dc2626', '#1d4ed8', '#1d4ed8', 2, '#e4bc9b'],
  ['pak', 'باكستان', 'Pakistan', 'PAK', '🇵🇰', '#15803d', '#f8fafc', '#f8fafc', 1, '#c38c64'],
  ['afg', 'أفغانستان', 'Afghanistan', 'AFG', '🇦🇫', '#dc2626', '#18181b', '#15803d', 2, '#cf9972'],
  ['bgd', 'بنغلاديش', 'Bangladesh', 'BAN', '🇧🇩', '#15803d', '#dc2626', '#15803d', 1, '#b67d55'],
  ['lka', 'سريلانكا', 'Sri Lanka', 'SRI', '🇱🇰', '#facc15', '#881337', '#881337', 1, '#ad744c'],
  ['npl', 'نيبال', 'Nepal', 'NEP', '🇳🇵', '#dc2626', '#1d4ed8', '#dc2626', 1, '#c8926a'],
  ['btn', 'بوتان', 'Bhutan', 'BHU', '🇧🇹', '#f97316', '#facc15', '#dc2626', 1, '#d6a47e'],
  ['mdv', 'المالديف', 'Maldives', 'MDV', '🇲🇻', '#dc2626', '#15803d', '#dc2626', 1, '#b67d55'],
  ['kaz', 'كازاخستان', 'Kazakhstan', 'KAZ', '🇰🇿', '#06b6d4', '#facc15', '#06b6d4', 2, '#dfb08e'],
  ['kgz', 'قيرغيزستان', 'Kyrgyzstan', 'KGZ', '🇰🇬', '#dc2626', '#facc15', '#dc2626', 2, '#dfb291'],
  ['tjk', 'طاجيكستان', 'Tajikistan', 'TJK', '🇹🇯', '#dc2626', '#16a34a', '#f8fafc', 2, '#d6a27c'],
  ['tkm', 'تركمانستان', 'Turkmenistan', 'TKM', '🇹🇲', '#15803d', '#dc2626', '#f8fafc', 2, '#d7a27d'],
  ['mng', 'منغوليا', 'Mongolia', 'MNG', '🇲🇳', '#1d4ed8', '#dc2626', '#1d4ed8', 1, '#deaf8d'],
  ['mmr', 'ميانمار', 'Myanmar', 'MYA', '🇲🇲', '#f8fafc', '#dc2626', '#dc2626', 1, '#d19b74'],
  ['khm', 'كمبوديا', 'Cambodia', 'CAM', '🇰🇭', '#1d4ed8', '#dc2626', '#1d4ed8', 1, '#cc946c'],
  ['lao', 'لاوس', 'Laos', 'LAO', '🇱🇦', '#dc2626', '#1d4ed8', '#1d4ed8', 1, '#d29c74'],
  ['brn', 'بروناي', 'Brunei', 'BRU', '🇧🇳', '#facc15', '#18181b', '#f8fafc', 1, '#cea078'],
  ['tls', 'تيمور الشرقية', 'Timor-Leste', 'TLS', '🇹🇱', '#dc2626', '#18181b', '#facc15', 1, '#c99168'],
  ['twn', 'تايوان', 'Taiwan', 'TPE', '🇹🇼', '#1d4ed8', '#dc2626', '#1d4ed8', 2, '#e4bc9c'],
  ['fsm', 'ميكرونيزيا', 'Micronesia', 'FSM', '🇫🇲', '#38bdf8', '#f8fafc', '#38bdf8', 1, '#c78f66'],

  // Oceania
  ['nzl', 'نيوزيلندا', 'New Zealand', 'NZL', '🇳🇿', '#f8fafc', '#18181b', '#18181b', 3, '#ecc3a7'],
  ['fji', 'فيجي', 'Fiji', 'FIJ', '🇫🇯', '#38bdf8', '#f8fafc', '#18181b', 2, '#996443'],
  ['png', 'بابوا غينيا الجديدة', 'Papua New Guinea', 'PNG', '🇵🇬', '#dc2626', '#18181b', '#facc15', 1, '#7c4c30'],
  ['slb', 'جزر سليمان', 'Solomon Islands', 'SOL', '🇸🇧', '#facc15', '#1d4ed8', '#15803d', 1, '#7c4d31'],
  ['vut', 'فانواتو', 'Vanuatu', 'VAN', '🇻🇺', '#15803d', '#facc15', '#dc2626', 1, '#7f4f32'],
  ['wsm', 'ساموا', 'Samoa', 'SAM', '🇼🇸', '#dc2626', '#1d4ed8', '#1d4ed8', 1, '#ad754d'],
  ['ton', 'تونغا', 'Tonga', 'TGA', '🇹🇴', '#dc2626', '#f8fafc', '#dc2626', 1, '#af764e'],
  ['kir', 'كيريباتي', 'Kiribati', 'KIR', '🇰🇮', '#dc2626', '#38bdf8', '#facc15', 1, '#ad754e'],
  ['plw', 'بالاو', 'Palau', 'PLW', '🇵🇼', '#38bdf8', '#facc15', '#38bdf8', 1, '#bd845b'],
  ['mhl', 'جزر مارشال', 'Marshall Islands', 'MHL', '🇲🇭', '#1d4ed8', '#f97316', '#f8fafc', 1, '#b88057'],
  ['nru', 'ناورو', 'Nauru', 'NRU', '🇳🇷', '#1d4ed8', '#facc15', '#1d4ed8', 1, '#b47b53'],
  ['tuv', 'توفالو', 'Tuvalu', 'TUV', '🇹🇻', '#38bdf8', '#facc15', '#38bdf8', 1, '#b57c54'],
];

export const HEAD_TEAMS: HeadTeam[] = RAW_COUNTRIES.map((c, idx) => ({
  id: c[0],
  nameAr: c[1],
  nameEn: c[2],
  short: c[3],
  flag: c[4],
  jersey: c[5],
  jerseyAlt: c[6],
  shorts: c[7],
  skill: c[8],
  skin: c[9] ?? '#d8a682',
  hair: HAIR_COLORS[idx % HAIR_COLORS.length],
  hairStyle: HAIR_STYLES[idx % HAIR_STYLES.length],
}));

export type HeadTournamentRound = 0 | 1 | 2 | 3; // 0=R16, 1=QF, 2=SF, 3=Final

export interface HeadBracketMatch {
  id: string;
  teamA: HeadTeam | null;
  teamB: HeadTeam | null;
  scoreA: number | null;
  scoreB: number | null;
  winnerId: string | null;
}

export interface HeadTournamentState {
  playerTeamId: string;
  rounds: [
    HeadBracketMatch[], // 8 matches (R16)
    HeadBracketMatch[], // 4 matches (QF)
    HeadBracketMatch[], // 2 matches (SF)
    HeadBracketMatch[], // 1 match (Final)
  ];
  currentRound: HeadTournamentRound;
  status: 'active' | 'champion' | 'eliminated';
}

export function getHeadRoundLabel(round: HeadTournamentRound, lang: 'ar' | 'en'): string {
  const labels: Record<HeadTournamentRound, { ar: string; en: string }> = {
    0: { ar: 'دور الـ 16', en: 'Round of 16' },
    1: { ar: 'ربع النهائي', en: 'Quarterfinal' },
    2: { ar: 'نصف النهائي', en: 'Semifinal' },
    3: { ar: 'النهائي', en: 'Final' },
  };
  return labels[round][lang];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createHeadTournament(playerTeamId: string): HeadTournamentState {
  const playerTeam = HEAD_TEAMS.find((t) => t.id === playerTeamId) ?? HEAD_TEAMS[0];
  const others = shuffle(HEAD_TEAMS.filter((t) => t.id !== playerTeam.id)).slice(0, 15);
  const pool = [playerTeam, ...others]; // 16 teams, player in slot 0

  const r16: HeadBracketMatch[] = [];
  for (let i = 0; i < 8; i++) {
    r16.push({
      id: `r0-m${i}`,
      teamA: pool[i * 2],
      teamB: pool[i * 2 + 1],
      scoreA: null,
      scoreB: null,
      winnerId: null,
    });
  }
  const qf: HeadBracketMatch[] = Array.from({ length: 4 }, (_, i) => ({
    id: `r1-m${i}`,
    teamA: null,
    teamB: null,
    scoreA: null,
    scoreB: null,
    winnerId: null,
  }));
  const sf: HeadBracketMatch[] = Array.from({ length: 2 }, (_, i) => ({
    id: `r2-m${i}`,
    teamA: null,
    teamB: null,
    scoreA: null,
    scoreB: null,
    winnerId: null,
  }));
  const fin: HeadBracketMatch[] = [
    { id: 'r3-m0', teamA: null, teamB: null, scoreA: null, scoreB: null, winnerId: null },
  ];

  return {
    playerTeamId: playerTeam.id,
    rounds: [r16, qf, sf, fin],
    currentRound: 0,
    status: 'active',
  };
}

export function simulateHeadMatchScore(a: HeadTeam, b: HeadTeam): [number, number] {
  let sa = Math.floor(Math.random() * 4) + Math.max(0, Math.round((a.skill - b.skill) * 0.6));
  let sb = Math.floor(Math.random() * 4) + Math.max(0, Math.round((b.skill - a.skill) * 0.6));
  if (sa === sb) {
    if (Math.random() * (a.skill + b.skill) < a.skill) sa += 1;
    else sb += 1;
  }
  return [sa, sb];
}

export function getPlayerCurrentHeadMatch(t: HeadTournamentState): { match: HeadBracketMatch; index: number } | null {
  const r = t.rounds[t.currentRound];
  const idx = r.findIndex(
    (m) => m.teamA?.id === t.playerTeamId || m.teamB?.id === t.playerTeamId
  );
  if (idx === -1) return null;
  return { match: r[idx], index: idx };
}

export function advanceHeadTournament(
  prev: HeadTournamentState,
  playerScore: number,
  oppScore: number
): HeadTournamentState {
  const nextRounds = prev.rounds.map((arr) => arr.map((m) => ({ ...m }))) as HeadTournamentState['rounds'];
  const rIdx = prev.currentRound;
  const roundMatches = nextRounds[rIdx];

  let pScore = playerScore;
  let oScore = oppScore;
  if (pScore === oScore) pScore += 1;

  let playerWon = false;

  for (let i = 0; i < roundMatches.length; i++) {
    const m = roundMatches[i];
    if (!m.teamA || !m.teamB) continue;
    const isPlayerMatch = m.teamA.id === prev.playerTeamId || m.teamB.id === prev.playerTeamId;
    if (isPlayerMatch) {
      if (m.teamA.id === prev.playerTeamId) {
        m.scoreA = pScore;
        m.scoreB = oScore;
        m.winnerId = pScore > oScore ? m.teamA.id : m.teamB.id;
      } else {
        m.scoreA = oScore;
        m.scoreB = pScore;
        m.winnerId = pScore > oScore ? m.teamB.id : m.teamA.id;
      }
      playerWon = m.winnerId === prev.playerTeamId;
    } else {
      const [sa, sb] = simulateHeadMatchScore(m.teamA, m.teamB);
      m.scoreA = sa;
      m.scoreB = sb;
      m.winnerId = sa > sb ? m.teamA.id : m.teamB.id;
    }

    if (rIdx < 3) {
      const nextMatch = nextRounds[rIdx + 1][Math.floor(i / 2)];
      const winnerTeam = m.winnerId === m.teamA.id ? m.teamA : m.teamB;
      if (i % 2 === 0) nextMatch.teamA = winnerTeam;
      else nextMatch.teamB = winnerTeam;
    }
  }

  if (!playerWon) {
    return { ...prev, rounds: nextRounds, status: 'eliminated' };
  }
  if (rIdx === 3) {
    return { ...prev, rounds: nextRounds, status: 'champion' };
  }
  return {
    ...prev,
    rounds: nextRounds,
    currentRound: (rIdx + 1) as HeadTournamentRound,
    status: 'active',
  };
}
