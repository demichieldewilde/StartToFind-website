document.addEventListener("DOMContentLoaded", function () {
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  function setOpen(open) {
    links.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      setOpen(!links.classList.contains("open"));
    });
    // Close the mobile menu on Esc, and after following an in-page link.
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && links.classList.contains("open")) { setOpen(false); toggle.focus(); }
    });
    links.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
  }

  // Demo videos further down the page (data-autoplay, preload="none") only
  // load and start once they are about to scroll into view.
  // With reduced motion asked for, they stay still on their poster (the visitor can still press play).
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lazyVideos = reduceMotion ? [] : document.querySelectorAll("video[data-autoplay]");
  function startVideo(v) {
    v.muted = true;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  if ("IntersectionObserver" in window) {
    var videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          startVideo(entry.target);
          videoObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "200px 0px" });
    lazyVideos.forEach(function (v) { videoObserver.observe(v); });
  } else {
    lazyVideos.forEach(startVideo);
  }

  var path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    var href = a.getAttribute("href");
    if (href === path || (path === "" && href === "index.html")) {
      a.classList.add("active");
    }
  });
});
