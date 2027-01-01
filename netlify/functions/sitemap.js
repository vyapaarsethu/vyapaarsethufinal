exports.handler = async function () {
  const siteUrl = 'https://vyapaarsethu.com';
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: 'Sitemap configuration missing. Set SUPABASE_URL and SUPABASE_ANON_KEY in Netlify environment variables.'
    };
  }

  try {
    const businesses = [];
    const pageSize = 1000;
    let offset = 0;

    while (true) {
      const endpoint = new URL(`${supabaseUrl}/rest/v1/businesses`);
      endpoint.search = new URLSearchParams({
        select: 'id,slug,business_name',
        is_active: 'eq.true',
        order: 'created_at.asc',
        limit: String(pageSize),
        offset: String(offset)
      }).toString();

      const response = await fetch(endpoint.toString(), {
        headers: { apikey: supabaseKey }
      });

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`Supabase returned ${response.status}: ${detail}`);
      }

      const page = await response.json();
      businesses.push(...page);
      if (page.length < pageSize) break;
      offset += pageSize;
    }

    const fixedPaths = [
      '/',
      '/about.htm',
      '/contact.htm',
      '/help.htm',
      '/privacy.htm',
      '/Terms.htm'
    ];

    const urls = [
      ...fixedPaths.map(path => `${siteUrl}${path}`),
      ...businesses
        .filter(item => item && item.business_name && item.id)
        .map(item => {
          const storedSlug = typeof item.slug === 'string' ? item.slug.trim() : '';
          const fallbackSlug = `${String(item.business_name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'business'}-${String(item.id).slice(0, 8)}`;
          return `${siteUrl}/business/${encodeURIComponent(storedSlug || fallbackSlug)}`;
        })
    ];

    const uniqueUrls = [...new Set(urls)];
    const xmlEscape = value => String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    const entries = uniqueUrls
      .map(url => `  <url><loc>${xmlEscape(url)}</loc></url>`)
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300'
      },
      body: xml
    };
  } catch (error) {
    console.error('Dynamic sitemap error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: 'Sitemap generation failed. Check the Netlify function logs and Supabase settings.'
    };
  }
};

