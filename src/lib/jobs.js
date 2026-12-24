export const ROLE_CATEGORIES = [
  'Software Engineer',
  'Data / AI',
  'Product',
  'Design',
  'Marketing',
  'Sales',
  'Operations',
];

export const EXPERIENCE_LEVELS = [
  'Intern / Entry',
  'Mid-level',
  'Senior',
];

export const US_LOCATIONS = [
  'Remote — US',
  'San Francisco / Bay Area',
  'New York City',
  'Austin',
  'Seattle',
  'Boston / Chicago / Other',
];

export const HUNT_DURATIONS = [
  'Just started (<1 month)',
  '1–3 months',
  '3–6 months',
  '6+ months',
];

const ROLE_KEYWORDS = {
  'Software Engineer': ['engineer', 'developer', 'frontend', 'backend', 'full stack', 'fullstack', 'ios', 'android', 'infrastructure', 'platform', 'systems', 'security'],
  'Data / AI': ['data', 'machine learning', 'ml', 'ai', 'analytics', 'scientist', 'research', 'llm'],
  Product: ['product manager', 'product lead', 'product management', 'technical program', 'product ops', 'product'],
  Design: ['design', 'designer', 'ux', 'ui', 'brand', 'creative'],
  Marketing: ['marketing', 'growth', 'content', 'communications', 'brand', 'seo', 'community'],
  Sales: ['sales', 'account executive', 'ae', 'bdr', 'sdr', 'solutions', 'partnerships', 'revenue'],
  Operations: ['operations', 'ops', 'finance', 'recruiting', 'people', 'hr', 'legal', 'support', 'strategy'],
};

export function inferRoleCategory(job) {
  const title = (job.title || '').toLowerCase();
  const dept = (job.department || '').toLowerCase();
  const haystack = `${title} ${dept}`;

  // Prioritize non-engineering titles that mention "engineering" or "technical"
  if (/(counsel|attorney|lawyer|legal|paralegal|compliance|policy|account executive|sales|recruiter|recruiting|talent|people partner|hr |finance|accounting)/i.test(title)) {
    if (/(account executive|sales|bdr|sdr|revenue|partnerships)/i.test(title)) {
      return 'Sales';
    }
    return 'Operations';
  }

  for (const category of ROLE_CATEGORIES) {
    if (ROLE_KEYWORDS[category].some((kw) => haystack.includes(kw))) {
      return category;
    }
  }
  return 'Operations';
}

export function formatRelativeTime(isoString) {
  if (!isoString) return 'Live';
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Posted just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `Posted ${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Posted ${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Posted 1d ago';
  return `Posted ${days}d ago`;
}

export function getCompanyInitials(company) {
  const clean = String(company || 'HR').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function matchesRole(job, role) {
  if (!role) return true;
  const haystack = `${job.title || ''} ${job.department || ''}`.toLowerCase();
  const keywords = ROLE_KEYWORDS[role] || [role.toLowerCase()];
  return keywords.some((kw) => haystack.includes(kw));
}

export function matchesExperience(job, experience) {
  if (!experience) return true;
  const title = (job.title || '').toLowerCase();
  if (experience === 'Intern / Entry') {
    return (
      title.includes('intern') ||
      title.includes('junior') ||
      title.includes('entry') ||
      title.includes('associate') ||
      title.includes('new grad') ||
      (!title.includes('senior') && !title.includes('staff') && !title.includes('principal') && !title.includes('director') && !title.includes('vp'))
    );
  }
  if (experience === 'Senior') {
    return (
      title.includes('senior') ||
      title.includes('sr.') ||
      title.includes('staff') ||
      title.includes('principal') ||
      title.includes('lead') ||
      title.includes('director')
    );
  }
  return !title.includes('intern') && !title.includes('principal') && !title.includes('vp');
}

export function matchesLocation(job, locationPref, customLocation = '') {
  const loc = `${job.location || ''}`.toLowerCase();
  const custom = customLocation.trim().toLowerCase();
  if (custom) {
    return loc.includes(custom) || (custom.includes('remote') && Boolean(job.is_remote));
  }
  if (!locationPref) return true;
  if (locationPref === 'Remote — US') {
    return Boolean(job.is_remote) || loc.includes('remote');
  }
  if (locationPref === 'San Francisco / Bay Area') {
    return loc.includes('san francisco') || loc.includes('bay area') || loc.includes('palo alto') || loc.includes('mountain view');
  }
  if (locationPref === 'New York City') {
    return loc.includes('new york') || loc.includes('nyc');
  }
  if (locationPref === 'Austin') return loc.includes('austin');
  if (locationPref === 'Seattle') return loc.includes('seattle') || loc.includes('bellevue');
  if (locationPref === 'Boston / Chicago / Other') return true;
  return loc.includes(locationPref.toLowerCase());
}

export const COMPANY_TYPES = [
  'All Types',
  'Consulting / Services',
  'Startup',
  'Mid-Market',
  'Enterprise',
  'Fintech',
  'Healthcare',
  'Cybersecurity',
  'AI & Data',
];

export const ELITE_TRACKS = [
  { id: 'big_tech', label: 'FAANG / MAANG & Big Tech', short: 'Big Tech' },
  { id: 'ai_labs', label: 'Frontier AI & Infra', short: 'AI Labs' },
  { id: 'quant', label: 'Quant Research / Trading', short: 'Quant' },
  { id: 'ib_finance', label: 'Investment Banking & Private Equity', short: 'IB / Finance' },
  { id: 'all', label: 'All Elite Tracks', short: 'All Tracks' },
];

export const ELITE_LEVELS = [
  'New Grad / Intern',
  'Experienced (2–5 yrs)',
  'Senior / Staff / VP',
];

export const ELITE_LOCATIONS = [
  'New York City',
  'San Francisco / Bay Area',
  'Chicago',
  'Seattle',
  'Remote (US)',
  'London / Global',
];

export function inferEliteLevel(job) {
  const title = (job.title || '').toLowerCase();
  if (/(intern|new grad|university|campus|analyst\b|associate\b|junior|entry|fellow)/i.test(title) && !/(senior|staff|principal|lead|director|vp\b)/i.test(title)) {
    return 'New Grad / Intern';
  }
  if (/(senior|sr\.|staff|principal|lead|director|vp\b|vice president|head of|managing)/i.test(title)) {
    return 'Senior / Staff / VP';
  }
  return 'Experienced (2–5 yrs)';
}

export function getTrackLabel(track) {
  if (track === 'big_tech') return 'Big Tech';
  if (track === 'ai_labs') return 'AI Labs';
  if (track === 'quant') return 'Quant & Prop';
  if (track === 'ib_finance') return 'IB / Finance';
  return 'Elite';
}

export function filterEliteMatches(jobs, answers) {
  const elitePool = jobs.filter((j) => j.tier === 'elite');
  const pool = elitePool.length > 0 ? elitePool : jobs;

  const matchesTrack = (job) => {
    if (!answers.track || answers.track === 'all') return true;
    return job.track === answers.track;
  };
  const matchesLoc = (job) => {
    const loc = `${job.location || ''}`.toLowerCase();
    const custom = (answers.customLocation || '').trim().toLowerCase();
    if (custom) return loc.includes(custom);
    if (!answers.location) return true;
    if (answers.location === 'New York City') return loc.includes('new york') || loc.includes('nyc');
    if (answers.location === 'San Francisco / Bay Area') return loc.includes('san francisco') || loc.includes('bay area');
    if (answers.location === 'Chicago') return loc.includes('chicago');
    if (answers.location === 'Seattle') return loc.includes('seattle');
    if (answers.location === 'Remote (US)') return Boolean(job.is_remote) && Boolean(job.is_us);
    if (answers.location === 'London / Global') return true;
    return loc.includes(answers.location.toLowerCase());
  };

  const strict = pool.filter((j) => matchesTrack(j) && matchesLoc(j));
  if (strict.length >= 6) return strict;
  const trackOnly = pool.filter(matchesTrack);
  return trackOnly.length >= 3 ? trackOnly : pool;
}

export const REGION_FILTERS = [
  'All Regions',
  'Global Remote',
  'United States',
  'India',
  'UK & Ireland',
  'Europe',
  'Canada',
  'APAC',
  'LATAM',
];

let _feedCache = null;
let _feedCacheAt = 0;
let _feedInflight = null;
const FEED_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function normalizeFeedJobs(rawJobs) {
  for (let i = 0; i < rawJobs.length; i += 1) {
    const j = rawJobs[i];
    if (j._ts === undefined) {
      j._ts = j.posted_at ? Date.parse(j.posted_at) || 0 : 0;
      j._loc = (j.location || '').toLowerCase();
      j._hay = `${j.title || ''} ${j.company || ''} ${j.location || ''} ${j.department || ''}`.toLowerCase();
    }
  }
  return rawJobs;
}

export async function fetchJobsFeed() {
  const now = Date.now();
  if (_feedCache && now - _feedCacheAt < FEED_CACHE_TTL_MS) {
    return _feedCache;
  }
  if (_feedInflight) {
    return _feedInflight;
  }

  _feedInflight = fetch('/jobs.json', { cache: 'default' })
    .then(async (res) => {
      if (!res.ok) throw new Error('Unable to load direct employer jobs feed.');
      const data = await res.json();
      const rawJobs = Array.isArray(data) ? data : data.jobs || [];
      const result = {
        updatedAt: data.updated_at || null,
        jobs: normalizeFeedJobs(rawJobs),
      };
      _feedCache = result;
      _feedCacheAt = Date.now();
      return result;
    })
    .finally(() => {
      _feedInflight = null;
    });

  return _feedInflight;
}

export function isCleanPublicTitle(title) {
  if (!title || typeof title !== 'string') return false;
  const trimmed = title.trim();
  if (trimmed.length < 6 || trimmed.length > 80) return false;
  // Skip internal requisition codes like "IN_Specialist 3_Project Management_iGT - ..."
  const underscoreCount = (trimmed.match(/_/g) || []).length;
  if (underscoreCount >= 1) return false;
  if (/^[A-Z]{2,3}[_\-\s]\d/.test(trimmed)) return false;
  if (/\([dfm]\/[dfm]\/[dfm]\)/i.test(trimmed)) return false;
  return true;
}

export function pickFeaturedJobs(jobs, count = 3) {
  if (!Array.isArray(jobs) || jobs.length === 0) return [];

  const isUsUk = (j) =>
    j.region === 'United States' || j.region === 'UK & Ireland' || Boolean(j.is_us);

  const buckets = [
    jobs.filter((j) => isUsUk(j) && isCleanPublicTitle(j.title) && Boolean(j.salary_text)),
    jobs.filter((j) => isUsUk(j) && isCleanPublicTitle(j.title)),
    jobs.filter((j) => isCleanPublicTitle(j.title)),
    jobs,
  ];

  const picked = [];
  const seenCompanies = new Set();
  const seenTitles = new Set();
  const seenIds = new Set();

  for (const bucket of buckets) {
    for (const job of bucket) {
      if (picked.length >= count) return picked;
      const compKey = (job.company || '').toLowerCase().trim();
      const titleKey = (job.title || '').toLowerCase().trim();
      if (seenIds.has(job.id) || seenCompanies.has(compKey) || seenTitles.has(titleKey)) {
        continue;
      }
      seenIds.add(job.id);
      seenCompanies.add(compKey);
      seenTitles.add(titleKey);
      picked.push(job);
    }
  }

  return picked;
}

export function filterQuizMatches(jobs, answers) {
  const strict = jobs.filter(
    (job) =>
      matchesRole(job, answers.role) &&
      matchesExperience(job, answers.experience) &&
      matchesLocation(job, answers.location, answers.customLocation)
  );
  if (strict.length >= 6) return strict;

  const roleAndLoc = jobs.filter(
    (job) =>
      matchesRole(job, answers.role) &&
      matchesLocation(job, answers.location, answers.customLocation)
  );
  if (roleAndLoc.length >= 6) return roleAndLoc;

  const roleOnly = jobs.filter((job) => matchesRole(job, answers.role));
  return roleOnly.length >= 3 ? roleOnly : jobs;
}
