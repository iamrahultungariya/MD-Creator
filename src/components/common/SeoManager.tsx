import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { ROUTE_META, SITE_ORIGIN } from '../../config/seoRoutes';

const DEFAULT_ORIGIN = SITE_ORIGIN;

export const SeoManager: React.FC = () => {
  const location = useLocation();

  // Dynamic AggregateRating sync from Supabase approved community reviews
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;
    const client = supabase;

    async function syncAggregateRating() {
      try {
        const { data, count } = await client
          .from('community_reviews')
          .select('rating', { count: 'exact' })
          .eq('status', 'approved');

        if (!data || !count || count === 0) return;
        const avg = (data.reduce((s: number, r: { rating?: number }) => s + Number(r.rating || 5), 0) / count).toFixed(1);

        const ldJson = document.querySelector('script[type="application/ld+json"]');
        if (ldJson) {
          try {
            const schema = JSON.parse(ldJson.textContent || '{}');
            const graph = schema['@graph'] || (Array.isArray(schema) ? schema : [schema]);
            const webapp = graph.find(
              (n: any) => n['@type'] === 'WebApplication' || n['@type'] === 'SoftwareApplication'
            );
            if (webapp) {
              webapp.aggregateRating = {
                '@type': 'AggregateRating',
                ratingValue: avg,
                reviewCount: String(count),
                bestRating: '5',
                worstRating: '1',
              };
              ldJson.textContent = JSON.stringify(schema, null, 2);
            }
          } catch {}
        }
      } catch {}
    }

    syncAggregateRating();
  }, []);

  useEffect(() => {
    // 1. Determine clean path without trailing slash (except root)
    const pathname = location.pathname;
    const cleanPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

    // Do not override title on public document view, editor, or individual blog post pages
    const isPublicDoc = cleanPath.startsWith('/p/') || cleanPath.startsWith('/share/');
    const isEditor = cleanPath.startsWith('/editor');
    const isBlogPost = cleanPath.startsWith('/blog/');

    const meta = ROUTE_META[cleanPath];

    if (meta && !isPublicDoc && !isEditor && !isBlogPost) {
      document.title = meta.title;

      const setMeta = (name: string, content: string, isProp = false) => {
        const attr = isProp ? 'property' : 'name';
        let el = document.querySelector(`meta[${attr}="${name}"]`);
        if (!el) {
          el = document.createElement('meta');
          el.setAttribute(attr, name);
          document.head.appendChild(el);
        }
        el.setAttribute('content', content);
      };

      setMeta('description', meta.description);
      setMeta('og:title', meta.title, true);
      setMeta('og:description', meta.description, true);
      setMeta('twitter:title', meta.title);
      setMeta('twitter:description', meta.description);
    }

    // 2. Synchronize Canonical URL & og:url strictly to the current route
    const canonicalUrl = `${DEFAULT_ORIGIN}${cleanPath}`;

    let canonicalEl = document.querySelector('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    let ogUrlEl = document.querySelector('meta[property="og:url"]');
    if (!ogUrlEl) {
      ogUrlEl = document.createElement('meta');
      ogUrlEl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlEl);
    }
    ogUrlEl.setAttribute('content', canonicalUrl);
  }, [location.pathname]);

  return null;
};
