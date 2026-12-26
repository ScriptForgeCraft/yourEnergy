import { PROCESS_IMAGE_ASSETS } from './process-images.js';

// Source paths are relative to assets/images. Public names are stable across builds.
export const RESPONSIVE_IMAGE_ASSETS = [
  ...[8, 12, 14, 16, 18, 20].map((hour) => ({
    name: `hero-time-${hour}`,
    source: `home/hero/hero-time-${hour}`,
    widths: [640, 1024, 1600],
    quality: 84,
    // Keep the roof at the same position as object-position: 83% on phones.
    mobile: {
      crop: { left: 494, top: 0, width: 1076, height: 941 },
      widths: [480, 800, 1024],
      quality: 78
    }
  })),
  {
    name: 'quick-calculator-sunset',
    source: 'calculator/quick-calculator-sunset',
    widths: [640, 1024, 1600],
    quality: 90
  },
  { name: 'roof-scan', source: 'calculator/roof-scan', widths: [480, 768, 1200, 1536] },
  {
    name: 'contact-panel-bg',
    source: 'contacts/contact-panel-bg',
    widths: [640, 1024],
    quality: 90
  },
  ...['about', 'contacts', 'faq', 'projects'].map((page) => ({
    name: `${page}-hero`,
    source: `page-heroes/${page}`,
    widths: [1024, 1600, 1920],
    quality: 90
  })),
  {
    name: 'blog-hero',
    source: 'page-heroes/blog',
    widths: [1024, 1600],
    quality: 90
  },
  {
    name: 'about-cta-background',
    source: 'page-heroes/about-cta-background',
    widths: [1024, 1600],
    quality: 90
  },
  {
    name: 'professional-results-house',
    source: 'calculator/professional-results-house',
    widths: [640, 1024, 1600],
    quality: 90,
    legacyUrls: ['/images/professional-results-house.png']
  },
  {
    name: 'equipment-hero',
    source: 'equipment/hero/hero-bg',
    widths: [768, 1200, 1536],
    quality: 90
  },
  ...['arabkir', 'abovyan', 'vagharshapat', 'ararat'].map((place) => ({
    name: `project-${place}`,
    source: `projects/project-${place}`,
    quality: 76,
    widths: place === 'arabkir' ? [480, 800, 1200] : [480, 800]
  })),
  ...PROCESS_IMAGE_ASSETS,
  {
    name: 'process-background',
    source: 'process/process-background',
    widths: [640, 1024, 1536],
    progressiveJpeg: false,
    legacyUrls: [
      '/images/process-background.png',
      '/images/process-step-analysis-bg.png',
      '/images/process-step-design-bg.png',
      '/images/process-step-inspection-bg.png',
      '/images/process-step-installation-bg.png',
      '/images/process-step-proposal-bg.png',
      '/images/process-step-support-bg.png'
    ]
  }
];

// One canonical original may have an additional composition for small screens.
export const RESPONSIVE_IMAGE_VARIANTS = RESPONSIVE_IMAGE_ASSETS.flatMap((asset) =>
  asset.mobile
    ? [asset, { name: asset.name + '-mobile', source: asset.source, ...asset.mobile }]
    : [asset]
);

export const IMAGE_FORMATS = ['avif', 'webp', 'jpg'];
