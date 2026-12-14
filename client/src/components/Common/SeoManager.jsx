import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { COLLEGE_INFO, SITE_ORIGIN, resolveRouteSeo } from '../../config/seoConfig';

const setMetaTag = (attrName, attrValue, content) => {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const setCanonicalLink = (href) => {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
};

const setJsonLdGraph = (graphNodes) => {
  let script = document.head.querySelector('script[data-svasc-seo-ld="true"]');
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-svasc-seo-ld', 'true');
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graphNodes,
  });
};

const buildOrganizationNode = () => ({
  '@type': ['CollegeOrUniversity', 'EducationalOrganization', 'Organization'],
  '@id': `${SITE_ORIGIN}/#organization`,
  name: COLLEGE_INFO.name,
  alternateName: COLLEGE_INFO.alternateName,
  url: SITE_ORIGIN,
  logo: {
    '@type': 'ImageObject',
    url: COLLEGE_INFO.logo,
  },
  image: COLLEGE_INFO.image,
  foundingDate: COLLEGE_INFO.foundingDate,
  email: COLLEGE_INFO.email,
  telephone: COLLEGE_INFO.telephones,
  address: {
    '@type': 'PostalAddress',
    streetAddress: COLLEGE_INFO.address.streetAddress,
    addressLocality: COLLEGE_INFO.address.addressLocality,
    addressRegion: COLLEGE_INFO.address.addressRegion,
    postalCode: COLLEGE_INFO.address.postalCode,
    addressCountry: COLLEGE_INFO.address.addressCountry,
  },
  memberOf: {
    '@type': 'CollegeOrUniversity',
    name: COLLEGE_INFO.affiliation,
  },
  sameAs: COLLEGE_INFO.sameAs,
});

const buildBaseGraph = (seo, extraNodes = []) => {
  const canonicalUrl = `${SITE_ORIGIN}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`;
  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${SITE_ORIGIN}/`,
    },
  ];

  if (seo.parentCrumb) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: seo.parentCrumb.name,
      item: `${SITE_ORIGIN}${seo.parentCrumb.path}`,
    });
  }

  if (seo.canonicalPath !== '/') {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: breadcrumbItems.length + 1,
      name: seo.breadcrumb || seo.title,
      item: canonicalUrl,
    });
  }

  return [
    buildOrganizationNode(),
    {
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      url: `${SITE_ORIGIN}/`,
      name: COLLEGE_INFO.name,
      alternateName: 'SVASC Official Website',
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      inLanguage: 'en-IN',
    },
    {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: seo.title,
      description: seo.description,
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      about: { '@id': `${SITE_ORIGIN}/#organization` },
      breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
      inLanguage: 'en-IN',
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: breadcrumbItems,
    },
    ...extraNodes,
  ];
};

export const applyPageSeo = (seo, extraNodes = []) => {
  if (typeof document === 'undefined') return;
  const canonicalUrl = `${SITE_ORIGIN}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`;

  document.title = seo.title;
  setMetaTag('name', 'description', seo.description);
  setMetaTag('name', 'robots', seo.robots);
  setCanonicalLink(canonicalUrl);

  setMetaTag('property', 'og:type', seo.ogType || 'website');
  setMetaTag('property', 'og:site_name', COLLEGE_INFO.name);
  setMetaTag('property', 'og:locale', 'en_IN');
  setMetaTag('property', 'og:title', seo.title);
  setMetaTag('property', 'og:description', seo.description);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:image', seo.image || COLLEGE_INFO.logo);

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', seo.title);
  setMetaTag('name', 'twitter:description', seo.description);
  setMetaTag('name', 'twitter:image', seo.image || COLLEGE_INFO.logo);

  setJsonLdGraph(buildBaseGraph(seo, extraNodes));
};

const SeoManager = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const seo = resolveRouteSeo(pathname, search);
    applyPageSeo(seo);
  }, [pathname, search]);

  return null;
};

export default SeoManager;
