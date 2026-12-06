// Cross ornaments spin in the first time they scroll into view.
(function () {
  var waves = document.querySelectorAll(".luke-orn");
  if (!("IntersectionObserver" in window)) {
    waves.forEach(function (w) { w.classList.add("is-drawn"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("is-drawn"); io.unobserve(e.target); }
    });
  }, { threshold: 0.3 });
  waves.forEach(function (w) { io.observe(w); });
})();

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
    intro: "Hampers",
    menu: "Katalog",
    kue: "Rancang Kue",
    rekomendasi: "Pilih Rasa",
    reservasi: "Reservasi",
    event: "Acara",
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


// Pre-order cart: "+ Tambah" on every catalogue row and signature card, a sticky total bar,
// and an order sheet that turns the cart into one WhatsApp message.
var LukeCart = (function () {
  var DAY = 86400000;

  function rupiah(n) {
    return "Rp" + Number(n).toLocaleString("id-ID");
  }

  // Earliest pickup: the longest lead time in the cart. Items with cutoff14 (roasted chicken,
  // bundling) ordered at or after 14:00 slip one more day, per Luke's hampers TnC.
  function earliestPickup(lines, now) {
    var days = 0, late = false;
    lines.forEach(function (l) {
      days = Math.max(days, l.item.leadDays || 0);
      if (l.item.cutoff14 && now.getHours() >= 14) late = true;
    });
    if (late) days += 1;
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return new Date(d.getTime() + days * DAY);
  }

  function isoDate(d) {
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function total(lines) {
    return lines.reduce(function (s, l) { return s + l.item.price * l.qty; }, 0);
  }

  function message(shop, lines, form) {
    var rows = lines.map(function (l) {
      return "- " + l.qty + "x " + l.item.name + " (" + rupiah(l.item.price * l.qty) + ")" +
        (l.item.detail ? "\n  " + l.item.detail : "");
    });
    return [
      "Halo " + shop + ", saya ingin pre-order:",
      rows.join("\n"),
      "Total: " + rupiah(total(lines)) + " (belum termasuk PB1 10%)",
      "Nama: " + form.name,
      "Tanggal ambil: " + form.date,
      "Cara ambil: " + form.method
    ].concat(form.notes ? ["Catatan: " + form.notes] : []).join("\n");
  }

  return { rupiah: rupiah, earliestPickup: earliestPickup, isoDate: isoDate, total: total, message: message };
})();

// self-check for the order maths (runs once, logs only on failure)
(function () {
  var c = { item: { name: "Roast", price: 525000, leadDays: 1, cutoff14: true }, qty: 1 };
  var s = { item: { name: "Croissant", price: 22000, leadDays: 0 }, qty: 2 };
  var morning = new Date(2026, 11, 6, 9, 0), afternoon = new Date(2026, 11, 6, 15, 0);
  var ok =
    LukeCart.total([c, s]) === 569000 &&
    LukeCart.isoDate(LukeCart.earliestPickup([s], morning)) === "2026-12-06" &&
    LukeCart.isoDate(LukeCart.earliestPickup([c, s], morning)) === "2026-12-07" &&
    LukeCart.isoDate(LukeCart.earliestPickup([c], afternoon)) === "2026-12-08" &&
    LukeCart.message("Luke", [s], { name: "A", date: "2026-12-06", method: "Ambil di toko" }).indexOf("- 2x Croissant (Rp44.000)") > 0;
  if (!ok) console.error("LukeCart self-check failed");
})();

(function () {
  var items = {}, cart = {}, shop = "Luke Artisan Bakery", wa = "";
  var bar = document.getElementById("po-bar");
  var sheet = document.getElementById("po-sheet");
  if (!bar || !sheet) return;

  function lines() {
    return Object.keys(cart).filter(function (id) { return cart[id] > 0 && items[id]; })
      .map(function (id) { return { item: items[id], qty: cart[id] }; });
  }

  function setQty(id, qty) {
    cart[id] = Math.max(0, Math.min(99, qty));
    refresh();
  }

  function addButton(card) {
    var id = card.dataset.id;
    if (!id || !items[id] || card.querySelector(".po-add")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "po-add";
    btn.dataset.id = id;
    btn.addEventListener("click", function () { setQty(id, (cart[id] || 0) + 1); });
    var host = card.querySelector(".signature-body") || card;
    if (items[id].leadDays && card.classList.contains("menu-item")) {
      var lead = document.createElement("p");
      lead.className = "menu-item-lead";
      lead.textContent = "Pre-order H-" + items[id].leadDays + (items[id].cutoff14 ? " (sebelum 14.00)" : "");
      host.appendChild(lead);
    }
    host.appendChild(btn);
    paintButton(btn);
  }

  function paintButton(btn) {
    var q = cart[btn.dataset.id] || 0;
    btn.dataset.qty = q;
    btn.textContent = q ? "Di keranjang: " + q : "+ Tambah";
    btn.setAttribute("aria-label", (q ? "Tambah lagi " : "Tambah ") + items[btn.dataset.id].name + " ke pesanan");
  }

  function refresh() {
    var ls = lines();
    var count = ls.reduce(function (s, l) { return s + l.qty; }, 0);
    bar.hidden = count === 0;
    document.body.classList.toggle("has-cart", count > 0);
    document.getElementById("po-bar-count").textContent = count + " item · " + LukeCart.rupiah(LukeCart.total(ls));
    document.querySelectorAll(".po-add").forEach(paintButton);
    if (sheet.open) renderSheet();
  }

  function renderSheet() {
    var ls = lines();
    var list = document.getElementById("po-lines");
    list.innerHTML = "";
    ls.forEach(function (l) {
      var li = document.createElement("li");
      li.className = "po-line";
      li.innerHTML = '<span class="po-line-name"></span><span class="po-qty"><button type="button" data-d="-1">&minus;</button><output></output><button type="button" data-d="1">+</button></span><span class="po-line-sub"></span>';
      li.querySelector(".po-line-name").textContent = l.item.name;
      li.querySelector(".po-line-sub").textContent = LukeCart.rupiah(l.item.price) + " / pcs" + (l.item.detail ? " · " + l.item.detail : "");
      li.querySelector("output").textContent = l.qty;
      li.querySelectorAll("button").forEach(function (b) {
        var d = Number(b.dataset.d);
        b.setAttribute("aria-label", (d > 0 ? "Tambah " : "Kurangi ") + l.item.name);
        b.addEventListener("click", function () { setQty(l.item.id, l.qty + d); });
      });
      list.appendChild(li);
    });
    document.getElementById("po-total").textContent = LukeCart.rupiah(LukeCart.total(ls));
    var min = LukeCart.isoDate(LukeCart.earliestPickup(ls, new Date()));
    var date = document.getElementById("po-date");
    date.min = min;
    if (!date.value || date.value < min) date.value = min;
    document.getElementById("po-date-hint").textContent = "Paling cepat " + min.split("-").reverse().join("/") + " sesuai aturan pre-order Luke.";
    if (ls.length === 0) sheet.close();
  }

  document.getElementById("po-open").addEventListener("click", function () {
    renderSheet();
    sheet.showModal();
  });
  document.getElementById("po-close").addEventListener("click", function () { sheet.close(); });

  document.getElementById("po-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var ls = lines();
    var name = document.getElementById("po-name").value.trim();
    var date = document.getElementById("po-date");
    var err = document.getElementById("po-error");
    var problem = !ls.length ? "Keranjang masih kosong." :
      !name ? "Isi nama pemesan dulu." :
      !date.value || date.value < date.min ? "Pilih tanggal ambil mulai " + date.min.split("-").reverse().join("/") + "." : "";
    err.hidden = !problem;
    err.textContent = problem;
    if (problem) return;
    var method = sheet.querySelector('input[name="po-method"]:checked').value;
    var text = LukeCart.message(shop, ls, { name: name, date: date.value.split("-").reverse().join("/"), method: method, notes: document.getElementById("po-notes").value.trim() });
    window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(text), "_blank", "noopener");
  });

  // the cake designer (below) puts its design into the same cart
  window.LukeOrder = {
    add: function (item) {
      items[item.id] = item;
      setQty(item.id, (cart[item.id] || 0) + 1);
    }
  };

  fetch("./cafe-data.json").then(function (r) { return r.json(); }).then(function (data) {
    (data.menu.items || []).forEach(function (it) { items[it.id] = it; });
    shop = data.meta.name;
    wa = data.meta.whatsappNumber;
    var watch = new MutationObserver(function () {
      document.querySelectorAll(".menu-item[data-id], .signature-card[data-id]").forEach(addButton);
    });
    ["menu-list", "signature-grid"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) watch.observe(el, { childList: true });
    });
    document.querySelectorAll(".menu-item[data-id], .signature-card[data-id]").forEach(addButton);
  });

  // header CTA goes to the catalogue instead of a generic WhatsApp chat
  window.addEventListener("load", function () {
    setTimeout(function () {
      var cta = document.getElementById("header-cta");
      if (!cta) return;
      cta.href = "#menu";
      cta.removeAttribute("target");
      cta.textContent = "Pre-order";
    }, 300);
  });
})();

// Custom cake designer. Luke publishes no custom-cake price list; its Custom Cake highlight shows
// menu cakes with a chocolate plaque and decoration, or several slices set into one cake.
// So the estimate is the menu price of the base (or the sum of the slices) + PB1 10%, and
// plaque/decoration costs are left to the admin.
var LukeCake = (function () {
  var MIN_SLICES = 3; // smallest build in the highlight: 3 Matchamisu slices -> 1 cake

  function quote(mode, whole, slices) {
    if (mode === "whole") {
      if (!whole) return { problem: "Pilih kue dulu." };
      return { price: whole.price, name: "Custom Cake " + whole.name, base: whole.name };
    }
    var picked = slices.filter(function (s) { return s.qty > 0; });
    var n = picked.reduce(function (a, s) { return a + s.qty; }, 0);
    var price = picked.reduce(function (a, s) { return a + s.qty * s.item.price; }, 0);
    var base = picked.map(function (s) { return s.qty + " " + s.item.name; }).join(", ");
    if (n < MIN_SLICES) return { price: price, pieces: n, base: base, problem: "Pilih minimal " + MIN_SLICES + " potong." };
    return { price: price, pieces: n, name: "Custom Cake " + n + " potong", base: base };
  }

  function detail(q, text, decos) {
    return ["Dasar: " + q.base]
      .concat(text ? ['Tulisan: "' + text + '"'] : [])
      .concat(decos.length ? ["Dekorasi: " + decos.join(", ")] : [])
      .concat(text || decos.length ? ["harga tulisan/dekorasi dikonfirmasi admin"] : [])
      .join(" · ");
  }

  function pb1(price) { return Math.round(price * 0.1); }

  return { MIN_SLICES: MIN_SLICES, quote: quote, detail: detail, pb1: pb1 };
})();

// self-check for the cake maths (runs once, logs only on failure)
(function () {
  var rv = { name: "Red Velvet", price: 66000 }, pe = { name: "Peach Earl Grey", price: 54000 };
  var mix = LukeCake.quote("slices", null, [{ item: rv, qty: 2 }, { item: pe, qty: 2 }, { item: pe, qty: 0 }]);
  var two = LukeCake.quote("slices", null, [{ item: rv, qty: 2 }]);
  var ok =
    mix.price === 240000 && mix.name === "Custom Cake 4 potong" && !mix.problem &&
    two.problem === "Pilih minimal 3 potong." &&
    LukeCake.quote("whole", { name: "Red Velvet Whole", price: 660000 }, []).price === 660000 &&
    LukeCake.quote("whole", null, []).problem === "Pilih kue dulu." &&
    LukeCake.pb1(660000) === 66000 &&
    LukeCake.detail(mix, "", []) === "Dasar: 2 Red Velvet, 2 Peach Earl Grey" &&
    LukeCake.detail(mix, "Hi", ["Bunga"]).indexOf("dikonfirmasi admin") > 0;
  if (!ok) console.error("LukeCake self-check failed");
})();

// Cake preview, seen from above like the photos in Luke's Custom Cake highlight.
// Everything is redrawn on each change; only the part that just changed gets an animation class.
var LukeCakeView = (function () {
  var NS = "http://www.w3.org/2000/svg";
  var CX = 130, CY = 128;
  var FLAVORS = [
    [/red velvet/i, "#A3303A"], [/matcha/i, "#8FA65A"], [/lemon/i, "#E3C75E"],
    [/raspberry|strawberry/i, "#D9687E"], [/peach/i, "#EFA06C"], [/carrot/i, "#C98444"],
    [/blueberry/i, "#6E70A8"], [/cashew|gianduja|brownie|fudge|choco/i, "#5B3A29"],
    [/san sebastian/i, "#B5712F"], [/tiramisu|misu/i, "#8A5A3C"], [/cheesecake/i, "#E8D6AE"]
  ];
  var prev = {};

  function color(name) {
    for (var i = 0; i < FLAVORS.length; i++) if (FLAVORS[i][0].test(name)) return FLAVORS[i][1];
    return "#C9A27A";
  }

  // size from the menu name: "21x21" is square, "D20" / "22 cm" a diameter, else 20 cm
  function shape(name) {
    var sq = /(\d+)\s*x\s*\d+/i.exec(name);
    var d = sq || /D\s?(\d+)|(\d+)\s*cm/i.exec(name);
    var cm = d ? Number(d[1] || d[2]) : 20;
    return { square: !!sq, r: 62 + (cm - 14) * 3.75 };
  }

  function el(tag, attrs, parent, cls) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (cls) e.setAttribute("class", cls);
    parent.appendChild(e);
    return e;
  }

  function wedge(r0, r1, a0, a1) {
    function pt(r, a) { return (CX + r * Math.cos(a)).toFixed(1) + " " + (CY + r * Math.sin(a)).toFixed(1); }
    var big = a1 - a0 > Math.PI ? 1 : 0;
    return "M" + pt(r1, a0) + "A" + r1 + " " + r1 + " 0 " + big + " 1 " + pt(r1, a1) +
      "L" + pt(r0, a1) + "A" + r0 + " " + r0 + " 0 " + big + " 0 " + pt(r0, a0) + "Z";
  }

  // point t (0..4, one unit per side) along a square of half-size h, clockwise from top-left
  function edge(h, t) {
    var side = Math.min(3, Math.floor(t)), f = t - side;
    return [[-h + 2 * h * f, -h], [h, -h + 2 * h * f], [h - 2 * h * f, h], [-h, h - 2 * h * f]][side];
  }

  function draw(svg, s) {
    var baseKey = s.mode === "whole" ? "w:" + (s.whole ? s.whole.id : "") : "s";
    var newBase = baseKey !== prev.baseKey;
    svg.textContent = "";
    el("rect", { x: 16, y: 14, width: 228, height: 228, rx: 12 }, svg, "cv-board");

    var R = 92, square = false, base = el("g", {}, svg, newBase && s.mode === "whole" ? "cv-drop" : "");
    if (s.mode === "whole") {
      if (!s.whole) return;
      var sh = shape(s.whole.name);
      R = sh.r;
      square = sh.square;
      var c = color(s.whole.name);
      if (sh.square) el("rect", { x: CX - R * 0.88, y: CY - R * 0.88, width: R * 1.76, height: R * 1.76, rx: 4, fill: c }, base, "cv-cake");
      else el("circle", { cx: CX, cy: CY, r: R, fill: c }, base, "cv-cake");
    } else if (!s.order.length) {
      el("circle", { cx: CX, cy: CY, r: R }, base, "cv-empty");
    } else {
      var n = Math.max(s.order.length, 3), step = Math.PI * 2 / n;
      s.order.forEach(function (item, i) {
        var a0 = -Math.PI / 2 + i * step, mid = a0 + step / 2;
        var isNew = newBase || i >= (prev.count || 0);
        var w = el("path", { d: wedge(30, R, a0, a0 + step), fill: color(item.name) }, base, "cv-slice" + (isNew && i === s.order.length - 1 ? " cv-slide" : ""));
        w.style.setProperty("--dx", (Math.cos(mid) * 46).toFixed(1) + "px");
        w.style.setProperty("--dy", (Math.sin(mid) * 46).toFixed(1) + "px");
      });
    }

    var on = {};
    s.decos.forEach(function (i) { on[i] = true; });
    var was = prev.decos || {};
    var fresh = function (i) { return on[i] && (!was[i] || newBase); };

    if (on[1]) {
      var pipe = el("g", {}, svg);
      for (var i = 0; i < 30; i++) {
        var xy = square ? edge(R * 0.88 - 7, i / 30 * 4) : [(R - 7) * Math.cos(i / 30 * Math.PI * 2), (R - 7) * Math.sin(i / 30 * Math.PI * 2)];
        var b = el("circle", { cx: (CX + xy[0]).toFixed(1), cy: (CY + xy[1]).toFixed(1), r: 4.6 }, pipe, "cv-bead" + (fresh(1) ? " cv-pop" : ""));
        b.style.animationDelay = i * 22 + "ms";
      }
    }

    if (on[0]) {
      [2.25, 2.65, 3.05, 0.1, 0.5].forEach(function (a, i) {
        var f = el("g", { transform: "translate(" + (CX + R * 0.74 * Math.cos(a)).toFixed(1) + " " + (CY + R * 0.74 * Math.sin(a)).toFixed(1) + ")" }, svg);
        var inner = el("g", {}, f, "cv-flower" + (fresh(0) ? " cv-pop" : ""));
        inner.style.animationDelay = 120 + i * 110 + "ms";
        for (var p = 0; p < 5; p++) {
          var pa = p / 5 * Math.PI * 2;
          el("circle", { cx: (5 * Math.cos(pa)).toFixed(1), cy: (5 * Math.sin(pa)).toFixed(1), r: 4.2, fill: i % 2 ? "#9E2F3A" : "#FFFDF8" }, inner);
        }
        el("circle", { cx: 0, cy: 0, r: 2.6, fill: "#E7B84A" }, inner);
      });
    }

    if (s.text) {
      var plq = el("g", {}, svg, "cv-plaque" + (!prev.text || newBase ? " cv-drop" : ""));
      el("rect", { x: CX - 50, y: CY - 17, width: 100, height: 34, rx: 3 }, plq);
      var tx = el("text", { x: CX, y: CY + 5, "text-anchor": "middle" }, plq);
      tx.textContent = s.text;
      if (tx.getComputedTextLength && tx.getComputedTextLength() > 88) {
        tx.setAttribute("textLength", 88);
        tx.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    }

    if (on[2]) {
      var top = el("g", {}, svg, "cv-topper" + (fresh(2) ? " cv-pierce" : ""));
      el("text", { x: CX, y: CY - (s.text ? 32 : 0), "text-anchor": "middle" }, top).textContent = "Happy Birthday";
    }

    prev = { baseKey: baseKey, count: s.mode === "whole" ? 0 : s.order.length, text: s.text, decos: on };
  }

  // the preview shrinks into the cart bar, then the bar gives a small bump
  function fly(svg, from, bar, done) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !svg.animate || bar.hidden) return done();
    var to = bar.getBoundingClientRect();
    var ghost = svg.cloneNode(true);
    ghost.removeAttribute("id");
    ghost.setAttribute("class", "cake-ghost");
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = "left:" + from.left + "px;top:" + from.top + "px;width:" + from.width + "px;height:" + from.height + "px";
    document.body.appendChild(ghost);
    var dx = to.left + to.width / 2 - (from.left + from.width / 2);
    var dy = to.top + to.height / 2 - (from.top + from.height / 2);
    ghost.animate([
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: "translate(" + dx + "px, " + dy + "px) scale(0.1)", opacity: 0.4 }
    ], { duration: 700, easing: "cubic-bezier(0.55, 0, 0.75, 0.2)" }).onfinish = function () {
      ghost.remove();
      bar.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 260 });
      done();
    };
  }

  return { draw: draw, shape: shape, color: color, edge: edge, fly: fly };
})();

// self-check for the preview's menu-name parsing
(function () {
  var ok =
    LukeCakeView.shape("Tiramisu 21x21").square === true &&
    LukeCakeView.shape("Whole Tiramisu D20").r === 84.5 &&
    LukeCakeView.shape("Carrot Cake 22 cm").r === 92 &&
    LukeCakeView.shape("Whole Cake Misu D14").r === 62 &&
    LukeCakeView.shape("Red Velvet Whole").r === 84.5 &&
    LukeCakeView.color("Matcha Cheesecake Whole") === "#8FA65A" &&
    LukeCakeView.color("Tiramisu Cheesecake Whole") === "#8A5A3C" &&
    LukeCakeView.edge(10, 0).join() === "-10,-10" &&
    LukeCakeView.edge(10, 1.5).join() === "10,0" &&
    LukeCakeView.edge(10, 3.5).join() === "-10,0";
  if (!ok) console.error("LukeCakeView self-check failed");
})();

(function () {
  var root = document.getElementById("kue");
  if (!root) return;
  var DECOS = ["Bunga segar", "Piping krim custom (warna sesuai request)", "Topper Happy Birthday"];
  // Whole Cake items that are not a single cake (event tower, cookie package) stay out of the list
  var NOT_A_CAKE = { "tiramisu-tower": 1, "dubai-chewy-celebration-package": 1 };
  var mode = "whole", wholes = [], slices = [], order = [], seq = 0;
  var sel = document.getElementById("cake-whole");
  var text = document.getElementById("cake-text");
  var err = document.getElementById("cake-error");
  var svg = document.getElementById("cake-svg");
  var stage = document.getElementById("cake-stage");

  // wide screens: preview sits in the sticky receipt; narrow: sticky above the controls,
  // so the cake stays in view while you tap
  var wide = window.matchMedia("(min-width: 1024px)");
  function placeStage() {
    var receipt = root.querySelector(".receipt-card");
    if (wide.matches) receipt.insertBefore(stage, document.getElementById("cake-name"));
    else root.querySelector(".event-controls").insertBefore(stage, root.querySelector(".event-controls").firstChild);
  }
  wide.addEventListener("change", placeStage);
  placeStage();

  function decos() {
    return Array.prototype.filter.call(root.querySelectorAll("#cake-deco input"), function (c) { return c.checked; })
      .map(function (c) { return c.value; });
  }

  function current() {
    var whole = wholes.filter(function (w) { return w.id === sel.value; })[0];
    return LukeCake.quote(mode, whole, slices);
  }

  function line(dl, label, value) {
    var row = document.createElement("div");
    row.className = "receipt-line";
    var dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value;
    row.appendChild(dt);
    row.appendChild(dd);
    dl.appendChild(row);
  }

  function render() {
    var q = current(), t = text.value.trim(), d = decos();
    var dl = document.getElementById("cake-lines");
    dl.innerHTML = "";
    document.getElementById("cake-name").textContent = q.name || (mode === "whole" ? "Pilih kue" : "Susun dari potongan");
    document.getElementById("cake-detail").textContent = q.base ? LukeCake.detail(q, t, d) : "";
    if (mode === "whole" && q.price) line(dl, q.base, LukeCart.rupiah(q.price));
    if (mode === "slices") slices.forEach(function (s) {
      if (s.qty) line(dl, s.qty + " x " + s.item.name, LukeCart.rupiah(s.qty * s.item.price));
    });
    if (t) line(dl, "Plakat tulisan", "dikonfirmasi admin");
    d.forEach(function (x) { line(dl, x.split(" (")[0], "dikonfirmasi admin"); });
    line(dl, "Pisau plastik + 1 lilin", "gratis");
    var price = q.price || 0;
    if (price) line(dl, "PB1 10%", LukeCart.rupiah(LukeCake.pb1(price)));
    document.getElementById("cake-total").textContent = LukeCart.rupiah(price + LukeCake.pb1(price)) + (t || d.length ? " + dekor" : "");
    var ready = LukeCart.earliestPickup([{ item: { leadDays: 1 } }], new Date());
    document.getElementById("cake-ready").textContent = "Pre-order H-1: paling cepat siap " + LukeCart.isoDate(ready).split("-").reverse().join("/") + ".";
    document.getElementById("cake-slice-count").textContent = (q.pieces || 0) + " potong (min. " + LukeCake.MIN_SLICES + ")";
    err.hidden = true;
    LukeCakeView.draw(svg, {
      mode: mode,
      whole: wholes.filter(function (w) { return w.id === sel.value; })[0],
      order: order,
      text: t,
      decos: d.map(function (x) { return DECOS.indexOf(x); })
    });
    svg.setAttribute("aria-label", "Pratinjau " + (q.name || "kue"));
  }

  function setMode(m) {
    mode = m;
    root.querySelectorAll("#cake-mode .package-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.mode === m));
    });
    document.getElementById("cake-whole-block").hidden = m !== "whole";
    document.getElementById("cake-slices-block").hidden = m !== "slices";
    render();
  }

  function buildSlices() {
    var ul = document.getElementById("cake-slices");
    slices.forEach(function (s) {
      var li = document.createElement("li");
      li.className = "cake-slice";
      li.innerHTML = '<span class="cake-slice-name"></span><span class="cake-slice-price"></span><span class="po-qty"><button type="button" data-d="-1">&minus;</button><output>0</output><button type="button" data-d="1">+</button></span>';
      li.querySelector(".cake-slice-name").textContent = s.item.name;
      li.querySelector(".cake-slice-price").textContent = LukeCart.rupiah(s.item.price);
      li.querySelectorAll("button").forEach(function (b) {
        var d = Number(b.dataset.d);
        b.setAttribute("aria-label", (d > 0 ? "Tambah " : "Kurangi ") + s.item.name);
        b.addEventListener("click", function () {
          var total = order.length;
          if (d > 0 && total >= 12) return;
          var next = Math.max(0, s.qty + d);
          if (next === s.qty) return;
          s.qty = next;
          if (d > 0) order.push(s.item);
          else order.splice(order.lastIndexOf(s.item), 1);
          li.querySelector("output").textContent = s.qty;
          render();
        });
      });
      ul.appendChild(li);
    });
  }

  function buildDecos() {
    var box = document.getElementById("cake-deco");
    DECOS.forEach(function (name, i) {
      var label = document.createElement("label");
      label.className = "addon-item";
      label.htmlFor = "cake-deco-" + i;
      label.innerHTML = '<span class="addon-left"><input type="checkbox"><span></span></span><span class="addon-price">dikonfirmasi admin</span>';
      var box2 = label.querySelector("input");
      box2.id = "cake-deco-" + i;
      box2.value = name;
      box2.addEventListener("change", render);
      label.querySelector(".addon-left span").textContent = name;
      box.appendChild(label);
    });
  }

  root.querySelectorAll("#cake-mode .package-btn").forEach(function (b) {
    b.addEventListener("click", function () { setMode(b.dataset.mode); });
  });
  sel.addEventListener("change", render);
  text.addEventListener("input", render);

  document.getElementById("cake-add").addEventListener("click", function () {
    var q = current();
    if (q.problem) {
      err.textContent = q.problem;
      err.hidden = false;
      return;
    }
    seq += 1;
    var from = svg.getBoundingClientRect();
    window.LukeOrder.add({ id: "custom-cake-" + seq, name: q.name, price: q.price, leadDays: 1, detail: LukeCake.detail(q, text.value.trim(), decos()) });
    LukeCakeView.fly(svg, from, document.getElementById("po-bar"), function () {
      document.getElementById("po-open").click();
    });
  });

  fetch("./cafe-data.json").then(function (r) { return r.json(); }).then(function (data) {
    var all = data.menu.items || [];
    wholes = all.filter(function (it) { return it.category === "Whole Cake" && !NOT_A_CAKE[it.id]; });
    slices = all.filter(function (it) { return it.category === "Cake Slice" || it.category === "Dessert"; })
      .map(function (it) { return { item: it, qty: 0 }; });
    wholes.forEach(function (w) {
      var o = document.createElement("option");
      o.value = w.id;
      o.textContent = w.name + " · " + LukeCart.rupiah(w.price);
      sel.appendChild(o);
    });
    sel.value = "red-velvet-whole";
    buildSlices();
    buildDecos();
    render();
  });
})();
