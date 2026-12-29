import { useEffect } from 'react';

const SITE_ORIGIN = 'https://ewt-open-book.pages.dev';

function setMetaAttr(selector: string, attr: string, value: string) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

export function usePageMeta(title: string, description: string): void {
  useEffect(() => {
    const fullTitle =
      title === 'The Open Book' || title === 'EWT TCET'
        ? 'EWT TCET · Extension Work Team'
        : `${title} | EWT TCET`;
    document.title = fullTitle;
    setMetaAttr('meta[name="description"]', 'content', description);
    setMetaAttr('meta[property="og:title"]', 'content', fullTitle);
    setMetaAttr('meta[property="og:description"]', 'content', description);
    setMetaAttr('meta[name="twitter:title"]', 'content', fullTitle);
    setMetaAttr('meta[name="twitter:description"]', 'content', description);

    if (typeof window !== 'undefined') {
      const canonicalUrl = `${SITE_ORIGIN}${window.location.pathname}`;
      setMetaAttr('meta[property="og:url"]', 'content', canonicalUrl);
      setMetaAttr('link[rel="canonical"]', 'href', canonicalUrl);
    }
  }, [title, description]);
}
