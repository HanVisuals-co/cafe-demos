// Day / night: Roketto is open 24 hours, so the page follows the clock in Malang (WIB, UTC+7).
// 06.00-17.59 = day (concrete & teak), 18.00-05.59 = night (concrete night). ?mode=day|night forces one.
(function () {
  var NIGHT = {
    "--bg": "#23251F", "--surface": "#2D2F29", "--surface-alt": "#34362F",
    "--text": "#EFEDE8", "--muted": "#B5B1A6",
    "--accent": "#D9A15F", "--accent-hover": "#E6B57A", "--accent-text": "#1E1F1D",
    "--border": "#3A3D35", "--border-strong": "#8A867D"
  };
  var IMG = { day: "./assets/hero-day.jpg", night: "./assets/hero-night.jpg" };
  var root = document.documentElement;
  var dayValues = null;
  var mode = null;

  function clockMode() {
    var h = (new Date().getUTCHours() + 7) % 24;
    return h >= 18 || h < 6 ? "night" : "day";
  }

  function apply(next) {
    // remember the day tokens app.js wrote from cafe-data.json the first time we switch
    if (!dayValues) {
      dayValues = {};
      Object.keys(NIGHT).forEach(function (k) { dayValues[k] = root.style.getPropertyValue(k); });
    }
    var values = next === "night" ? NIGHT : dayValues;
    Object.keys(values).forEach(function (k) { if (values[k]) root.style.setProperty(k, values[k]); });
    root.setAttribute("data-mode", next);
    var hero = document.getElementById("hero-img");
    if (hero) {
      hero.src = IMG[next];
      hero.alt = next === "night"
        ? "Interior Roketto malam hari dengan lampu hangat dan pengunjung yang bekerja"
        : "Area semi-outdoor Roketto dengan dinding beton dan meja kayu";
    }
    mode = next;
    updateToggle();
  }

  var btn;
  function updateToggle() {
    if (!btn) return;
    var toNight = mode !== "night";
    btn.setAttribute("aria-pressed", String(mode === "night"));
    btn.setAttribute("aria-label", toNight ? "Lihat tampilan malam" : "Lihat tampilan siang");
    btn.innerHTML = (toNight
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>') +
      '<span class="mode-toggle-label">' + (toNight ? "Malam" : "Siang") + "</span>";
  }

  function init() {
    var right = document.querySelector(".header-right");
    if (right) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mode-toggle";
      btn.addEventListener("click", function () { apply(mode === "night" ? "day" : "night"); });
      right.insertBefore(btn, right.firstChild);
    }
    var forced = new URLSearchParams(location.search).get("mode");
    apply(forced === "day" || forced === "night" ? forced : clockMode());
  }

  // app.js writes the theme after cafe-data.json loads; switch once that is done
  window.addEventListener("load", function () { setTimeout(init, 200); });
})();

// Intro arch drifts a little against the scroll (parallax).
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
    intro: "Roketto",
    menu: "Menu",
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
