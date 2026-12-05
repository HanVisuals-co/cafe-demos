// Red waves start their write/erase loop the first time they scroll into view.
(function () {
  var waves = document.querySelectorAll(".djavu-wave");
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
    intro: "Djavu",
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
