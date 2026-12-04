/*
 * Photography page controller.
 *
 * Reads a JSON blob describing all photo projects, renders the active
 * project's grid, wires up the pill switcher (with deep-link via
 * ?project=<slug>), lights up the world map (a second switcher for projects
 * that are countries), and handles the lightbox (click + keyboard).
 */
(function () {
  "use strict";

  function init() {
    var dataNode = document.getElementById("photo-projects-data");
    var stack = document.getElementById("photo-gallery-stack");
    var pillsContainer = document.getElementById("photo-gallery-projects");
    var pillsWrap = pillsContainer ? pillsContainer.parentElement : null;
    var nudgePrev = pillsWrap ? pillsWrap.querySelector('[data-photo-nudge="prev"]') : null;
    var nudgeNext = pillsWrap ? pillsWrap.querySelector('[data-photo-nudge="next"]') : null;
    var titleEl = document.getElementById("photo-gallery-title");
    var captionEl = document.getElementById("photo-gallery-caption");
    var lightbox = document.getElementById("photo-lightbox");

    if (!dataNode || !stack || !pillsContainer || !lightbox) return;

    var projects = [];
    try {
      projects = (JSON.parse(dataNode.textContent) || {}).projects || [];
    } catch (err) {
      console.error("photography: bad project data", err);
      return;
    }
    if (!projects.length) return;

    var bySlug = {};
    projects.forEach(function (p) {
      bySlug[p.slug] = p;
    });

    var imageEl = document.getElementById("photo-lightbox-image");
    var counterEl = document.getElementById("photo-lightbox-counter");

    var activeSlug = null;
    var activeImages = [];
    var current = -1;
    var lastFocus = null;

    function readSlugFromUrl() {
      try {
        var params = new URLSearchParams(window.location.search);
        var slug = params.get("project");
        if (slug && bySlug[slug]) return slug;
      } catch (e) {
        /* no-op */
      }
      return projects[0].slug;
    }

    function writeSlugToUrl(slug) {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("project", slug);
        window.history.replaceState({}, "", url.toString());
      } catch (e) {
        /* no-op */
      }
    }

    function renderGrid(project) {
      // The first project's grid is rendered server-side (see photography.md)
      // so the page paints with content before JS runs; don't rebuild it.
      if (stack.getAttribute("data-rendered-slug") === project.slug) return;
      stack.innerHTML = "";
      var frag = document.createDocumentFragment();
      project.images.forEach(function (src, idx) {
        var fig = document.createElement("figure");
        fig.className = "photo-gallery__frame";
        fig.setAttribute("data-index", String(idx));
        fig.setAttribute("tabindex", "0");
        fig.setAttribute("role", "button");
        fig.setAttribute("aria-label", "Open photograph " + (idx + 1));
        var img = document.createElement("img");
        img.className = "photo-gallery__image";
        img.src = src;
        img.alt = project.title + ", photograph " + (idx + 1);
        img.loading = "lazy";
        img.decoding = "async";
        fig.appendChild(img);
        frag.appendChild(fig);
      });
      stack.appendChild(frag);
      stack.setAttribute("data-rendered-slug", project.slug);
    }

    // Delegated handlers so both server-rendered and JS-rendered frames work.
    function frameIndex(event) {
      var frame = event.target.closest(".photo-gallery__frame");
      if (!frame || !stack.contains(frame)) return -1;
      var idx = parseInt(frame.getAttribute("data-index"), 10);
      return isNaN(idx) ? -1 : idx;
    }

    stack.addEventListener("click", function (event) {
      var idx = frameIndex(event);
      if (idx >= 0) openLightbox(idx);
    });

    stack.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      var idx = frameIndex(event);
      if (idx >= 0) {
        event.preventDefault();
        openLightbox(idx);
      }
    });

    function setActiveProject(slug, opts) {
      var project = bySlug[slug];
      if (!project) return;
      activeSlug = slug;
      activeImages = project.images || [];

      if (titleEl) titleEl.textContent = project.title || "";
      if (captionEl) {
        if (project.description) {
          captionEl.textContent = project.description;
          captionEl.hidden = false;
        } else {
          captionEl.textContent = "";
          captionEl.hidden = true;
        }
      }

      var pills = pillsContainer.querySelectorAll(".photo-gallery__pill");
      pills.forEach(function (pill) {
        var isActive = pill.getAttribute("data-project-slug") === slug;
        pill.classList.toggle("is-active", isActive);
        pill.setAttribute("aria-selected", isActive ? "true" : "false");
      });

      markActiveOnMap(slug);

      renderGrid(project);

      if (opts && opts.updateUrl) writeSlugToUrl(slug);

      document.title = project.title + " · Photography";

      scrollActivePillIntoView(slug);
      updatePillOverflow();

      // Reset scroll to the top of the gallery section on switch (but not
      // on initial load, which would fight deep-link anchors).
      if (opts && opts.scrollTo) {
        var top = document.querySelector(".photo-gallery");
        if (top && typeof top.scrollIntoView === "function") {
          top.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    }

    /* ---------- Lightbox ---------- */

    function openLightbox(index) {
      if (index < 0 || index >= activeImages.length) return;
      current = index;
      imageEl.src = activeImages[index];
      imageEl.alt = "Photograph " + (index + 1) + " of " + activeImages.length;
      counterEl.textContent = index + 1 + " / " + activeImages.length;
      lightbox.hidden = false;
      requestAnimationFrame(function () {
        lightbox.setAttribute("data-open", "true");
        lightbox.setAttribute("aria-hidden", "false");
      });
      document.body.classList.add("photo-lightbox-open");
      lastFocus = document.activeElement;
      var closeBtn = lightbox.querySelector('[data-photo-action="close"]');
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      lightbox.removeAttribute("data-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.classList.remove("photo-lightbox-open");
      window.setTimeout(function () {
        if (lightbox.getAttribute("data-open") !== "true") {
          lightbox.hidden = true;
          imageEl.src = "";
        }
      }, 200);
      current = -1;
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
      }
    }

    function step(delta) {
      if (current < 0 || !activeImages.length) return;
      var next = (current + delta + activeImages.length) % activeImages.length;
      openLightbox(next);
    }

    lightbox.addEventListener("click", function (event) {
      var target = event.target;
      var action = target && target.getAttribute && target.getAttribute("data-photo-action");
      if (action === "close") return closeLightbox();
      if (action === "prev") return step(-1);
      if (action === "next") return step(1);
      if (target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", function (event) {
      if (lightbox.getAttribute("data-open") !== "true") return;
      switch (event.key) {
        case "Escape":
          event.preventDefault();
          closeLightbox();
          break;
        case "ArrowLeft":
          event.preventDefault();
          step(-1);
          break;
        case "ArrowRight":
          event.preventDefault();
          step(1);
          break;
      }
    });

    /* ---------- Pill bar overflow + nudge arrows ---------- */

    function updatePillOverflow() {
      if (!pillsContainer || !pillsWrap) return;
      var scrollW = pillsContainer.scrollWidth;
      var clientW = pillsContainer.clientWidth;
      var scrollL = pillsContainer.scrollLeft;
      var overflowing = scrollW - clientW > 1;
      pillsWrap.setAttribute("data-overflow", overflowing ? "true" : "false");
      if (nudgePrev) {
        var atStart = scrollL <= 2;
        nudgePrev.hidden = !overflowing || atStart;
        nudgePrev.tabIndex = nudgePrev.hidden ? -1 : 0;
      }
      if (nudgeNext) {
        var atEnd = scrollL + clientW >= scrollW - 2;
        nudgeNext.hidden = !overflowing || atEnd;
        nudgeNext.tabIndex = nudgeNext.hidden ? -1 : 0;
      }
    }

    function nudgeBy(delta) {
      if (!pillsContainer) return;
      pillsContainer.scrollBy({ left: delta, behavior: "smooth" });
    }

    if (nudgePrev) {
      nudgePrev.addEventListener("click", function () {
        nudgeBy(-Math.max(160, pillsContainer.clientWidth * 0.7));
      });
    }
    if (nudgeNext) {
      nudgeNext.addEventListener("click", function () {
        nudgeBy(Math.max(160, pillsContainer.clientWidth * 0.7));
      });
    }

    pillsContainer.addEventListener("scroll", updatePillOverflow, { passive: true });
    window.addEventListener("resize", updatePillOverflow);

    function scrollActivePillIntoView(slug) {
      if (!pillsContainer) return;
      var pill = pillsContainer.querySelector('[data-project-slug="' + slug + '"]');
      if (!pill) return;
      var pillRect = pill.getBoundingClientRect();
      var contRect = pillsContainer.getBoundingClientRect();
      if (pillRect.left < contRect.left + 12 || pillRect.right > contRect.right - 12) {
        var offset = pill.offsetLeft - (pillsContainer.clientWidth - pill.offsetWidth) / 2;
        pillsContainer.scrollTo({ left: Math.max(0, offset), behavior: "smooth" });
      }
    }

    /* ---------- Pill switcher ---------- */

    pillsContainer.addEventListener("click", function (event) {
      var pill = event.target.closest(".photo-gallery__pill");
      if (!pill) return;
      var slug = pill.getAttribute("data-project-slug");
      if (!slug || slug === activeSlug) return;
      setActiveProject(slug, { updateUrl: true, scrollTo: false });
    });

    pillsContainer.addEventListener("keydown", function (event) {
      var pill = event.target.closest(".photo-gallery__pill");
      if (!pill) return;
      var pills = Array.prototype.slice.call(pillsContainer.querySelectorAll(".photo-gallery__pill"));
      var idx = pills.indexOf(pill);
      if (idx < 0) return;
      var next = null;
      switch (event.key) {
        case "ArrowRight":
          next = pills[(idx + 1) % pills.length];
          break;
        case "ArrowLeft":
          next = pills[(idx - 1 + pills.length) % pills.length];
          break;
        case "Home":
          next = pills[0];
          break;
        case "End":
          next = pills[pills.length - 1];
          break;
      }
      if (next) {
        event.preventDefault();
        next.focus();
        next.click();
      }
    });

    /* ---------- World map ----------
     *
     * Every <path> in the map carries data-slug (the project slug that
     * country would have). Countries with a project become buttons; ones too
     * small to hit at map scale also get a dot. Projects that are not a
     * country simply have no shape here and stay pill-only. */

    var SVG_NS = "http://www.w3.org/2000/svg";
    var SMALL_COUNTRY_AREA = 260; // viewBox units squared (map is 1000 wide)
    var map = document.getElementById("photo-map");
    var mapLabel = document.getElementById("photo-map-label");
    var mapShapes = {}; // slug -> [path, dot?]
    var mapDefaultLabel = "";

    function plural(n, word) {
      return n + " " + word + (n === 1 ? "" : "s");
    }

    function mapLabelFor(slug) {
      var project = bySlug[slug];
      return project.title + " \u00b7 " + plural((project.images || []).length, "photograph");
    }

    function setMapHover(slug, on) {
      (mapShapes[slug] || []).forEach(function (el) {
        el.classList.toggle("is-hover", on);
      });
      if (mapLabel) mapLabel.textContent = on ? mapLabelFor(slug) : mapDefaultLabel;
    }

    function markActiveOnMap(slug) {
      Object.keys(mapShapes).forEach(function (key) {
        mapShapes[key].forEach(function (el) {
          el.classList.toggle("is-active", key === slug);
        });
      });
      var path = mapShapes[slug] && mapShapes[slug][0];
      Object.keys(mapShapes).forEach(function (key) {
        mapShapes[key][0].setAttribute("aria-pressed", key === slug ? "true" : "false");
      });
      // Draw the active country last so its outline is not covered by neighbours.
      // Moving a node drops its focus, so put it back for keyboard users.
      if (path && path.parentNode && path.parentNode.lastElementChild !== path) {
        var hadFocus = document.activeElement === path;
        path.parentNode.appendChild(path);
        if (hadFocus) path.focus({ preventScroll: true });
      }
    }

    function initMap() {
      if (!map) return;
      var dots = map.querySelector(".photo-map__dots");
      var countryCount = 0;
      var photoCount = 0;

      // Shown before measuring: getBBox() reports nothing for hidden SVG.
      map.hidden = false;

      projects.forEach(function (project) {
        var path = map.querySelector('.photo-map__country[data-slug="' + project.slug + '"]');
        if (!path) return;
        countryCount += 1;
        photoCount += (project.images || []).length;
        path.classList.add("is-visited");
        path.setAttribute("tabindex", "0");
        path.setAttribute("role", "button");
        path.setAttribute("aria-label", mapLabelFor(project.slug));
        var shapes = [path];

        var box = null;
        try {
          box = path.getBBox();
        } catch (e) {
          /* not laid out yet; treat as large */
        }
        if (dots && box && box.width * box.height < SMALL_COUNTRY_AREA) {
          var dot = document.createElementNS(SVG_NS, "circle");
          dot.setAttribute("class", "photo-map__dot");
          dot.setAttribute("cx", path.getAttribute("data-cx"));
          dot.setAttribute("cy", path.getAttribute("data-cy"));
          dot.setAttribute("r", "4");
          dot.setAttribute("aria-hidden", "true");
          dots.appendChild(dot);
          shapes.push(dot);
        }

        shapes.forEach(function (el) {
          el.setAttribute("data-project-slug", project.slug);
        });
        mapShapes[project.slug] = shapes;
      });

      if (!countryCount) {
        map.hidden = true;
        return;
      }
      mapDefaultLabel = countryCount + (countryCount === 1 ? " country" : " countries") + " \u00b7 " + plural(photoCount, "photograph");
      if (mapLabel) mapLabel.textContent = mapDefaultLabel;

      function slugOf(event) {
        var el = event.target.closest && event.target.closest("[data-project-slug]");
        return el && map.contains(el) ? el.getAttribute("data-project-slug") : null;
      }

      map.addEventListener("click", function (event) {
        var slug = slugOf(event);
        if (slug && slug !== activeSlug) setActiveProject(slug, { updateUrl: true });
      });
      map.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        var slug = slugOf(event);
        if (!slug) return;
        event.preventDefault();
        if (slug !== activeSlug) setActiveProject(slug, { updateUrl: true });
      });
      ["mouseover", "focusin"].forEach(function (type) {
        map.addEventListener(type, function (event) {
          var slug = slugOf(event);
          if (slug) setMapHover(slug, true);
        });
      });
      ["mouseout", "focusout"].forEach(function (type) {
        map.addEventListener(type, function (event) {
          var slug = slugOf(event);
          if (slug) setMapHover(slug, false);
        });
      });
    }

    /* ---------- Back/forward nav between projects ---------- */

    window.addEventListener("popstate", function () {
      var slug = readSlugFromUrl();
      if (slug && slug !== activeSlug) setActiveProject(slug, { updateUrl: false });
    });

    /* ---------- Boot ---------- */

    initMap();
    setActiveProject(readSlugFromUrl(), { updateUrl: false });

    // Pill widths depend on font + layout; recheck overflow once layout
    // settles and again after webfonts (if any) finish loading.
    requestAnimationFrame(updatePillOverflow);
    if (document.fonts && typeof document.fonts.ready === "object") {
      document.fonts.ready.then(updatePillOverflow).catch(function () {});
    } else {
      window.setTimeout(updatePillOverflow, 250);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
