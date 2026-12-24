import React, { useState } from 'react';
import { getCompanyInitials } from '../lib/jobs.js';

const DOMAIN_MAP = {
  google: 'google.com',
  microsoft: 'microsoft.com',
  amazon: 'amazon.com',
  apple: 'apple.com',
  meta: 'meta.com',
  netflix: 'netflix.com',
  nvidia: 'nvidia.com',
  stripe: 'stripe.com',
  airbnb: 'airbnb.com',
  airbus: 'airbus.com',
  openai: 'openai.com',
  anthropic: 'anthropic.com',
  databricks: 'databricks.com',
  snowflake: 'snowflake.com',
  cloudflare: 'cloudflare.com',
  cisco: 'cisco.com',
  verizon: 'verizon.com',
  philips: 'philips.com',
  coinbase: 'coinbase.com',
  robinhood: 'robinhood.com',
  figma: 'figma.com',
  notion: 'notion.so',
  mongodb: 'mongodb.com',
  gitlab: 'gitlab.com',
  github: 'github.com',
  datadog: 'datadoghq.com',
  elastic: 'elastic.co',
  twilio: 'twilio.com',
  okta: 'okta.com',
  zscaler: 'zscaler.com',
  crowdstrike: 'crowdstrike.com',
  accenture: 'accenture.com',
  pwc: 'pwc.com',
  deloitte: 'deloitte.com',
  bosch: 'bosch.com',
  freshworks: 'freshworks.com',
  paytm: 'paytm.com',
  meesho: 'meesho.com',
  cred: 'cred.club',
  swiggy: 'swiggy.com',
  zomato: 'zomato.com',
  phonepe: 'phonepe.com',
  razorpay: 'razorpay.com',
  postman: 'postman.com',
  browserstack: 'browserstack.com',
  toast: 'pos.toasttab.com',
  brex: 'brex.com',
  ramp: 'ramp.com',
  plaid: 'plaid.com',
  mercury: 'mercury.com',
  rippling: 'rippling.com',
  chime: 'chime.com',
  affirm: 'affirm.com',
  doordash: 'doordash.com',
  instacart: 'instacart.com',
  reddit: 'reddit.com',
  pinterest: 'pinterest.com',
  discord: 'discord.com',
  dropbox: 'dropbox.com',
  canva: 'canva.com',
  vercel: 'vercel.com',
  supabase: 'supabase.com',
  linear: 'linear.app',
  retool: 'retool.com',
  scale: 'scale.com',
  'scale ai': 'scale.com',
  coreweave: 'coreweave.com',
  harvey: 'harvey.ai',
  cognition: 'cognition.ai',
  perplexity: 'perplexity.ai',
  cohere: 'cohere.com',
  'hugging face': 'huggingface.co',
  together: 'together.ai',
  cerebras: 'cerebras.net',
  palantir: 'palantir.com',
  salesforce: 'salesforce.com',
  adobe: 'adobe.com',
  intel: 'intel.com',
  amd: 'amd.com',
  qualcomm: 'qualcomm.com',
  oracle: 'oracle.com',
  ibm: 'ibm.com',
  expedia: 'expedia.com',
  uber: 'uber.com',
  lyft: 'lyft.com',
  spotify: 'spotify.com',
  tesla: 'tesla.com',
  bloomberg: 'bloomberg.com',
  'jane street': 'janestreet.com',
  citadel: 'citadel.com',
  'citadel securities': 'citadelsecurities.com',
  optiver: 'optiver.com',
  imc: 'imc.com',
  'imc trading': 'imc.com',
  drw: 'drw.com',
  'jump trading': 'jumptrading.com',
  'two sigma': 'twosigma.com',
  point72: 'point72.com',
  aqr: 'aqr.com',
  worldquant: 'worldquant.com',
  graviton: 'gravitonresearch.com',
  'graviton research capital': 'gravitonresearch.com',
  'tower research': 'tower-research.com',
  qube: 'qube-rt.com',
  'qube research': 'qube-rt.com',
  'hudson river trading': 'hudsonrivertrading.com',
  hrt: 'hudsonrivertrading.com',
  virtu: 'virtu.com',
  akuna: 'akunacapital.com',
  'five rings': 'fiverings.com',
  revolut: 'revolut.com',
  wise: 'wise.com',
  monzo: 'monzo.com',
  sumup: 'sumup.com',
  deliveroo: 'deliveroo.co.uk',
  canonical: 'canonical.com',
  snyk: 'snyk.io',
  synthesia: 'synthesia.io',
  elevenlabs: 'elevenlabs.io',
  'faculty ai': 'faculty.ai',
  graphcore: 'graphcore.ai',
  roblox: 'roblox.com',
  'epic games': 'epicgames.com',
  unity: 'unity.com',
  netskope: 'netskope.com',
  inmobi: 'inmobi.com',
  pubmatic: 'pubmatic.com',
  sutherland: 'sutherlandglobal.com',
  nagarro: 'nagarro.com',
  epam: 'epam.com',
  thoughtworks: 'thoughtworks.com',
  globant: 'globant.com',
  endava: 'endava.com',
  continental: 'continental.com',
  'western digital': 'westerndigital.com',
  'delivery hero': 'deliveryhero.com',
  lambda: 'lambdalabs.com',
  glean: 'glean.com',
  fivetran: 'fivetran.com',
  dbt: 'getdbt.com',
  grafana: 'grafana.com',
  sentinelone: 'sentinelone.com',
  wiz: 'wiz.io',
  confluent: 'confluent.io',
  astronomer: 'astronomer.io',
  digitalocean: 'digitalocean.com',
  nutanix: 'nutanix.com',
  'orion innovation': 'orioninc.com',
  jpmorgan: 'jpmorganchase.com',
  'goldman sachs': 'goldmansachs.com',
  'morgan stanley': 'morganstanley.com',
  barclays: 'barclays.com',
  citi: 'citi.com',
  hsbc: 'hsbc.com',
  visa: 'visa.com',
  mastercard: 'mastercard.com',
  paypal: 'paypal.com',
  siemens: 'siemens.com',
  honeywell: 'honeywell.com',
};

const PALETTE = [
  { bg: '#DBEAFE', text: '#1D4ED8' },
  { bg: '#DCFCE7', text: '#15803D' },
  { bg: '#FCE7F3', text: '#BE185D' },
  { bg: '#FEF3C7', text: '#B45309' },
  { bg: '#E0E7FF', text: '#4338CA' },
  { bg: '#CCFBF1', text: '#0F766E' },
  { bg: '#FFE4E6', text: '#BE123C' },
  { bg: '#F3E8FF', text: '#7E22CE' },
];

export function resolveCompanyDomain(name = '') {
  const clean = String(name).trim().toLowerCase();
  if (!clean) return null;
  if (DOMAIN_MAP[clean]) return DOMAIN_MAP[clean];

  for (const [key, domain] of Object.entries(DOMAIN_MAP)) {
    if (clean.includes(key)) return domain;
  }

  return null;
}

function pickPalette(name = '') {
  let hash = 0;
  const s = String(name);
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) % 997;
  }
  return PALETTE[hash % PALETTE.length];
}

export default function CompanyLogo({
  company,
  size = 'md',
  shape = 'rounded', // 'rounded' | 'circle'
  theme = 'light', // 'light' | 'dark'
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const domain = resolveCompanyDomain(company);
  const palette = pickPalette(company);
  const initials = getCompanyInitials(company);

  const sizeClass =
    size === 'xs'
      ? 'h-6 w-6 text-[9px]'
      : size === 'sm'
        ? 'h-8 w-8 text-[10px]'
        : size === 'lg'
          ? 'h-12 w-12 text-xs'
          : 'h-10 w-10 text-xs';

  const imgPad = size === 'xs' ? 'p-1' : size === 'sm' ? 'p-1.5' : 'p-2';
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

  const frameClass =
    theme === 'dark'
      ? 'border border-white/10 bg-white shadow-sm'
      : 'border border-black/[0.06] bg-white shadow-sm';

  if (domain && !imgFailed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden ${sizeClass} ${radiusClass} ${frameClass} ${className}`}
        title={company}
      >
        <img
          src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`}
          alt={`${company} logo`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-contain ${imgPad}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center font-mono font-semibold ${sizeClass} ${radiusClass} ${className}`}
      style={{ backgroundColor: palette.bg, color: palette.text }}
      title={company}
    >
      {initials}
    </div>
  );
}
