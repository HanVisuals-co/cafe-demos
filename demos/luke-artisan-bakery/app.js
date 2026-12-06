(function () {
  "use strict";

  const state = {
    data: null,
    activeCategory: "Semua",
    searchQuery: "",
    finderStep: 0,
    finderAnswers: {
      caffeine: null,
      taste: null,
      temp: null
    },
    selectedPackageId: null,
    guestCount: 15,
    selectedAddons: new Set(),
    selectedRating: 0,
    badgeDismissed: false
  };

  const FINDER_STEPS = [
    {
      key: "caffeine",
      question: "Hari ini lagi ingin minum kopi atau non-kopi?",
      options: [
        { value: "coffee", label: "Kopi", sub: "Espresso, kopi susu, atau seduh manual" },
        { value: "non-coffee", label: "Non-Kopi & Camilan", sub: "Teh, matcha, atau teman pastry hangat" }
      ]
    },
    {
      key: "taste",
      question: "Profil rasa seperti apa yang paling kamu cari?",
      options: [
        { value: "creamy", label: "Creamy dan Lembut", sub: "Tekstur susu halus dan seimbang" },
        { value: "bold", label: "Kuat dan Tegas", sub: "Karakter kopi lebih menonjol" },
        { value: "fresh", label: "Segar dan Ringan", sub: "Aroma buah atau teh yang bersih" },
        { value: "sweet", label: "Manis dan Gurih", sub: "Cocok untuk teman santai atau pastry" }
      ]
    },
    {
      key: "temp",
      question: "Lebih suka penyajian dingin atau hangat?",
      options: [
        { value: "iced", label: "Dingin dengan Es", sub: "Segar diminum siang hari" },
        { value: "hot", label: "Hangat", sub: "Nyaman dinikmati pelan" },
        { value: "both", label: "Bebas / Keduanya Cocok", sub: "Tampilkan semua opsi terbaik" }
      ]
    }
  ];

  function $(id) {
    return document.getElementById(id);
  }

  function formatRupiah(amount) {
    return "Rp " + new Intl.NumberFormat("id-ID").format(Number(amount) || 0);
  }

  function buildWaUrl(phone, message) {
    const cleanPhone = String(phone || "").replace(/[^\d]/g, "");
    return "https://wa.me/" + cleanPhone + "?text=" + encodeURIComponent(message);
  }

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value || "";
  }

  function applyTheme(theme) {
    if (!theme) return;
    const root = document.documentElement;
    const colors = theme.colors || {};
    const colorMap = {
      bg: "--bg",
      surface: "--surface",
      surfaceAlt: "--surface-alt",
      text: "--text",
      muted: "--muted",
      accent: "--accent",
      accentHover: "--accent-hover",
      accentText: "--accent-text",
      border: "--border",
      borderStrong: "--border-strong",
      darkBg: "--dark-bg",
      darkSurface: "--dark-surface",
      darkText: "--dark-text",
      darkMuted: "--dark-muted",
      darkAccent: "--dark-accent",
      darkAccentHover: "--dark-accent-hover",
      darkAccentText: "--dark-accent-text",
      darkBorder: "--dark-border",
      darkBorderStrong: "--dark-border-strong"
    };

    Object.keys(colorMap).forEach(function (key) {
      if (colors[key]) {
        root.style.setProperty(colorMap[key], colors[key]);
      }
    });

    if (theme.fonts) {
      if (theme.fonts.display) {
        root.style.setProperty("--font-display", '"' + theme.fonts.display + '", Georgia, serif');
      }
      if (theme.fonts.body) {
        root.style.setProperty("--font-body", '"' + theme.fonts.body + '", system-ui, sans-serif');
      }
      if (theme.fonts.googleFontsUrl) {
        const fontLink = $("dynamic-fonts");
        if (fontLink) fontLink.href = theme.fonts.googleFontsUrl;
      }
    }

    if (theme.radius) {
      if (theme.radius.card) root.style.setProperty("--radius-card", theme.radius.card);
      if (theme.radius.button) root.style.setProperty("--radius-btn", theme.radius.button);
      if (theme.radius.input) root.style.setProperty("--radius-input", theme.radius.input);
    }
  }

  function buildNavItems(features) {
    const items = [];
    if (features.interactiveMenu) items.push({ href: "#menu", label: "Menu" });
    if (features.flavorFinder) items.push({ href: "#rekomendasi", label: "Pilih Rasa" });
    if (features.tableReservation) items.push({ href: "#reservasi", label: "Reservasi" });
    if (features.eventCalculator) items.push({ href: "#event", label: "Acara" });
    if (features.feedbackFunnel) items.push({ href: "#feedback", label: "QR Rating" });
    return items;
  }

  function applyFeatures(data) {
    const features = data.features || {};
    const sections = document.querySelectorAll("[data-feature]");
    sections.forEach(function (section) {
      const key = section.getAttribute("data-feature");
      const enabled = Boolean(features[key]);
      section.hidden = !enabled;
    });

    const navItems = buildNavItems(features);
    const desktopNav = $("desktop-nav");
    const mobileList = $("mobile-nav-list");
    const footerLinks = $("footer-links");

    if (desktopNav) desktopNav.innerHTML = "";
    if (mobileList) mobileList.innerHTML = "";
    if (footerLinks) footerLinks.innerHTML = "";

    navItems.forEach(function (item) {
      if (desktopNav) {
        const a = document.createElement("a");
        a.href = item.href;
        a.textContent = item.label;
        desktopNav.appendChild(a);
      }

      if (mobileList) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = item.href;
        a.textContent = item.label;
        a.addEventListener("click", closeMobileDrawer);
        li.appendChild(a);
        mobileList.appendChild(li);
      }

      if (footerLinks) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = item.href;
        a.textContent = item.label;
        li.appendChild(a);
        footerLinks.appendChild(li);
      }
    });

    if (footerLinks && data.meta && data.meta.mapsUrl) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = data.meta.mapsUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Google Maps";
      li.appendChild(a);
      footerLinks.appendChild(li);
    }

    const headerCta = $("header-cta");
    if (headerCta) {
      if (features.tableReservation) {
        headerCta.href = "#reservasi";
        headerCta.textContent = "Reservasi Meja";
        headerCta.removeAttribute("target");
      } else if (data.meta && data.meta.whatsappNumber) {
        headerCta.href = buildWaUrl(
          data.meta.whatsappNumber,
          "Halo " + data.meta.name + ", saya ingin bertanya seputar kunjungan."
        );
        headerCta.target = "_blank";
        headerCta.rel = "noopener noreferrer";
        headerCta.textContent = "Hubungi WhatsApp";
      } else {
        headerCta.hidden = true;
      }
    }

    const primaryCta = $("hero-primary-cta");
    if (primaryCta) {
      if (features.interactiveMenu) {
        primaryCta.href = "#menu";
        primaryCta.textContent = "Lihat Menu";
      } else if (navItems.length > 0) {
        primaryCta.href = navItems[0].href;
        primaryCta.textContent = "Lihat " + navItems[0].label;
      } else {
        primaryCta.hidden = true;
      }
    }
  }

  function renderHeaderAndHero(data) {
    const meta = data.meta || {};
    const media = data.media || {};
    const hero = data.hero || {};

    document.title = meta.name + (meta.badgeNote ? " (" + meta.badgeNote + ")" : "") + " | hanvisuals";

    const brandLink = $("brand-link");
    if (brandLink) {
      brandLink.innerHTML = "";
      if (media.logoImage) {
        const img = document.createElement("img");
        img.src = media.logoImage;
        img.alt = "Logo " + meta.name;
        img.className = "brand-logo-img";
        img.width = 120;
        img.height = 36;
        brandLink.appendChild(img);
      }
      const span = document.createElement("span");
      span.className = "brand-text";
      span.textContent = meta.wordmark || meta.name || "Kafe Demo";
      brandLink.appendChild(span);
      if (meta.wordmarkSub) {
        const sub = document.createElement("span");
        sub.className = "brand-sub";
        sub.textContent = meta.wordmarkSub;
        brandLink.appendChild(sub);
        brandLink.setAttribute("aria-label", meta.name || "");
      }
    }

    setText("mobile-drawer-title", meta.name || "Navigasi");
    setText("hero-location", meta.neighborhood || meta.city || "");
    setText("hero-headline", hero.headline || "");
    // Mixed-weight headline like the brand's feed: [{ "t": "Your " }, { "t": "ultimate WFC", "b": true }]
    const headlineEl = $("hero-headline");
    if (headlineEl && Array.isArray(hero.headlineParts)) {
      headlineEl.textContent = "";
      hero.headlineParts.forEach(function (part) {
        const el = document.createElement(part.b ? "strong" : "span");
        el.textContent = part.t || "";
        headlineEl.appendChild(el);
      });
    }
    setText("hero-subheadline", hero.subheadline || "");
    setText("hero-hours", meta.hours ? "Jam buka: " + meta.hours : "");

    const highlightsEl = $("hero-highlights");
    if (highlightsEl) {
      highlightsEl.innerHTML = "";
      (hero.highlights || []).forEach(function (line) {
        const li = document.createElement("li");
        li.textContent = line;
        highlightsEl.appendChild(li);
      });
    }

    const heroImg = $("hero-img");
    if (heroImg && media.heroImage) {
      if (heroImg.src !== media.heroImage) {
        heroImg.src = media.heroImage;
      }
      heroImg.alt = media.heroAlt || "Suasana dan sajian di " + meta.name;
    }

    const ambienceFigure = $("ambience-figure");
    const ambienceImg = $("ambience-img");
    if (ambienceFigure && ambienceImg) {
      if (media.ambienceImage) {
        ambienceFigure.hidden = false;
        ambienceImg.src = media.ambienceImage;
        ambienceImg.alt = media.ambienceAlt || "Suasana ruang duduk di " + meta.name;
      } else {
        ambienceFigure.hidden = true;
      }
    }
  }

  function renderSignatureShowcase(data) {
    if (!data.features || !data.features.interactiveMenu) return;
    const menu = data.menu || {};
    const sigBlock = $("signature-block");
    const sigGrid = $("signature-grid");
    if (!sigBlock || !sigGrid) return;

    setText("signature-title", menu.signatureTitle || "Pilihan Signature Barista");
    setText("signature-subtitle", menu.signatureSubtitle || "");

    const signatureItems = (menu.items || []).filter(function (item) {
      return Boolean(item.signature && item.image);
    }).slice(0, 4);

    if (signatureItems.length === 0) {
      sigBlock.hidden = true;
      return;
    }

    sigBlock.hidden = false;
    sigGrid.innerHTML = "";
    signatureItems.forEach(function (item) {
      const li = document.createElement("li");
      li.className = "signature-card";
      li.dataset.id = item.id;

      const media = document.createElement("div");
      media.className = "signature-media";

      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name;
      img.width = 800;
      img.height = 600;
      img.loading = "lazy";
      img.decoding = "async";

      const tag = document.createElement("span");
      tag.className = "signature-tag";
      tag.textContent = "Signature";

      media.appendChild(img);
      media.appendChild(tag);

      const body = document.createElement("div");
      body.className = "signature-body";

      const cat = document.createElement("p");
      cat.className = "signature-cat";
      cat.textContent = item.category;

      const name = document.createElement("h3");
      name.className = "signature-name";
      name.textContent = item.name;

      const desc = document.createElement("p");
      desc.className = "signature-desc";
      desc.textContent = item.description;

      const price = document.createElement("p");
      price.className = "signature-price";
      price.textContent = formatRupiah(item.price);

      body.appendChild(cat);
      body.appendChild(name);
      body.appendChild(desc);
      body.appendChild(price);

      li.appendChild(media);
      li.appendChild(body);
      sigGrid.appendChild(li);
    });
  }

  function renderMenu(data) {
    if (!data.features || !data.features.interactiveMenu) return;
    const menu = data.menu || {};
    setText("menu-title", menu.title || "Daftar Menu");
    setText("menu-subtitle", menu.subtitle || "");

    const categories = menu.categories || ["Semua"];
    // no "Semua" tab in the data: start on the first category
    if (categories.indexOf(state.activeCategory) === -1) state.activeCategory = categories[0];
    const tabsEl = $("menu-tabs");
    if (tabsEl) {
      tabsEl.innerHTML = "";
      categories.forEach(function (cat) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tab-btn";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(state.activeCategory === cat));
        btn.textContent = cat;
        btn.addEventListener("click", function () {
          state.activeCategory = cat;
          renderMenu(state.data);
        });
        tabsEl.appendChild(btn);
      });
    }

    const query = state.searchQuery.trim().toLowerCase();
    const filtered = (menu.items || []).filter(function (item) {
      const catMatch = query || state.activeCategory === "Semua" || item.category === state.activeCategory;
      const textMatch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return catMatch && textMatch;
    });

    const listEl = $("menu-list");
    const emptyEl = $("menu-empty");
    if (!listEl || !emptyEl) return;

    listEl.innerHTML = "";
    if (filtered.length === 0) {
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    filtered.forEach(function (item) {
      const li = document.createElement("li");
      li.className = "menu-item";
      li.dataset.id = item.id;

      const top = document.createElement("div");
      top.className = "menu-item-top";

      const name = document.createElement("h3");
      name.className = "menu-item-name";
      name.textContent = item.name;

      const price = document.createElement("span");
      price.className = "menu-item-price";
      price.textContent = formatRupiah(item.price);

      top.appendChild(name);
      top.appendChild(price);

      const desc = document.createElement("p");
      desc.className = "menu-item-desc";
      desc.textContent = item.description;

      const metaRow = document.createElement("div");
      metaRow.className = "menu-item-meta";

      const catTag = document.createElement("span");
      catTag.textContent = item.category;
      metaRow.appendChild(catTag);

      if (item.signature) {
        const sig = document.createElement("span");
        sig.className = "menu-signature-label";
        sig.textContent = "Pilihan Barista";
        metaRow.appendChild(sig);
      }

      li.appendChild(top);
      li.appendChild(desc);
      li.appendChild(metaRow);
      listEl.appendChild(li);
    });
  }

  function renderFlavorFinder(data) {
    if (!data.features || !data.features.flavorFinder) return;
    const finder = data.flavorFinder || {};
    setText("finder-title", finder.title || "Bingung pesan apa?");
    setText("finder-subtitle", finder.subtitle || "");

    const qWrap = $("finder-question-wrap");
    const resWrap = $("finder-result");
    const backBtn = $("finder-back-btn");

    if (state.finderStep >= FINDER_STEPS.length) {
      setText("finder-step-label", "Hasil Rekomendasi");
      qWrap.hidden = true;
      resWrap.hidden = false;
      renderFinderResults(data);
      return;
    }

    qWrap.hidden = false;
    resWrap.hidden = true;

    const current = FINDER_STEPS[state.finderStep];
    setText("finder-step-label", "Langkah " + (state.finderStep + 1) + " dari " + FINDER_STEPS.length);
    setText("finder-question", current.question);
    backBtn.hidden = state.finderStep === 0;

    const optionsEl = $("finder-options");
    optionsEl.innerHTML = "";
    current.options.forEach(function (opt) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";

      const title = document.createElement("span");
      title.textContent = opt.label;

      const sub = document.createElement("span");
      sub.className = "option-sub";
      sub.textContent = opt.sub;

      btn.appendChild(title);
      btn.appendChild(sub);
      btn.addEventListener("click", function () {
        state.finderAnswers[current.key] = opt.value;
        state.finderStep += 1;
        renderFlavorFinder(state.data);
      });
      optionsEl.appendChild(btn);
    });
  }

  function renderFinderResults(data) {
    const items = (data.menu && data.menu.items) || [];
    const ans = state.finderAnswers;

    const scored = items
      .map(function (item) {
        const tags = item.tags || {};
        let score = 0;
        if (tags.caffeine === ans.caffeine) score += 4;
        if (tags.taste === ans.taste) score += 3;
        if (ans.temp === "both" || tags.temp === "both" || tags.temp === ans.temp) score += 2;
        if (item.signature) score += 1;
        return { item: item, score: score };
      })
      .sort(function (a, b) {
        return b.score - a.score;
      })
      .slice(0, 2);

    const listEl = $("finder-result-list");
    listEl.innerHTML = "";

    scored.forEach(function (entry) {
      const item = entry.item;
      const card = document.createElement("div");
      card.className = "finder-rec-card";

      const head = document.createElement("div");
      head.className = "finder-rec-head";

      const title = document.createElement("h4");
      title.textContent = item.name;

      const price = document.createElement("span");
      price.className = "finder-rec-price";
      price.textContent = formatRupiah(item.price);

      head.appendChild(title);
      head.appendChild(price);

      const desc = document.createElement("p");
      desc.className = "finder-rec-desc";
      desc.textContent = item.description;

      const waLink = document.createElement("a");
      waLink.className = "btn-hero-primary btn-compact";
      waLink.target = "_blank";
      waLink.rel = "noopener noreferrer";
      waLink.textContent = "Pesan Menu Ini via WhatsApp";
      waLink.href = buildWaUrl(
        data.meta.whatsappNumber,
        "Halo " + data.meta.name + ", saya ingin memesan " + item.name + " (" + formatRupiah(item.price) + ")."
      );

      card.appendChild(head);
      card.appendChild(desc);
      card.appendChild(waLink);
      listEl.appendChild(card);
    });
  }

  function renderReservation(data) {
    if (!data.features || !data.features.tableReservation) return;
    const res = data.reservation || {};
    const meta = data.meta || {};

    setText("res-title", res.title || "Reservasi Meja");
    setText("res-subtitle", res.subtitle || "");
    setText("res-address", meta.address || "");
    setText("res-hours", meta.hours || "");

    const mapsLink = $("res-maps-link");
    if (mapsLink) {
      mapsLink.href = meta.mapsUrl || "#";
    }

    const igLink = $("res-ig-link");
    if (igLink) {
      igLink.href = meta.instagramUrl || "#";
      igLink.textContent = meta.instagramHandle || "Instagram";
    }

    const timeSelect = $("res-time");
    if (timeSelect) {
      timeSelect.innerHTML = "";
      (res.timeSlots || ["10:00", "14:00", "19:00"]).forEach(function (slot) {
        const opt = document.createElement("option");
        opt.value = slot;
        opt.textContent = slot + " WIB";
        timeSelect.appendChild(opt);
      });
    }

    const areaSelect = $("res-area");
    if (areaSelect) {
      areaSelect.innerHTML = "";
      (res.areas || ["Indoor"]).forEach(function (area) {
        const opt = document.createElement("option");
        opt.value = area;
        opt.textContent = area;
        areaSelect.appendChild(opt);
      });
    }

    const guestsInput = $("res-guests");
    if (guestsInput && res.maxGuests) {
      guestsInput.max = String(res.maxGuests);
    }

    const dateInput = $("res-date");
    if (dateInput && !dateInput.value) {
      const today = new Date();
      dateInput.min = today.toISOString().split("T")[0];
      dateInput.value = today.toISOString().split("T")[0];
    }
  }

  function renderEventCalculator(data) {
    if (!data.features || !data.features.eventCalculator) return;
    const ev = data.eventCalculator || {};
    const packages = ev.packages || [];
    if (packages.length === 0) return;

    setText("event-title", ev.title || "Estimasi Booking Acara");
    setText("event-subtitle", ev.subtitle || "");

    if (!state.selectedPackageId) {
      state.selectedPackageId = packages[0].id;
      state.guestCount = packages[0].minGuests || 10;
    }

    const activePkg =
      packages.find(function (p) {
        return p.id === state.selectedPackageId;
      }) || packages[0];

    if (state.guestCount < activePkg.minGuests) {
      state.guestCount = activePkg.minGuests;
    }

    const pkgContainer = $("event-packages");
    pkgContainer.innerHTML = "";
    packages.forEach(function (pkg) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "package-btn";
      btn.setAttribute("aria-pressed", String(pkg.id === activePkg.id));

      const top = document.createElement("span");
      top.className = "package-btn-top";

      const name = document.createElement("span");
      name.textContent = pkg.name;

      const rate = document.createElement("span");
      rate.textContent = formatRupiah(pkg.pricePerPerson) + " / orang";

      top.appendChild(name);
      top.appendChild(rate);

      const sub = document.createElement("span");
      sub.className = "package-btn-sub";
      sub.textContent = "Min. " + pkg.minGuests + " orang · " + pkg.includes;

      btn.appendChild(top);
      btn.appendChild(sub);
      btn.addEventListener("click", function () {
        state.selectedPackageId = pkg.id;
        if (state.guestCount < pkg.minGuests) {
          state.guestCount = pkg.minGuests;
        }
        renderEventCalculator(state.data);
      });
      pkgContainer.appendChild(btn);
    });

    const guestsNumber = $("event-guests");
    const guestsRange = $("event-guests-range");
    setText("event-min-note", "Minimal " + activePkg.minGuests + " peserta");
    guestsNumber.min = String(activePkg.minGuests);
    guestsNumber.value = String(state.guestCount);
    guestsRange.min = String(activePkg.minGuests);
    guestsRange.value = String(Math.min(state.guestCount, Number(guestsRange.max)));

    const addonsContainer = $("event-addons");
    addonsContainer.innerHTML = "";
    (ev.addons || []).forEach(function (addon) {
      const label = document.createElement("label");
      label.className = "addon-item";
      label.htmlFor = "addon-" + addon.id;

      const left = document.createElement("span");
      left.className = "addon-left";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.id = "addon-" + addon.id;
      checkbox.checked = state.selectedAddons.has(addon.id);
      checkbox.addEventListener("change", function () {
        if (checkbox.checked) {
          state.selectedAddons.add(addon.id);
        } else {
          state.selectedAddons.delete(addon.id);
        }
        updateEventReceipt(state.data);
      });

      const title = document.createElement("span");
      title.textContent = addon.name;

      left.appendChild(checkbox);
      left.appendChild(title);

      const price = document.createElement("span");
      price.className = "addon-price";
      price.textContent = "+ " + formatRupiah(addon.flatPrice);

      label.appendChild(left);
      label.appendChild(price);
      addonsContainer.appendChild(label);
    });

    updateEventReceipt(data);
  }

  function updateEventReceipt(data) {
    const ev = data.eventCalculator || {};
    const packages = ev.packages || [];
    const activePkg =
      packages.find(function (p) {
        return p.id === state.selectedPackageId;
      }) || packages[0];
    if (!activePkg) return;

    setText("receipt-package-name", activePkg.name);
    setText("receipt-package-includes", activePkg.includes);

    const linesEl = $("receipt-lines");
    linesEl.innerHTML = "";

    const baseTotal = state.guestCount * activePkg.pricePerPerson;
    let total = baseTotal;

    function addReceiptLine(label, value) {
      const row = document.createElement("div");
      row.className = "receipt-line";
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      row.appendChild(dt);
      row.appendChild(dd);
      linesEl.appendChild(row);
    }

    addReceiptLine(
      state.guestCount + " peserta x " + formatRupiah(activePkg.pricePerPerson),
      formatRupiah(baseTotal)
    );

    const selectedAddonNames = [];
    (ev.addons || []).forEach(function (addon) {
      if (state.selectedAddons.has(addon.id)) {
        total += addon.flatPrice;
        selectedAddonNames.push(addon.name);
        addReceiptLine(addon.name, formatRupiah(addon.flatPrice));
      }
    });

    setText("receipt-total", formatRupiah(total));

    const waBtn = $("event-wa-link");
    if (waBtn && data.meta) {
      const addonLine = selectedAddonNames.length > 0 ? "\nTambahan: " + selectedAddonNames.join(", ") : "";
      const msg =
        "Halo " +
        data.meta.name +
        ", saya ingin menanyakan ketersediaan booking acara:\n" +
        "Paket: " +
        activePkg.name +
        "\nJumlah peserta: " +
        state.guestCount +
        " orang" +
        addonLine +
        "\nEstimasi awal: " +
        formatRupiah(total);
      waBtn.href = buildWaUrl(data.meta.whatsappNumber, msg);
    }
  }

  function renderFeedbackFunnel(data) {
    if (!data.features || !data.features.feedbackFunnel) return;
    const fb = data.feedbackFunnel || {};
    setText("feedback-title", fb.title || "Simulasi QR Meja");
    setText("feedback-subtitle", fb.subtitle || "");

    const mapsBtn = $("feedback-maps-link");
    if (mapsBtn) {
      mapsBtn.href = fb.googleMapsReviewUrl || (data.meta && data.meta.mapsUrl) || "#";
    }

    const starsWrap = $("rating-stars");
    starsWrap.innerHTML = "";
    for (let i = 1; i <= 5; i += 1) {
      (function (starVal) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "star-btn" + (state.selectedRating >= starVal ? " is-active" : "");
        btn.setAttribute("aria-label", "Beri rating " + starVal + " dari 5 bintang");
        btn.setAttribute("aria-pressed", String(state.selectedRating === starVal));
        btn.innerHTML =
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
          '<path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z"></path>' +
          "</svg>";
        btn.addEventListener("click", function () {
          state.selectedRating = starVal;
          renderFeedbackFunnel(state.data);
          updateFeedbackBranch(state.data);
        });
        starsWrap.appendChild(btn);
      })(i);
    }
  }

  function updateFeedbackBranch(data) {
    const fb = data.feedbackFunnel || {};
    const threshold = Number(fb.threshold) || 4;
    const posBox = $("feedback-positive");
    const negBox = $("feedback-negative");
    const sentBox = $("fb-sent-box");
    const errorBox = $("fb-error");

    if (errorBox) errorBox.hidden = true;
    if (sentBox) sentBox.hidden = true;
    const privateForm = $("feedback-private-form");
    if (privateForm) privateForm.hidden = false;

    if (state.selectedRating === 0) {
      setText("rating-caption", "Pilih jumlah bintang untuk mencoba alur QR meja.");
      posBox.hidden = true;
      negBox.hidden = true;
      return;
    }

    setText("rating-caption", "Anda memilih " + state.selectedRating + " dari 5 bintang.");
    if (state.selectedRating >= threshold) {
      posBox.hidden = false;
      negBox.hidden = true;
    } else {
      posBox.hidden = true;
      negBox.hidden = false;
    }
  }

  function renderFooterAndAgency(data) {
    const meta = data.meta || {};
    const agency = data.agency || {};

    setText("footer-brand-name", meta.name || "Kafe Demo");
    setText("footer-address", meta.address || "");
    setText("footer-hours", meta.hours ? "Jam buka: " + meta.hours : "");
    setText(
      "footer-demo-note",
      "Halaman ini adalah prototipe interaktif oleh hanvisuals. Informasi final mengikuti konfirmasi pemilik kafe."
    );
    setText("footer-watermark", meta.name || "Kopi Contoh");

    const badge = $("agency-badge");
    if (badge && agency.enabled !== false) {
      badge.hidden = false;
      setText("agency-label", "Demo hanvisuals");
      const cta = $("agency-cta");
      if (cta) {
        cta.textContent = "Tanya Live";
        cta.href = buildWaUrl(
          agency.whatsapp,
          "Halo hanvisuals, saya tertarik dengan konsep website demo untuk " + (meta.name || "kafe kami") + "."
        );
      }
    }
  }

  function createLeafSvg(size) {
    return (
      '<svg width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M52 12C33 13 18 24 14 44c19-3 32-16 38-32z"></path>' +
      '<path d="M12 50c9-11 22-22 36-32"></path>' +
      '<path d="M26 35c-2-5-1-10 2-14M34 28c4 1 8 0 11-2"></path>' +
      "</svg>"
    );
  }

  function createBeanSvg(size) {
    return (
      '<svg width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<ellipse cx="32" cy="32" rx="16" ry="23" transform="rotate(-18 32 32)"></ellipse>' +
      '<path d="M25 13c7 11 1 25 11 38"></path>' +
      "</svg>"
    );
  }

  function renderAmbientMotifs(data) {
    const layers = document.querySelectorAll(".ambient-layer");
    layers.forEach(function (layer) {
      layer.innerHTML = "";
    });

    const motion = (data && data.motion) || {};
    if (motion.enabled === false || motion.motif === "none") return;

    const motifType = motion.motif || "botanical-coffee";
    const allowLeaf = motifType === "botanical-coffee" || motifType === "botanical";
    const allowBean = motifType === "botanical-coffee" || motifType === "coffee";

    const specs = [
      {
        zone: "hero",
        kind: "leaf",
        size: 132,
        top: "14%",
        right: "6%",
        speed: -0.14,
        drift: 18,
        rotate: -12
      },
      {
        zone: "hero",
        kind: "bean",
        size: 62,
        bottom: "7%",
        right: "6%",
        speed: -0.22,
        drift: -14,
        rotate: 22
      },
      {
        zone: "intro",
        kind: "leaf",
        size: 96,
        top: "5%",
        right: "4%",
        speed: 0.12,
        drift: 14,
        rotate: 18
      },
      {
        zone: "intro",
        kind: "bean",
        size: 56,
        bottom: "10%",
        right: "7%",
        speed: -0.15,
        drift: -12,
        rotate: -24
      },
      {
        zone: "dark",
        kind: "leaf",
        size: 124,
        top: "12%",
        right: "5%",
        speed: 0.14,
        drift: -16,
        rotate: -16
      },
      {
        zone: "dark",
        kind: "bean",
        size: 62,
        bottom: "10%",
        left: "5%",
        speed: -0.12,
        drift: 14,
        rotate: 28
      }
    ];

    specs.forEach(function (spec) {
      if (spec.kind === "leaf" && !allowLeaf) return;
      if (spec.kind === "bean" && !allowBean) return;

      const layer = document.querySelector('.ambient-layer[data-ambient-zone="' + spec.zone + '"]');
      if (!layer) return;

      const node = document.createElement("div");
      node.className = "ambient-motif";
      node.setAttribute("aria-hidden", "true");
      node.setAttribute("data-parallax-speed", String(spec.speed));
      node.setAttribute("data-parallax-drift", String(spec.drift));
      node.setAttribute("data-base-rotate", String(spec.rotate));

      if (spec.top) node.style.top = spec.top;
      if (spec.bottom) node.style.bottom = spec.bottom;
      if (spec.left) node.style.left = spec.left;
      if (spec.right) node.style.right = spec.right;

      node.style.transform = "translate3d(0, 0, 0) rotate(" + spec.rotate + "deg)";
      node.innerHTML = spec.kind === "leaf" ? createLeafSvg(spec.size) : createBeanSvg(spec.size);
      layer.appendChild(node);
    });
  }

  function setupParallaxMotion() {
    const heroBackdrop = document.querySelector(".hero-backdrop");
    const motifs = Array.from(document.querySelectorAll(".ambient-motif"));
    if (!heroBackdrop && motifs.length === 0) return;

    let ticking = false;

    function updateFrame() {
      ticking = false;
      const scrollY = window.scrollY || 0;

      if (heroBackdrop && scrollY < window.innerHeight * 1.3) {
        const heroOffset = Math.round(scrollY * 0.16 * 10) / 10;
        heroBackdrop.style.transform = "translate3d(0, " + heroOffset + "px, 0)";
      }

      const viewH = window.innerHeight || 800;
      motifs.forEach(function (node) {
        const section = node.closest("section");
        if (!section) return;
        const rect = section.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > viewH + 120) return;

        const progress = (viewH * 0.5 - (rect.top + rect.height * 0.5)) / viewH;
        const speed = Number(node.getAttribute("data-parallax-speed")) || 0;
        const drift = Number(node.getAttribute("data-parallax-drift")) || 0;
        const baseRotate = Number(node.getAttribute("data-base-rotate")) || 0;

        const dy = Math.round(progress * speed * 260 * 10) / 10;
        const dx = Math.round(progress * drift * 10) / 10;
        const rot = Math.round((baseRotate + progress * 10) * 10) / 10;

        node.style.transform = "translate3d(" + dx + "px, " + dy + "px, 0) rotate(" + rot + "deg)";
      });
    }

    function requestFrame() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateFrame);
      }
    }

    window.addEventListener("scroll", requestFrame, { passive: true });
    updateFrame();
  }

  function setupScrollEffects() {
    const header = $("site-header");
    const badge = $("agency-badge");
    function onScroll() {
      if (header) {
        header.classList.toggle("is-scrolled", window.scrollY > 32);
      }
      if (badge && !badge.hidden) {
        badge.classList.toggle("is-revealed", !state.badgeDismissed && window.scrollY > 280);
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const revealEls = document.querySelectorAll("[data-reveal]");
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || typeof IntersectionObserver === "undefined") {
      revealEls.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    setupParallaxMotion();

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  }

  function openMobileDrawer() {
    const drawer = $("mobile-drawer");
    const backdrop = $("mobile-drawer-backdrop");
    const btn = $("mobile-menu-btn");
    if (!drawer || !backdrop || !btn) return;
    drawer.hidden = false;
    backdrop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    const closeBtn = $("mobile-close-btn");
    if (closeBtn) closeBtn.focus();
  }

  function closeMobileDrawer() {
    const drawer = $("mobile-drawer");
    const backdrop = $("mobile-drawer-backdrop");
    const btn = $("mobile-menu-btn");
    if (!drawer || !backdrop || !btn) return;
    if (drawer.hidden) return;
    drawer.hidden = true;
    backdrop.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    btn.focus();
  }

  function bindEvents() {
    const menuBtn = $("mobile-menu-btn");
    const closeBtn = $("mobile-close-btn");
    const backdrop = $("mobile-drawer-backdrop");
    if (menuBtn) menuBtn.addEventListener("click", openMobileDrawer);
    if (closeBtn) closeBtn.addEventListener("click", closeMobileDrawer);
    if (backdrop) backdrop.addEventListener("click", closeMobileDrawer);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeMobileDrawer();
      }
    });

    const retryBtn = $("retry-load-btn");
    if (retryBtn) retryBtn.addEventListener("click", loadCafeData);

    const searchInput = $("menu-search");
    if (searchInput) {
      searchInput.addEventListener("input", function (event) {
        state.searchQuery = event.target.value;
        renderMenu(state.data);
      });
    }

    const resetBtn = $("menu-reset-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.activeCategory = "Semua";
        state.searchQuery = "";
        if (searchInput) searchInput.value = "";
        renderMenu(state.data);
      });
    }

    const finderBack = $("finder-back-btn");
    if (finderBack) {
      finderBack.addEventListener("click", function () {
        if (state.finderStep > 0) {
          state.finderStep -= 1;
          renderFlavorFinder(state.data);
        }
      });
    }

    const finderRestart = $("finder-restart-btn");
    if (finderRestart) {
      finderRestart.addEventListener("click", function () {
        state.finderStep = 0;
        state.finderAnswers = { caffeine: null, taste: null, temp: null };
        renderFlavorFinder(state.data);
      });
    }

    const resForm = $("reservation-form");
    if (resForm) {
      resForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const errorBox = $("res-error");
        const resultBox = $("res-result");

        const name = ($("res-name").value || "").trim();
        const guests = Number($("res-guests").value);
        const date = $("res-date").value;
        const time = $("res-time").value;
        const area = $("res-area").value;
        const notes = ($("res-notes").value || "").trim();
        const maxGuests = Number((state.data.reservation && state.data.reservation.maxGuests) || 20);

        const errors = [];
        if (!name) errors.push("Nama lengkap wajib diisi.");
        if (!date) errors.push("Tanggal kunjungan wajib dipilih.");
        if (!guests || guests < 1 || guests > maxGuests) {
          errors.push("Jumlah tamu harus antara 1 sampai " + maxGuests + " orang.");
        }

        if (errors.length > 0) {
          errorBox.textContent = errors.join(" ");
          errorBox.hidden = false;
          resultBox.hidden = true;
          return;
        }

        errorBox.hidden = true;
        const cafeName = (state.data.meta && state.data.meta.name) || "Kafe";
        const msg =
          "Halo " +
          cafeName +
          ", saya ingin reservasi meja:\n" +
          "Nama: " +
          name +
          "\nTanggal: " +
          date +
          "\nJam: " +
          time +
          " WIB\nJumlah Tamu: " +
          guests +
          " orang\nArea: " +
          area +
          (notes ? "\nCatatan: " + notes : "");

        setText("res-preview-text", msg);
        $("res-wa-link").href = buildWaUrl(state.data.meta.whatsappNumber, msg);
        resultBox.hidden = false;
      });
    }

    const resEditBtn = $("res-edit-btn");
    if (resEditBtn) {
      resEditBtn.addEventListener("click", function () {
        $("res-result").hidden = true;
        $("res-name").focus();
      });
    }

    const guestsNumber = $("event-guests");
    const guestsRange = $("event-guests-range");
    function handleGuestChange(rawValue) {
      const ev = state.data && state.data.eventCalculator;
      if (!ev) return;
      const activePkg =
        (ev.packages || []).find(function (p) {
          return p.id === state.selectedPackageId;
        }) || ev.packages[0];
      const minG = activePkg ? activePkg.minGuests : 1;
      const parsed = Math.max(minG, Math.min(200, Number(rawValue) || minG));
      state.guestCount = parsed;
      guestsNumber.value = String(parsed);
      guestsRange.value = String(Math.min(parsed, Number(guestsRange.max)));
      updateEventReceipt(state.data);
    }

    if (guestsNumber) {
      guestsNumber.addEventListener("input", function (event) {
        handleGuestChange(event.target.value);
      });
    }
    if (guestsRange) {
      guestsRange.addEventListener("input", function (event) {
        handleGuestChange(event.target.value);
      });
    }

    const fbForm = $("feedback-private-form");
    if (fbForm) {
      fbForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const errorBox = $("fb-error");
        const sentBox = $("fb-sent-box");
        const message = ($("fb-message").value || "").trim();

        if (message.length < 5) {
          errorBox.textContent = "Mohon tuliskan masukan minimal 5 karakter agar kami bisa menindaklanjuti.";
          errorBox.hidden = false;
          sentBox.hidden = true;
          return;
        }

        errorBox.hidden = true;
        // demo: nothing is sent; the live version posts { rating, message } only, no name or number
        fbForm.reset();
        fbForm.hidden = true;
        sentBox.hidden = false;
      });
    }


    const agencyClose = $("agency-close-btn");
    if (agencyClose) {
      agencyClose.addEventListener("click", function () {
        state.badgeDismissed = true;
        const badge = $("agency-badge");
        if (badge) {
          badge.classList.remove("is-revealed");
          badge.hidden = true;
        }
      });
    }
  }

  async function loadCafeData() {
    const loadingEl = $("state-loading");
    const errorEl = $("state-error");
    const mainEl = $("main");
    const footerEl = $("site-footer");

    loadingEl.hidden = false;
    errorEl.hidden = true;
    mainEl.hidden = true;
    footerEl.hidden = true;

    try {
      const response = await fetch("./cafe-data.json", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      const data = await response.json();
      state.data = data;

      applyTheme(data.theme);
      applyFeatures(data);
      renderHeaderAndHero(data);
      renderSignatureShowcase(data);
      renderMenu(data);
      renderFlavorFinder(data);
      renderReservation(data);
      renderEventCalculator(data);
      renderFeedbackFunnel(data);
      renderFooterAndAgency(data);
      renderAmbientMotifs(data);

      loadingEl.hidden = true;
      mainEl.hidden = false;
      footerEl.hidden = false;
      setupScrollEffects();
    } catch (err) {
      loadingEl.hidden = true;
      errorEl.hidden = false;
      const desc = $("state-error-desc");
      if (desc && window.location.protocol === "file:") {
        desc.textContent =
          "Halaman dibuka langsung lewat file:// sehingga browser memblokir cafe-data.json. Jalankan 'python -m http.server 8000' di folder proyek lalu buka http://localhost:8000/template/.";
      }
      console.error("Gagal memuat cafe-data.json:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindEvents();
    loadCafeData();
  });
})();
