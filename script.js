
const langBtn = document.getElementById('languageToggle');
let lang = 'en';

function setLanguage(next) {
  lang = next;
  document.documentElement.lang = next;

  document.querySelectorAll('[data-en][data-ml]').forEach(el => {
    if (el.tagName === 'OPTION') {
      el.textContent = el.dataset[next];
    } else {
      el.innerHTML = el.dataset[next].replace(/\n/g, '<br>');
    }
  });

  const input = document.getElementById('searchInput');
  input.placeholder = input.dataset[next + 'Placeholder'];
  langBtn.textContent = next === 'en' ? 'മലയാളം' : 'English';
}

langBtn.addEventListener('click', () =>
  setLanguage(lang === 'en' ? 'ml' : 'en')
);

document.getElementById('year').textContent = new Date().getFullYear();

const input = document.getElementById('searchInput');
const cat = document.getElementById('categorySelect');
const district = document.getElementById('districtSelect');
const grid = document.getElementById('businessGrid');
const empty = document.getElementById('emptyState');

const supabaseClient = window.supabase.createClient(
  window.VYAAPAARSETHU_SUPABASE_URL,
  window.VYAAPAARSETHU_SUPABASE_KEY
);

let businesses = [];

// BUSINESS DISPLAY
function render() {
  const q = input.value.trim().toLowerCase();
  const c = cat.value;
  const d = district.value;

  grid.innerHTML = '';

  const matches = businesses.filter(b => {
    const text = [
      b.business_name,
      b.category,
      b.district,
      b.address,
      b.description,
      b.email
    ].filter(Boolean).join(' ').toLowerCase();

    return (!q || text.includes(q)) &&
      (!c || b.category === c) &&
      (!d || b.district === d);
  });

  matches.forEach(b => {
    const card = document.createElement('article');
    card.className = 'business-card';

    const photo = document.createElement('div');
    photo.className = 'photo';

    if (b.image_url) {
      const img = document.createElement('img');
      img.src = b.image_url;
      img.alt = b.business_name;
      img.loading = 'lazy';
      img.style.cssText = 'width:100%;height:100%;object-fit:cover';
      photo.append(img);
    } else {
      photo.textContent = '🏪';
    }

    const body = document.createElement('div');
    body.className = 'card-body';

    const title = document.createElement('b');
    title.textContent = b.business_name;

    const meta = document.createElement('small');
    meta.textContent = [b.category, b.district]
      .filter(Boolean).join(' · ');

    body.append(title, meta);

    if (b.description) {
      const description = document.createElement('p');
      description.className = 'business-description';
      description.textContent = b.description;
      body.append(description);
    }

    if (b.address) {
      const address = document.createElement('small');
      address.textContent = b.address;
      body.append(address);
    }

    // BUSINESS DETAILS LINK (supports older listings without a stored slug)
    const fallbackSlug = `${String(b.business_name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'business'}-${String(b.id || '').slice(0, 8)}`;
    const businessSlug = (b.slug && b.slug.trim()) || fallbackSlug;
    if (businessSlug) {
      const details = document.createElement('a');
      details.href = '/business/' + encodeURIComponent(businessSlug);
      details.textContent = lang === 'en'
        ? 'View Details →'
        : 'കൂടുതൽ വിവരങ്ങൾ →';

      details.style.cssText =
        'display:inline-block;margin-top:12px;color:#0865c5;font-size:13px;font-weight:700;text-decoration:none';

      body.append(details);
    }

    // CONTACT DETAILS
    const contacts = document.createElement('div');
    contacts.style.cssText =
      'display:flex;gap:12px;flex-wrap:wrap;font-size:12px;font-weight:700;margin-top:10px';

    if (b.phone) {
      const call = document.createElement('a');
      call.href = 'tel:' + b.phone.replace(/[^\d+]/g, '');
      call.textContent = '☎ Call';
      call.style.color = '#0865c5';
      contacts.append(call);
    }

    if (b.whatsapp) {
      const wa = document.createElement('a');
      wa.href = 'https://wa.me/' + b.whatsapp.replace(/\D/g, '');
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.textContent = 'WhatsApp';
      wa.style.color = '#168a42';
      contacts.append(wa);
    }

    // EMAIL - OPEN GMAIL
    if (b.email) {
      const email = document.createElement('a');
      email.href =
        'https://mail.google.com/mail/?view=cm&fs=1&to=' +
        encodeURIComponent(b.email);
      email.target = '_blank';
      email.rel = 'noopener';
      email.textContent = '✉ Email';
      email.style.color = '#0865c5';
      contacts.append(email);
    }

    if (contacts.childNodes.length) {
      body.append(contacts);
    }

    card.append(photo, body);
    grid.append(card);
  });

  empty.hidden = matches.length > 0;
  empty.textContent = matches.length
    ? ''
    : 'No businesses listed yet. Please check back soon.';
}

// LOAD BUSINESSES
async function loadBusinesses() {
  const { data, error } = await supabaseClient
    .from('businesses')
    .select(
      'id,slug,business_name,category,district,address,phone,whatsapp,email,description,image_url'
    )
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    empty.hidden = false;
    empty.textContent = 'Unable to load business listings right now.';
    console.error(error);
    return;
  }

  businesses = data || [];
  render();
}

// LOAD BANNERS
async function loadBanners() {
  const section = document.getElementById('bannerSection');
  const track = document.getElementById('bannerTrack');

  if (!section || !track) return;

  const { data, error } = await supabaseClient
    .from('banner_ads')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Banner loading error:', error);
    return;
  }

  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

  const banners = (data || []).filter(b =>
    b.image_url &&
    (!b.start_date || b.start_date <= today) &&
    (!b.expiry_date || b.expiry_date >= today)
  );

  track.innerHTML = '';

  banners.forEach(b => {
    const card = document.createElement('div');
    card.className = 'banner-card';

    const img = document.createElement('img');
    img.src = b.image_url;
    img.alt = b.business_name || 'Advertisement';
    img.loading = 'lazy';

    if (b.target_url || b.phone) {
      const link = document.createElement('a');
      link.href = b.target_url || ('tel:' + b.phone);

      if (b.target_url) {
        link.target = '_blank';
        link.rel = 'noopener';
      }

      link.appendChild(img);
      card.appendChild(link);
    } else {
      card.appendChild(img);
    }

    track.appendChild(card);
  });

  section.hidden = banners.length === 0;
}

// SEARCH
function filter() {
  render();

  document.getElementById('businesses')
    .scrollIntoView({ behavior: 'smooth' });
}

document.getElementById('searchForm')
  .addEventListener('submit', e => {
    e.preventDefault();
    filter();
  });

document.querySelectorAll('.quick-cats button')
  .forEach(btn => {
    btn.addEventListener('click', () => {
      cat.value = btn.dataset.category;
      filter();
    });
  });

// START
loadBusinesses();
loadBanners();
