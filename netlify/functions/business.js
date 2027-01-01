// Server-rendered business detail pages for search engines and social previews.
// The existing business.js remains in place for client-side language/UI behavior.
const SITE_URL = 'https://vyapaarsethu.com';

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

function safeImage(value) {
  if (!value) return `${SITE_URL}/logo.webp`;
  try {
    const url = new URL(value, SITE_URL);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : `${SITE_URL}/logo.webp`;
  } catch (_) {
    return `${SITE_URL}/logo.webp`;
  }
}

function page({ title, description, canonical, content, robots = 'index,follow', image, schema }) {
  const jsonLd = schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${esc(robots)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" href="/logo.webp">
<link rel="stylesheet" href="/style.css">
<meta property="og:site_name" content="vyapaarsethu">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image || `${SITE_URL}/logo.webp`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image || `${SITE_URL}/logo.webp`)}">
${jsonLd}
</head>
<body>
<header class="topbar"><a href="/" class="brand"><img src="/logo.webp" alt="vyapaarsethu"></a><nav><a href="/">Home</a><a href="/#categories">Categories</a><a href="/#businesses">Businesses</a><a href="/about.htm">About Us</a><a href="/contact.htm">Contact</a></nav><button class="language" type="button" onclick="toggleLanguage()">മലയാളം</button></header>
<main class="business-details-section"><a href="/" class="business-back">← Back to vyapaarsethu</a><div id="businessDetails">${content}</div></main>
<footer><div class="footer-brand"><a href="/"><img src="/logo.webp" alt="vyapaarsethu"></a><p>Find Anything. Connect Everywhere.</p></div><div class="footer-links"><a href="/">Home</a><a href="/about.htm">About Us</a><a href="/contact.htm">Contact</a><a href="/Terms.htm">Terms</a><a href="/privacy.htm">Privacy</a><a href="/help.htm">Help</a></div><small>© <span id="year">${new Date().getFullYear()}</span> vyapaarsethu. All rights reserved.</small></footer>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="/config.js"></script>
<script src="/business.js" defer></script>
</body></html>`;
}

exports.handler = async function (event) {
  const slug = String((event.queryStringParameters && event.queryStringParameters.slug) || '').trim();
  if (!slug) {
    return { statusCode: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' }, body: page({ title: 'Business not found | vyapaarsethu', description: 'This business listing could not be found.', canonical: `${SITE_URL}/business/`, robots: 'noindex,follow', content: '<section class="business-error"><h1>Business not found</h1><p>This business listing could not be found.</p><a href="/">Back to Homepage</a></section>' }) };
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    console.error('Business page function is missing SUPABASE_URL or SUPABASE_ANON_KEY.');
    return { statusCode: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, body: page({ title: 'Temporarily unavailable | vyapaarsethu', description: 'Business details are temporarily unavailable.', canonical: `${SITE_URL}/business/${encodeURIComponent(slug)}`, robots: 'noindex,follow', content: '<h1>Temporarily unavailable</h1><p>Please try again shortly.</p>' }) };
  }

  try {
    const rows = [];
    const pageSize = 1000;
    let offset = 0;
    while (true) {
      const endpoint = new URL('/rest/v1/businesses', supabaseUrl);
      endpoint.search = new URLSearchParams({
        select: 'id,slug,business_name,category,district,address,phone,whatsapp,email,description,image_url',
        is_active: 'eq.true',
        order: 'created_at.asc',
        limit: String(pageSize),
        offset: String(offset)
      }).toString();
      const response = await fetch(endpoint.toString(), { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` } });
      if (!response.ok) throw new Error(`Supabase returned ${response.status}: ${await response.text()}`);
      const pageRows = await response.json();
      rows.push(...pageRows);
      if (pageRows.length < pageSize) break;
      offset += pageSize;
    }
    const slugFor = item => {
      const stored = typeof item.slug === 'string' ? item.slug.trim() : '';
      const fallback = `${String(item.business_name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'business'}-${String(item.id || '').slice(0, 8)}`;
      return stored || fallback;
    };
    const b = rows.find(item => slugFor(item) === slug);
    const canonical = `${SITE_URL}/business/${encodeURIComponent(slug)}`;

    if (!b) {
      return { statusCode: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' }, body: page({ title: 'Business not found | vyapaarsethu', description: 'This business listing is not available on vyapaarsethu.', canonical, robots: 'noindex,follow', content: '<section class="business-error"><h1>Business not found</h1><p>This business listing is not available or is inactive.</p><a href="/">Back to Homepage</a></section>' }) };
    }

    const name = b.business_name || 'Business';
    const category = b.category || 'Business';
    const district = b.district || 'Kerala';
    const rawDescription = String(b.description || `${name} is a ${category} in ${district}, Kerala. Find contact details and business information on vyapaarsethu.`).replace(/\s+/g, ' ').trim();
    const description = rawDescription.length > 160 ? `${rawDescription.slice(0, 157)}...` : rawDescription;
    const title = `${name} | ${category} in ${district} | vyapaarsethu`;
    const image = safeImage(b.image_url);
    const contacts = [];
    if (b.phone) contacts.push(`<a class="business-call" href="tel:${esc(String(b.phone).replace(/[^\d+]/g, ''))}">☎ Call</a>`);
    if (b.whatsapp) contacts.push(`<a class="business-whatsapp" href="https://wa.me/${esc(String(b.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a>`);
    if (b.email) contacts.push(`<a class="business-email" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(b.email)}" target="_blank" rel="noopener">✉ Email</a>`);
    const imageHtml = b.image_url ? `<img src="${esc(image)}" alt="${esc(name)} - ${esc(category)} in ${esc(district)}" loading="eager">` : '<div class="no-image">🏪</div>';
    const content = `<article class="business-details-card"><div class="business-details-image">${imageHtml}</div><div class="business-details-content"><h1>${esc(name)}</h1><div class="business-details-meta">${esc(category)}${b.category && b.district ? ' · ' : ''}${esc(district)}</div>${b.address ? `<div class="business-details-address">📍 ${esc(b.address)}</div>` : ''}${b.description ? `<div class="business-details-description">${esc(b.description)}</div>` : ''}<div class="business-details-contacts">${contacts.join('')}</div></div></article>`;
    const schema = { '@context': 'https://schema.org', '@type': 'LocalBusiness', name, url: canonical, description, image };
    if (b.phone) schema.telephone = b.phone;
    if (b.email) schema.email = b.email;
    if (b.address) schema.address = b.address;
    if (b.category) schema.additionalType = b.category;
    if (b.district) schema.areaServed = { '@type': 'AdministrativeArea', name: b.district };

    return { statusCode: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=300' }, body: page({ title, description, canonical, content, image, schema }) };
  } catch (error) {
    console.error('Business page render failed:', error);
    return { statusCode: 502, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, body: page({ title: 'Business temporarily unavailable | vyapaarsethu', description: 'Business details are temporarily unavailable.', canonical: `${SITE_URL}/business/${encodeURIComponent(slug)}`, robots: 'noindex,follow', content: '<h1>Business details temporarily unavailable</h1><p>Please try again shortly.</p>' }) };
  }
};

