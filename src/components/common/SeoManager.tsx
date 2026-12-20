import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { ROUTE_META, SITE_ORIGIN } from '../../config/seoRoutes';
import { buildSiteSchema } from '../../config/siteSchema';

const DEFAULT_ORIGIN = SITE_ORIGIN;

export const SeoManager: React.FC = () => {
  const location = useLocation();

  const [rating, setRating] = useState<{ ratingValue: string; reviewCount: number }>();

  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;
    const client = supabase;
    let active = true;
    void (async () => {
      try {
        const { data } = await client.from('community_reviews').select('rating').eq('status', 'approved');
        const ratings = (data ?? []).map(row => Number(row.rating)).filter(value => value >= 1 && value <= 5);
        if (active && ratings.length) setRating({ ratingValue: (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1), reviewCount: ratings.length });
      } catch { /* Public metadata remains available without reviews. */ }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    // 1. Determine clean path without trailing slash (except root)
    const pathname = location.pathname;
    const cleanPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

    // Do not override title on public document view, editor, or individual blog post pages
    const isPublicDoc = cleanPath.startsWith('/p/') || cleanPath.startsWith('/share/');
    const isEditor = cleanPath.startsWith('/editor');
    const isBlogPost = cleanPath.startsWith('/blog/');

    const privateRoute = /^(\/(editor|documents|auth|admin|payment)(\/|$))/.test(cleanPath);
    const meta = ROUTE_META[cleanPath];
    const indexable = !privateRoute && Boolean(meta || isPublicDoc || isBlogPost);
    document.querySelector('meta[name="robots"]')?.setAttribute('content', indexable ? 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1' : 'noindex, follow');
    document.querySelector('meta[property="og:type"]')?.setAttribute('content', isBlogPost || isPublicDoc ? 'article' : 'website');
    let schema = document.getElementById('site-structured-data') as HTMLScriptElement | null;
    if (!schema) {
      schema = document.createElement('script');
      schema.type = 'application/ld+json';
      schema.id = 'site-structured-data';
      document.head.appendChild(schema);
    }
    schema.textContent = JSON.stringify(buildSiteSchema(cleanPath, rating));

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

  useEffect(() => {
    if (location.pathname === '/') {
      const schema = document.getElementById('site-structured-data');
      if (schema) schema.textContent = JSON.stringify(buildSiteSchema('/', rating));
    }
  }, [rating, location.pathname]);

  return null;
};
