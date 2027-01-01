
export default async () => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return new Response('Sitemap configuration missing', {
      status: 500
    });
  }

  const response = await fetch(
    `${supabaseUrl}/rest/v1/businesses?select=slug&is_active=eq.true&slug=not.is.null`,
    {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`
      }
    }
  );

  if (!response.ok) {
    return new Response('Unable to load businesses', {
      status: 502
    });
  }

  const businesses = await response.json();

  const urls = [
    'https://vyapaarsethu.com/',
    'https://vyapaarsethu.com/about.html',
    'https://vyapaarsethu.com/contact.html',
    'https://vyapaarsethu.com/terms.html',
    'https://vyapaarsethu.com/privacy.html',
    'https://vyapaarsethu.com/help.htm',
    ...businesses.map(b =>
      `https://vyapaarsethu.com/business/${encodeURIComponent(b.slug)}`
    )
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300'
    }
  });
};
