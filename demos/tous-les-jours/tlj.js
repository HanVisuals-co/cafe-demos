// Intro frame drifts a little against the scroll (parallax).
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ticking = false;
  function update() {
    ticking = false;
    var el = document.querySelector(".intro-object-frame");
    if (!el) return;
    var r = el.parentNode.getBoundingClientRect();
    var p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
    p = Math.min(1, Math.max(0, p));
    el.style.transform = "translateY(" + ((0.5 - p) * 40).toFixed(1) + "px)";
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener("load", update);
})();

// Side rail: line with one dot per section. An amber fill runs down the line with the scroll,
// so between two sections you see it travelling from one dot to the next.
(function () {
  var LABELS = {
    hero: "Beranda",
    intro: "Holiday",
    menu: "Katalog",
    ukuran: "Ukuran Kue",
    toko: "Toko",
    feedback: "Rating"
  };
  var links = [], sections = [], fill, ticking = false;

  function build() {
    sections = Object.keys(LABELS)
      .map(function (id) { return document.getElementById(id); })
      .filter(function (el) { return el && !el.hidden && el.offsetParent !== null; });
    if (sections.length < 2) return;

    var rail = document.createElement("nav");
    rail.className = "section-rail";
    rail.setAttribute("aria-label", "Posisi section");
    var track = document.createElement("span");
    track.className = "section-rail-track";
    track.setAttribute("aria-hidden", "true");
    fill = document.createElement("span");
    fill.className = "section-rail-fill";
    fill.setAttribute("aria-hidden", "true");
    rail.appendChild(track);
    rail.appendChild(fill);

    sections.forEach(function (sec) {
      var a = document.createElement("a");
      a.href = "#" + sec.id;
      a.className = "section-rail-dot";
      var label = document.createElement("span");
      label.className = "section-rail-label";
      label.textContent = LABELS[sec.id];
      a.appendChild(label);
      rail.appendChild(a);
      links.push(a);
    });
    document.body.appendChild(rail);
    update();
  }

  function dotCenter(a) {
    return a.offsetTop + a.offsetHeight / 2;
  }

  function update() {
    ticking = false;
    var line = window.innerHeight * 0.4;
    var tops = sections.map(function (sec) { return sec.getBoundingClientRect().top; });
    var active = 0;
    tops.forEach(function (t, i) { if (t <= line) active = i; });

    // how far we are from this section's start to the next one (0..1)
    var frac = 0;
    if (active < sections.length - 1) {
      frac = (line - tops[active]) / (tops[active + 1] - tops[active]);
      frac = Math.min(1, Math.max(0, frac));
    }
    var from = dotCenter(links[active]);
    var to = active < links.length - 1 ? dotCenter(links[active + 1]) : from;
    fill.style.height = (from + (to - from) * frac).toFixed(1) + "px";

    links.forEach(function (a, i) {
      a.classList.toggle("is-active", i === active);
      a.classList.toggle("is-passed", i < active);
      if (i === active) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  function onScroll() {
    if (links.length && !ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  // sections are shown by app.js after cafe-data.json loads, so build once the page has settled
  window.addEventListener("load", function () { setTimeout(build, 300); });
})();

// Holiday lights strung across the top of the hero; bulbs twinkle out of step.
(function () {
  var svg = document.getElementById("tlj-lights");
  if (!svg) return;
  var NS = "http://www.w3.org/2000/svg";
  var COLORS = ["#E4C27A", "#F07A5F", "#9ED3A8", "#FFF3D6"];
  var wire = document.createElementNS(NS, "path");
  var d = "M0 18";
  for (var x = 0; x < 1200; x += 200) d += " Q" + (x + 100) + " 78 " + (x + 200) + " 18";
  wire.setAttribute("d", d);
  wire.setAttribute("class", "tlj-wire");
  svg.appendChild(wire);
  var len = wire.getTotalLength();
  for (var i = 0; i < 30; i++) {
    var p = wire.getPointAtLength(len * (i + 0.5) / 30);
    var b = document.createElementNS(NS, "circle");
    b.setAttribute("cx", p.x.toFixed(1));
    b.setAttribute("cy", (p.y + 9).toFixed(1));
    b.setAttribute("r", 6);
    b.setAttribute("fill", COLORS[i % COLORS.length]);
    b.setAttribute("class", "tlj-bulb");
    b.style.animationDelay = ((i * 7) % 11) * 0.23 + "s";
    svg.appendChild(b);
  }
})();

// Cart maths. TLJ rules from its own PDFs: holiday hampers are picked up 14-26 Dec, early-bird
// cashback (a TLJ gift voucher per hamper) applies to orders made 18 Nov - 6 Dec.
var TljCart = (function () {
  function rupiah(n) {
    return "Rp" + Number(n).toLocaleString("id-ID");
  }

  function dayOf(iso) {
    var p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function isoDate(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  // earliest pickup: today, or the first hampers pickup day if a hamper is in the cart
  function earliestPickup(lines, now) {
    var min = isoDate(now);
    lines.forEach(function (l) { if (l.item.fromDate && l.item.fromDate > min) min = l.item.fromDate; });
    return dayOf(min);
  }

  function latestPickup(lines) {
    var max = "";
    lines.forEach(function (l) { if (l.item.untilDate && (!max || l.item.untilDate < max)) max = l.item.untilDate; });
    return max;
  }

  function total(lines) {
    return lines.reduce(function (s, l) { return s + l.item.price * l.qty; }, 0);
  }

  function earlyBirdOpen(eb, now) {
    var t = isoDate(now);
    return t >= eb.start && t <= eb.end;
  }

  function voucher(lines, eb, now) {
    if (!earlyBirdOpen(eb, now)) return 0;
    return lines.reduce(function (s, l) { return s + (l.item.voucher || 0) * l.qty; }, 0);
  }

  function message(lines, form) {
    var rows = lines.map(function (l) {
      return "- " + l.qty + "x " + l.item.name + " (" + rupiah(l.item.price * l.qty) + ")";
    });
    return ["Halo TOUS les JOURS, saya ingin pesan:", rows.join("\n"), "Total: " + rupiah(total(lines))]
      .concat(form.voucher ? ["Early bird: cashback voucher " + rupiah(form.voucher) + " (TLJ gift voucher)"] : [])
      .concat(form.heart ? ["Mohon FREE Heart Cookie untuk whole cake"] : [])
      .concat([
        "Nama: " + form.name,
        "Area: " + form.area,
        "Tanggal: " + form.date,
        "Cara: " + form.method + (form.store ? " - " + form.store : "")
      ])
      .concat(form.notes ? ["Catatan: " + form.notes] : [])
      .join("\n");
  }

  // smallest set of cakes that covers the guests: NO.4s for every full 14, then the smallest size for the rest
  function recommend(guests, chart) {
    var sizes = chart.slice().sort(function (a, b) { return a.max - b.max; });
    var big = sizes[sizes.length - 1], out = [];
    var n = guests > big.max ? Math.floor(guests / big.max) : 0;
    var rest = guests - n * big.max;
    if (rest > 0) {
      var fit = sizes.filter(function (s) { return s.max >= rest; })[0];
      if (fit === big) n += 1;
      else out.push({ size: fit.size, count: 1 });
    }
    if (n) out.unshift({ size: big.size, count: n });
    return out;
  }

  return { rupiah: rupiah, dayOf: dayOf, isoDate: isoDate, earliestPickup: earliestPickup, latestPickup: latestPickup,
    total: total, earlyBirdOpen: earlyBirdOpen, voucher: voucher, message: message, recommend: recommend };
})();

// self-check for the order maths (runs once, logs only on failure)
(function () {
  var chart = [{ size: "NO.1", max: 6 }, { size: "NO.2", max: 8 }, { size: "NO.3", max: 12 }, { size: "NO.4", max: 14 }];
  var eb = { start: "2026-11-18", end: "2026-12-06" };
  var h = { item: { name: "Royal", price: 575000, voucher: 50000, fromDate: "2026-12-14", untilDate: "2026-12-26" }, qty: 2 };
  var c = { item: { name: "Giving Love", price: 265000 }, qty: 1 };
  var dec6 = new Date(2026, 11, 6, 20, 0), dec7 = new Date(2026, 11, 7, 9, 0);
  var rec = function (g) { return TljCart.recommend(g, chart).map(function (r) { return r.count + "x" + r.size; }).join("+"); };
  var ok =
    rec(2) === "1xNO.1" && rec(6) === "1xNO.1" && rec(8) === "1xNO.2" && rec(12) === "1xNO.3" && rec(13) === "1xNO.4" &&
    rec(28) === "2xNO.4" && rec(30) === "2xNO.4+1xNO.1" && rec(40) === "2xNO.4+1xNO.3" && rec(27) === "2xNO.4" &&
    TljCart.total([h, c]) === 1415000 &&
    TljCart.voucher([h, c], eb, dec6) === 100000 && TljCart.voucher([h], eb, dec7) === 0 &&
    TljCart.isoDate(TljCart.earliestPickup([c], dec7)) === "2026-12-07" &&
    TljCart.isoDate(TljCart.earliestPickup([h, c], dec7)) === "2026-12-14" &&
    TljCart.latestPickup([h, c]) === "2026-12-26" &&
    TljCart.message([c], { name: "A", area: "X", date: "07/12/2026", method: "Ambil di toko", store: "Mall Olympic Garden", heart: true })
      .indexOf("- 1x Giving Love (Rp265.000)") > 0;
  if (!ok) console.error("TljCart self-check failed");
})();

// Shared page state: data, the chosen area and store, and the cart.
var TljOrder = (function () {
  var items = {}, cart = {}, data = null, area = "", store = "", listeners = [];

  function lines() {
    return Object.keys(cart).filter(function (id) { return cart[id] > 0 && items[id]; })
      .map(function (id) { return { item: items[id], qty: cart[id] }; });
  }

  function emit() { listeners.forEach(function (f) { f(); }); }

  function setQty(id, qty) {
    cart[id] = Math.max(0, Math.min(99, qty));
    emit();
  }

  function areaOfStore(name) {
    var g = (data.stores || []).filter(function (r) { return r.names.indexOf(name) >= 0; })[0];
    return g ? g.area : "";
  }

  return {
    load: function (d) {
      data = d;
      (d.menu.items || []).forEach(function (it) { items[it.id] = it; });
      try {
        store = localStorage.getItem("tlj-store") || "";
        area = areaOfStore(store) || localStorage.getItem("tlj-area") || "";
      } catch (e) { /* storage blocked: keep defaults */ }
      emit();
    },
    data: function () { return data; },
    item: function (id) { return items[id]; },
    qty: function (id) { return cart[id] || 0; },
    lines: lines,
    add: function (id) { setQty(id, (cart[id] || 0) + 1); },
    setQty: setQty,
    area: function () { return area; },
    store: function () { return store; },
    setArea: function (a) {
      area = a;
      if (store && areaOfStore(store) !== a) store = ""; // a store from the other area would route to the wrong WhatsApp
      try { localStorage.setItem("tlj-area", a); localStorage.setItem("tlj-store", store); } catch (e) { /* ignore */ }
      emit();
    },
    setStore: function (name) {
      store = name;
      if (name) area = areaOfStore(name) || area;
      try { localStorage.setItem("tlj-store", name); localStorage.setItem("tlj-area", area); } catch (e) { /* ignore */ }
      emit();
    },
    onChange: function (f) { listeners.push(f); }
  };
})();

// Cart UI: "+ Tambah" on catalogue rows, sticky total bar, order sheet -> WhatsApp of the chosen area.
(function () {
  var bar = document.getElementById("po-bar");
  var sheet = document.getElementById("po-sheet");
  if (!bar || !sheet) return;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (iso) { return iso.split("-").reverse().join("/"); };

  function addButton(card) {
    var id = card.dataset.id, it = TljOrder.item(id);
    if (!id || !it || card.querySelector(".po-add")) return;
    var host = card.querySelector(".signature-body") || card;
    if (it.fromDate && card.classList.contains("menu-item")) {
      var lead = document.createElement("p");
      lead.className = "menu-item-lead";
      lead.textContent = "Ambil " + fmt(it.fromDate).slice(0, 5) + " - " + fmt(it.untilDate).slice(0, 5) +
        (it.voucher ? " · early bird cashback " + TljCart.rupiah(it.voucher) : "");
      host.appendChild(lead);
    }
    host.appendChild(makeButton(id));
  }

  function makeButton(id) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "po-add";
    btn.dataset.id = id;
    btn.addEventListener("click", function () { TljOrder.add(id); });
    paintButton(btn);
    return btn;
  }

  function paintButton(btn) {
    var q = TljOrder.qty(btn.dataset.id);
    btn.dataset.qty = q;
    btn.textContent = q ? "Di keranjang: " + q : "+ Tambah";
    btn.setAttribute("aria-label", (q ? "Tambah lagi " : "Tambah ") + TljOrder.item(btn.dataset.id).name + " ke pesanan");
  }

  function refresh() {
    var ls = TljOrder.lines();
    var count = ls.reduce(function (s, l) { return s + l.qty; }, 0);
    bar.hidden = count === 0;
    document.body.classList.toggle("has-cart", count > 0);
    $("po-bar-count").textContent = count + " item · " + TljCart.rupiah(TljCart.total(ls));
    document.querySelectorAll(".po-add").forEach(paintButton);
    if (sheet.open) renderSheet();
  }

  function renderSheet() {
    var ls = TljOrder.lines(), data = TljOrder.data();
    var list = $("po-lines");
    list.innerHTML = "";
    ls.forEach(function (l) {
      var li = document.createElement("li");
      li.className = "po-line";
      li.innerHTML = '<span class="po-line-name"></span><span class="po-qty"><button type="button" data-d="-1">&minus;</button><output></output><button type="button" data-d="1">+</button></span><span class="po-line-sub"></span>';
      li.querySelector(".po-line-name").textContent = l.item.name;
      li.querySelector(".po-line-sub").textContent = TljCart.rupiah(l.item.price) + " / pcs";
      li.querySelector("output").textContent = l.qty;
      li.querySelectorAll("button").forEach(function (b) {
        var d = Number(b.dataset.d);
        b.setAttribute("aria-label", (d > 0 ? "Tambah " : "Kurangi ") + l.item.name);
        b.addEventListener("click", function () { TljOrder.setQty(l.item.id, l.qty + d); });
      });
      list.appendChild(li);
    });
    $("po-total").textContent = TljCart.rupiah(TljCart.total(ls));

    var now = new Date(), eb = data.earlyBird;
    var v = TljCart.voucher(ls, eb, now);
    var hasHamper = ls.some(function (l) { return l.item.voucher; });
    var vEl = $("po-voucher");
    vEl.hidden = !hasHamper;
    vEl.textContent = v
      ? "Early bird: cashback voucher " + TljCart.rupiah(v) + " (TLJ gift voucher, berlaku s.d. " + fmt(eb.voucherValidUntil) + ")."
      : "Periode early bird " + fmt(eb.start).slice(0, 5) + " - " + fmt(eb.end) + " sudah lewat, harga hampers tetap berlaku.";

    sheet.querySelectorAll('input[name="po-area"]').forEach(function (r) { r.checked = r.value === TljOrder.area(); });
    var sel = $("po-store");
    if (sel.value !== TljOrder.store()) sel.value = TljOrder.store();
    var pickup = sheet.querySelector('input[name="po-method"]:checked').value === "Ambil di toko";
    $("po-store-field").hidden = !pickup;

    var min = TljCart.isoDate(TljCart.earliestPickup(ls, now)), max = TljCart.latestPickup(ls);
    var date = $("po-date");
    date.min = min;
    date.max = max;
    if (!date.value || date.value < min || (max && date.value > max)) date.value = min;
    $("po-date-hint").textContent = max
      ? "Hampers diambil atau dikirim " + fmt(min) + " - " + fmt(max) + "."
      : "Paling cepat " + fmt(min) + ". Delivery setiap hari 10.00 - 19.00 WIB.";
    if (ls.length === 0) sheet.close();
  }

  $("po-open").addEventListener("click", function () {
    renderSheet();
    sheet.showModal();
  });
  $("po-close").addEventListener("click", function () { sheet.close(); });
  sheet.querySelectorAll('input[name="po-area"]').forEach(function (r) {
    r.addEventListener("change", function () { TljOrder.setArea(r.value); });
  });
  sheet.querySelectorAll('input[name="po-method"]').forEach(function (r) {
    r.addEventListener("change", renderSheet);
  });
  $("po-store").addEventListener("change", function (e) { TljOrder.setStore(e.target.value); });

  $("po-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var ls = TljOrder.lines(), data = TljOrder.data();
    var name = $("po-name").value.trim();
    var date = $("po-date");
    var area = data.areas.filter(function (a) { return a.id === TljOrder.area(); })[0];
    var method = sheet.querySelector('input[name="po-method"]:checked').value;
    var store = method === "Ambil di toko" ? $("po-store").value : "";
    var problem = !ls.length ? "Keranjang masih kosong." :
      !area ? "Pilih area dulu, supaya pesanan masuk ke WhatsApp yang benar." :
      method === "Ambil di toko" && !store ? "Pilih toko tempat ambil pesanan." :
      !name ? "Isi nama pemesan dulu." :
      !date.value || date.value < date.min || (date.max && date.value > date.max) ? "Pilih tanggal antara " + fmt(date.min) + (date.max ? " dan " + fmt(date.max) : " atau sesudahnya") + "." : "";
    var err = $("po-error");
    err.hidden = !problem;
    err.textContent = problem;
    if (problem) return;
    var text = TljCart.message(ls, {
      name: name, area: area.label, date: fmt(date.value), method: method, store: store,
      heart: $("po-heart").checked, voucher: TljCart.voucher(ls, data.earlyBird, new Date()),
      notes: $("po-notes").value.trim()
    });
    window.open("https://wa.me/" + area.wa + "?text=" + encodeURIComponent(text), "_blank", "noopener");
  });

  TljOrder.onChange(refresh);

  fetch("./cafe-data.json").then(function (r) { return r.json(); }).then(function (data) {
    var sel = $("po-store");
    data.stores.forEach(function (g) {
      var og = document.createElement("optgroup");
      og.label = g.region;
      g.names.forEach(function (n) {
        var o = document.createElement("option");
        o.value = n;
        o.textContent = n;
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
    TljOrder.load(data);
    var watch = new MutationObserver(function () {
      document.querySelectorAll(".menu-item[data-id], .signature-card[data-id]").forEach(addButton);
    });
    ["menu-list", "signature-grid"].forEach(function (id) {
      var el = $(id);
      if (el) watch.observe(el, { childList: true });
    });
    document.querySelectorAll(".menu-item[data-id], .signature-card[data-id]").forEach(addButton);
  });

  window.TljButton = makeButton;

  // header CTA goes to the catalogue; app.js fills it in after its own data load, so re-apply on every change
  var cta = $("header-cta");
  function fixCta() {
    if (cta.textContent === "Pesan Kue" && cta.getAttribute("href") === "#menu") return;
    cta.href = "#menu";
    cta.removeAttribute("target");
    cta.textContent = "Pesan Kue";
  }
  if (cta) {
    new MutationObserver(fixCta).observe(cta, { childList: true, attributes: true, attributeFilter: ["href"] });
    fixCta();
  }
})();

// Size finder: guests -> NO.1-NO.4 from the TLJ size chart, rings drawn to scale, cakes of that size.
(function () {
  var range = document.getElementById("size-guests");
  var rings = document.getElementById("size-rings");
  if (!range || !rings) return;
  var NS = "http://www.w3.org/2000/svg";
  var chart = [], cakes = [], built = false, last = "";

  function build() {
    var x = 8;
    chart.forEach(function (s) {
      var r = s.cm * 1.55;
      var g = document.createElementNS(NS, "g");
      g.setAttribute("class", "size-ring");
      g.dataset.size = s.size;
      g.innerHTML = '<circle class="size-plate"></circle><circle class="size-cake"></circle><text class="size-name"></text><text class="size-sub"></text>';
      var cx = x + r, cy = 44;
      ["size-plate", "size-cake"].forEach(function (c, i) {
        var el = g.querySelector("." + c);
        el.setAttribute("cx", cx);
        el.setAttribute("cy", cy);
        el.setAttribute("r", i ? r : r + 5);
      });
      var t1 = g.querySelector(".size-name"), t2 = g.querySelector(".size-sub");
      t1.setAttribute("x", cx); t1.setAttribute("y", 104); t1.textContent = s.size;
      t2.setAttribute("x", cx); t2.setAttribute("y", 120); t2.textContent = s.cm + "cm · " + s.min + "-" + s.max;
      rings.appendChild(g);
      x += r * 2 + 12;
    });
    built = true;
  }

  function render() {
    var guests = Number(range.value);
    document.getElementById("size-guests-out").textContent = guests + " orang";
    var rec = TljCart.recommend(guests, chart);
    var key = rec.map(function (r) { return r.count + "x" + r.size; }).join("+");
    document.getElementById("size-advice").textContent = "Saran: " + rec.map(function (r) {
      return (r.count > 1 ? r.count + " kue " : "1 kue ") + r.size;
    }).join(" + ") + " untuk " + guests + " orang.";
    var on = {};
    rec.forEach(function (r) { on[r.size] = r.count; });
    rings.querySelectorAll(".size-ring").forEach(function (g) {
      var was = g.classList.contains("is-on");
      g.classList.toggle("is-on", !!on[g.dataset.size]);
      // bounce only when the recommendation changes, not on every slider tick
      if (on[g.dataset.size] && key !== last && !was) {
        g.classList.remove("is-pop");
        void g.getBoundingClientRect();
        g.classList.add("is-pop");
      }
    });
    if (key === last) return;
    last = key;
    var list = document.getElementById("size-list");
    list.innerHTML = "";
    var sizes = rec.map(function (r) { return r.size; });
    document.getElementById("size-list-title").textContent = "Kue ukuran " + sizes.join(" & ");
    cakes.filter(function (c) { return sizes.indexOf(c.size) >= 0; }).forEach(function (c) {
      var li = document.createElement("li");
      li.className = "size-item";
      li.innerHTML = '<span class="size-item-name"></span><span class="size-item-meta"></span>';
      li.querySelector(".size-item-name").textContent = c.name;
      li.querySelector(".size-item-meta").textContent = c.size + " · " + TljCart.rupiah(c.price);
      li.appendChild(window.TljButton(c.id));
      list.appendChild(li);
    });
  }

  range.addEventListener("input", render);
  TljOrder.onChange(function () {
    var d = TljOrder.data();
    if (!d || built) return;
    chart = d.sizeChart;
    cakes = d.menu.items.filter(function (i) { return i.size && i.size !== "PETIT"; });
    build();
    render();
  });
})();

// Store finder: 84 stores from the leaflet, grouped by city; picking one sets the cart's store and area.
(function () {
  var box = document.getElementById("store-groups");
  var search = document.getElementById("store-search");
  if (!box || !search) return;
  var groups = null;

  function render() {
    var q = search.value.trim().toLowerCase(), shown = 0;
    box.innerHTML = "";
    groups.forEach(function (g) {
      var names = g.names.filter(function (n) { return !q || n.toLowerCase().indexOf(q) >= 0 || g.region.toLowerCase().indexOf(q) >= 0; });
      if (!names.length) return;
      shown += names.length;
      var sec = document.createElement("div");
      sec.className = "store-group" + (g.note ? " is-new" : "");
      var h = document.createElement("h3");
      h.className = "store-region";
      h.textContent = g.region + " ";
      var c = document.createElement("span");
      c.className = "store-count";
      c.textContent = names.length;
      h.appendChild(c);
      sec.appendChild(h);
      if (g.note) {
        var n = document.createElement("p");
        n.className = "store-note";
        n.textContent = g.note;
        sec.appendChild(n);
      }
      var ul = document.createElement("ul");
      ul.className = "store-list";
      names.forEach(function (name) {
        var li = document.createElement("li");
        var b = document.createElement("button");
        b.type = "button";
        b.className = "store-btn";
        var picked = TljOrder.store() === name;
        b.setAttribute("aria-pressed", String(picked));
        b.textContent = name;
        b.addEventListener("click", function () { TljOrder.setStore(picked ? "" : name); });
        li.appendChild(b);
        ul.appendChild(li);
      });
      sec.appendChild(ul);
      box.appendChild(sec);
    });
    document.getElementById("store-empty").hidden = shown > 0;
  }

  search.addEventListener("input", render);
  TljOrder.onChange(function () {
    var d = TljOrder.data();
    if (!d) return;
    groups = d.stores;
    render();
  });
})();
