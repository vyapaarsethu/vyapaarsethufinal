VYAPAARSETHU - SEO / DYNAMIC SITEMAP UPDATE

ഈ ZIP-ൽ നിലവിലുള്ള വെബ്സൈറ്റ് ഫയലുകളും SEO മാറ്റങ്ങളും ഉൾപ്പെടുത്തിയിരിക്കുന്നു.

പ്രധാന മാറ്റങ്ങൾ:
1. Active business listings എല്ലാം Dynamic Sitemap-ൽ ഉൾപ്പെടുത്താൻ ശ്രമിക്കും.
2. പഴയ listing-ൽ slug ഇല്ലെങ്കിൽ business name + record ID ഉപയോഗിച്ച് സ്ഥിരമായ fallback URL ഉണ്ടാക്കും.
3. പുതിയ listing-ൽ നിലവിലുള്ള admin സംവിധാനം സൃഷ്ടിക്കുന്ന slug ഉപയോഗിക്കും.
4. ഓരോ business URL-നും server-side HTML, title, description, canonical URL, LocalBusiness structured data ലഭിക്കും.
5. Home page-ലെ business cards-ൽ slug ഇല്ലാത്ത പഴയ listings-നും details link കാണിക്കും.

NETLIFY DEPLOY:
1. ZIP extract ചെയ്യുക.
2. Extract ചെയ്തതിലെ index.html, config.js, script.js, netlify folder, netlify.toml, _redirects തുടങ്ങി എല്ലാ സൈറ്റ്ഫയലുകളും ഒരുമിച്ച് site root folder-ൽ байгааെന്ന് ഉറപ്പാക്കുക.
3. Netlify > Site configuration > Environment variables хэсэгт:
   SUPABASE_URL = https://jegrpxhdrfhnwzrlojsc.supabase.co
   SUPABASE_ANON_KEY = Supabase project-ന്റെ നിലവിലുള്ള public/publishable anon key
   ഇവ നിലവിലുണ്ടെന്ന് ഉറപ്പാക്കുക. Secret/service_role key ഉപയോഗിക്കരുത്.
4. Netlify Deploys-ൽ site root folder drag & drop ചെയ്ത് deploy ചെയ്യുക.
5. Deploy കഴിഞ്ഞ് https://vyapaarsethu.com/sitemap.xml തുറക്കുക.
6. Sitemap-ൽ fixed pages-നും active business URL-കൾക്കും entries ഉണ്ടെന്ന് പരിശോധിക്കുക.
7. ഒരു business URL തുറന്ന് business name/details കാണുന്നുണ്ടെന്ന് പരിശോധിക്കുക.
8. Google Search Console-ൽ sitemap.xml വീണ്ടും submit ചെയ്യുക.

കുറിപ്പ്:
- Google index ചെയ്യുന്നത് Google-ന്റെ തീരുമാനമാണ്; എല്ലാ URL-കളും index ആകുമെന്ന് ഉറപ്പില്ല.
- ഈ ZIP deploy ചെയ്യുന്നതിന് മുമ്പ് നിങ്ങളുടെ live site-ൽ സ്വയം deploy ചെയ്തിട്ടില്ല.
- Environment variables നിലവിലുള്ളതും ശരിയായതുമാണെന്ന് Netlify-ൽ പരിശോധിക്കണം.
