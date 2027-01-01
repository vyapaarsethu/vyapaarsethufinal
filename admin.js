
(() => {
  const { createClient } = window.supabase;

  const client = createClient(
    window.VYAAPAARSETHU_SUPABASE_URL,
    window.VYAAPAARSETHU_SUPABASE_KEY
  );

  const $ = id => document.getElementById(id);
  const loginBox = $('loginBox');
  const manageBox = $('manageBox');

  const val = id => $(id).value.trim();

  function status(id, msg) {
    $(id).textContent = msg;
  }

  function today() {
    const d = new Date();

    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0')
    ].join('-');
  }

  // CREATE SEO SLUG FOR NEW BUSINESS

  function makeSlug(name) {
    const cleanName = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const uniquePart = crypto.randomUUID().slice(0, 8);

    return (cleanName || 'business') + '-' + uniquePart;
  }

  // BUSINESS MANAGEMENT

  function clearForm() {
    $('businessForm').reset();
    $('businessId').value = '';
    $('formTitle').textContent = 'Add a Business';
  }

  async function refresh() {
    const { data, error } = await client
      .from('businesses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      status('manageStatus', 'Could not load listings: ' + error.message);
      return;
    }

    const list = $('businessList');
    list.innerHTML = '';

    if (!data || !data.length) {
      list.textContent = 'No businesses added yet.';
      return;
    }

    data.forEach(row => {
      const item = document.createElement('div');
      item.className = 'admin-item';

      const info = document.createElement('div');

      const name = document.createElement('strong');
      name.textContent = row.business_name;

      const meta = document.createElement('small');

      meta.textContent = [
        row.category,
        row.district,
        row.phone
      ].filter(Boolean).join(' · ');

      info.append(name, meta);

      const actions = document.createElement('div');
      actions.className = 'admin-actions';

      // EDIT BUSINESS

      const edit = document.createElement('button');
      edit.className = 'admin-btn secondary';
      edit.textContent = 'Edit';

      edit.onclick = () => {
        $('businessId').value = row.id;
        $('businessName').value = row.business_name || '';
        $('businessCategory').value = row.category || 'Business';
        $('businessDistrict').value = row.district || '';
        $('businessPhone').value = row.phone || '';
        $('businessWhatsapp').value = row.whatsapp || '';
        $('businessEmail').value = row.email || '';
        $('businessAddress').value = row.address || '';
        $('businessImage').value = row.image_url || '';
        $('businessDescription').value = row.description || '';

        $('formTitle').textContent = 'Edit Business';

        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      };

      // DELETE BUSINESS

      const del = document.createElement('button');
      del.className = 'admin-btn danger';
      del.textContent = 'Delete';

      del.onclick = async () => {
        if (!confirm('Delete ' + row.business_name + '?')) return;

        const { error } = await client
          .from('businesses')
          .delete()
          .eq('id', row.id);

        if (error) {
          status('manageStatus', 'Delete failed: ' + error.message);
        } else {
          status('manageStatus', 'Business deleted.');
          refresh();
        }
      };

      actions.append(edit, del);
      item.append(info, actions);
      list.append(item);
    });
  }

  // SAVE BUSINESS

  $('businessForm').addEventListener('submit', async e => {
    e.preventDefault();

    status('manageStatus', 'Saving...');

    const payload = {
      business_name: val('businessName'),
      category: val('businessCategory'),
      district: val('businessDistrict'),
      phone: val('businessPhone'),
      whatsapp: val('businessWhatsapp'),
      email: val('businessEmail'),
      address: val('businessAddress'),
      image_url: val('businessImage'),
      description: val('businessDescription'),
      is_active: true
    };

    const id = val('businessId');

    // Generate SEO slug only for new businesses.
    // Existing business slug will remain unchanged.

    if (!id) {
      payload.slug = makeSlug(payload.business_name);
    }

    const result = id
      ? await client
          .from('businesses')
          .update(payload)
          .eq('id', id)
      : await client
          .from('businesses')
          .insert(payload);

    if (result.error) {
      status('manageStatus', 'Save failed: ' + result.error.message);
      return;
    }

    status('manageStatus', 'Saved successfully!');

    clearForm();
    refresh();
  });

  $('cancelEdit').onclick = clearForm;

  // BANNER MANAGEMENT

  let editingBannerId = '';
  let editingBannerImageUrl = '';

  function clearBannerForm() {
    $('bannerForm').reset();
    $('bannerId').value = '';

    editingBannerId = '';
    editingBannerImageUrl = '';

    status('bannerStatus', '');
  }

  $('clearBanner').onclick = clearBannerForm;

  // LOAD EXISTING BANNERS

  async function refreshBanners() {
    const list = $('bannerList');

    list.textContent = 'Loading advertisements...';

    const { data, error } = await client
      .from('banner_ads')
      .select('*');

    if (error) {
      list.textContent = 'Could not load banners: ' + error.message;
      return;
    }

    list.innerHTML = '';

    if (!data || !data.length) {
      list.textContent = 'No advertisements added yet.';
      return;
    }

    data.forEach(row => {
      const item = document.createElement('div');
      item.className = 'admin-item';

      const info = document.createElement('div');

      const name = document.createElement('strong');
      name.textContent = row.business_name || 'Advertisement';

      const img = document.createElement('img');

      img.src = row.image_url || '';
      img.alt = row.business_name || 'Banner';

      img.style.cssText =
        'display:block;width:220px;max-width:100%;height:85px;object-fit:contain;margin:8px 0';

      const meta = document.createElement('small');

      meta.textContent =
        'Start: ' + (row.start_date || '-') +
        ' | Expiry: ' + (row.expiry_date || '-') +
        ' | ' + (row.is_active ? 'Active' : 'Inactive');

      info.append(name, img, meta);

      const actions = document.createElement('div');
      actions.className = 'admin-actions';

      // EDIT BANNER

      const edit = document.createElement('button');
      edit.className = 'admin-btn secondary';
      edit.textContent = 'Edit';

      edit.onclick = () => {
        editingBannerId = row.id;
        editingBannerImageUrl = row.image_url || '';

        $('bannerId').value = row.id;
        $('bannerName').value = row.business_name || '';
        $('bannerExpiry').value = row.expiry_date || '';
        $('bannerLink').value = row.target_url || '';
        $('bannerPhone').value = row.phone || '';
        $('bannerImage').value = '';

        status(
          'bannerStatus',
          'Editing banner. Choose a new image only if you want to replace the old one.'
        );

        $('bannerForm').scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      };

      // DELETE BANNER

      const del = document.createElement('button');
      del.className = 'admin-btn danger';
      del.textContent = 'Delete';

      del.onclick = async () => {
        if (!confirm('Delete this advertisement?')) return;

        const { error } = await client
          .from('banner_ads')
          .delete()
          .eq('id', row.id);

        if (error) {
          status('bannerStatus', 'Delete failed: ' + error.message);
        } else {
          status('bannerStatus', 'Advertisement deleted.');
          refreshBanners();
        }
      };

      actions.append(edit, del);
      item.append(info, actions);
      list.append(item);
    });
  }

  // UPLOAD IMAGE AND SAVE BANNER

  $('bannerForm').addEventListener('submit', async e => {
    e.preventDefault();

    const name = val('bannerName');
    const expiry = val('bannerExpiry');
    const link = val('bannerLink');
    const phone = val('bannerPhone');
    const file = $('bannerImage').files[0];

    if (!name || !expiry) {
      status(
        'bannerStatus',
        'Please enter business name and expiry date.'
      );
      return;
    }

    if (!editingBannerId && !file) {
      status(
        'bannerStatus',
        'Please select a banner image.'
      );
      return;
    }

    if (file && !file.type.startsWith('image/')) {
      status(
        'bannerStatus',
        'Please select a valid image file.'
      );
      return;
    }

    status('bannerStatus', 'Uploading banner image...');

    let imageUrl = editingBannerImageUrl;

    // UPLOAD TO SUPABASE STORAGE

    if (file) {
      const extension = file.name.split('.').pop().toLowerCase();

      const filePath =
        Date.now() + '-' +
        Math.random().toString(36).slice(2) +
        '.' + extension;

      const { error: uploadError } = await client
        .storage
        .from('banner-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        status(
          'bannerStatus',
          'Image upload failed: ' + uploadError.message
        );
        return;
      }

      const { data: urlData } = client
        .storage
        .from('banner-images')
        .getPublicUrl(filePath);

      imageUrl = urlData.publicUrl;
    }

    // SAVE TO banner_ads TABLE

    const payload = {
      business_name: name,
      image_url: imageUrl,
      target_url: link,
      phone: phone,
      start_date: editingBannerId ? undefined : today(),
      expiry_date: expiry,
      is_active: true
    };

    // Keep original start date while editing.

    if (editingBannerId) {
      delete payload.start_date;
    }

    status('bannerStatus', 'Saving advertisement...');

    const result = editingBannerId
      ? await client
          .from('banner_ads')
          .update(payload)
          .eq('id', editingBannerId)
      : await client
          .from('banner_ads')
          .insert(payload);

    if (result.error) {
      status(
        'bannerStatus',
        'Save failed: ' + result.error.message
      );
      return;
    }

    status('bannerStatus', 'Advertisement saved successfully!');

    clearBannerForm();
    refreshBanners();
  });

  // LOGIN AND SESSION

  async function showSession() {
    const {
      data: { session }
    } = await client.auth.getSession();

    loginBox.classList.toggle('hidden', !!session);
    manageBox.classList.toggle('hidden', !session);

    if (session) {
      refresh();
      refreshBanners();
    }
  }

  // LOGIN

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();

    status('loginStatus', 'Signing in...');

    const { error } = await client.auth.signInWithPassword({
      email: val('email'),
      password: $('password').value
    });

    if (error) {
      status('loginStatus', 'Login failed: ' + error.message);
      return;
    }

    status('loginStatus', '');

    showSession();
  });

  // LOGOUT

  $('logoutBtn').onclick = async () => {
    await client.auth.signOut();

    clearForm();
    clearBannerForm();

    showSession();
  };

  client.auth.onAuthStateChange(() => {
    showSession();
  });

  showSession();

})();
