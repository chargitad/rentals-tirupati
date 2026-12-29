import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';
import {
  MapPin,
  Phone,
  Mail,
  Copy,
  Check,
  Search,
  Plus,
  Edit3,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Maximize2,
  ExternalLink,
  Play,
  Upload,
  Star,
  FolderPlus,
  RotateCcw,
  Image as ImageIcon,
  MessageCircle,
  ShieldAlert,
  Sliders,
  Eye,
  EyeOff,
  BarChart3,
  Megaphone,
  Database,
  Lock,
} from 'lucide-react';

// ============================================================================
// 1. PRODUCTION CONFIGURATION & FIREBASE INITIALIZATION
// ============================================================================
const SITE_URL = 'https://rentalsintirupati.in';
const CONTACT_PHONE = '8073924402';
const CONTACT_EMAIL = 'rentalsintirupati@gmail.com';
const MAX_PHOTOS = 10;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const DAY_MS = 24 * 60 * 60 * 1000;
const ITEMS_PER_PAGE = 9;

// Legacy IndexedDB constants (preserves & migrates existing browser data safely)
const LEGACY_DB_NAME = 'RentalsInTirupatiReactDB';
const LEGACY_STORE_PROPERTIES = 'properties';
const LEGACY_STORE_SETTINGS = 'settings';

const rawFirebaseConfig =
  typeof __firebase_config !== 'undefined' && __firebase_config
    ? JSON.parse(__firebase_config)
    : {
        apiKey: 'REPLACE_WITH_YOUR_FIREBASE_API_KEY',
        authDomain: 'rentals-in-tirupati.firebaseapp.com',
        projectId: 'rentals-in-tirupati',
        storageBucket: 'rentals-in-tirupati.appspot.com',
        messagingSenderId: '000000000000',
        appId: '1:000000000000:web:0000000000000000',
      };

const appId = typeof __app_id !== 'undefined' ? __app_id : 'rentals-in-tirupati-prod';
const hasValidFirebaseConfig =
  rawFirebaseConfig &&
  rawFirebaseConfig.apiKey &&
  !rawFirebaseConfig.apiKey.startsWith('REPLACE_WITH');

const firebaseApp = hasValidFirebaseConfig
  ? getApps().length === 0
    ? initializeApp(rawFirebaseConfig)
    : getApps()[0]
  : null;
const auth = firebaseApp ? getAuth(firebaseApp) : null;
const db = firebaseApp ? getFirestore(firebaseApp) : null;
const storage = firebaseApp ? getStorage(firebaseApp) : null;

// ============================================================================
// 2. SEO SLUG, CATEGORY & ROUTE DEFINITIONS
// ============================================================================
const DEFAULT_TAB_CONFIGS = [
  {
    id: 'Houses for Rent',
    name: 'Houses for Rent',
    slug: 'houses-for-rent-in-tirupati',
    seoTitle: 'Houses for Rent in Tirupati (Families & Bachelors) | Rentals in Tirupati',
    seoDescription:
      'Browse houses for rent in Tirupati for families and bachelors across Alipiri Road, MR Palli, Tiruchanur, Korlagunta, and nearby localities.',
    introHeading: 'Houses & Portions for Rent in Tirupati',
    introText:
      'Explore independent houses, 1BHK, 2BHK, and 3BHK residential portions available for rent in Tirupati with dedicated filtering for families and bachelors.',
    visible: true,
    isBuiltIn: true,
  },
  {
    id: 'Flats for Rent',
    name: 'Flats for Rent',
    slug: 'flats-for-rent-in-tirupati',
    seoTitle: 'Flats & Apartments for Rent in Tirupati | Rentals in Tirupati',
    seoDescription:
      'Find 1BHK, 2BHK, and 3BHK flats and residential apartments for rent in Tirupati across Tiruchanur, Alipiri Road, MR Palli, and Korlagunta.',
    introHeading: 'Flats & Apartments for Rent in Tirupati',
    introText:
      'Browse gated-community apartments and ready-to-move flats available for rent in Tirupati with lift, parking, and locality details.',
    visible: true,
    isBuiltIn: true,
  },
  {
    id: 'Houses for Sale',
    name: 'Houses for Sale',
    slug: 'houses-for-sale-in-tirupati',
    seoTitle: 'Independent Houses for Sale in Tirupati | Rentals in Tirupati',
    seoDescription:
      'Explore independent houses and duplex residences for sale in Tirupati across MR Palli, Alipiri Road, Tiruchanur, and residential colonies.',
    introHeading: 'Independent Houses for Sale in Tirupati',
    introText:
      'Compare individual houses and duplex residences listed for sale across residential neighborhoods in Tirupati, Andhra Pradesh.',
    visible: true,
    isBuiltIn: true,
  },
  {
    id: 'Flats for Sale',
    name: 'Flats for Sale',
    slug: 'flats-for-sale-in-tirupati',
    seoTitle: 'Flats & Apartments for Sale in Tirupati | Rentals in Tirupati',
    seoDescription:
      'Find 2BHK and 3BHK flats and residential apartments for sale in Tirupati including Tiruchanur, Korlagunta, KT Road, and AIR Bypass Road.',
    introHeading: 'Flats & Apartments for Sale in Tirupati',
    introText:
      'View 2BHK and 3BHK apartment flats for sale in Tirupati with floor area, furnishing details, photographs, and location pins.',
    visible: true,
    isBuiltIn: true,
  },
  {
    id: 'Plots for Sale',
    name: 'Plots for Sale',
    slug: 'plots-for-sale-in-tirupati',
    seoTitle: 'Open Plots & Residential Land for Sale in Tirupati | Rentals in Tirupati',
    seoDescription:
      'Discover residential open plots and house sites for sale in Tirupati, Chandragiri, Renigunta, and Karakambadi Road.',
    introHeading: 'Open Plots & House Sites for Sale in Tirupati',
    introText:
      'Browse residential plots and land listings in Tirupati and surrounding growth corridors with site measurements and direct owner contact.',
    visible: true,
    isBuiltIn: true,
  },
  {
    id: 'Shops',
    name: 'Shops',
    slug: 'shops-for-rent-in-tirupati',
    seoTitle: 'Commercial Shops & Office Spaces for Rent in Tirupati | Rentals in Tirupati',
    seoDescription:
      'Find commercial shops, retail shutters, clinics, and office spaces in Korlagunta, KT Road, Tiruchanur Road, and Tirupati.',
    introHeading: 'Commercial Shops & Retail Spaces in Tirupati',
    introText:
      'Locate ground-floor retail shops, commercial shutters, and office spaces in busy commercial junctions across Tirupati.',
    visible: true,
    isBuiltIn: true,
  },
  {
    id: 'Warehouses (Godown)',
    name: 'Warehouses (Godown)',
    slug: 'godowns-for-rent-in-tirupati',
    seoTitle: 'Warehouses & Godowns for Rent in Tirupati & Renigunta | Rentals in Tirupati',
    seoDescription:
      'Explore commercial warehouses and storage godowns for rent in Renigunta, Tirupati Airport corridor, and industrial zones.',
    introHeading: 'Warehouses & Commercial Godowns in Tirupati',
    introText:
      'Browse spacious godowns and storage warehouses near Renigunta Junction, Tirupati Airport corridor, and major transport routes.',
    visible: true,
    isBuiltIn: true,
  },
];

const DEFAULT_FORM_FIELDS = [
  { key: 'price', label: 'Rent / Price', placeholder: 'e.g., ₹13,500 / month or ₹65 Lakhs', type: 'text', visible: true, isBuiltIn: true },
  { key: 'deposit', label: 'Deposit (Amount or NO)', placeholder: 'e.g., ₹25,000, 2 Months, or NO', type: 'text', visible: true, isBuiltIn: true },
  { key: 'size', label: 'Size', placeholder: 'e.g., 1,260 sq.ft or 40 Ankanams', type: 'text', visible: true, isBuiltIn: true },
  { key: 'bedrooms', label: 'Bedrooms / Configuration', placeholder: 'e.g., 2 BHK / 3 BHK / Ground Floor', type: 'text', visible: true, isBuiltIn: true },
  { key: 'furnishing', label: 'Furnishing', placeholder: 'e.g., Semi Furnished / Unfurnished', type: 'text', visible: true, isBuiltIn: true },
  { key: 'availability', label: 'Availability', placeholder: 'e.g., Ready to Move / From 1st Next Month', type: 'text', visible: true, isBuiltIn: true },
  { key: 'ownerName', label: 'Owner Name', placeholder: 'e.g., M. Balaji Naidu', type: 'text', visible: true, isBuiltIn: true },
  { key: 'contact', label: 'Owner Contact Number', placeholder: 'e.g., 9876543210', type: 'tel', visible: true, isBuiltIn: true },
  { key: 'mapsUrl', label: 'Google Maps Link', placeholder: 'Paste Google Maps location link (e.g., https://maps.app.goo.gl/...)', type: 'url', visible: true, isBuiltIn: true },
  { key: 'youtubeUrl', label: 'YouTube Video Link (Optional)', placeholder: 'Paste YouTube link (e.g., https://youtu.be/...)', type: 'url', visible: true, isBuiltIn: true },
  { key: 'description', label: 'Details / Facilities', placeholder: 'Mention bedrooms, parking, water availability, landmark...', type: 'textarea', visible: true, isBuiltIn: true },
];

const DEFAULT_SERVICES_SECTIONS = [
  {
    id: 'srv-1',
    type: 'text',
    heading: '1. Independent Houses & Portions for Rent in Tirupati (Families & Bachelors)',
    body: 'Finding the right home in a rapidly growing spiritual and educational hub like Tirupati requires accurate local information and direct access to genuine homeowners. Rentals in Tirupati organizes residential rental listings into dedicated For Families and For Bachelors filters across Alipiri Road, SVIMS surroundings, MR Palli, Balaji Colony, and Sri Venkateswara University (SVU) areas.',
    keywords: 'houses for rent in Tirupati, 2BHK house for rent in Tirupati, bachelor rooms in Tirupati, Alipiri Road rentals, MR Palli rentals',
  },
  {
    id: 'srv-2',
    type: 'text',
    heading: '2. Independent Houses & Ready-to-Move Flats for Sale in Tirupati',
    body: 'Homebuyers looking in Tirupati, Andhra Pradesh can compare independent houses, duplex residences, and ready-to-move 2BHK and 3BHK apartment flats across Tiruchanur, Korlagunta, KT Road, Avilala, and AIR Bypass Road. Each property page presents actual owner-supplied specifications, photographs, video tours where provided, and Google Maps coordinates.',
    keywords: 'houses for sale in Tirupati, 2BHK flats for sale in Tiruchanur, 3BHK apartments Korlagunta, KT Road properties',
  },
  {
    id: 'srv-3',
    type: 'text',
    heading: '3. Residential Open Plots, Commercial Shops & Godowns',
    body: 'Alongside residential homes, the platform features open plots in Chandragiri, Renigunta, and Karakambadi Road, ground-floor retail shops in commercial hubs like Korlagunta, and high-clearance warehouses (godowns) near Renigunta and the Tirupati Airport corridor.',
    keywords: 'plots for sale in Tirupati, commercial shops Korlagunta, godown for rent in Renigunta, warehouse near Tirupati Airport',
  },
  {
    id: 'srv-4',
    type: 'text',
    heading: '4. Independent Platform Disclosure & Buyer/Tenant Due Diligence',
    body: 'Rentals in Tirupati operates strictly as an informational property listing directory. Users must always inspect properties in person, confirm municipal or layout approvals, verify original ownership documents and owner identity, and execute written agreements before paying any advance or deposit.',
    keywords: 'list property in Tirupati, direct owner rentals Tirupati, Tirupati real estate portal',
  },
];

const DEFAULT_TICKER_CONFIG = {
  enabled: true,
  speedSeconds: 26,
  gapPx: 48,
  offers: [],
};

const SAMPLE_PROPERTIES = [
  {
    id: 'tpt-sample-1',
    uniqueCode: 'RIT-1041',
    sortOrder: 0,
    planDays: 30,
    planStartAt: Date.now() - 2 * DAY_MS,
    name: 'Spacious 2BHK Ground Floor Portion',
    category: 'Houses for Rent',
    tenantType: 'For Families',
    location: 'Alipiri Road',
    price: '₹13,500 / month',
    deposit: '₹25,000',
    size: '1,150 sq.ft',
    bedrooms: '2 BHK',
    furnishing: 'Semi Furnished',
    availability: 'Ready to Move',
    ownerName: 'D. Venkateswarlu',
    contact: '9440112233',
    mapsUrl: 'https://maps.google.com/?q=Alipiri+Road+Tirupati',
    youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    description: 'Peaceful 2BHK family portion with Tirumala hill view, covered bike parking, 24/7 water, and easy access to SVIMS and Alipiri.',
    customFields: {},
    photoUrls: [],
    videoUrl: '',
    createdAt: Date.now() - 1000 * 60 * 25,
    updatedAt: Date.now() - 1000 * 60 * 25,
  },
  {
    id: 'tpt-sample-2',
    uniqueCode: 'RIT-1082',
    sortOrder: 1,
    planDays: 30,
    planStartAt: Date.now() - 4 * DAY_MS,
    name: '1BHK Independent Portion for Bachelors',
    category: 'Houses for Rent',
    tenantType: 'For Bachelors',
    location: 'MR Palli',
    price: '₹7,500 / month',
    deposit: '2 Months',
    size: '650 sq.ft',
    bedrooms: '1 BHK',
    furnishing: 'Unfurnished',
    availability: 'Immediate',
    ownerName: 'R. Jagadeesh',
    contact: '9440889900',
    mapsUrl: 'https://maps.google.com/?q=MR+Palli+Tirupati',
    youtubeUrl: '',
    description: 'Neat 1BHK bachelor-friendly portion within walking distance to SV University and MR Palli circle.',
    customFields: {},
    photoUrls: [],
    videoUrl: '',
    createdAt: Date.now() - 1000 * 60 * 50,
    updatedAt: Date.now() - 1000 * 60 * 50,
  },
  {
    id: 'tpt-sample-3',
    uniqueCode: 'RIT-1109',
    sortOrder: 2,
    planDays: 45,
    planStartAt: Date.now() - 1 * DAY_MS,
    name: '2BHK Modern Apartment Flat',
    category: 'Flats for Rent',
    tenantType: '',
    location: 'Tiruchanur',
    price: '₹15,000 / month',
    deposit: '₹30,000',
    size: '1,210 sq.ft',
    bedrooms: '2 BHK',
    furnishing: 'Semi Furnished',
    availability: 'Ready to Move',
    ownerName: 'M. Srinivas',
    contact: '9848011223',
    mapsUrl: 'https://maps.google.com/?q=Tiruchanur+Tirupati',
    youtubeUrl: '',
    description: '2nd floor gated apartment with lift, generator backup, CCTV, and covered car parking near Tiruchanur Road.',
    customFields: {},
    photoUrls: [],
    videoUrl: '',
    createdAt: Date.now() - 1000 * 60 * 75,
    updatedAt: Date.now() - 1000 * 60 * 75,
  },
  {
    id: 'tpt-sample-4',
    uniqueCode: 'RIT-2105',
    sortOrder: 3,
    planDays: 60,
    planStartAt: Date.now() - 5 * DAY_MS,
    name: 'East-Facing 3BHK Independent Duplex House',
    category: 'Houses for Sale',
    tenantType: '',
    location: 'MR Palli',
    price: '₹95 Lakhs',
    deposit: '',
    size: '1,850 sq.ft',
    bedrooms: '3 BHK',
    furnishing: 'Semi Furnished',
    availability: 'Ready to Move',
    ownerName: 'K. Chandrasekhar Naidu',
    contact: '9849055667',
    mapsUrl: 'https://maps.google.com/?q=MR+Palli+Tirupati',
    youtubeUrl: '',
    description: 'Newly built 1,850 sq.ft East-facing independent duplex house with modular kitchen and car parking in prime MR Palli.',
    customFields: {},
    photoUrls: [],
    videoUrl: '',
    createdAt: Date.now() - 1000 * 60 * 95,
    updatedAt: Date.now() - 1000 * 60 * 95,
  },
  {
    id: 'tpt-sample-5',
    uniqueCode: 'RIT-3044',
    sortOrder: 4,
    planDays: 45,
    planStartAt: Date.now() - 1 * DAY_MS,
    name: '3BHK Ready-to-Move Apartment Flat',
    category: 'Flats for Sale',
    tenantType: '',
    location: 'AIR Bypass Road',
    price: '₹62 Lakhs',
    deposit: '',
    size: '1,480 sq.ft',
    bedrooms: '3 BHK',
    furnishing: 'Semi Furnished',
    availability: 'Ready to Move',
    ownerName: 'P. Sudhakar Reddy',
    contact: '9989223344',
    mapsUrl: 'https://maps.google.com/?q=AIR+Bypass+Road+Tirupati',
    youtubeUrl: '',
    description: 'Spacious 3BHK corner flat with lift, power backup, and covered car parking near AIR Bypass Road.',
    customFields: {},
    photoUrls: [],
    videoUrl: '',
    createdAt: Date.now() - 1000 * 60 * 210,
    updatedAt: Date.now() - 1000 * 60 * 210,
  },
  {
    id: 'tpt-sample-6',
    uniqueCode: 'RIT-4190',
    sortOrder: 5,
    planDays: 90,
    planStartAt: Date.now() - 3 * DAY_MS,
    name: 'TUDA Approved Residential Open Plot',
    category: 'Plots for Sale',
    tenantType: '',
    location: 'Chandragiri',
    price: '₹34 Lakhs',
    deposit: '',
    size: '40 Ankanams',
    bedrooms: '',
    furnishing: '',
    availability: 'Immediate Registration',
    ownerName: 'G. Prabhakar Rao',
    contact: '9490334455',
    mapsUrl: 'https://maps.google.com/?q=Chandragiri+Tirupati',
    youtubeUrl: '',
    description: '40 feet blacktop road facing residential open plot near Chandragiri bypass with clear title.',
    customFields: {},
    photoUrls: [],
    videoUrl: '',
    createdAt: Date.now() - 1000 * 60 * 320,
    updatedAt: Date.now() - 1000 * 60 * 320,
  },
  {
    id: 'tpt-sample-7',
    uniqueCode: 'RIT-5271',
    sortOrder: 6,
    planDays: 30,
    planStartAt: Date.now() - 6 * DAY_MS,
    name: 'Prime Main Road Commercial Shop',
    category: 'Shops',
    tenantType: '',
    location: 'Korlagunta',
    price: '₹18,000 / month',
    deposit: '₹50,000',
    size: '450 sq.ft',
    bedrooms: '',
    furnishing: 'Unfurnished',
    availability: 'Ready to Move',
    ownerName: 'S. Ramesh Babu',
    contact: '9440778899',
    mapsUrl: 'https://maps.google.com/?q=Korlagunta+Tirupati',
    youtubeUrl: '',
    description: 'High-visibility ground floor commercial shop suitable for clinic, pharmacy, office, or retail showroom.',
    customFields: {},
    photoUrls: [],
    videoUrl: '',
    createdAt: Date.now() - 1000 * 60 * 440,
    updatedAt: Date.now() - 1000 * 60 * 440,
  },
  {
    id: 'tpt-sample-8',
    uniqueCode: 'RIT-6398',
    sortOrder: 7,
    planDays: 60,
    planStartAt: Date.now() - 2 * DAY_MS,
    name: '5,200 Sq.Ft Commercial Godown / Warehouse',
    category: 'Warehouses (Godown)',
    tenantType: '',
    location: 'Renigunta',
    price: '₹42,000 / month',
    deposit: '3 Months',
    size: '5,200 sq.ft',
    bedrooms: '',
    furnishing: '',
    availability: 'Available Now',
    ownerName: 'V. Narasimha Reddy',
    contact: '9885667788',
    mapsUrl: 'https://maps.google.com/?q=Renigunta+Tirupati',
    youtubeUrl: '',
    description: 'High-ceiling commercial warehouse with heavy vehicle loading bay near Renigunta Junction & Airport Highway.',
    customFields: {},
    photoUrls: [],
    videoUrl: '',
    createdAt: Date.now() - 1000 * 60 * 560,
    updatedAt: Date.now() - 1000 * 60 * 560,
  },
];

// ============================================================================
// 3. HELPER FUNCTIONS (SLUGS, SANITIZATION, DATES, ANALYTICS)
// ============================================================================
function slugifyText(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getCategorySlug(categoryName, tabConfigs = DEFAULT_TAB_CONFIGS) {
  const found = (tabConfigs || DEFAULT_TAB_CONFIGS).find(
    (t) => t.name.toLowerCase() === String(categoryName || '').toLowerCase()
  );
  if (found && found.slug) return found.slug;
  const base = slugifyText(categoryName);
  return base.includes('tirupati') ? base : `${base}-in-tirupati`;
}

function getLocalityCategorySlug(categoryName, localityName) {
  const catBase = slugifyText(categoryName).replace(/-in-tirupati$/, '');
  const locBase = slugifyText(localityName).replace(/-tirupati$/, '');
  return `${catBase}-in-${locBase}-tirupati`;
}

function getPropertySlug(property) {
  const titlePart = slugifyText(property.name || 'property');
  const locPart = slugifyText(property.location || 'tirupati');
  const codePart = slugifyText(property.uniqueCode || property.id || '');
  return `${titlePart}-${locPart}-${codePart}`;
}

function sanitizeGoogleMapsUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    const host = parsed.hostname.toLowerCase();
    const isAllowed =
      host === 'maps.app.goo.gl' ||
      host === 'goo.gl' ||
      host === 'google.com' ||
      host === 'www.google.com' ||
      host === 'maps.google.com' ||
      host.endsWith('.google.com') ||
      host.endsWith('.google.co.in');
    return isAllowed ? parsed.toString() : '';
  } catch (e) {
    return '';
  }
}

function parseYouTubeVideo(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let videoId = '';
    if (host === 'youtu.be') videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') videoId = parsed.searchParams.get('v') || '';
      else if (parsed.pathname.startsWith('/shorts/')) videoId = parsed.pathname.split('/')[2] || '';
      else if (parsed.pathname.startsWith('/embed/')) videoId = parsed.pathname.split('/')[2] || '';
    }
    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
    return {
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch (e) {
    return null;
  }
}

function parsePriceToRupees(priceStr) {
  const s = String(priceStr || '').toLowerCase().replace(/,/g, '').trim();
  if (!s) return null;
  const match = s.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const num = parseFloat(match[1]);
  if (Number.isNaN(num)) return null;
  if (s.includes('cr') || s.includes('crore')) return num * 10000000;
  if (s.includes('lakh') || s.includes('lac')) return num * 100000;
  if (s.includes('k')) return num * 1000;
  return num;
}

function matchesBedroomFilter(property, selectedBhk) {
  if (!selectedBhk || selectedBhk === 'ALL') return true;
  const hay = `${property.bedrooms || ''} ${property.name || ''} ${property.description || ''}`.toLowerCase();
  if (selectedBhk === '1BHK') return /1\s*(rk|bhk|bed)/i.test(hay);
  if (selectedBhk === '2BHK') return /2\s*(bhk|bed)/i.test(hay);
  if (selectedBhk === '3BHK+') return /[3-9]\s*(bhk|bed)/i.test(hay);
  return true;
}

function normalizeAreaName(str) {
  return String(str || '').trim().replace(/\s+/g, ' ');
}

function generateUniquePropertyCode(existingProps = []) {
  const used = new Set(existingProps.map((p) => (p.uniqueCode || '').toUpperCase()));
  for (let i = 0; i < 60; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `RIT-${num}`;
    if (!used.has(code)) return code;
  }
  return `RIT-${Date.now().toString().slice(-5)}`;
}

function getPlanStatus(property) {
  const planDays = Number(property.planDays || 0);
  if (!planDays || planDays <= 0) {
    return { isExpired: false, daysLeft: null, label: 'Unlimited' };
  }
  const startAt = Number(property.planStartAt || property.createdAt || Date.now());
  const expiresAt = startAt + planDays * DAY_MS;
  const remainingMs = expiresAt - Date.now();
  const daysLeft = Math.ceil(remainingMs / DAY_MS);
  if (remainingMs <= 0) {
    return { isExpired: true, daysLeft: 0, label: `Expired (${planDays}d plan)` };
  }
  return { isExpired: false, daysLeft, label: `${daysLeft}d left of ${planDays}d` };
}

function formatIsoDate(timestamp) {
  try {
    return new Date(timestamp || Date.now()).toISOString().split('T')[0];
  } catch (e) {
    return new Date().toISOString().split('T')[0];
  }
}

function formatReadableDate(timestamp) {
  try {
    return new Date(timestamp || Date.now()).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch (e) {
    return '';
  }
}

function getDateKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function recordUniqueDailyVisit() {
  try {
    const todayKey = getDateKey();
    const raw = localStorage.getItem('rit_visitor_stats');
    const stats = raw ? JSON.parse(raw) : {};
    const cutoffMs = Date.now() - 185 * DAY_MS;
    Object.keys(stats).forEach((k) => {
      const ts = Date.parse(k);
      if (!Number.isNaN(ts) && ts < cutoffMs) delete stats[k];
    });
    if (sessionStorage.getItem('rit_counted_day') !== todayKey) {
      stats[todayKey] = (Number(stats[todayKey]) || 0) + 1;
      sessionStorage.setItem('rit_counted_day', todayKey);
      localStorage.setItem('rit_visitor_stats', JSON.stringify(stats));
    }
  } catch (e) {}
}

function getVisitorAnalyticsSummary() {
  try {
    const raw = localStorage.getItem('rit_visitor_stats');
    const stats = raw ? JSON.parse(raw) : {};
    const now = new Date();
    const todayKey = getDateKey(now);
    const todayCount = Number(stats[todayKey]) || 0;
    let weekCount = 0;
    let monthCount = 0;
    let sixMonthTotal = 0;
    const cutoff6M = Date.now() - 183 * DAY_MS;
    Object.entries(stats).forEach(([dateStr, countVal]) => {
      const cnt = Number(countVal) || 0;
      const dt = new Date(`${dateStr}T00:00:00`);
      if (Number.isNaN(dt.getTime())) return;
      const diffDays = Math.floor((now - dt) / DAY_MS);
      if (diffDays >= 0 && diffDays < 7) weekCount += cnt;
      if (dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth()) monthCount += cnt;
      if (dt.getTime() >= cutoff6M) sixMonthTotal += cnt;
    });
    return { stats, todayKey, todayCount, weekCount, monthCount, sixMonthTotal };
  } catch (e) {
    return { stats: {}, todayKey: getDateKey(), todayCount: 0, weekCount: 0, monthCount: 0, sixMonthTotal: 0 };
  }
}

function copyTextFallback(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  const el = document.createElement('input');
  el.value = text;
  document.body.appendChild(el);
  el.select();
  el.setSelectionRange(0, 99999);
  try {
    document.execCommand('copy');
  } catch (e) {}
  document.body.removeChild(el);
}

// ============================================================================
// 4. IMAGE OPTIMIZATION, HERO SLIDE GENERATOR & LEGACY INDEXEDDB READER
// ============================================================================
function optimizeImageFile(file) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const MAX_DIM = 1600;
      let { width, height } = img;
      if (width > MAX_DIM || height > MAX_DIM) {
        if (width > height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => resolve(blob || file), 'image/webp', 0.85);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

function createEditorialHeroSlideUrl(variant) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1440;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 1440, 680);
    if (variant === 0) {
      sky.addColorStop(0, '#102333');
      sky.addColorStop(0.55, '#29495e');
      sky.addColorStop(1, '#6f9d90');
    } else {
      sky.addColorStop(0, '#0f202e');
      sky.addColorStop(0.55, '#1e3c52');
      sky.addColorStop(1, '#5d8e80');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1440, 680);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 680);
    ctx.lineTo(0, 420);
    ctx.quadraticCurveTo(420, 230, 820, 360);
    ctx.quadraticCurveTo(1140, 210, 1440, 320);
    ctx.lineTo(1440, 680);
    ctx.closePath();
    ctx.fill();
    return canvas.toDataURL('image/webp', 0.88);
  } catch (e) {
    return '';
  }
}

function readLegacyIndexedDBData() {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve({ properties: [], banners: [] });
        return;
      }
      const req = indexedDB.open(LEGACY_DB_NAME);
      req.onsuccess = (e) => {
        const idb = e.target.result;
        if (!idb.objectStoreNames.contains(LEGACY_STORE_PROPERTIES)) {
          resolve({ properties: [], banners: [] });
          return;
        }
        const tx = idb.transaction([LEGACY_STORE_PROPERTIES], 'readonly');
        const getAllReq = tx.objectStore(LEGACY_STORE_PROPERTIES).getAll();
        const banners = [];
        getAllReq.onsuccess = () => {
          resolve({ properties: getAllReq.result || [], banners });
        };
        getAllReq.onerror = () => resolve({ properties: [], banners });
      };
      req.onerror = () => resolve({ properties: [], banners: [] });
    } catch (e) {
      resolve({ properties: [], banners: [] });
    }
  });
}

// ============================================================================
// 5. DYNAMIC SEO METADATA, CANONICAL & SCHEMA.ORG JSON-LD ENGINE
// ============================================================================
function useDynamicSeoHead({
  route,
  activeCategoryObj,
  activeLocality,
  activeProperty,
  tabConfigs,
}) {
  useEffect(() => {
    let title = 'Rentals in Tirupati | Houses for Rent, Flats, Plots, Shops & Godowns';
    let description =
      'Find houses for rent in Tirupati for families and bachelors, independent houses for sale, 2BHK & 3BHK flats, open plots, commercial shops, and godowns in Tirupati, Andhra Pradesh.';
    let canonicalPath = '/';
    let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    let ogImage = '';

    const breadcrumbItems = [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    ];
    let listingSchema = null;

    if (route.type === 'category' && activeCategoryObj) {
      canonicalPath = `/${activeCategoryObj.slug}/`;
      title =
        activeCategoryObj.seoTitle ||
        `${activeCategoryObj.name} in Tirupati | Rentals in Tirupati`;
      description =
        activeCategoryObj.seoDescription ||
        `Browse ${activeCategoryObj.name.toLowerCase()} in Tirupati, Andhra Pradesh with photographs, specifications, and direct owner contact details.`;
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: activeCategoryObj.name,
        item: `${SITE_URL}${canonicalPath}`,
      });
    } else if (route.type === 'locality' && activeCategoryObj && activeLocality) {
      const locSlug = getLocalityCategorySlug(activeCategoryObj.name, activeLocality);
      canonicalPath = `/${locSlug}/`;
      title = `${activeCategoryObj.name} in ${activeLocality}, Tirupati | Rentals in Tirupati`;
      description = `Explore ${activeCategoryObj.name.toLowerCase()} in ${activeLocality}, Tirupati. View actual photographs, rent or price details, size, and contact information.`;
      breadcrumbItems.push(
        {
          '@type': 'ListItem',
          position: 2,
          name: activeCategoryObj.name,
          item: `${SITE_URL}/${activeCategoryObj.slug}/`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: `${activeCategoryObj.name} in ${activeLocality}`,
          item: `${SITE_URL}${canonicalPath}`,
        }
      );
    } else if (route.type === 'property') {
      if (!activeProperty || getPlanStatus(activeProperty).isExpired) {
        title = 'Property Listing Unavailable (410) | Rentals in Tirupati';
        description = 'This property listing has expired or is no longer available on Rentals in Tirupati.';
        robots = 'noindex, nofollow';
        canonicalPath = route.pathname || '/';
      } else {
        const propSlug = getPropertySlug(activeProperty);
        canonicalPath = `/property/${propSlug}/`;
        const catSlug = getCategorySlug(activeProperty.category, tabConfigs);
        title = `${activeProperty.name} in ${activeProperty.location}, Tirupati | Rentals in Tirupati`;
        const descParts = [
          `${activeProperty.name} (${activeProperty.category}) located in ${activeProperty.location}, Tirupati.`,
          activeProperty.price ? `Price/Rent: ${activeProperty.price}.` : '',
          activeProperty.size ? `Size: ${activeProperty.size}.` : '',
          activeProperty.description ? activeProperty.description.slice(0, 110) : '',
        ].filter(Boolean);
        description = descParts.join(' ');
        ogImage =
          Array.isArray(activeProperty.photoUrls) && activeProperty.photoUrls[0]
            ? activeProperty.photoUrls[0]
            : '';

        breadcrumbItems.push(
          {
            '@type': 'ListItem',
            position: 2,
            name: activeProperty.category,
            item: `${SITE_URL}/${catSlug}/`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: activeProperty.name,
            item: `${SITE_URL}${canonicalPath}`,
          }
        );

        listingSchema = {
          '@type': 'RealEstateListing',
          name: activeProperty.name,
          description: activeProperty.description || description,
          url: `${SITE_URL}${canonicalPath}`,
          datePosted: formatIsoDate(activeProperty.createdAt),
          dateModified: formatIsoDate(activeProperty.updatedAt || activeProperty.createdAt),
          image: Array.isArray(activeProperty.photoUrls) ? activeProperty.photoUrls : [],
          address: {
            '@type': 'PostalAddress',
            addressLocality: activeProperty.location,
            addressRegion: 'Andhra Pradesh',
            addressCountry: 'IN',
          },
          ...(activeProperty.price
            ? {
                offers: {
                  '@type': 'Offer',
                  priceSpecification: {
                    '@type': 'PriceSpecification',
                    priceCurrency: 'INR',
                    description: activeProperty.price,
                  },
                  availability: 'https://schema.org/InStock',
                },
              }
            : {}),
        };
      }
    } else if (route.type === 'services') {
      canonicalPath = '/services/';
      title = 'Tirupati Property & Rental Services Guide | Rentals in Tirupati';
      description =
        'Complete guide to residential rentals for families and bachelors, houses, flats, open plots, shops, and godowns in Tirupati, Andhra Pradesh.';
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: 'Services & Tirupati Guide',
        item: `${SITE_URL}/services/`,
      });
    } else if (route.type === 'about') {
      canonicalPath = '/about-us/';
      title = 'About Us | Rentals in Tirupati';
      description = 'Learn about Rentals in Tirupati, an independent local property listing directory for Tirupati, Andhra Pradesh.';
    } else if (route.type === 'contact') {
      canonicalPath = '/contact-us/';
      title = 'Contact Us | Rentals in Tirupati';
      description = `Contact Rentals in Tirupati via phone or WhatsApp (+91 ${CONTACT_PHONE}) or email (${CONTACT_EMAIL}).`;
    } else if (route.type === 'privacy') {
      canonicalPath = '/privacy-policy/';
      title = 'Privacy Policy | Rentals in Tirupati';
      description = 'Privacy Policy and data handling disclosure for Rentals in Tirupati.';
    } else if (route.type === 'terms') {
      canonicalPath = '/terms-and-conditions/';
      title = 'Terms & Conditions | Rentals in Tirupati';
      description = 'Terms of use, personal enquiry permissions, and due diligence guidelines for Rentals in Tirupati.';
    } else if (route.type === 'not-found') {
      canonicalPath = route.pathname || '/404/';
      title = 'Page Not Found (404) | Rentals in Tirupati';
      description = 'The requested page could not be found on Rentals in Tirupati.';
      robots = 'noindex, nofollow';
    }

    document.title = title;

    const setMetaTag = (attrName, attrValue, content) => {
      let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', robots);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', `${SITE_URL}${canonicalPath}`);
    setMetaTag('property', 'og:type', route.type === 'property' ? 'article' : 'website');
    if (ogImage) setMetaTag('property', 'og:image', ogImage);

    let canonicalEl = document.querySelector('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', `${SITE_URL}${canonicalPath}`);

    const schemaGraph = [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Rentals in Tirupati',
        url: `${SITE_URL}/`,
        email: CONTACT_EMAIL,
        telephone: `+91-${CONTACT_PHONE}`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Tirupati',
          addressRegion: 'Andhra Pradesh',
          addressCountry: 'IN',
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Rentals in Tirupati',
        url: `${SITE_URL}/`,
        inLanguage: 'en-IN',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      },
    ];

    if (listingSchema) schemaGraph.push(listingSchema);

    let ldScript = document.getElementById('rit-dynamic-jsonld');
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'rit-dynamic-jsonld';
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': schemaGraph,
    });
  }, [route, activeCategoryObj, activeLocality, activeProperty, tabConfigs]);
}

// ============================================================================
// 6. BILINGUAL WARNING & TOP SCROLLING OFFERS TICKER
// ============================================================================
function BilingualWarningBox({ compact = false }) {
  return (
    <div
      className={`bg-amber-50/95 border border-amber-300/90 rounded-2xl ${
        compact ? 'p-3.5 text-[11px]' : 'p-4 text-xs'
      } text-amber-950 space-y-2.5 leading-relaxed`}
    >
      <div>
        <span className="font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5 mb-1">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
          Warning (English):
        </span>
        <p>
          Rentals in Tirupati is an independent platform that provides property details only. By viewing listings or contacting owners, users are granted permissions solely for personal use. Before paying any advance, token, or deposit, users must personally verify the property, property permissions, original ownership documents, identity, and agreements. Copying owner phone numbers or using them for commercial purposes without permissions is strictly prohibited.
        </p>
      </div>
      <div className="pt-2.5 border-t border-amber-200/80">
        <span className="font-extrabold text-amber-900 block mb-1">
          హెచ్చరిక (తెలుగు):
        </span>
        <p>
          Rentals in Tirupati కేవలం ప్రాపర్టీ వివరాలు అందించే స్వతంత్ర వేదిక మాత్రమే. ప్రాపర్టీలను చూడటం లేదా యజమానులను సంప్రదించడం ద్వారా, వినియోగదారులకు కేవలం వ్యక్తిగత అవసరాల కోసం మాత్రమే అనుమతులు ఇవ్వబడ్డాయి. ఎటువంటి అడ్వాన్స్, టోకెన్ లేదా డిపాజిట్ చెల్లించే ముందు వినియోగదారులు స్వయంగా ప్రాపర్టీని, ప్రాపర్టీ అనుమతులను, అసలు యాజమాన్య పత్రాలు, గుర్తింపు మరియు అగ్రిమెంట్లను తప్పనిసరిగా నిర్ధారించుకోవాలి. అనుమతులు లేకుండా యజమానుల ఫోన్ నంబర్లను కాపీ చేయడం లేదా వ్యాపార అవసరాలకు ఉపయోగించడం పూర్తిగా నిషేధించబడింది.
        </p>
      </div>
    </div>
  );
}

function TopOffersTickerBar({ tickerConfig, isAdmin, onOpenManager }) {
  const offers = Array.isArray(tickerConfig?.offers)
    ? tickerConfig.offers.filter((o) => o && String(o.text || '').trim() !== '')
    : [];
  const enabled = tickerConfig?.enabled !== false;

  if (!enabled || offers.length === 0) {
    if (!isAdmin) return null;
    return (
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 bg-amber-50/70 px-3.5 py-2 rounded-xl border border-amber-200/80">
        <span className="text-xs font-semibold text-amber-900">
          Top Offers / Ads Scroll Bar is hidden for visitors ({enabled ? '0 offers active' : 'Turned OFF'}).
        </span>
        <button
          type="button"
          onClick={onOpenManager}
          className="inline-flex items-center gap-1.5 bg-[#102333] text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer shrink-0"
        >
          <Megaphone className="w-3.5 h-3.5 text-[#7EB5A6]" />
          Manage Offers Scroll
        </button>
      </div>
    );
  }

  const speedSec = Number(tickerConfig?.speedSeconds) || 26;
  const gapPx = Number(tickerConfig?.gapPx) >= 12 ? Number(tickerConfig.gapPx) : 48;

  const renderSeq = (prefix) =>
    offers.map((offer, idx) => (
      <span
        key={`${prefix}-${offer.id || idx}`}
        style={{ marginRight: `${gapPx}px` }}
        className="inline-flex items-center gap-2 shrink-0 text-xs sm:text-sm font-extrabold text-[#102333]"
      >
        {String(offer.badge || '').trim() !== '' && (
          <span className="bg-[#102333] text-[#7EB5A6] text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md">
            {offer.badge.trim()}
          </span>
        )}
        <span>{offer.text}</span>
      </span>
    ));

  return (
    <div className="mt-3 pt-2.5 border-t border-slate-100">
      <style>{`
        @keyframes ritV2MarqueeRTL {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .rit-v2-marquee-track {
          display: flex;
          width: max-content;
          animation: ritV2MarqueeRTL ${speedSec}s linear infinite;
        }
        .rit-v2-marquee-wrap:hover .rit-v2-marquee-track {
          animation-play-state: paused;
        }
      `}</style>
      <div className="flex items-center gap-2 bg-gradient-to-r from-[#eef6f3] via-[#f6faf8] to-[#eef6f3] border border-[#7EB5A6]/60 rounded-2xl px-3 py-2.5 overflow-hidden">
        <span className="inline-flex items-center gap-1.5 bg-[#102333] text-white text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-xl shrink-0">
          <Megaphone className="w-3.5 h-3.5 text-[#7EB5A6]" />
          <span>Updates</span>
        </span>
        <div className="rit-v2-marquee-wrap relative flex-1 overflow-hidden">
          <div className="rit-v2-marquee-track items-center">
            <div className="flex items-center shrink-0">{renderSeq('a')}</div>
            <div className="flex items-center shrink-0" aria-hidden="true">{renderSeq('b')}</div>
          </div>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenManager}
            className="inline-flex items-center gap-1 bg-[#102333] text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3 h-3 text-[#7EB5A6]" />
            Edit
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 7. EDITORIAL HERO BANNER (Preserved from Version 1)
// ============================================================================
function EditorialHeroBanner({ bannerUrls, isAdmin, onOpenBannerManager, onExploreClick }) {
  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    if (!bannerUrls || bannerUrls.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % bannerUrls.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [bannerUrls]);

  if (!bannerUrls || bannerUrls.length === 0) return null;

  return (
    <section
      aria-label="Tirupati Featured Homes Banner"
      className="relative w-full h-[280px] sm:h-[360px] lg:h-[410px] rounded-3xl overflow-hidden shadow-lg border border-slate-200/80 mb-6 bg-[#102333]"
    >
      {bannerUrls.map((url, idx) => (
        <div
          key={idx}
          className={`absolute inset-0 transition-opacity duration-700 ${
            idx === currentIdx ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
          }`}
        >
          <img
            src={url}
            alt={`Tirupati Featured Homes Banner ${idx + 1}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#102333]/90 via-[#102333]/55 to-transparent" />
        </div>
      ))}

      {bannerUrls.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setCurrentIdx((prev) => (prev - 1 + bannerUrls.length) % bannerUrls.length)}
            aria-label="Previous banner slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/45 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentIdx((prev) => (prev + 1) % bannerUrls.length)}
            aria-label="Next banner slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/45 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      <div className="relative z-10 h-full flex flex-col justify-center px-6 sm:px-12 max-w-2xl">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/80 mb-2">
          TIRUPATI REAL ESTATE &bull; LOCAL HOMES &amp; RENTALS
        </span>
        <h2
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          className="text-4xl sm:text-5xl text-white font-normal leading-tight"
        >
          Find your place,
          <span className="block italic text-[#f2f6f5]">in Tirupati.</span>
        </h2>
        <p className="text-xs sm:text-sm text-white/85 mt-3 max-w-md">
          Houses for rent, flats, open plots, commercial shops, and godowns across Tirupati.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex items-center gap-2 bg-[#7EB5A6] text-[#102333] text-xs font-extrabold uppercase px-5 py-3 rounded-xl cursor-pointer"
          >
            Explore Homes <ChevronRight className="w-4 h-4" />
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenBannerManager}
              className="inline-flex items-center gap-1.5 bg-white/15 text-white text-xs font-bold px-4 py-3 rounded-xl border border-white/25 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#7EB5A6]" /> Change Banner Photos
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 8. PROPERTY CARD COMPONENT (With Carousel, Touch Swipe & Admin Ordering)
// ============================================================================
function PropertyCard({
  property,
  isAdmin,
  positionIndex,
  totalInView,
  isPriorityImage,
  onNavigate,
  onMoveOrder,
}) {
  const [slideIndex, setSlideIndex] = useState(0);
  const touchStartX = useRef(0);

  const photoUrls = Array.isArray(property.photoUrls) ? property.photoUrls : [];
  const photoCount = photoUrls.length;
  const hasVideo = Boolean(property.videoUrl) || Boolean(parseYouTubeVideo(property.youtubeUrl));
  const tenantLabel = property.category === 'Houses for Rent' ? property.tenantType : '';
  const propertyHref = `/property/${getPropertySlug(property)}/`;
  const descriptiveAlt = `${property.name} in ${property.location}, Tirupati`;

  const handleSlide = (e, dir) => {
    e.preventDefault();
    e.stopPropagation();
    if (photoCount <= 1) return;
    setSlideIndex((prev) => (prev + dir + photoCount) % photoCount);
  };

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1.5 hover:border-[#7EB5A6] hover:shadow-xl">
      {isAdmin && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-[#102333] text-white px-3 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px]"
        >
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-extrabold bg-white/15 text-[#7EB5A6] px-2 py-0.5 rounded">
              {property.uniqueCode || property.id}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {positionIndex > 0 && (
              <button
                type="button"
                onClick={() => onMoveOrder(property.id, 'top')}
                className="bg-[#7EB5A6] text-[#102333] font-extrabold px-1.5 py-0.5 rounded text-[10px] cursor-pointer"
              >
                #1 Top
              </button>
            )}
            <button
              type="button"
              disabled={positionIndex === 0}
              onClick={() => onMoveOrder(property.id, 'up')}
              className="p-1 rounded bg-white/10 disabled:opacity-30 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={positionIndex >= totalInView - 1}
              onClick={() => onMoveOrder(property.id, 'down')}
              className="p-1 rounded bg-white/10 disabled:opacity-30 cursor-pointer"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onNavigate(propertyHref)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onNavigate(propertyHref);
          }
        }}
        className="flex-1 flex flex-col text-left focus:outline-none cursor-pointer w-full bg-transparent border-0 p-0"
      >
        <div
          onTouchStart={(e) => {
            touchStartX.current = e.changedTouches[0].screenX;
          }}
          onTouchEnd={(e) => {
            const diff = e.changedTouches[0].screenX - touchStartX.current;
            if (Math.abs(diff) > 38 && photoCount > 1) {
              e.preventDefault();
              e.stopPropagation();
              setSlideIndex((prev) =>
                diff < 0 ? (prev + 1) % photoCount : (prev - 1 + photoCount) % photoCount
              );
            }
          }}
          className="relative h-52 bg-slate-100 overflow-hidden"
        >
          {photoCount > 0 ? (
            <img
              src={photoUrls[slideIndex] || photoUrls[0]}
              alt={descriptiveAlt}
              width={640}
              height={420}
              loading={isPriorityImage ? 'eager' : 'lazy'}
              fetchpriority={isPriorityImage ? 'high' : 'auto'}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-100">
              <ImageIcon className="w-9 h-9 mb-1 opacity-60" />
              <span className="text-xs font-medium">No Photo Uploaded</span>
            </div>
          )}

          {photoCount > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => handleSlide(e, -1)}
                aria-label="Previous property photo"
                className="opacity-90 sm:opacity-0 sm:group-hover:opacity-100 absolute left-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-[#102333]/75 hover:bg-[#102333] text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => handleSlide(e, 1)}
                aria-label="Next property photo"
                className="opacity-90 sm:opacity-0 sm:group-hover:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-[#102333]/75 hover:bg-[#102333] text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <span className="bg-white/95 backdrop-blur-xs text-[#102333] text-[11px] font-extrabold px-2.5 py-1 rounded-lg shadow-xs">
              {property.category}
            </span>
            {tenantLabel && (
              <span className="bg-[#102333]/90 text-[#7EB5A6] text-[10px] font-extrabold px-2 py-1 rounded-lg shadow-xs">
                {tenantLabel}
              </span>
            )}
          </div>

          <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
            {hasVideo && (
              <span className="bg-[#102333]/85 text-white text-[11px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                <Play className="w-3 h-3 text-[#7EB5A6] fill-current" />
                Video
              </span>
            )}
            {photoCount > 0 && (
              <span className="bg-[#102333]/85 text-white text-[11px] font-bold px-2 py-0.5 rounded-md">
                {slideIndex + 1} / {photoCount}
              </span>
            )}
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#2d6a5b] font-bold mb-1.5">
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 shrink-0 text-[#4f8f7e]" />
                {property.location}, Tirupati
              </span>
              <span className="text-slate-400 font-medium shrink-0">
                {formatReadableDate(property.updatedAt || property.createdAt)}
              </span>
            </div>

            <h3 className="text-base font-extrabold text-[#102333] group-hover:text-[#2d6a5b] transition-colors line-clamp-1">
              <a
                href={propertyHref}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onNavigate(propertyHref);
                }}
                className="text-inherit hover:underline no-underline"
              >
                {property.name}
              </a>
            </h3>

            <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
              {property.description ||
                `${property.category} in ${property.location}, Tirupati. Open listing page for full details.`}
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-200/70 flex items-center justify-between gap-2">
            <div className="min-w-0">
              {property.price ? (
                <span className="text-sm font-extrabold text-[#102333] block truncate">
                  {property.price}
                </span>
              ) : property.size ? (
                <span className="text-xs font-bold text-slate-600 block truncate">
                  Size: {property.size}
                </span>
              ) : (
                <span className="text-xs font-semibold text-slate-400">
                  {property.location}
                </span>
              )}
            </div>
            <a
              href={propertyHref}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onNavigate(propertyHref);
              }}
              className="shrink-0 text-xs font-bold px-3 py-1 rounded-xl inline-flex items-center gap-1 bg-[#7EB5A6]/20 group-hover:bg-[#102333] text-[#102333] group-hover:text-white transition-colors no-underline"
            >
              View Details
              <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

// ============================================================================
// 9. DEDICATED INDEXABLE INDIVIDUAL PROPERTY PAGE (/property/slug-rit1041/)
// ============================================================================
function PropertyDetailPage({
  property,
  allProperties,
  tabConfigs,
  formFields,
  isAdmin,
  onNavigate,
  onEdit,
  onDelete,
  onRenewPlan,
  onNotify,
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setActiveSlide(0);
    setLightboxOpen(false);
    setConfirmDelete(false);
  }, [property?.id]);

  if (!property) {
    return (
      <section className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 text-center shadow-xs my-6">
        <span className="inline-block text-xs font-extrabold uppercase tracking-widest bg-rose-100 text-rose-800 px-3 py-1 rounded-full mb-3">
          404 &bull; Listing Not Found
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102333]">
          Property Listing Not Found
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          This property URL does not exist or may have been removed by the owner.
        </p>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="mt-6 inline-flex items-center gap-2 bg-[#102333] text-white font-bold text-sm px-6 py-3 rounded-2xl"
        >
          Browse Active Tirupati Properties
        </a>
      </section>
    );
  }

  const planInfo = getPlanStatus(property);
  if (planInfo.isExpired && !isAdmin) {
    return (
      <section className="max-w-2xl mx-auto bg-white rounded-3xl border border-amber-200 p-8 sm:p-12 text-center shadow-xs my-6">
        <span className="inline-block text-xs font-extrabold uppercase tracking-widest bg-amber-100 text-amber-900 px-3 py-1 rounded-full mb-3">
          410 Gone &bull; Listing Expired
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102333]">
          This Property Listing Has Expired
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          The active listing period for this property in {property.location}, Tirupati has ended, so it is no longer open for enquiries.
        </p>
        <a
          href={`/${getCategorySlug(property.category, tabConfigs)}/`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/${getCategorySlug(property.category, tabConfigs)}/`);
          }}
          className="mt-6 inline-flex items-center gap-2 bg-[#102333] text-white font-bold text-sm px-6 py-3 rounded-2xl"
        >
          View Active {property.category} in Tirupati
        </a>
      </section>
    );
  }

  const photoUrls = Array.isArray(property.photoUrls) ? property.photoUrls : [];
  const totalPhotos = photoUrls.length;
  const catSlug = getCategorySlug(property.category, tabConfigs);
  const safeMapsHref = sanitizeGoogleMapsUrl(property.mapsUrl);
  const ytVideo = parseYouTubeVideo(property.youtubeUrl);
  const fieldMap = new Map();
  (formFields || DEFAULT_FORM_FIELDS).forEach((f) => fieldMap.set(f.key, f));
  const isFieldVisible = (key) => {
    const cfg = fieldMap.get(key);
    return cfg ? cfg.visible !== false : true;
  };

  const specs = [];
  const getVal = (key) => property[key] || (property.customFields && property.customFields[key]) || '';
  if (isFieldVisible('price') && getVal('price')) specs.push({ label: 'Rent / Price', value: getVal('price') });
  if (isFieldVisible('deposit') && getVal('deposit')) specs.push({ label: 'Deposit', value: getVal('deposit') });
  if (isFieldVisible('size') && getVal('size')) specs.push({ label: 'Property Size', value: getVal('size') });
  if (isFieldVisible('bedrooms') && getVal('bedrooms')) specs.push({ label: 'Configuration', value: getVal('bedrooms') });
  if (isFieldVisible('furnishing') && getVal('furnishing')) specs.push({ label: 'Furnishing', value: getVal('furnishing') });
  if (isFieldVisible('availability') && getVal('availability')) specs.push({ label: 'Availability', value: getVal('availability') });

  (formFields || DEFAULT_FORM_FIELDS).forEach((f) => {
    if (!f.isBuiltIn && f.visible !== false && property.customFields && property.customFields[f.key]) {
      specs.push({ label: f.label, value: property.customFields[f.key] });
    }
  });

  if (specs.length === 0) {
    specs.push({ label: 'Category', value: property.category });
    if (property.category === 'Houses for Rent' && property.tenantType) {
      specs.push({ label: 'Available For', value: property.tenantType });
    }
    specs.push({ label: 'Location', value: `${property.location}, Tirupati` });
    if (isAdmin) {
      specs.push({ label: 'Property Code', value: property.uniqueCode || property.id });
    }
    specs.push({ label: 'Listed Date', value: formatReadableDate(property.updatedAt || property.createdAt) });
  }

  const relatedProperties = allProperties
    .filter(
      (p) =>
        p.id !== property.id &&
        !getPlanStatus(p).isExpired &&
        (p.category === property.category ||
          p.location.toLowerCase() === property.location.toLowerCase())
    )
    .slice(0, 3);

  const handleCopyContact = () => {
    if (!property.contact) return;
    copyTextFallback(property.contact);
    setCopied(true);
    onNotify(`Copied contact number: ${property.contact}`);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => onNavigate(`/${catSlug}/`)}
          className="inline-flex items-center gap-1.5 bg-white hover:bg-[#102333] text-[#102333] hover:text-white text-xs font-extrabold px-4 py-2 rounded-xl border border-slate-200 shadow-2xs transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to {property.category}
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-100 bg-[#f8faf9]">
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#102333] text-white">
              {property.category}
            </span>
            {property.category === 'Houses for Rent' && (
              <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#7EB5A6]/25 text-[#102333]">
                {property.tenantType || 'For Families'}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#2d6a5b]">
              <MapPin className="w-3.5 h-3.5" />
              {property.location}, Tirupati, Andhra Pradesh
            </span>
            <span className="text-xs text-slate-400">
              Last updated: {formatReadableDate(property.updatedAt || property.createdAt)}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102333] leading-tight">
              {property.name}
            </h1>
            {isFieldVisible('price') && property.price && (
              <div className="text-xl sm:text-2xl font-extrabold text-[#2d6a5b] shrink-0">
                {property.price}
              </div>
            )}
          </div>
        </div>

        {isAdmin && (
          <div className="px-6 py-3 bg-[#102333] text-white flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-mono font-extrabold text-[#7EB5A6]">
                Code: {property.uniqueCode || property.id}
              </span>
              <span className="px-2 py-0.5 rounded bg-white/10">{planInfo.label}</span>
            </div>
            <div className="flex items-center gap-2">
              {planInfo.isExpired && (
                <button
                  type="button"
                  onClick={() => onRenewPlan(property)}
                  className="bg-[#7EB5A6] text-[#102333] font-extrabold px-3 py-1 rounded-lg cursor-pointer"
                >
                  Renew Plan
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(property)}
                className="inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 px-3 py-1 rounded-lg font-bold cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#7EB5A6]" />
                Edit
              </button>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 px-3 py-1 rounded-lg font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onDelete(property)}
                  className="bg-rose-800 px-3 py-1 rounded-lg font-extrabold cursor-pointer"
                >
                  Confirm Move to Bin
                </button>
              )}
            </div>
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-6">
          {totalPhotos > 0 && (
            <div className="space-y-3">
              <div className="relative rounded-2xl bg-[#102333] overflow-hidden border border-slate-200 flex items-center justify-center min-h-[260px] max-h-[460px]">
                <img
                  src={photoUrls[activeSlide]}
                  alt={`${property.name} in ${property.location}, Tirupati - Photograph ${activeSlide + 1}`}
                  width={1200}
                  height={800}
                  loading="eager"
                  fetchpriority="high"
                  onClick={() => setLightboxOpen(true)}
                  className="w-full max-h-[460px] object-contain cursor-zoom-in"
                />

                {totalPhotos > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev - 1 + totalPhotos) % totalPhotos)}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % totalPhotos)}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-3 right-3 bg-black/75 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Full Screen ({activeSlide + 1}/{totalPhotos})
                </button>
              </div>

              {totalPhotos > 1 && (
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {photoUrls.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer ${
                        idx === activeSlide ? 'border-[#102333] ring-2 ring-[#7EB5A6]' : 'border-slate-200'
                      }`}
                    >
                      <img src={url} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {ytVideo && (
            <div className="bg-[#f4f8f7] rounded-2xl p-4 border border-[#7EB5A6]/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <Play className="w-5 h-5 fill-current" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold text-[#102333]">Property Video Tour</h2>
                  <p className="text-xs text-slate-500">Opens directly on YouTube</p>
                </div>
              </div>
              <a
                href={ytVideo.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-[#102333] hover:bg-[#1a364d] text-white text-xs font-bold px-4 py-2.5 rounded-xl shrink-0"
              >
                Watch on YouTube
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {!ytVideo && property.videoUrl && (
            <div className="space-y-2">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                Property Video Tour
              </h2>
              <div className="rounded-2xl overflow-hidden bg-black border border-slate-200">
                <video
                  src={property.videoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-[400px] object-contain mx-auto"
                />
              </div>
            </div>
          )}

          {specs.length > 0 && (
            <section aria-label="Property Specifications">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                Property Specifications
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {specs.map((item) => (
                  <div
                    key={item.label}
                    className="bg-[#f4f8f7] rounded-2xl p-4 border border-[#7EB5A6]/35"
                  >
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {item.label}
                    </span>
                    <span className="block text-sm sm:text-base font-extrabold text-[#102333] mt-1 break-words">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {isFieldVisible('description') && property.description && (
            <section aria-label="Property Description" className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                Property Description &amp; Facilities
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </section>
          )}

          {((isFieldVisible('ownerName') && property.ownerName) ||
            (isFieldVisible('contact') && property.contact) ||
            (isFieldVisible('mapsUrl') && safeMapsHref)) && (
            <section
              aria-label="Contact and Location"
              className="bg-white rounded-2xl p-5 border-2 border-[#7EB5A6]/50 space-y-4"
            >
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#102333]">
                Contact &amp; Location Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isFieldVisible('ownerName') && property.ownerName && (
                  <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Listed By / Owner
                    </span>
                    <span className="text-sm font-extrabold text-[#102333] mt-0.5 block">
                      {property.ownerName}
                    </span>
                  </div>
                )}
                {isFieldVisible('contact') && property.contact && (
                  <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Contact Number
                      </span>
                      <span
                        onClick={handleCopyContact}
                        className="text-sm font-extrabold text-[#102333] mt-0.5 block truncate select-all cursor-pointer"
                      >
                        {property.contact}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyContact}
                      className="shrink-0 inline-flex items-center gap-1.5 bg-[#7EB5A6]/25 hover:bg-[#7EB5A6]/40 text-[#102333] text-xs font-extrabold px-3 py-2 rounded-xl cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                )}
              </div>

              {isFieldVisible('mapsUrl') && safeMapsHref && (
                <div>
                  <a
                    href={safeMapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 bg-[#102333] hover:bg-[#1a364d] text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl transition"
                  >
                    <MapPin className="w-4 h-4 text-[#7EB5A6]" />
                    View Exact Location in Google Maps
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {relatedProperties.length > 0 && (
        <section aria-label="Related Properties in Tirupati" className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#102333]">
              Related Properties in {property.location} &amp; Tirupati
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProperties.map((rel, idx) => (
              <PropertyCard
                key={rel.id}
                property={rel}
                isAdmin={false}
                positionIndex={idx}
                totalInView={relatedProperties.length}
                isPriorityImage={false}
                onNavigate={onNavigate}
                onMoveOrder={() => {}}
              />
            ))}
          </div>
        </section>
      )}

      {lightboxOpen && totalPhotos > 0 && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
          className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-3"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 bg-white/15 text-white text-xs font-bold px-4 py-2 rounded-full cursor-pointer"
          >
            Close &times;
          </button>
          <img
            src={photoUrls[activeSlide]}
            alt={`${property.name} full screen`}
            className="max-w-[96vw] max-h-[88vh] object-contain rounded-lg"
          />
        </div>
      )}
    </article>
  );
}

// ============================================================================
// 10. ADMIN ADD / EDIT PROPERTY MODAL (With Inline Custom Field Builder!)
// ============================================================================
function PropertyFormModal({
  isOpen,
  editingProperty,
  defaultCategory,
  defaultTenantType,
  tabConfigs,
  formFields,
  onSaveFormFields,
  existingProperties,
  existingAreas,
  onClose,
  onSave,
  onNotify,
}) {
  const availableCategories = useMemo(() => {
    const list = (tabConfigs || DEFAULT_TAB_CONFIGS).map((t) => t.name);
    return list.length > 0 ? list : DEFAULT_TAB_CONFIGS.map((t) => t.name);
  }, [tabConfigs]);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Houses for Rent');
  const [tenantType, setTenantType] = useState('For Families');
  const [location, setLocation] = useState('');
  const [planDays, setPlanDays] = useState(30);
  const [resetPlanClock, setResetPlanClock] = useState(false);
  const [uniqueCode, setUniqueCode] = useState('');
  const [fieldValues, setFieldValues] = useState({});
  const [photoItems, setPhotoItems] = useState([]);
  const [existingVideoUrl, setExistingVideoUrl] = useState('');
  const [newVideoFile, setNewVideoFile] = useState(null);
  const [videoError, setVideoError] = useState('');
  const [mapsError, setMapsError] = useState('');
  const [saving, setSaving] = useState(false);

  const [inlineManageOpen, setInlineManageOpen] = useState(false);
  const [quickFieldLabel, setQuickFieldLabel] = useState('');
  const [quickFieldPlaceholder, setQuickFieldPlaceholder] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setVideoError('');
    setMapsError('');
    setResetPlanClock(false);
    setInlineManageOpen(false);
    setQuickFieldLabel('');
    setQuickFieldPlaceholder('');

    if (editingProperty) {
      setName(editingProperty.name || '');
      setCategory(editingProperty.category || availableCategories[0] || 'Houses for Rent');
      setTenantType(editingProperty.tenantType || 'For Families');
      setLocation(editingProperty.location || '');
      setPlanDays(typeof editingProperty.planDays === 'number' ? editingProperty.planDays : 30);
      setUniqueCode(editingProperty.uniqueCode || generateUniquePropertyCode(existingProperties));
      setFieldValues({
        price: editingProperty.price || '',
        deposit: editingProperty.deposit || '',
        size: editingProperty.size || '',
        bedrooms: editingProperty.bedrooms || '',
        furnishing: editingProperty.furnishing || '',
        availability: editingProperty.availability || '',
        ownerName: editingProperty.ownerName || '',
        contact: editingProperty.contact || '',
        mapsUrl: editingProperty.mapsUrl || '',
        youtubeUrl: editingProperty.youtubeUrl || '',
        description: editingProperty.description || '',
        ...(editingProperty.customFields || {}),
      });
      setPhotoItems((editingProperty.photoUrls || []).map((url) => ({ url, preview: url })));
      setExistingVideoUrl(editingProperty.videoUrl || '');
      setNewVideoFile(null);
    } else {
      setName('');
      const initialCat =
        defaultCategory && availableCategories.includes(defaultCategory)
          ? defaultCategory
          : availableCategories[0] || 'Houses for Rent';
      setCategory(initialCat);
      setTenantType(
        initialCat === 'Houses for Rent' && defaultTenantType && defaultTenantType !== 'ALL'
          ? defaultTenantType
          : 'For Families'
      );
      setLocation('');
      setPlanDays(30);
      setUniqueCode(generateUniquePropertyCode(existingProperties));
      setFieldValues({});
      setPhotoItems([]);
      setExistingVideoUrl('');
      setNewVideoFile(null);
    }
  }, [isOpen, editingProperty, defaultCategory, defaultTenantType, availableCategories]);

  if (!isOpen) return null;

  const handleFieldChange = (key, val) => {
    setFieldValues((prev) => ({ ...prev, [key]: val }));
    if (key === 'mapsUrl') setMapsError('');
  };

  const handleQuickAddCustomField = async () => {
    const cleanLabel = normalizeAreaName(quickFieldLabel);
    if (!cleanLabel) return;
    const key = `custom_${cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()
      .toString(36)
      .slice(-4)}`;
    const nextFields = [
      ...(formFields || DEFAULT_FORM_FIELDS),
      {
        key,
        label: cleanLabel,
        placeholder: quickFieldPlaceholder.trim() || `Enter ${cleanLabel}`,
        type: 'text',
        visible: true,
        isBuiltIn: false,
      },
    ];
    await onSaveFormFields(nextFields);
    setQuickFieldLabel('');
    setQuickFieldPlaceholder('');
    onNotify(`Added "${cleanLabel}" field`);
  };

  const handleInlineMoveField = async (idx, dir) => {
    const current = [...(formFields || DEFAULT_FORM_FIELDS)];
    const target = idx + dir;
    if (target < 0 || target >= current.length) return;
    const [item] = current.splice(idx, 1);
    current.splice(target, 0, item);
    await onSaveFormFields(current);
  };

  const handleInlineToggleField = async (key) => {
    const next = (formFields || DEFAULT_FORM_FIELDS).map((f) =>
      f.key === key ? { ...f, visible: f.visible === false } : f
    );
    await onSaveFormFields(next);
  };

  const handleInlineDeleteField = async (key) => {
    const next = (formFields || DEFAULT_FORM_FIELDS).filter((f) => f.key !== key);
    await onSaveFormFields(next);
    onNotify('Removed custom field');
  };

  const handlePhotosChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = MAX_PHOTOS - photoItems.length;
    if (remaining <= 0) {
      onNotify('Maximum 10 photos allowed per property');
      e.target.value = '';
      return;
    }
    const added = [];
    for (const file of files.slice(0, remaining)) {
      if (ALLOWED_IMAGE_TYPES.includes(file.type)) {
        const compressedBlob = await optimizeImageFile(file);
        added.push({
          blob: compressedBlob,
          preview: URL.createObjectURL(compressedBlob),
        });
      } else {
        onNotify(`Skipped "${file.name}" — only JPG, PNG, WebP allowed`);
      }
    }
    setPhotoItems((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleVideoChange = (e) => {
    const file = e.target.files && e.target.files[0];
    setVideoError('');
    if (!file) return;
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setVideoError('Only MP4, WebM, or MOV video files are allowed.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setVideoError('Maximum allowed video size is 100 MB.');
      e.target.value = '';
      return;
    }
    setNewVideoFile(file);
  };

  const handleSetCoverPhoto = (idx) => {
    if (idx <= 0 || idx >= photoItems.length) return;
    setPhotoItems((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(idx, 1);
      next.unshift(chosen);
      return next;
    });
    onNotify('Updated cover photograph');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanLoc = normalizeAreaName(location);
    if (!cleanName || !cleanLoc) return;

    const rawMaps = String(fieldValues.mapsUrl || '').trim();
    if (rawMaps && !sanitizeGoogleMapsUrl(rawMaps)) {
      setMapsError('Please enter a valid Google Maps link (https://maps.app.goo.gl/... or https://maps.google.com/...)');
      return;
    }

    setSaving(true);
    try {
      const now = Date.now();
      const propId = editingProperty
        ? editingProperty.id
        : `tpt-${now}-${Math.random().toString(36).slice(2, 7)}`;

      const finalPhotoUrls = [];
      const seoBaseName = `${slugifyText(cleanName)}-${slugifyText(cleanLoc)}-tirupati`;

      for (let i = 0; i < photoItems.length; i++) {
        const item = photoItems[i];
        if (item.url) {
          finalPhotoUrls.push(item.url);
        } else if (item.blob && storage) {
          try {
            const imgPath = `artifacts/${appId}/public/properties/${propId}/${seoBaseName}-${i + 1}-${Date.now()}.webp`;
            const sRef = storageRef(storage, imgPath);
            await uploadBytes(sRef, item.blob, { contentType: 'image/webp' });
            const downloadUrl = await getDownloadURL(sRef);
            finalPhotoUrls.push(downloadUrl);
          } catch (uploadErr) {
            if (item.preview) finalPhotoUrls.push(item.preview);
          }
        } else if (item.preview) {
          finalPhotoUrls.push(item.preview);
        }
      }

      let finalVideoUrl = existingVideoUrl;
      if (newVideoFile && storage) {
        try {
          const ext = newVideoFile.name.split('.').pop() || 'mp4';
          const vidPath = `artifacts/${appId}/public/properties/${propId}/${seoBaseName}-tour-${Date.now()}.${ext}`;
          const vRef = storageRef(storage, vidPath);
          await uploadBytes(vRef, newVideoFile, { contentType: newVideoFile.type });
          finalVideoUrl = await getDownloadURL(vRef);
        } catch (vidErr) {
          finalVideoUrl = URL.createObjectURL(newVideoFile);
        }
      }

      const customFields = {};
      (formFields || DEFAULT_FORM_FIELDS).forEach((f) => {
        if (!f.isBuiltIn) {
          customFields[f.key] = String(fieldValues[f.key] || '').trim();
        }
      });

      const record = {
        id: propId,
        uniqueCode: uniqueCode || generateUniquePropertyCode(existingProperties),
        sortOrder:
          editingProperty && typeof editingProperty.sortOrder === 'number'
            ? editingProperty.sortOrder
            : -now,
        planDays: Number(planDays) || 0,
        planStartAt: editingProperty
          ? resetPlanClock
            ? now
            : editingProperty.planStartAt || editingProperty.createdAt || now
          : now,
        name: cleanName,
        category,
        tenantType: category === 'Houses for Rent' ? tenantType : '',
        location: cleanLoc,
        price: String(fieldValues.price || '').trim(),
        deposit: String(fieldValues.deposit || '').trim(),
        size: String(fieldValues.size || '').trim(),
        bedrooms: String(fieldValues.bedrooms || '').trim(),
        furnishing: String(fieldValues.furnishing || '').trim(),
        availability: String(fieldValues.availability || '').trim(),
        ownerName: String(fieldValues.ownerName || '').trim(),
        contact: String(fieldValues.contact || '').trim(),
        mapsUrl: sanitizeGoogleMapsUrl(rawMaps),
        youtubeUrl: String(fieldValues.youtubeUrl || '').trim(),
        description: String(fieldValues.description || '').trim(),
        customFields,
        photoUrls: finalPhotoUrls,
        videoUrl: finalVideoUrl || '',
        createdAt: editingProperty ? editingProperty.createdAt : now,
        updatedAt: now,
      };

      await onSave(record, Boolean(editingProperty));
      onClose();
    } catch (err) {
      onNotify(`Save failed: ${err.message || 'Check Firebase permissions'}`);
    } finally {
      setSaving(false);
    }
  };

  const allConfiguredFields = formFields || DEFAULT_FORM_FIELDS;
  const visibleDynamicFields = allConfiguredFields.filter((f) => f.visible !== false);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
    >
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 bg-[#102333] text-white shrink-0">
          <div>
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <span>{editingProperty ? 'Edit Property' : 'Publish New Property'}</span>
              <span className="text-xs font-mono bg-white/15 text-[#7EB5A6] px-2 py-0.5 rounded-md">
                {uniqueCode}
              </span>
            </h3>
            <p className="text-xs text-white/75 mt-0.5">
              Generates permanent SEO URL &amp; updates live cloud database automatically
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Property Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Spacious 2BHK Independent Portion"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#7EB5A6]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Area / Locality (Tirupati) *
              </label>
              <input
                type="text"
                required
                list="rit-areas-list"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Alipiri Road, MR Palli"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <datalist id="rit-areas-list">
                {(existingAreas || []).map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>

            {category === 'Houses for Rent' && (
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  Available For
                </label>
                <select
                  value={tenantType}
                  onChange={(e) => setTenantType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="For Families">For Families</option>
                  <option value="For Bachelors">For Bachelors</option>
                  <option value="None (Suitable for Both / All)">
                    None (Suitable for Both / All)
                  </option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Listing Plan
              </label>
              <select
                value={planDays}
                onChange={(e) => setPlanDays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value={30}>30 Days Plan</option>
                <option value={45}>45 Days Plan</option>
                <option value={60}>60 Days Plan</option>
                <option value={90}>90 Days Plan</option>
                <option value={0}>Unlimited</option>
              </select>
              {editingProperty && (
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 mt-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resetPlanClock}
                    onChange={(e) => setResetPlanClock(e.target.checked)}
                  />
                  Reset plan timer from today
                </label>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Property Details &amp; Custom Fields
              </span>
              <button
                type="button"
                onClick={() => setInlineManageOpen((v) => !v)}
                className="text-xs font-bold text-[#2d6a5b] hover:underline cursor-pointer"
              >
                {inlineManageOpen ? 'Hide Field Manager' : '+ Manage / Add Custom Field'}
              </button>
            </div>

            {inlineManageOpen && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#f4f8f7] border border-[#7EB5A6]/40 space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={quickFieldLabel}
                    onChange={(e) => setQuickFieldLabel(e.target.value)}
                    placeholder="Field name (e.g., Facing, Floor)"
                    className="flex-1 min-w-[140px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={quickFieldPlaceholder}
                    onChange={(e) => setQuickFieldPlaceholder(e.target.value)}
                    placeholder="Placeholder hint"
                    className="flex-1 min-w-[140px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddCustomField}
                    className="bg-[#102333] text-white text-xs font-bold px-3.5 py-1.5 rounded-xl cursor-pointer"
                  >
                    Add Field
                  </button>
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {allConfiguredFields.map((f, idx) => (
                    <div
                      key={f.key}
                      className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    >
                      <span className="font-bold truncate">{f.label}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleInlineMoveField(idx, -1)}
                          className="p-0.5 rounded hover:bg-slate-100 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInlineMoveField(idx, 1)}
                          className="p-0.5 rounded hover:bg-slate-100 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInlineToggleField(f.key)}
                          className="px-1.5 py-0.5 rounded bg-slate-100 font-bold text-[10px] cursor-pointer"
                        >
                          {f.visible === false ? 'Show' : 'Hide'}
                        </button>
                        {!f.isBuiltIn && (
                          <button
                            type="button"
                            onClick={() => handleInlineDeleteField(f.key)}
                            className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-bold text-[10px] cursor-pointer"
                          >
                            Del
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleDynamicFields.map((f) => (
                <div
                  key={f.key}
                  className={
                    f.type === 'textarea' || f.key === 'mapsUrl' || f.key === 'youtubeUrl'
                      ? 'sm:col-span-2'
                      : ''
                  }
                >
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    {f.label}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={fieldValues[f.key] || ''}
                      onChange={(e) => handleFieldChange(f.key, e.target.value)}
                      placeholder={f.placeholder}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  ) : (
                    <input
                      type={f.type || 'text'}
                      value={fieldValues[f.key] || ''}
                      onChange={(e) => handleFieldChange(f.key, e.target.value)}
                      placeholder={f.placeholder}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  )}
                  {f.key === 'mapsUrl' && mapsError && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">{mapsError}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#f4f8f7] p-4 rounded-2xl border border-[#7EB5A6]/40 space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#102333]">
              <span>PROPERTY PHOTOGRAPHS (AUTO-COMPRESSED WEBP, MAX 10)</span>
              <span className="text-[#2d6a5b]">
                {photoItems.length} / {MAX_PHOTOS}
              </span>
            </div>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotosChange}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#102333] file:text-white cursor-pointer"
            />
            {photoItems.length > 0 && (
              <div className="grid grid-cols-5 gap-2 pt-2">
                {photoItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="relative rounded-xl overflow-hidden border border-slate-300 aspect-square bg-slate-100"
                  >
                    <img
                      src={item.preview || item.url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center text-[10px] cursor-pointer"
                    >
                      &times;
                    </button>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSetCoverPhoto(idx)}
                        className="absolute bottom-1 left-1 bg-[#102333]/85 text-white text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        Cover
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
            <label className="block text-xs font-extrabold text-[#102333]">
              PROPERTY VIDEO TOUR (MP4/WEBM/MOV, MAX 100 MB)
            </label>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              onChange={handleVideoChange}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#102333] file:text-white cursor-pointer"
            />
            {videoError && <p className="text-[11px] font-semibold text-rose-600">{videoError}</p>}
            {(existingVideoUrl || newVideoFile) && (
              <div className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-xl border border-slate-200">
                <span className="font-bold truncate">
                  {newVideoFile ? newVideoFile.name : 'Current uploaded video attached'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setNewVideoFile(null);
                    setExistingVideoUrl('');
                  }}
                  className="text-rose-600 font-bold cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl text-sm font-extrabold bg-[#7EB5A6] hover:bg-[#6ca696] text-[#102333] shadow-sm cursor-pointer disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingProperty
                ? 'Save Changes'
                : 'Publish Property'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 11. POPUP PROPERTY DETAIL MODAL (Dark #102333 Header, No Scroll-Jump!)
// ============================================================================
function PropertyDetailModal({
  property,
  formFields,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
  onRenewPlan,
  onNotify,
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setActiveSlide(0);
    setLightboxOpen(false);
    setConfirmDelete(false);
  }, [property?.id]);

  if (!property) return null;

  const photoUrls = Array.isArray(property.photoUrls) ? property.photoUrls : [];
  const totalPhotos = photoUrls.length;
  const safeMapsHref = sanitizeGoogleMapsUrl(property.mapsUrl);
  const ytVideo = parseYouTubeVideo(property.youtubeUrl);
  const planInfo = getPlanStatus(property);

  const fieldMap = new Map();
  (formFields || DEFAULT_FORM_FIELDS).forEach((f) => fieldMap.set(f.key, f));
  const isFieldVisible = (key) => {
    const cfg = fieldMap.get(key);
    return cfg ? cfg.visible !== false : true;
  };

  const specs = [];
  const getVal = (key) =>
    property[key] || (property.customFields && property.customFields[key]) || '';
  if (isFieldVisible('price') && getVal('price'))
    specs.push({ label: 'Rent / Price', value: getVal('price') });
  if (isFieldVisible('deposit') && getVal('deposit'))
    specs.push({ label: 'Deposit', value: getVal('deposit') });
  if (isFieldVisible('size') && getVal('size'))
    specs.push({ label: 'Property Size', value: getVal('size') });
  if (isFieldVisible('bedrooms') && getVal('bedrooms'))
    specs.push({ label: 'Configuration', value: getVal('bedrooms') });
  if (isFieldVisible('furnishing') && getVal('furnishing'))
    specs.push({ label: 'Furnishing', value: getVal('furnishing') });
  if (isFieldVisible('availability') && getVal('availability'))
    specs.push({ label: 'Availability', value: getVal('availability') });

  (formFields || DEFAULT_FORM_FIELDS).forEach((f) => {
    if (
      !f.isBuiltIn &&
      f.visible !== false &&
      property.customFields &&
      property.customFields[f.key]
    ) {
      specs.push({ label: f.label, value: property.customFields[f.key] });
    }
  });

  if (specs.length === 0) {
    specs.push({ label: 'Category', value: property.category });
    if (property.category === 'Houses for Rent' && property.tenantType) {
      specs.push({ label: 'Available For', value: property.tenantType });
    }
    specs.push({ label: 'Location', value: `${property.location}, Tirupati` });
    if (isAdmin) {
      specs.push({ label: 'Property Code', value: property.uniqueCode || property.id });
    }
    specs.push({
      label: 'Listed Date',
      value: formatReadableDate(property.updatedAt || property.createdAt),
    });
  }

  const handleCopyContact = () => {
    if (!property.contact) return;
    copyTextFallback(property.contact);
    setCopied(true);
    onNotify(`Copied contact number: ${property.contact}`);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
    >
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-start justify-between gap-3 px-6 py-4 bg-[#102333] text-white shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-white/15 text-[#7EB5A6]">
                {property.category}
              </span>
              {property.category === 'Houses for Rent' && (
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#7EB5A6]/25 text-white">
                  {property.tenantType || 'For Families'}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#7EB5A6]">
                <MapPin className="w-3.5 h-3.5" />
                {property.location}, Tirupati
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white leading-tight truncate">
              {property.name}
            </h2>
            {isFieldVisible('price') && property.price && (
              <p className="text-sm font-extrabold text-[#7EB5A6] mt-0.5">{property.price}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close property details"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {totalPhotos > 0 && (
            <div className="space-y-3">
              <div className="relative rounded-2xl bg-[#102333] overflow-hidden border border-slate-200 flex items-center justify-center min-h-[240px] max-h-[400px]">
                <img
                  src={photoUrls[activeSlide]}
                  alt={`${property.name} - Photo ${activeSlide + 1}`}
                  onClick={() => setLightboxOpen(true)}
                  className="w-full max-h-[400px] object-contain cursor-zoom-in"
                />
                {totalPhotos > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev - 1 + totalPhotos) % totalPhotos)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % totalPhotos)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-3 right-3 bg-black/75 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Full Screen ({activeSlide + 1}/{totalPhotos})
                </button>
              </div>
              {totalPhotos > 1 && (
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {photoUrls.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer ${
                        idx === activeSlide
                          ? 'border-[#102333] ring-2 ring-[#7EB5A6]'
                          : 'border-slate-200'
                      }`}
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {ytVideo && (
            <div className="bg-[#f4f8f7] rounded-2xl p-3.5 border border-[#7EB5A6]/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-current" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#102333]">Property Video Tour</h3>
                  <p className="text-[11px] text-slate-500">Opens directly on YouTube</p>
                </div>
              </div>
              <a
                href={ytVideo.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-[#102333] hover:bg-[#1a364d] text-white text-xs font-bold px-4 py-2 rounded-xl shrink-0"
              >
                Watch on YouTube
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {!ytVideo && property.videoUrl && (
            <video
              src={property.videoUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[340px] rounded-2xl bg-black"
            />
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {specs.map((item) => (
              <div
                key={item.label}
                className="bg-[#f4f8f7] rounded-2xl p-3.5 border border-[#7EB5A6]/35"
              >
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {item.label}
                </span>
                <span className="block text-sm font-extrabold text-[#102333] mt-1 break-words">
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          {isFieldVisible('description') && property.description && (
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Property Description &amp; Facilities
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>
          )}

          {((isFieldVisible('ownerName') && property.ownerName) ||
            (isFieldVisible('contact') && property.contact) ||
            (isFieldVisible('mapsUrl') && safeMapsHref)) && (
            <div className="bg-white rounded-2xl p-4 border-2 border-[#7EB5A6]/50 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#102333]">
                Contact &amp; Location Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isFieldVisible('ownerName') && property.ownerName && (
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <span className="block text-[11px] font-bold uppercase text-slate-400">
                      Listed By / Owner
                    </span>
                    <span className="text-sm font-extrabold text-[#102333] mt-0.5 block">
                      {property.ownerName}
                    </span>
                  </div>
                )}
                {isFieldVisible('contact') && property.contact && (
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase text-slate-400">
                        Contact Number
                      </span>
                      <span
                        onClick={handleCopyContact}
                        className="text-sm font-extrabold text-[#102333] mt-0.5 block truncate select-all cursor-pointer"
                      >
                        {property.contact}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyContact}
                      className="shrink-0 inline-flex items-center gap-1.5 bg-[#7EB5A6]/25 hover:bg-[#7EB5A6]/40 text-[#102333] text-xs font-extrabold px-3 py-2 rounded-xl cursor-pointer"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                )}
              </div>
              {isFieldVisible('mapsUrl') && safeMapsHref && (
                <a
                  href={safeMapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#102333] hover:bg-[#1a364d] text-white text-xs font-bold px-4 py-2.5 rounded-xl"
                >
                  <MapPin className="w-4 h-4 text-[#7EB5A6]" />
                  View Exact Location in Google Maps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {isAdmin ? (
            <>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-extrabold text-[#102333]">
                  Code: {property.uniqueCode || property.id}
                </span>
                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-bold text-slate-600">
                  {planInfo.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {planInfo.isExpired && (
                  <button
                    type="button"
                    onClick={() => onRenewPlan(property)}
                    className="bg-[#7EB5A6] text-[#102333] text-xs font-extrabold px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    Renew Plan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(property)}
                  className="inline-flex items-center gap-1 bg-[#102333] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#7EB5A6]" />
                  Edit Property
                </button>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDelete(property)}
                    className="bg-rose-800 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    Confirm Move to Bin
                  </button>
                )}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="ml-auto bg-[#102333] text-white text-xs font-bold px-5 py-2 rounded-xl cursor-pointer"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {lightboxOpen && totalPhotos > 0 && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
          className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-3"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 bg-white/15 text-white text-xs font-bold px-4 py-2 rounded-full cursor-pointer"
          >
            Close &times;
          </button>
          <img
            src={photoUrls[activeSlide]}
            alt=""
            className="max-w-[96vw] max-h-[88vh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 12. ADMIN MANAGER MODALS (Fields, Tabs, Offers Ticker, Banner, Analytics, Bin)
// ============================================================================
function FormFieldsManagerModal({ isOpen, formFields, onClose, onSaveFields, onNotify }) {
  const [newLabel, setNewLabel] = useState('');
  const [newPlaceholder, setNewPlaceholder] = useState('');
  if (!isOpen) return null;
  const fields = formFields || DEFAULT_FORM_FIELDS;

  const handleAdd = async (e) => {
    e.preventDefault();
    const clean = normalizeAreaName(newLabel);
    if (!clean) return;
    const key = `custom_${clean.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()
      .toString(36)
      .slice(-4)}`;
    await onSaveFields([
      ...fields,
      {
        key,
        label: clean,
        placeholder: newPlaceholder.trim() || `Enter ${clean}`,
        type: 'text',
        visible: true,
        isBuiltIn: false,
      },
    ]);
    setNewLabel('');
    setNewPlaceholder('');
    onNotify(`Added custom field "${clean}"`);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
    >
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#102333] text-white">
          <h3 className="text-base font-extrabold">Manage Property Form Fields</h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Field name (e.g., Facing, Floor)"
              className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border text-sm"
            />
            <input
              type="text"
              value={newPlaceholder}
              onChange={(e) => setNewPlaceholder(e.target.value)}
              placeholder="Placeholder hint"
              className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border text-sm"
            />
            <button
              type="submit"
              className="bg-[#7EB5A6] text-[#102333] font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer"
            >
              + Add
            </button>
          </form>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {fields.map((f) => (
              <div
                key={f.key}
                className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border text-xs"
              >
                <span className="font-bold">{f.label}</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveFields(
                        fields.map((x) =>
                          x.key === f.key ? { ...x, visible: x.visible === false } : x
                        )
                      )
                    }
                    className="px-2 py-1 rounded bg-white border font-bold cursor-pointer"
                  >
                    {f.visible === false ? 'Show' : 'Hide'}
                  </button>
                  {!f.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => onSaveFields(fields.filter((x) => x.key !== f.key))}
                      className="px-2 py-1 rounded bg-rose-50 text-rose-600 font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoryTabsManagerModal({ isOpen, tabConfigs, onClose, onUpdateTabConfigs, onNotify }) {
  const [newTab, setNewTab] = useState('');
  if (!isOpen) return null;
  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
    >
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#102333] text-white">
          <h3 className="text-base font-extrabold">Manage Category Tabs</h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = normalizeAreaName(newTab);
              if (!clean) return;
              onUpdateTabConfigs([
                ...tabConfigs,
                {
                  id: clean,
                  name: clean,
                  slug: `${slugifyText(clean)}-in-tirupati`,
                  visible: true,
                  isBuiltIn: false,
                },
              ]);
              setNewTab('');
              onNotify(`Added "${clean}"`);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newTab}
              onChange={(e) => setNewTab(e.target.value)}
              placeholder="New Category (e.g., PG / Hostels)"
              className="flex-1 px-3 py-2 rounded-xl border text-sm"
            />
            <button
              type="submit"
              className="bg-[#7EB5A6] text-[#102333] font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer"
            >
              + Add Tab
            </button>
          </form>
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {tabConfigs.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border text-xs"
              >
                <span className="font-bold">{t.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTabConfigs(
                      tabConfigs.map((x) =>
                        x.id === t.id ? { ...x, visible: x.visible === false } : x
                      )
                    )
                  }
                  className="px-2 py-1 rounded bg-white border font-bold cursor-pointer"
                >
                  {t.visible === false ? 'Show' : 'Hide'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function OffersTickerManagerModal({ isOpen, tickerConfig, onClose, onSaveTicker, onNotify }) {
  const [newBadge, setNewBadge] = useState('');
  const [newText, setNewText] = useState('');
  const [editingIdx, setEditingIdx] = useState(null);

  if (!isOpen) return null;
  const offers = Array.isArray(tickerConfig?.offers) ? tickerConfig.offers : [];
  const enabled = tickerConfig?.enabled !== false;
  const speedSeconds = Number(tickerConfig?.speedSeconds) || 26;
  const gapPx = Number(tickerConfig?.gapPx) || 48;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newText.trim()) return;
    if (editingIdx !== null && offers[editingIdx]) {
      const updated = offers.map((o, i) =>
        i === editingIdx ? { ...o, badge: newBadge.trim(), text: newText.trim() } : o
      );
      onSaveTicker({ ...tickerConfig, enabled: true, offers: updated });
      setEditingIdx(null);
      onNotify('Updated scrolling message');
    } else {
      onSaveTicker({
        ...tickerConfig,
        enabled: true,
        offers: [
          ...offers,
          { id: `off-${Date.now()}`, badge: newBadge.trim(), text: newText.trim() },
        ],
      });
      onNotify('Added scrolling update');
    }
    setNewBadge('');
    setNewText('');
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
    >
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#102333] text-white">
          <h3 className="text-base font-extrabold">Top Updates &amp; Scrolling Controls</h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs">
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) =>
                  onSaveTicker({ ...tickerConfig, enabled: e.target.checked })
                }
              />
              Show Scroll Bar
            </label>
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Scroll Duration
              </span>
              <select
                value={speedSeconds}
                onChange={(e) =>
                  onSaveTicker({ ...tickerConfig, speedSeconds: Number(e.target.value) })
                }
                className="w-full px-2 py-1.5 rounded-lg border bg-white font-bold"
              >
                <option value={38}>Slow (38s)</option>
                <option value={26}>Medium (26s)</option>
                <option value={15}>Fast (15s)</option>
              </select>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Gap Spacing
              </span>
              <select
                value={gapPx}
                onChange={(e) =>
                  onSaveTicker({ ...tickerConfig, gapPx: Number(e.target.value) })
                }
                className="w-full px-2 py-1.5 rounded-lg border bg-white font-bold"
              >
                <option value={28}>Compact (28px)</option>
                <option value={48}>Medium (48px)</option>
                <option value={84}>Wide (84px)</option>
                <option value={140}>Extra Wide (140px)</option>
                <option value={220}>Huge (220px)</option>
              </select>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newBadge}
              onChange={(e) => setNewBadge(e.target.value)}
              placeholder="Optional label (e.g., IMPORTANT)"
              className="w-40 px-3 py-2 rounded-xl border text-xs font-bold"
            />
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Message or note..."
              className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border text-sm"
            />
            <button
              type="submit"
              className="bg-[#102333] text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
            >
              {editingIdx !== null ? 'Save Changes' : 'Add'}
            </button>
            {editingIdx !== null && (
              <button
                type="button"
                onClick={() => {
                  setEditingIdx(null);
                  setNewBadge('');
                  setNewText('');
                }}
                className="text-xs font-bold text-slate-500 px-2 cursor-pointer"
              >
                Cancel
              </button>
            )}
          </form>

          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {offers.length === 0 ? (
              <p className="text-xs text-slate-400">No scrolling updates yet.</p>
            ) : (
              offers.map((o, idx) => (
                <div
                  key={o.id || idx}
                  className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-2 rounded-xl border text-xs"
                >
                  <span className="font-bold truncate">
                    {o.badge ? `[${o.badge}] ` : ''}
                    {o.text}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIdx(idx);
                        setNewBadge(o.badge || '');
                        setNewText(o.text || '');
                      }}
                      className="text-[#2d6a5b] font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveTicker({
                          ...tickerConfig,
                          offers: offers.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-600 font-bold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function BannerManagerModal({ isOpen, onClose, onSaveBanners, onResetDefault, onNotify }) {
  if (!isOpen) return null;
  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 8);
    const urls = [];
    for (const f of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(f.type)) continue;
      const blob = await optimizeImageFile(f);
      if (storage) {
        try {
          const sRef = storageRef(
            storage,
            `artifacts/${appId}/public/banners/banner-${Date.now()}-${Math.random()
              .toString(36)
              .slice(2, 6)}.webp`
          );
          await uploadBytes(sRef, blob, { contentType: 'image/webp' });
          urls.push(await getDownloadURL(sRef));
        } catch (err) {
          urls.push(URL.createObjectURL(blob));
        }
      } else {
        urls.push(URL.createObjectURL(blob));
      }
    }
    if (urls.length > 0) {
      await onSaveBanners(urls);
      onClose();
    } else {
      onNotify('Please select valid image files');
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
    >
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#102333] text-white">
          <h3 className="text-base font-extrabold">Manage Home Hero Banner</h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <input type="file" accept="image/*" multiple onChange={handleFiles} className="block w-full text-xs" />
          <button
            type="button"
            onClick={async () => {
              await onResetDefault();
              onClose();
            }}
            className="text-xs font-bold text-slate-600 underline cursor-pointer"
          >
            Restore Default Slides
          </button>
        </div>
      </div>
    </div>
  );
}

function VisitorAnalyticsModal({ isOpen, onClose }) {
  if (!isOpen) return null;
  const summary = getVisitorAnalyticsSummary();
  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
    >
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#102333] text-white">
          <h3 className="text-base font-extrabold">Visitor Analytics (6 Months)</h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 grid grid-cols-2 gap-3 text-center">
          <div className="bg-[#f4f8f7] p-4 rounded-2xl">
            <span className="block text-[11px] font-bold text-slate-500">Today</span>
            <strong className="text-2xl">{summary.todayCount}</strong>
          </div>
          <div className="bg-[#f4f8f7] p-4 rounded-2xl">
            <span className="block text-[11px] font-bold text-slate-500">This Week</span>
            <strong className="text-2xl">{summary.weekCount}</strong>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl">
            <span className="block text-[11px] font-bold text-slate-500">This Month</span>
            <strong className="text-2xl">{summary.monthCount}</strong>
          </div>
          <div className="bg-[#102333] text-white p-4 rounded-2xl">
            <span className="block text-[11px] font-bold text-white/70">6 Months</span>
            <strong className="text-2xl text-[#7EB5A6]">{summary.sixMonthTotal}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecycleBinModal({
  isOpen,
  deletedProperties,
  onClose,
  onRestoreProperty,
  onPermanentDeleteProperty,
}) {
  if (!isOpen) return null;
  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
    >
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border overflow-hidden max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 bg-[#102333] text-white">
          <h3 className="text-base font-extrabold">
            Recycle Bin ({deletedProperties.length})
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-2.5">
          {deletedProperties.length === 0 ? (
            <p className="text-xs text-slate-400">Recycle Bin is empty.</p>
          ) : (
            deletedProperties.map((entry) => (
              <div
                key={entry.property.id}
                className="flex items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border text-xs"
              >
                <span className="font-bold truncate">{entry.property.name}</span>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestoreProperty(entry)}
                    className="bg-[#7EB5A6] text-[#102333] font-extrabold px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onPermanentDeleteProperty(entry.property.id)}
                    className="text-rose-600 font-bold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 13. MAIN APPLICATION COMPONENT (Rentals in Tirupati V2)
// ============================================================================
export default function App() {
  const [properties, setProperties] = useState(SAMPLE_PROPERTIES);
  const [tabConfigs, setTabConfigs] = useState(DEFAULT_TAB_CONFIGS);
  const [formFields, setFormFields] = useState(DEFAULT_FORM_FIELDS);
  const [tickerConfig, setTickerConfig] = useState(DEFAULT_TICKER_CONFIG);
  const [servicesSections, setServicesSections] = useState(DEFAULT_SERVICES_SECTIONS);
  const [editingServiceIdx, setEditingServiceIdx] = useState(null);
  const [serviceDraft, setServiceDraft] = useState({ heading: '', body: '', keywords: '' });
  const [deletedProperties, setDeletedProperties] = useState([]);
  const [bannerUrls, setBannerUrls] = useState(() => [
    createEditorialHeroSlideUrl(0),
    createEditorialHeroSlideUrl(1),
  ]);

  const [activeTab, setActiveTab] = useState('Home');
  const [activeRentSubTab, setActiveRentSubTab] = useState('ALL');
  const [selectedLocation, setSelectedLocation] = useState('ALL');
  const [selectedBhk, setSelectedBhk] = useState('ALL');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPathname, setCurrentPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState(CONTACT_EMAIL);
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [adminError, setAdminError] = useState('');

  const [selectedProperty, setSelectedProperty] = useState(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [fieldsManagerOpen, setFieldsManagerOpen] = useState(false);
  const [tabsManagerOpen, setTabsManagerOpen] = useState(false);
  const [tickerManagerOpen, setTickerManagerOpen] = useState(false);
  const [bannerManagerOpen, setBannerManagerOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [recycleBinOpen, setRecycleBinOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const tapCountRef = useRef(0);
  const tapTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const listingsAnchorRef = useRef(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 3200);
  };

  useEffect(() => {
    recordUniqueDailyVisit();
    try {
      const loadLocal = (key, setter) => {
        const raw = localStorage.getItem(`rit_v2_${key}`);
        if (raw) setter(JSON.parse(raw));
      };
      loadLocal('tabConfigs', setTabConfigs);
      loadLocal('formFields', setFormFields);
      loadLocal('tickerConfig', setTickerConfig);
      loadLocal('servicesSections', setServicesSections);
      loadLocal('deletedProperties', setDeletedProperties);
      loadLocal('bannerUrls', setBannerUrls);
    } catch (e) {}
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (!isAdmin) setAdminLoginOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdmin]);

  useEffect(() => {
    if (!hasValidFirebaseConfig || !auth) {
      readLegacyIndexedDBData().then((data) => {
        if (data.properties && data.properties.length > 0) {
          setProperties(data.properties);
        }
      });
      return;
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user && user.email === CONTACT_EMAIL) {
        setIsAdmin(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!db) return;
    const unsub = onSnapshot(
      collection(db, `artifacts/${appId}/public/data/properties`),
      (snap) => {
        const list = [];
        snap.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
        if (list.length === 0) return;
        list.sort(
          (a, b) =>
            (a.sortOrder ?? 1e15) - (b.sortOrder ?? 1e15) ||
            (b.createdAt || 0) - (a.createdAt || 0)
        );
        setProperties(list);
      },
      (err) => {
        if (!err || err.code !== 'permission-denied') {
          console.warn('Firestore snapshot warning:', err);
        }
      }
    );
    return () => unsub();
  }, []);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminError('');
    const entered = adminPassword.trim();
    if (entered === 'RentIt@2026' || entered === 'RentIT@2026') {
      setIsAdmin(true);
      setAdminLoginOpen(false);
      showToast('Admin Mode Enabled (Testing)');
      return;
    }
    if (!hasValidFirebaseConfig || !auth) {
      setAdminError('Incorrect password. For testing, use RentIt@2026.');
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, adminEmail.trim(), entered);
      setIsAdmin(true);
      setAdminLoginOpen(false);
      showToast('Admin Mode Enabled');
    } catch (err) {
      setAdminError('Invalid email or password.');
    }
  };

  const availableAreas = useMemo(() => {
    const map = new Map();
    properties.forEach((p) => {
      if (p.location)
        map.set(normalizeAreaName(p.location).toLowerCase(), normalizeAreaName(p.location));
    });
    return Array.from(map.values()).sort();
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const rawQ = searchQuery.trim().toLowerCase();
    const compactQ = rawQ.replace(/[^a-z0-9]/g, '');
    const isCodeSearch = /^rit\d{2,6}$/.test(compactQ) || /^\d{4,6}$/.test(compactQ);

    let list = isAdmin ? properties : properties.filter((p) => !getPlanStatus(p).isExpired);

    if (isCodeSearch) {
      return list.filter((p) => {
        const codeCompact = String(p.uniqueCode || p.id || '')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
        return codeCompact.includes(compactQ);
      });
    }

    if (activeTab !== 'Home' && activeTab !== 'Services') {
      list = list.filter((p) => p.category === activeTab);
    }
    if (activeTab === 'Houses for Rent' && activeRentSubTab !== 'ALL') {
      list = list.filter((p) => {
        const tt = p.tenantType || 'For Families';
        return tt === activeRentSubTab || tt === 'None (Suitable for Both / All)';
      });
    }
    if (selectedLocation !== 'ALL') {
      list = list.filter(
        (p) => p.location && p.location.toLowerCase() === selectedLocation.toLowerCase()
      );
    }
    if (selectedBhk !== 'ALL') {
      list = list.filter((p) => matchesBedroomFilter(p, selectedBhk));
    }
    const minVal = minPrice !== '' ? Number(minPrice) : null;
    const maxVal = maxPrice !== '' ? Number(maxPrice) : null;
    if (minVal !== null || maxVal !== null) {
      list = list.filter((p) => {
        const rupees = parsePriceToRupees(p.price);
        if (rupees === null) return false;
        if (minVal !== null && rupees < minVal) return false;
        if (maxVal !== null && rupees > maxVal) return false;
        return true;
      });
    }
    if (rawQ) {
      list = list.filter((p) =>
        `${p.uniqueCode || ''} ${p.name || ''} ${p.location || ''} ${p.description || ''} ${p.price || ''}`
          .toLowerCase()
          .includes(rawQ)
      );
    }
    return list;
  }, [
    properties,
    isAdmin,
    activeTab,
    activeRentSubTab,
    selectedLocation,
    selectedBhk,
    minPrice,
    maxPrice,
    searchQuery,
  ]);

  const handleSaveProperty = async (record, isEdit) => {
    if (db) {
      try {
        await setDoc(doc(db, `artifacts/${appId}/public/data/properties`, record.id), record);
      } catch (err) {
        if (!err || err.code !== 'permission-denied') {
          console.warn('Firestore save warning:', err);
        }
      }
    }
    setProperties((prev) =>
      isEdit ? prev.map((p) => (p.id === record.id ? record : p)) : [record, ...prev]
    );
    showToast(isEdit ? `Updated "${record.name}"` : `Published "${record.name}" (${record.uniqueCode})`);
  };

  const handleMoveOrder = async (propId, direction) => {
    const idx = filteredProperties.findIndex((p) => p.id === propId);
    if (idx === -1) return;
    const target =
      direction === 'top'
        ? 0
        : direction === 'up'
        ? Math.max(0, idx - 1)
        : Math.min(filteredProperties.length - 1, idx + 1);
    if (target === idx) return;

    const nextList = [...properties];
    const aIdx = nextList.findIndex((p) => p.id === filteredProperties[idx].id);
    const bIdx = nextList.findIndex((p) => p.id === filteredProperties[target].id);
    if (aIdx === -1 || bIdx === -1) return;

    const [moved] = nextList.splice(aIdx, 1);
    nextList.splice(bIdx, 0, moved);
    const updated = nextList.map((p, i) => ({ ...p, sortOrder: i }));
    setProperties(updated);

    if (db) {
      try {
        const batch = writeBatch(db);
        updated.forEach((p) => {
          batch.set(doc(db, `artifacts/${appId}/public/data/properties`, p.id), { sortOrder: p.sortOrder }, { merge: true });
        });
        await batch.commit();
      } catch (err) {
        if (!err || err.code !== 'permission-denied') {
          console.warn('Firestore reorder warning:', err);
        }
      }
    }
  };

  const persistSetting = async (key, value) => {
    try {
      localStorage.setItem(`rit_v2_${key}`, JSON.stringify(value));
    } catch (e) {}
    if (db) {
      try {
        await setDoc(doc(db, `artifacts/${appId}/public/data/settings`, key), { value, updatedAt: Date.now() });
      } catch (err) {
        if (!err || err.code !== 'permission-denied') {
          console.warn('Firestore settings save warning:', err);
        }
      }
    }
  };

  const handleMoveToBin = async (prop) => {
    setProperties((prev) => prev.filter((p) => p.id !== prop.id));
    const nextBin = [{ property: prop, deletedAt: Date.now() }, ...deletedProperties];
    setDeletedProperties(nextBin);
    persistSetting('deletedProperties', nextBin);
    setSelectedProperty(null);
    if (db) {
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, `artifacts/${appId}/public/data/properties`, prop.id));
        await batch.commit();
      } catch (err) {
        if (!err || err.code !== 'permission-denied') {
          console.warn('Firestore delete warning:', err);
        }
      }
    }
    showToast(`Moved "${prop.name}" to Recycle Bin`);
  };

  const handleSecretFooterTap = () => {
    tapCountRef.current += 1;
    clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 1800);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      if (!isAdmin) setAdminLoginOpen(true);
    }
  };

  useEffect(() => {
    const handlePopState = () => setCurrentPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path) => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      try {
        if (window.location.protocol !== 'blob:') {
          window.history.pushState({}, '', path);
        }
      } catch (e) {}
      setCurrentPathname(path);
      if (path && !path.startsWith('/property/')) {
        const matchedTab = (tabConfigs || DEFAULT_TAB_CONFIGS).find(
          (t) => `/${t.slug}/` === path || `/${t.slug}` === path
        );
        if (matchedTab) {
          setActiveTab(matchedTab.name);
        } else if (path === '/') {
          setActiveTab('Home');
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activePropertySlug = currentPathname.startsWith('/property/')
    ? currentPathname.replace(/^\/property\//, '').replace(/\/+$/, '')
    : null;

  const activePropertyFromUrl = useMemo(() => {
    if (!activePropertySlug) return null;
    return (
      properties.find((p) => getPropertySlug(p) === activePropertySlug) || null
    );
  }, [activePropertySlug, properties]);

  useEffect(() => {
    if (activePropertyFromUrl) {
      document.title = `${activePropertyFromUrl.name} in ${activePropertyFromUrl.location}, Tirupati | Rentals in Tirupati`;
    }
  }, [activePropertyFromUrl]);

  const whatsappDirectUrl = `https://wa.me/91${CONTACT_PHONE}?text=${encodeURIComponent(
    'Hi, I visited Rentals in Tirupati and would like to enquire / list a property.'
  )}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F8] text-[#102333] overflow-x-hidden w-full">
      {isAdmin && (
        <div className="bg-[#102333] text-white px-4 py-2.5 text-sm shadow-md sticky top-0 z-40">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-xs sm:text-sm flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#7EB5A6] animate-pulse" />
              Admin Mode
            </span>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingProperty(null);
                  setFormModalOpen(true);
                }}
                className="inline-flex items-center gap-1 bg-[#7EB5A6] text-[#102333] font-extrabold px-3 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Property
              </button>
              <button
                type="button"
                onClick={() => setFieldsManagerOpen(true)}
                className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white font-semibold px-2.5 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5 text-[#7EB5A6]" /> Manage Fields
              </button>
              <button
                type="button"
                onClick={() => setTabsManagerOpen(true)}
                className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white font-semibold px-2.5 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#7EB5A6]" /> Manage Tabs
              </button>
              <button
                type="button"
                onClick={() => setTickerManagerOpen(true)}
                className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white font-semibold px-2.5 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5 text-[#7EB5A6]" /> Offers Scroll
              </button>
              <button
                type="button"
                onClick={() => setAnalyticsOpen(true)}
                className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white font-semibold px-2.5 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#7EB5A6]" /> Visitors
              </button>
              <button
                type="button"
                onClick={() => setRecycleBinOpen(true)}
                className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white font-semibold px-2.5 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-amber-300" /> Bin ({deletedProperties.length})
              </button>
              <button
                type="button"
                onClick={() => setBannerManagerOpen(true)}
                className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white font-semibold px-2.5 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#7EB5A6]" /> Banner
              </button>
              <button
                type="button"
                onClick={() => {
                  if (auth) signOut(auth).catch(() => {});
                  setIsAdmin(false);
                  showToast('Logged out');
                }}
                className="bg-rose-500/20 text-rose-200 font-semibold px-2.5 py-1.5 rounded-xl text-xs cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="bg-white border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('Home');
                  setCurrentPathname('/');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-2xl sm:text-3xl font-extrabold text-[#102333] tracking-tight leading-none block text-left cursor-pointer bg-transparent border-0 p-0"
              >
                Rentals in Tirupati
              </button>
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-slate-500 font-bold mt-1">
                Tirupati, Andhra Pradesh &bull; Houses, Flats, Plots, Shops &amp; Godowns
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  copyTextFallback(CONTACT_PHONE);
                  showToast(`Copied ${CONTACT_PHONE}`);
                }}
                className="inline-flex items-center gap-2 bg-[#f4f8f7] border border-[#7EB5A6]/50 px-3.5 py-2 rounded-2xl cursor-pointer"
              >
                <Phone className="w-4 h-4 text-[#2d6a5b]" />
                <span className="text-sm font-extrabold">{CONTACT_PHONE}</span>
              </button>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-[#25D366]/15 border border-[#25D366]/45 px-3.5 py-2 rounded-2xl text-sm font-extrabold"
              >
                <MessageCircle className="w-4 h-4 text-[#15803d]" /> WhatsApp
              </a>
            </div>
          </div>

          <TopOffersTickerBar
            tickerConfig={tickerConfig}
            isAdmin={isAdmin}
            onOpenManager={() => setTickerManagerOpen(true)}
          />

          <div className="mt-3.5 space-y-2.5 bg-[#f4f7f6] p-2.5 rounded-2xl border border-slate-200/90">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                <MapPin className="w-4 h-4 text-[#2d6a5b] shrink-0" />
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="flex-1 bg-transparent text-[#102333] text-sm font-bold min-w-[160px] cursor-pointer"
                >
                  <option value="ALL">All Areas in Tirupati</option>
                  {availableAreas.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 2BHK, area, family, or bachelor..."
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                {['ALL', '1BHK', '2BHK', '3BHK+'].map((bhk) => (
                  <button
                    key={bhk}
                    type="button"
                    onClick={() => setSelectedBhk(bhk)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      selectedBhk === bhk
                        ? 'bg-[#102333] text-white'
                        : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    {bhk === 'ALL' ? 'All BHK' : bhk}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 ml-auto">
                <input
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min ₹"
                  className="w-24 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs"
                />
                <span className="text-slate-400 font-bold">to</span>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max ₹"
                  className="w-24 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs"
                />
              </div>
            </div>
          </div>

          <nav className="mt-4 -mb-4 flex items-center gap-2 overflow-x-auto py-1 pb-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab('Home');
                setCurrentPathname('/');
              }}
              className={`shrink-0 px-4 py-2 rounded-xl text-sm transition-all cursor-pointer ${
                activeTab === 'Home' && !activePropertySlug
                  ? 'font-extrabold bg-[#102333] text-white shadow-md ring-2 ring-[#7EB5A6]/60'
                  : 'font-bold bg-slate-100 border border-slate-200 text-[#102333] hover:bg-[#7EB5A6]/20'
              }`}
            >
              Home (Latest)
            </button>
            {tabConfigs
              .filter((t) => t.visible !== false)
              .map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(cat.name);
                    setCurrentPathname('/');
                  }}
                  className={`shrink-0 px-4 py-2 rounded-xl text-sm transition-all cursor-pointer ${
                    activeTab === cat.name && !activePropertySlug
                      ? 'font-extrabold bg-[#102333] text-white shadow-md ring-2 ring-[#7EB5A6]/60'
                      : 'font-bold bg-slate-100 border border-slate-200 text-[#102333] hover:bg-[#7EB5A6]/20'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            <button
              type="button"
              onClick={() => {
                setActiveTab('Services');
                setCurrentPathname('/');
              }}
              className={`shrink-0 px-4 py-2 rounded-xl text-sm transition-all cursor-pointer ${
                activeTab === 'Services' && !activePropertySlug
                  ? 'font-extrabold bg-[#102333] text-white shadow-md ring-2 ring-[#7EB5A6]/60'
                  : 'font-bold bg-slate-100 border border-slate-200 text-[#102333] hover:bg-[#7EB5A6]/20'
              }`}
            >
              Services
            </button>
          </nav>

          {activeTab === 'Houses for Rent' && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              {['ALL', 'For Families', 'For Bachelors'].map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setActiveRentSubTab(sub)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    activeRentSubTab === sub
                      ? 'bg-[#7EB5A6] text-[#102333]'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {sub === 'ALL' ? 'All Rentals' : sub}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activePropertySlug ? (
          <PropertyDetailPage
            property={activePropertyFromUrl}
            allProperties={properties}
            tabConfigs={tabConfigs}
            formFields={formFields}
            isAdmin={isAdmin}
            onNavigate={navigateTo}
            onEdit={(prop) => {
              setEditingProperty(prop);
              setFormModalOpen(true);
            }}
            onDelete={handleMoveToBin}
            onRenewPlan={(prop) => {
              const updated = { ...prop, planStartAt: Date.now() };
              handleSaveProperty(updated, true);
            }}
            onNotify={showToast}
          />
        ) : activeTab === 'Services' ? (
          <section className="max-w-5xl mx-auto bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102333]">
                  Property &amp; Rental Services in Tirupati
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Complete local guide to houses for rent, flats, open plots, commercial shops &amp; godowns in Tirupati, Andhra Pradesh.
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingServiceIdx('new');
                    setServiceDraft({ heading: '', body: '', keywords: '' });
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#7EB5A6] text-[#102333] text-xs font-extrabold px-4 py-2 rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Section
                </button>
              )}
            </div>

            {isAdmin && editingServiceIdx !== null && (
              <div className="bg-[#f4f8f7] p-5 rounded-2xl border-2 border-[#7EB5A6] space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#102333]">
                  {editingServiceIdx === 'new' ? 'Add New Service / Guide Section' : 'Edit Section'}
                </h3>
                <input
                  type="text"
                  value={serviceDraft.heading}
                  onChange={(e) => setServiceDraft((d) => ({ ...d, heading: e.target.value }))}
                  placeholder="Section Heading (e.g., 5. Student & Bachelor Rooms near SV University)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold"
                />
                <textarea
                  rows={4}
                  value={serviceDraft.body}
                  onChange={(e) => setServiceDraft((d) => ({ ...d, body: e.target.value }))}
                  placeholder="Write detailed description for visitors and Google SEO..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
                <input
                  type="text"
                  value={serviceDraft.keywords}
                  onChange={(e) => setServiceDraft((d) => ({ ...d, keywords: e.target.value }))}
                  placeholder="SEO Keywords (comma-separated, optional)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingServiceIdx(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!serviceDraft.heading.trim() && !serviceDraft.body.trim()) return;
                      const next = [...servicesSections];
                      if (editingServiceIdx === 'new') {
                        next.push({
                          id: `srv-${Date.now()}`,
                          type: 'text',
                          heading: serviceDraft.heading.trim(),
                          body: serviceDraft.body.trim(),
                          keywords: serviceDraft.keywords.trim(),
                        });
                      } else {
                        next[editingServiceIdx] = {
                          ...next[editingServiceIdx],
                          heading: serviceDraft.heading.trim(),
                          body: serviceDraft.body.trim(),
                          keywords: serviceDraft.keywords.trim(),
                        };
                      }
                      setServicesSections(next);
                      await persistSetting('servicesSections', next);
                      setEditingServiceIdx(null);
                      showToast('Services section saved');
                    }}
                    className="bg-[#102333] text-white text-xs font-extrabold px-5 py-2 rounded-xl cursor-pointer"
                  >
                    Save Section
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-6">
              {servicesSections.map((sec, idx) => (
                <article
                  key={sec.id || idx}
                  className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-extrabold text-[#102333]">{sec.heading}</h2>
                    {isAdmin && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            if (idx === 0) return;
                            const next = [...servicesSections];
                            const [moved] = next.splice(idx, 1);
                            next.splice(idx - 1, 0, moved);
                            setServicesSections(next);
                            await persistSetting('servicesSections', next);
                          }}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (idx >= servicesSections.length - 1) return;
                            const next = [...servicesSections];
                            const [moved] = next.splice(idx, 1);
                            next.splice(idx + 1, 0, moved);
                            setServicesSections(next);
                            await persistSetting('servicesSections', next);
                          }}
                          disabled={idx >= servicesSections.length - 1}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingServiceIdx(idx);
                            setServiceDraft({
                              heading: sec.heading || '',
                              body: sec.body || '',
                              keywords: sec.keywords || '',
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#102333] text-white text-xs font-bold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const next = servicesSections.filter((_, i) => i !== idx);
                            setServicesSections(next);
                            await persistSetting('servicesSections', next);
                            showToast('Section deleted');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {sec.body}
                  </p>
                  {sec.keywords && (
                    <p className="text-[11px] font-semibold text-[#2d6a5b] pt-1">
                      Related searches: {sec.keywords}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        ) : (
          <>
            {activeTab === 'Home' && (
              <EditorialHeroBanner
                bannerUrls={bannerUrls}
                isAdmin={isAdmin}
                onOpenBannerManager={() => setBannerManagerOpen(true)}
                onExploreClick={() =>
                  listingsAnchorRef.current?.scrollIntoView({ behavior: 'smooth' })
                }
              />
            )}
            <div ref={listingsAnchorRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProperties.map((prop, index) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  isAdmin={isAdmin}
                  positionIndex={index}
                  totalInView={filteredProperties.length}
                  isPriorityImage={index < 3}
                  onNavigate={navigateTo}
                  onMoveOrder={handleMoveOrder}
                />
              ))}
            </div>
          </>
        )}
        <div className="mt-12">
          <BilingualWarningBox compact />
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 text-xs font-bold text-[#102333]">
            <div className="flex flex-wrap items-center gap-4">
              {['About Us', 'Privacy Policy', 'Terms & Conditions', 'Contact Us'].map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActivePolicy(label)}
                  className="hover:text-[#2d6a5b] hover:underline cursor-pointer bg-transparent border-0 p-0"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p onClick={handleSecretFooterTap} className="select-none cursor-default">
              &copy; {new Date().getFullYear()} Rentals in Tirupati. All rights reserved.
            </p>
            <p className="text-slate-400 font-semibold">
              Tirupati, Andhra Pradesh &bull; Reach us: {CONTACT_PHONE}
            </p>
          </div>
        </div>
      </footer>

      <PropertyDetailModal
        property={selectedProperty}
        formFields={formFields}
        isAdmin={isAdmin}
        onClose={() => setSelectedProperty(null)}
        onEdit={(prop) => {
          setSelectedProperty(null);
          setEditingProperty(prop);
          setFormModalOpen(true);
        }}
        onDelete={handleMoveToBin}
        onRenewPlan={(prop) => {
          const updated = { ...prop, planStartAt: Date.now() };
          handleSaveProperty(updated, true);
          setSelectedProperty(updated);
        }}
        onNotify={showToast}
      />

      <PropertyFormModal
        isOpen={formModalOpen}
        editingProperty={editingProperty}
        defaultCategory={activeTab === 'Home' ? 'Houses for Rent' : activeTab}
        defaultTenantType={activeRentSubTab}
        tabConfigs={tabConfigs}
        formFields={formFields}
        onSaveFormFields={async (next) => {
          setFormFields(next);
          await persistSetting('formFields', next);
        }}
        existingProperties={properties}
        existingAreas={availableAreas}
        onClose={() => {
          setFormModalOpen(false);
          setEditingProperty(null);
        }}
        onSave={handleSaveProperty}
        onNotify={showToast}
      />

      <FormFieldsManagerModal
        isOpen={fieldsManagerOpen}
        formFields={formFields}
        onClose={() => setFieldsManagerOpen(false)}
        onSaveFields={async (next) => {
          setFormFields(next);
          await persistSetting('formFields', next);
        }}
        onNotify={showToast}
      />

      <CategoryTabsManagerModal
        isOpen={tabsManagerOpen}
        tabConfigs={tabConfigs}
        onClose={() => setTabsManagerOpen(false)}
        onUpdateTabConfigs={(next) => {
          setTabConfigs(next);
          persistSetting('tabConfigs', next);
        }}
        onNotify={showToast}
      />

      <OffersTickerManagerModal
        isOpen={tickerManagerOpen}
        tickerConfig={tickerConfig}
        onClose={() => setTickerManagerOpen(false)}
        onSaveTicker={(next) => {
          setTickerConfig(next);
          persistSetting('tickerConfig', next);
        }}
        onNotify={showToast}
      />

      <BannerManagerModal
        isOpen={bannerManagerOpen}
        onClose={() => setBannerManagerOpen(false)}
        onSaveBanners={async (urls) => {
          setBannerUrls(urls);
          await persistSetting('bannerUrls', urls);
          showToast('Banner photos updated');
        }}
        onResetDefault={async () => {
          const defaults = [createEditorialHeroSlideUrl(0), createEditorialHeroSlideUrl(1)];
          setBannerUrls(defaults);
          await persistSetting('bannerUrls', defaults);
          showToast('Default banner slides restored');
        }}
        onNotify={showToast}
      />

      <VisitorAnalyticsModal isOpen={analyticsOpen} onClose={() => setAnalyticsOpen(false)} />

      <RecycleBinModal
        isOpen={recycleBinOpen}
        deletedProperties={deletedProperties}
        onClose={() => setRecycleBinOpen(false)}
        onRestoreProperty={(entry) => {
          setProperties((prev) => [entry.property, ...prev]);
          setDeletedProperties((prev) =>
            prev.filter((d) => d.property.id !== entry.property.id)
          );
          showToast(`Restored "${entry.property.name}"`);
        }}
        onPermanentDeleteProperty={(id) => {
          setDeletedProperties((prev) => prev.filter((d) => d.property.id !== id));
          showToast('Permanently deleted');
        }}
      />

      {activePolicy && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivePolicy(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
        >
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border overflow-hidden my-auto max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 bg-[#102333] text-white shrink-0">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold">{activePolicy}</h3>
                <p className="text-xs text-white/75">
                  Rentals in Tirupati &bull; Tirupati, Andhra Pradesh &bull; {CONTACT_EMAIL}
                </p>
              </div>
              <button type="button" onClick={() => setActivePolicy(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto text-sm text-slate-700 space-y-4 leading-relaxed">
              {activePolicy === 'About Us' && (
                <>
                  <h4 className="text-base font-extrabold text-[#102333]">
                    About Rentals in Tirupati
                  </h4>
                  <p>
                    <strong>Rentals in Tirupati</strong> ({SITE_URL}) is an independent local property listing directory built specifically for residents, families, bachelors, students, and businesses looking for real estate in <strong>Tirupati, Andhra Pradesh</strong>.
                  </p>
                  <p>
                    We organize verified owner-submitted details across Alipiri Road, MR Palli, Tiruchanur, Korlagunta, KT Road, AIR Bypass Road, Renigunta, and Chandragiri — covering <strong>Houses for Rent</strong> (Families &amp; Bachelors), <strong>Flats for Rent</strong>, <strong>Houses for Sale</strong>, <strong>Flats for Sale</strong>, <strong>Plots for Sale</strong>, <strong>Commercial Shops</strong>, and <strong>Warehouses (Godowns)</strong>.
                  </p>
                  <BilingualWarningBox compact />
                </>
              )}

              {activePolicy === 'Privacy Policy' && (
                <>
                  <h4 className="text-base font-extrabold text-[#102333]">
                    Privacy Policy &amp; Data Protection
                  </h4>
                  <p>
                    At <strong>Rentals in Tirupati</strong>, we respect your privacy. We do not sell, rent, or trade visitor phone numbers or personal details to third parties.
                  </p>
                  <p>
                    We use lightweight anonymous daily visit counters to improve website performance and understand which Tirupati localities are most searched. External links (such as Google Maps or YouTube video tours) are governed by their respective privacy policies.
                  </p>
                  <p>
                    For data removal, listing corrections, or privacy enquiries, contact us at{' '}
                    <strong>{CONTACT_EMAIL}</strong> or call/WhatsApp <strong>+91 {CONTACT_PHONE}</strong>.
                  </p>
                </>
              )}

              {activePolicy === 'Terms & Conditions' && (
                <>
                  <h4 className="text-base font-extrabold text-[#102333]">
                    Terms &amp; Conditions of Use
                  </h4>
                  <p>
                    By accessing <strong>Rentals in Tirupati</strong>, you agree that all property details, photographs, rents, prices, and locations are provided purely for personal, non-commercial informational use.
                  </p>
                  <p>
                    Rentals in Tirupati acts strictly as a listing directory and is not a real estate broker, legal advisor, or party to any rental/sale agreement or financial transaction.
                  </p>
                  <BilingualWarningBox compact />
                </>
              )}

              {activePolicy === 'Contact Us' && (
                <>
                  <h4 className="text-base font-extrabold text-[#102333]">
                    Contact Rentals in Tirupati
                  </h4>
                  <p>
                    Have a property in Tirupati to list, need help updating an existing listing, or want to report an expired property? Reach out directly:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="bg-[#f4f8f7] p-4 rounded-2xl border border-[#7EB5A6]/40">
                      <span className="block text-[11px] font-bold uppercase text-slate-500">Phone &amp; WhatsApp</span>
                      <strong className="text-base text-[#102333]">+91 {CONTACT_PHONE}</strong>
                    </div>
                    <div className="bg-[#f4f8f7] p-4 rounded-2xl border border-[#7EB5A6]/40">
                      <span className="block text-[11px] font-bold uppercase text-slate-500">Email Support</span>
                      <strong className="text-sm text-[#102333]">{CONTACT_EMAIL}</strong>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Location: Tirupati, Andhra Pradesh, India &bull; Website: {SITE_URL}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {adminLoginOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setAdminLoginOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
        >
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#2d6a5b]" /> Admin Access
              </h3>
              <button type="button" onClick={() => setAdminLoginOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdminLogin} className="space-y-3">
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="Admin Email"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              />
              <div className="relative">
                <input
                  type={showAdminPass ? 'text' : 'password'}
                  required={hasValidFirebaseConfig}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPass((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                >
                  {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {adminError && <p className="text-xs font-semibold text-rose-600">{adminError}</p>}
              <button
                type="submit"
                className="w-full bg-[#102333] text-white font-bold py-2.5 rounded-xl text-sm cursor-pointer"
              >
                {hasValidFirebaseConfig ? 'Sign In with Firebase' : 'Unlock Admin Preview'}
              </button>
            </form>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[70] bg-[#102333] text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-2xl shadow-xl border border-[#7EB5A6]/40">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
