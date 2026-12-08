/* ==========================================================================
   Nails By Kaimook: interaction and motion
   Zero dependencies. Transform/opacity only. Honours prefers-reduced-motion.
   ========================================================================== */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  /* ======================================================================
     BOOKING FORM SETUP - the one line you need to change.

     1. Go to https://formspree.io and create a free account.
     2. Make a new form; name it something like "Booking requests".
     3. Formspree shows you an endpoint: https://formspree.io/f/abcdwxyz
     4. Paste JUST the ID (the "abcdwxyz" part) between the quotes below.
     5. Submit the form once yourself - Formspree emails you to confirm
        the address before it starts forwarding. This step is required.

     Basin and Getform work the same way: put their full endpoint URL in
     FORM_ENDPOINT instead and the rest of this file needs no changes.

     Leave FORM_ID empty and the form says it is not connected yet rather
     than pretending a request was sent.
     ====================================================================== */
  var FORM_ID = "xyewryeo";              // Formspree form "Booking Requests", connected 1 Dec 2026
  var FORM_ENDPOINT = FORM_ID ? "https://formspree.io/f/" + FORM_ID : "";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var isReduced = function () { return reduceMotion.matches; };

  /* ---------------------------------------------------------------- utils */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function focusables(root) {
    return $$(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      root
    ).filter(function (el) { return el.offsetParent !== null; });
  }

  function trapFocus(root, event) {
    var items = focusables(root);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  }

  /* -------------------------------------------------- 1. Scroll reveal */
  /* Pattern: fade + 14px rise, 700ms, ease-soft. Stagger 60ms per child. */
  function initReveal() {
    var targets = $$("[data-reveal]");
    if (!targets.length) return;

    if (isReduced() || !("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-revealed"); });
      return;
    }

    // Assign stagger delays within each [data-reveal-group]
    $$("[data-reveal-group]").forEach(function (group) {
      var step = parseInt(group.getAttribute("data-reveal-group"), 10) || 60;
      $$("[data-reveal]", group).forEach(function (el, i) {
        el.style.setProperty("--reveal-delay", Math.min(i * step, 480) + "ms");
      });
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });

    targets.forEach(function (el) {
      // Already in view on load → reveal immediately, no flash.
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
        el.classList.add("is-revealed");
      } else {
        io.observe(el);
      }
    });
  }

  /* -------------------------------------------------- 2. Parallax */
  /* Decorative layers only. One rAF loop, batched reads then writes. */
  function initParallax() {
    var layers = $$("[data-parallax]");
    if (!layers.length || isReduced()) return;

    var ticking = false;
    var measured = [];

    function measure() {
      measured = layers.map(function (el) {
        var r = el.getBoundingClientRect();
        return {
          el: el,
          speed: parseFloat(el.getAttribute("data-parallax")) || 8,
          top: r.top + window.scrollY,
          height: r.height
        };
      });
    }

    function paint() {
      var vh = window.innerHeight;
      var y = window.scrollY;
      measured.forEach(function (m) {
        if (m.top + m.height < y - vh || m.top > y + vh * 2) return;
        var progress = (y + vh - m.top) / (vh + m.height); // 0 → 1
        var shift = (progress - 0.5) * m.speed * 2;
        m.el.style.transform = "translate3d(0," + shift.toFixed(2) + "%,0)";
      });
      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(paint);
    }

    measure();
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { measure(); onScroll(); }, { passive: true });
  }

  /* -------------------------------------------------- 3. Sticky header */
  function initHeader() {
    var header = $(".header");
    if (!header) return;
    var sticky = $(".sticky-book");
    var last = -1;

    function update() {
      var y = window.scrollY;
      var stuck = y > 24;
      if (stuck !== (last === 1)) {
        header.classList.toggle("is-stuck", stuck);
        last = stuck ? 1 : 0;
      }
      if (sticky) sticky.classList.toggle("is-visible", y > window.innerHeight * 0.7);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* -------------------------------------------------- 4. Mobile drawer */
  function initDrawer() {
    var toggle = $("[data-nav-toggle]");
    var drawer = $("#site-drawer");
    if (!toggle || !drawer) return;
    var opener = null;

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      drawer.classList.toggle("is-open", open);
      drawer.hidden = !open;
      document.body.classList.toggle("is-locked", open);

      if (open) {
        opener = document.activeElement;
        // Stagger the links in, 50ms apart
        $$(".drawer__link", drawer).forEach(function (el, i) {
          el.style.transitionDelay = isReduced() ? "0ms" : (80 + i * 50) + "ms";
        });
        var first = focusables(drawer)[0];
        if (first) setTimeout(function () { first.focus(); }, 60);
      } else {
        $$(".drawer__link", drawer).forEach(function (el) { el.style.transitionDelay = "0ms"; });
        if (opener) opener.focus();
      }
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    drawer.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (!drawer.classList.contains("is-open")) return;
      if (e.key === "Escape") { setOpen(false); return; }
      if (e.key === "Tab") trapFocus(drawer, e);
    });

    window.matchMedia("(min-width: 60rem)").addEventListener("change", function (e) {
      if (e.matches && drawer.classList.contains("is-open")) setOpen(false);
    });
  }

  /* -------------------------------------------------- 5. Accordion */
  function initAccordion() {
    $$("[data-accordion]").forEach(function (root) {
      $$(".accordion__trigger", root).forEach(function (trigger) {
        var panel = document.getElementById(trigger.getAttribute("aria-controls"));
        if (!panel) return;
        trigger.addEventListener("click", function () {
          var open = trigger.getAttribute("aria-expanded") === "true";
          trigger.setAttribute("aria-expanded", String(!open));
          panel.setAttribute("data-open", String(!open));
        });
      });
    });
  }

  /* -------------------------------------------------- 6. Testimonials */
  function initCarousel() {
    var root = $("[data-carousel]");
    if (!root) return;

    var track = $(".carousel__track", root);
    var slides = $$(".carousel__slide", root);
    var dots = $$(".carousel__dot", root);
    var live = $("[data-carousel-status]", root);
    var prev = $("[data-carousel-prev]", root);
    var next = $("[data-carousel-next]", root);
    var playBtn = $("[data-carousel-play]", root);
    if (slides.length < 2) return;

    var index = 0;
    var timer = null;
    var playing = false;
    var DELAY = 6500;

    function render() {
      track.style.transform = "translate3d(" + (-index * 100) + "%,0,0)";
      slides.forEach(function (s, i) {
        s.setAttribute("aria-hidden", String(i !== index));
        focusables(s).forEach(function (el) {
          if (i === index) el.removeAttribute("tabindex");
          else el.setAttribute("tabindex", "-1");
        });
      });
      dots.forEach(function (d, i) { d.setAttribute("aria-current", String(i === index)); });
      if (live) live.textContent = "Review " + (index + 1) + " of " + slides.length;
    }

    function go(i) {
      index = (i + slides.length) % slides.length;
      render();
    }

    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (playBtn) {
        playBtn.setAttribute("aria-label", "Play review slideshow");
        playBtn.setAttribute("data-state", "paused");
      }
    }

    function start() {
      if (isReduced() || playing) return;
      playing = true;
      timer = setInterval(function () { go(index + 1); }, DELAY);
      if (playBtn) {
        playBtn.setAttribute("aria-label", "Pause review slideshow");
        playBtn.setAttribute("data-state", "playing");
      }
    }

    if (prev) prev.addEventListener("click", function () { stop(); go(index - 1); });
    if (next) next.addEventListener("click", function () { stop(); go(index + 1); });
    dots.forEach(function (d, i) {
      d.addEventListener("click", function () { stop(); go(i); });
    });
    if (playBtn) {
      playBtn.addEventListener("click", function () { playing ? stop() : start(); });
    }

    // Stop on hover, focus, tab-away, reduced motion
    root.addEventListener("mouseenter", stop);
    root.addEventListener("focusin", stop);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
    });
    reduceMotion.addEventListener("change", function (e) { if (e.matches) stop(); });

    // Keyboard
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { stop(); go(index - 1); }
      if (e.key === "ArrowRight") { stop(); go(index + 1); }
    });

    render();
    if (!isReduced()) start();
  }

  /* -------------------------------------------------- 7. Gallery + lightbox */
  function initGallery() {
    var grid = $("[data-gallery]");
    var box = $("#lightbox");

    // Filters
    $$("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-filter");
        $$("[data-filter]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        var shown = 0;
        $$(".gallery__item", grid).forEach(function (item) {
          var match = key === "all" || item.getAttribute("data-tags").indexOf(key) > -1;
          item.hidden = !match;
          if (match) shown++;
        });
        var status = $("[data-gallery-status]");
        if (status) status.textContent = shown + (shown === 1 ? " design" : " designs") + " shown";
      });
    });

    if (!grid || !box) return;

    var items = $$(".gallery__item", grid);
    var media = $(".lightbox__media", box);
    var title = $(".lightbox__title", box);
    var meta = $(".lightbox__meta", box);
    var current = 0;
    var opener = null;

    function paint() {
      var item = items[current];
      var art = item.querySelector("img, .art");
      media.innerHTML = "";
      if (art) {
        var clone = art.cloneNode(true);
        clone.removeAttribute("loading");
        clone.style.transform = "none";
        media.appendChild(clone);
      }
      title.textContent = item.getAttribute("data-title") || "";
      meta.textContent = item.getAttribute("data-meta") || "";
    }

    function open(i) {
      current = i;
      opener = document.activeElement;
      paint();
      if (typeof box.showModal === "function") box.showModal();
      else box.setAttribute("open", "");
      document.body.classList.add("is-locked");
    }

    function close() {
      if (typeof box.close === "function") box.close();
      else box.removeAttribute("open");
      document.body.classList.remove("is-locked");
      if (opener) opener.focus();
    }

    function step(dir) {
      var visible = items.filter(function (it) { return !it.hidden; });
      var pos = visible.indexOf(items[current]);
      var nextItem = visible[(pos + dir + visible.length) % visible.length];
      current = items.indexOf(nextItem);
      paint();
    }

    items.forEach(function (item, i) {
      item.addEventListener("click", function () { open(i); });
    });

    var closeBtn = $(".lightbox__close", box);
    if (closeBtn) closeBtn.addEventListener("click", close);
    var lbPrev = $("[data-lightbox-prev]", box);
    var lbNext = $("[data-lightbox-next]", box);
    if (lbPrev) lbPrev.addEventListener("click", function () { step(-1); });
    if (lbNext) lbNext.addEventListener("click", function () { step(1); });

    box.addEventListener("click", function (e) {
      if (e.target === box) close();
    });
    box.addEventListener("close", function () {
      document.body.classList.remove("is-locked");
    });
    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    });
  }

  /* -------------------------------------------------- 8. Booking form */
  function initForm() {
    var form = $("[data-booking-form]");
    if (!form) return;

    var summary = $(".form-summary", form);
    var summaryList = summary ? $("ul", summary) : null;
    var success = $(".form-success");
    var sendError = $(".form-send-error");
    var submit = $('[type="submit"]', form);

    var MESSAGES = {
      valueMissing: "This field is required.",
      typeMismatch: "Please check the format.",
      tooShort: "Please add a little more detail.",
      patternMismatch: "Please check the format."
    };

    function messageFor(input) {
      var custom = input.getAttribute("data-error");
      var v = input.validity;
      if (v.valueMissing) return custom || MESSAGES.valueMissing;
      if (v.typeMismatch) {
        if (input.type === "email") return "Enter a valid email, like you@example.com.";
        if (input.type === "tel") return "Enter a valid phone number.";
        return MESSAGES.typeMismatch;
      }
      if (v.tooShort) return "Please use at least " + input.minLength + " characters.";
      if (v.patternMismatch) return custom || MESSAGES.patternMismatch;
      return "Please check this field.";
    }

    function showError(input, msg) {
      var box = document.getElementById(input.id + "-error");
      input.setAttribute("aria-invalid", "true");
      if (box) { box.textContent = msg; box.classList.add("is-shown"); }
    }

    function clearError(input) {
      var box = document.getElementById(input.id + "-error");
      input.removeAttribute("aria-invalid");
      if (box) { box.textContent = ""; box.classList.remove("is-shown"); }
    }

    var fields = $$("input, select, textarea", form).filter(function (el) {
      return el.type !== "submit" && el.type !== "hidden" && el.name !== "_gotcha";
    });

    var retryBtn = sendError ? sendError.querySelector("[data-send-retry]") : null;
    if (retryBtn) retryBtn.addEventListener("click", function () { send(); });

    // Validate on blur, never on keystroke
    fields.forEach(function (input) {
      input.addEventListener("blur", function () {
        if (!input.value && !input.required) { clearError(input); return; }
        if (input.checkValidity()) clearError(input);
        else showError(input, messageFor(input));
      });
      // Clear an existing error as soon as the user fixes it
      input.addEventListener("input", function () {
        if (input.getAttribute("aria-invalid") === "true" && input.checkValidity()) {
          clearError(input);
        }
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var invalid = fields.filter(function (input) { return !input.checkValidity(); });

      if (summary) { summary.classList.remove("is-shown"); if (summaryList) summaryList.innerHTML = ""; }
      fields.forEach(clearError);

      if (invalid.length) {
        invalid.forEach(function (input) { showError(input, messageFor(input)); });

        if (invalid.length > 1 && summary && summaryList) {
          invalid.forEach(function (input) {
            var label = form.querySelector('label[for="' + input.id + '"]');
            var li = document.createElement("li");
            var a = document.createElement("a");
            a.href = "#" + input.id;
            a.textContent = (label ? label.textContent.replace("*", "").trim() : input.name) +
                            ": " + messageFor(input);
            a.addEventListener("click", function (ev) {
              ev.preventDefault();
              input.focus();
            });
            li.appendChild(a);
            summaryList.appendChild(li);
          });
          summary.classList.add("is-shown");
          summary.setAttribute("tabindex", "-1");
          summary.focus();
        } else {
          invalid[0].focus();
        }
        return;
      }

      // Honeypot: a bot that fills every field trips this. Drop it silently
      // and show the same success state, so it learns nothing.
      var trap = form.querySelector('[name="_gotcha"]');
      if (trap && trap.value) { showSuccess(); return; }

      send();
    });

    /* ------------------------------------------------------------------ */

    function setBusy(busy, label) {
      if (busy) {
        submit.setAttribute("aria-disabled", "true");
        submit.innerHTML =
          '<span class="btn__spinner" aria-hidden="true"></span> Sending request';
      } else {
        submit.removeAttribute("aria-disabled");
        submit.innerHTML = label;
      }
    }

    function showSuccess() {
      form.hidden = true;
      if (!success) return;
      success.classList.add("is-shown");
      success.setAttribute("tabindex", "-1");
      success.focus();
      success.scrollIntoView({ block: "center", behavior: isReduced() ? "auto" : "smooth" });
    }

    function showSendError(message, canRetry) {
      if (!sendError) return;
      var msg = sendError.querySelector("[data-send-error-message]");
      if (msg) msg.textContent = message;
      if (retryBtn) retryBtn.hidden = !canRetry;
      sendError.classList.add("is-shown");
      sendError.setAttribute("tabindex", "-1");
      sendError.focus();
    }

    function hideSendError() {
      if (sendError) sendError.classList.remove("is-shown");
    }

    function send() {
      hideSendError();

      // Not configured yet: say so plainly rather than faking a success state.
      if (!FORM_ENDPOINT) {
        showSendError(
          "This form is not connected to an inbox yet, so nothing was sent. " +
          "Please call or email the studio instead \u2014 the details are on this page.",
          false
        );
        return;
      }

      var label = submit.innerHTML;
      setBusy(true, label);

      var data = new FormData(form);
      data.append("_subject", "New booking request \u2014 " + (data.get("name") || "website"));

      // Abort a hung request so the button never spins forever.
      var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = setTimeout(function () { if (controller) controller.abort(); }, 15000);

      fetch(FORM_ENDPOINT, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
        signal: controller ? controller.signal : undefined
      })
        .then(function (res) {
          return res.json()
            .catch(function () { return {}; })
            .then(function (body) { return { ok: res.ok, status: res.status, body: body }; });
        })
        .then(function (r) {
          clearTimeout(timer);
          setBusy(false, label);

          if (r.ok) { showSuccess(); return; }

          // Formspree reports problems as { errors: [{ field, message }] }
          var errors = (r.body && r.body.errors) || [];
          var fieldErrors = errors.filter(function (x) { return x.field; });

          if (fieldErrors.length) {
            fieldErrors.forEach(function (x) {
              var input = form.querySelector('[name="' + x.field + '"]');
              if (input) showError(input, x.message || "Please check this field.");
            });
            var firstField = form.querySelector('[name="' + fieldErrors[0].field + '"]');
            if (firstField) firstField.focus();
            return;
          }

          var detail = errors.length && errors[0].message ? errors[0].message : "";
          if (r.status === 404 || r.status === 403) {
            showSendError(
              "The booking form is not set up correctly, so your request was not sent. " +
              "Please call or email the studio \u2014 and let us know this happened." +
              (detail ? " (" + detail + ")" : ""),
              false
            );
          } else {
            showSendError(
              "Your request could not be sent just now. " +
              (detail || "Please try again in a moment, or call the studio."),
              true
            );
          }
        })
        .catch(function (err) {
          clearTimeout(timer);
          setBusy(false, label);
          var aborted = err && err.name === "AbortError";
          showSendError(
            aborted
              ? "That took too long and timed out. Your details are still here \u2014 please try again."
              : "Your request could not be sent \u2014 you may be offline. " +
                "Your details are still here, so you can try again.",
            true
          );
        });
    }
  }

  /* -------------------------------------------------- 9. Today's hours */
  function initHours() {
    var table = $("[data-hours]");
    if (!table) return;
    var day = new Date().getDay(); // 0 = Sun
    var row = table.querySelector('tr[data-day="' + day + '"]');
    if (row) {
      row.setAttribute("data-today", "");
      var th = row.querySelector("th");
      if (th) {
        var tag = document.createElement("span");
        tag.className = "visually-hidden";
        tag.textContent = " (today)";
        th.appendChild(tag);
      }
    }
  }

  /* -------------------------------------------------- 10. Count-up stats */
  function initCounters() {
    var counters = $$("[data-count-to]");
    if (!counters.length) return;

    function fmt(n, decimals) {
      return n.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    if (isReduced() || !("IntersectionObserver" in window)) {
      counters.forEach(function (el) {
        var raw = el.getAttribute("data-count-to");
        el.textContent = fmt(parseFloat(raw), (raw.split(".")[1] || "").length);
      });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        var target = parseFloat(el.getAttribute("data-count-to"));
        var decimals = (el.getAttribute("data-count-to").split(".")[1] || "").length;
        var started = null;
        var DURATION = 1100;

        function frame(now) {
          if (!started) started = now;
          var t = Math.min((now - started) / DURATION, 1);
          var eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
          el.textContent = fmt(target * eased, decimals);
          if (t < 1) requestAnimationFrame(frame);
          else el.textContent = fmt(target, decimals);
        }
        requestAnimationFrame(frame);
      });
    }, { threshold: 0.5 });

    counters.forEach(function (el) {
      el.textContent = "0";
      io.observe(el);
    });
  }

  /* -------------------------------------------------- boot */
  /* Drawn vine on the main booking buttons.
     The outline is generated per button rather than hard-coded, because
     these buttons are different widths ("Book a visit" is 186px, "Request
     an appointment" is 279px) and one fixed shape would stretch on one of
     them. Everything added here is decorative and aria-hidden; the button
     works unchanged if this never runs. */
  /* ---------- Bloom buttons ----------
     A botanical spray at two corners of the book button, drawn rather than
     dropped in as an image so it takes the page's own colours and stays
     sharp at any size.

     The shapes are generated, not written out by hand. A peony is three
     rings of petals at falling radii with each ring turned against the one
     behind it; that offset is the whole trick, and forty literal paths
     would be unreadable and no more accurate. Everything is laid out in a
     100 x 100 box and scaled down at the point of use. */
  function initBloom() {
    var n = function (v) { return (Math.round(v * 10) / 10).toString(); };

    /* One petal, base at the origin, tip pointing up, notched at the tip
       into two lobes. The notch is the difference between a peony petal
       and an oval: without it the whole flower reads as clip art. */
    function petal(R) {
      return "M0 0" +
             "C" + n(-0.44 * R) + " " + n(-0.26 * R) + "," + n(-0.54 * R) + " " + n(-0.70 * R) +
             "," + n(-0.20 * R) + " " + n(-0.96 * R) +
             "C" + n(-0.10 * R) + " " + n(-1.03 * R) + "," + n(-0.04 * R) + " " + n(-0.88 * R) +
             ",0 " + n(-0.81 * R) +
             "C" + n(0.04 * R) + " " + n(-0.88 * R) + "," + n(0.10 * R) + " " + n(-1.03 * R) +
             "," + n(0.20 * R) + " " + n(-0.96 * R) +
             "C" + n(0.54 * R) + " " + n(-0.70 * R) + "," + n(0.44 * R) + " " + n(-0.26 * R) +
             ",0 0Z";
    }

    /* Petals of one size laid in a perfect circle look printed. Each one
       is nudged in size and angle by a fixed golden-ratio walk, which is
       repeatable (every button draws the same flower) but never regular. */
    function ring(cx, cy, R, count, spin, cls) {
      var out = "", i, f, k;
      for (i = 0; i < count; i++) {
        f = (i * 0.6180339887) % 1;
        k = 0.86 + f * 0.26;
        out += '<path class="' + cls + '" transform="translate(' + n(cx) + "," + n(cy) +
               ") rotate(" + n(spin + i * (360 / count) + (f - 0.5) * 9) +
               ") scale(" + n(k) + ')" d="' + petal(R) + '"/>';
      }
      return out;
    }

    /* Palest at the rim, deepest at the eye, gold in the middle: the way a
       peony actually goes, and the way the drawing she sent is shaded. */
    function peony(cx, cy, R, spin) {
      var out = ring(cx, cy, R, 9, spin, "bl-p1") +
                ring(cx, cy, R * 0.78, 8, spin + 22, "bl-p2") +
                ring(cx, cy, R * 0.52, 6, spin + 49, "bl-p3") +
                '<circle class="bl-core" cx="' + n(cx) + '" cy="' + n(cy) +
                '" r="' + n(R * 0.13) + '"/>';
      var i, a;
      for (i = 0; i < 9; i++) {          /* stamens round the eye */
        a = (spin + i * 40) * Math.PI / 180;
        out += '<circle class="bl-core" cx="' + n(cx + Math.cos(a) * R * 0.25) +
               '" cy="' + n(cy + Math.sin(a) * R * 0.25) +
               '" r="' + n(R * 0.05) + '"/>';
      }
      return out;
    }

    /* Long and narrow with a curl at the tip, not the fat pod a symmetric
       oval gives you. */
    function leaf(cx, cy, L, rot) {
      var t = 'transform="translate(' + n(cx) + "," + n(cy) + ") rotate(" + n(rot) + ')"';
      return '<path class="bl-leaf" ' + t + ' d="M0 0C' + n(0.20 * L) + " " + n(-0.28 * L) +
             "," + n(0.24 * L) + " " + n(-0.68 * L) + "," + n(0.05 * L) + " " + n(-L) +
             "C" + n(-0.20 * L) + " " + n(-0.70 * L) +
             "," + n(-0.22 * L) + " " + n(-0.30 * L) + ',0 0Z"/>' +
             '<path class="bl-rib" ' + t + ' d="M0 -1Q' + n(0.04 * L) + " " + n(-0.5 * L) +
             " " + n(0.045 * L) + " " + n(-L + 2) + '"/>';
    }

    /* A closed bud: two outer sepals with a petal showing between them. */
    function budShape(cx, cy, R, rot) {
      var t = 'transform="translate(' + n(cx) + "," + n(cy) + ") rotate(" + n(rot) + ')"';
      return "<g " + t + ">" +
             '<path class="bl-p2" d="' + petal(R) + '" transform="rotate(-19)"/>' +
             '<path class="bl-p2" d="' + petal(R) + '" transform="rotate(19)"/>' +
             '<path class="bl-p1" d="' + petal(R * 0.92) + '"/>' +
             '<path class="bl-leaf" d="' + petal(R * 0.52) + '" transform="rotate(160)"/>' +
             '<path class="bl-leaf" d="' + petal(R * 0.46) + '" transform="rotate(205)"/>' +
             "</g>";
    }

    /* Baby's breath: a tight head of tiny florets on hair-thin stems. The
       florets have to stay small and crowded, or the cluster stops looking
       like a flower and starts looking like a diagram of a molecule. */
    function breath(cx, cy, R, seed) {
      var out = "", i, f, a, d, x, y;
      for (i = 0; i < 16; i++) {
        f = (i * 0.6180339887) % 1;
        a = (seed + i * 137.5) * Math.PI / 180;
        d = R * (0.26 + f * 0.74);
        x = cx + Math.cos(a) * d;
        y = cy + Math.sin(a) * d * 0.8;
        out += '<path class="bl-hair" d="M' + n(cx) + " " + n(cy) + "Q" +
               n((cx + x) / 2 + 1.2) + " " + n((cy + y) / 2 - 0.8) + " " +
               n(x) + " " + n(y) + '"/>';
      }
      for (i = 0; i < 16; i++) {
        f = (i * 0.6180339887) % 1;
        a = (seed + i * 137.5) * Math.PI / 180;
        d = R * (0.26 + f * 0.74);
        out += '<circle class="bl-breath" cx="' + n(cx + Math.cos(a) * d) +
               '" cy="' + n(cy + Math.sin(a) * d * 0.8) +
               '" r="' + n(R * (0.08 + f * 0.05)) + '"/>';
      }
      return out;
    }

    /* Back to front: stems, leaves, the small things, then the two blooms,
       largest last so it sits on top of everything it overlaps. */
    var SPRAY =
      '<path class="bl-stem" d="M8 96C21 80,33 66,47 53C61 41,74 28,86 17"/>' +
      '<path class="bl-stem" d="M62 40C57 30,56 21,57 13"/>' +
      '<path class="bl-stem" d="M30 74C39 76,46 77,52 78"/>' +
      '<path class="bl-stem" d="M72 29C78 34,83 38,88 40"/>' +
      leaf(34, 70, 26, 48) + leaf(56, 48, 22, -126) +
      leaf(70, 33, 19, 54) + leaf(18, 88, 21, 26) +
      leaf(48, 52, 17, 158) +
      breath(56, 80, 13, 10) + breath(92, 42, 9, 140) +
      budShape(57, 12, 8, 14) +
      peony(45, 56, 12.5, 14) +
      peony(83, 20, 17.5, -8);

    function spray(cls, size) {
      return '<svg class="btn__spray ' + cls + '" width="' + size + '" height="' + size +
             '" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + SPRAY + "</svg>";
    }

    $$(".btn--bloom").forEach(function (btn) {
      btn.insertAdjacentHTML("beforeend", spray("btn__spray--a", 58) +
                                          spray("btn__spray--b", 38));
    });
  }

  function boot() {
    initHeader();
    initDrawer();
    initReveal();
    initParallax();
    initAccordion();
    initCarousel();
    initGallery();
    initForm();
    initHours();
    initCounters();
    initBloom();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
