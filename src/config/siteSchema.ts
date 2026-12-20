import { APP_VERSION } from './version';
import { FAQ_ITEMS } from './homeFaq';
import { ROUTE_META, SITE_ORIGIN } from './seoRoutes';

export function buildSiteSchema(route: string, rating?: { ratingValue: string; reviewCount: number }) {
  const organization = {
    '@type': 'Organization', '@id': `${SITE_ORIGIN}/#organization`, name: 'WriterMD', url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/logo.png`,
    founder: { '@type': 'Person', name: 'Rahul Tungariya', url: 'https://x.com/rahultungariya_' },
  };
  if (route !== '/') return { '@context': 'https://schema.org', '@graph': [organization] };
  const application = {
    '@type': 'SoftwareApplication', '@id': `${SITE_ORIGIN}/#webapp`, name: 'WriterMD', url: `${SITE_ORIGIN}/`,
    description: ROUTE_META['/'].description, applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Web browser, PWA', softwareVersion: APP_VERSION,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    featureList: ['Local-first Markdown editor and MD file viewer with live preview and Reader Mode', 'LaTeX math and Mermaid diagrams', 'Interactive charts, calculators, data tables and layouts', 'Markdown, HTML and TXT export', 'Lifetime PDF Studio and DOCX export', 'Optional Gemini BYOK AI', 'Approval-controlled WriterMD MCP for supported AI assistants'],
    publisher: { '@id': organization['@id'] },
    ...(rating ? { aggregateRating: { '@type': 'AggregateRating', ...rating, bestRating: 5, worstRating: 1 } } : {}),
  };
  return { '@context': 'https://schema.org', '@graph': [
    organization, application,
    { '@type': 'WebSite', '@id': `${SITE_ORIGIN}/#website`, name: 'WriterMD', url: `${SITE_ORIGIN}/`, publisher: { '@id': organization['@id'] } },
    { '@type': 'FAQPage', '@id': `${SITE_ORIGIN}/#faq`, mainEntity: FAQ_ITEMS.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) },
  ] };
}
