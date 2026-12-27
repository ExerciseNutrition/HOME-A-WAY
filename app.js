(function () {
  "use strict";

  var content = null;
  var appEl = document.getElementById("app");
  var footerEl = document.getElementById("footer");

  // ---------- helpers ----------

  function isPlaceholder(text) {
    return !text || /^\s*\[OWNER/i.test(text);
  }

  function formatDate(text) {
    if (isPlaceholder(text)) return "";
    var d = new Date(text);
    if (isNaN(d.getTime())) return text;
    return d.toLocaleDateString("en-US", {
      timeZone: "UTC",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function node(tag, props, kids) {
    var n = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (key) {
        var val = props[key];
        if (key === "text") {
          n.textContent = val == null ? "" : val;
        } else if (key === "className") {
          n.className = val;
        } else {
          n.setAttribute(key, val);
        }
      });
    }
    (kids || []).forEach(function (kid) {
      if (kid === null || kid === undefined || kid === false) return;
      n.appendChild(typeof kid === "string" ? document.createTextNode(kid) : kid);
    });
    return n;
  }

  function linkNewTab(href, label) {
    return node("a", { href: href, target: "_blank", rel: "noopener noreferrer" }, [
      label,
      node("span", { className: "sr-only", text: " (opens in a new tab)" })
    ]);
  }

  function labelFor(tag) {
    var match = content.buttons.filter(function (b) { return b.tag === tag; })[0];
    return match ? match.label : tag;
  }

  function backLink() {
    return node("a", { href: "#/", className: "back-link", text: content.backLabel });
  }

  // ---------- items ----------

  function websiteItem(w) {
    var item = node("article", { className: "item" });
    item.appendChild(node("h3", { text: w.name }));
    if (w.notEvidenceBased) {
      item.appendChild(node("p", { className: "badge", text: content.notEvidenceLabel }));
    }
    item.appendChild(node("p", { text: w.description }));
    item.appendChild(node("p", null, [linkNewTab(w.url, content.openLinkLabel)]));
    return item;
  }

  function articleItem(a) {
    var item = node("article", { className: "item" });
    item.appendChild(node("h3", { text: a.title }));
    item.appendChild(node("p", { className: "study-type", text: content.studyTypeLabel + ": " + a.studyType }));
    item.appendChild(node("p", { text: a.summary }));

    var citeKids = [linkNewTab(a.doi, a.citation)];
    if (a.freeFullText) {
      citeKids.push(" ");
      citeKids.push(linkNewTab(a.freeFullText, content.readFreeLabel));
    }
    item.appendChild(node("p", { className: "citation" }, citeKids));
    return item;
  }

  // Grouped list under one button label. Used by button taps, typed routing and screen 3.
  function groupFor(label, tag, withArticles) {
    var box = node("section", { className: "group" });
    box.appendChild(node("h2", { text: label, tabindex: "-1" }));

    var sites = content.websites.filter(function (w) { return w.tag === tag; });
    var arts = withArticles
      ? content.articles.filter(function (a) { return a.tag === tag; })
      : [];

    sites.forEach(function (w) { box.appendChild(websiteItem(w)); });
    arts.forEach(function (a) { box.appendChild(articleItem(a)); });

    if (!sites.length && !arts.length) {
      box.appendChild(node("p", { text: content.noItems }));
    }
    return box;
  }

  // ---------- audio and clips ----------

  function showClipMissing(wrap) {
    wrap.replaceChildren(node("p", { className: "placeholder", text: content.clipPlaceholder }));
  }

  function clipAudio(src) {
    var wrap = node("div", { className: "audio-wrap" });
    if (!src) {
      showClipMissing(wrap);
      return wrap;
    }
    // preload="none" and no autoplay, so the clip uses no data until the person presses play.
    var audio = node("audio", { controls: "", preload: "none", src: src });
    audio.addEventListener("error", function () { showClipMissing(wrap); });
    wrap.appendChild(audio);

    // Check the file exists without downloading it, so a missing clip shows the placeholder.
    fetch(src, { method: "HEAD" })
      .then(function (r) { if (!r.ok) showClipMissing(wrap); })
      .catch(function () { /* leave the player in place */ });
    return wrap;
  }

  function clipCard(clip) {
    var card = node("article", { className: "card" });
    card.appendChild(node("h2", { text: clip.theme }));
    var date = formatDate(clip.week);
    if (date) card.appendChild(node("p", { className: "meta", text: date }));
    card.appendChild(clipAudio(clip.audioFile));
    if (!isPlaceholder(clip.transcript)) {
      card.appendChild(node("h3", { text: content.transcriptLabel }));
      card.appendChild(node("p", { className: "transcript", text: clip.transcript }));
    }
    return card;
  }

  // ---------- footer ----------

  function renderFooter() {
    footerEl.replaceChildren.apply(footerEl, content.footer.map(function (line) {
      return node("p", { className: "footer-line", text: line });
    }));
  }

  // ---------- screens ----------

  function renderWelcome() {
    var out = [];
    out.push(node("h1", { text: content.headline }));
    out.push(node("p", { className: "lead", text: content.supportLine }));

    var clip = content.clips.filter(function (c) { return c.current; })[0];
    if (clip) {
      out.push(node("p", { className: "eyebrow", text: content.thisWeekLabel }));
      out.push(clipCard(clip));
      out.push(node("p", { className: "meta", text: content.clipNote }));
    }

    out.push(node("a", { href: "#/earlier", className: "link-button", text: content.earlierClipsLabel }));

    // Four path buttons. Tapping one shows its matching items in the results area below.
    var buttonResults = node("div", { className: "results", id: "button-results", "aria-live": "polite" });
    var paths = node("section", { className: "paths", "aria-label": "Choose a path" });
    content.buttons.forEach(function (b) {
      var item = node("div", { className: "path" });
      var btn = node("button", {
        type: "button",
        className: "path-button",
        "aria-controls": "button-results",
        text: b.label
      });
      btn.addEventListener("click", function () { showTagResults(buttonResults, b.tag); });
      item.appendChild(btn);
      if (b.subtitle) item.appendChild(node("p", { className: "subtitle", text: b.subtitle }));
      paths.appendChild(item);
    });
    out.push(paths, buttonResults);

    // Typed sentence, routed on the server.
    var routeResults = node("div", { className: "results", id: "route-results", "aria-live": "polite" });
    var textarea = node("textarea", { id: "route-text", rows: "4", maxlength: "500" });
    var submit = node("button", { type: "submit", className: "primary-button", text: content.routeButton });
    var form = node("form", { className: "route-form" }, [
      node("label", { "for": "route-text", text: content.routeLabel }),
      textarea,
      submit
    ]);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      sendRoute(textarea, routeResults, submit);
    });
    out.push(form, routeResults);

    out.push(node("a", { href: "#/find", className: "link-button", text: content.browseLabel }));
    return out;
  }

  function renderEarlier() {
    var out = [backLink(), node("h1", { text: content.earlierClipsLabel })];
    var archive = content.clips
      .filter(function (c) { return !c.current; })
      .sort(function (a, b) { return (Date.parse(a.week) || 0) - (Date.parse(b.week) || 0); });

    if (!archive.length) out.push(node("p", { text: content.noEarlier }));
    archive.forEach(function (c) { out.push(clipCard(c)); });
    return out;
  }

  function renderFind() {
    var out = [backLink(), node("h1", { text: content.findTitle })];
    content.buttons.forEach(function (b) {
      out.push(groupFor(b.label, b.tag, false));
    });
    out.push(node("a", { href: "#/read", className: "link-button", text: content.readMoreLabel }));
    return out;
  }

  function renderRead() {
    var out = [backLink(), node("h1", { text: content.readMoreLabel })];
    content.buttons.forEach(function (b) {
      var box = node("section", { className: "group" });
      box.appendChild(node("h2", { text: b.label }));
      var arts = content.articles.filter(function (a) { return a.tag === b.tag; });
      if (!arts.length) box.appendChild(node("p", { text: content.noArticle }));
      arts.forEach(function (a) { box.appendChild(articleItem(a)); });
      out.push(box);
    });
    return out;
  }

  function renderAbout() {
    var about = content.about;
    var out = [backLink(), node("h1", { text: about.title })];

    out.push(node("blockquote", null, [
      node("p", { text: "\u201C" + about.quote + "\u201D" }),
      node("cite", { text: "(" + about.quoteBy + ")" })
    ]));

    about.intro.forEach(function (p) { out.push(node("p", { text: p })); });
    out.push(node("ul", { className: "laws" }, about.laws.map(function (law) {
      return node("li", { text: law });
    })));
    out.push(node("p", { text: about.closing }));
    return out;
  }

  // ---------- guided routing ----------

  function showTagResults(container, tag) {
    var frag = document.createDocumentFragment();
    frag.appendChild(groupFor(labelFor(tag), tag, true));
    container.replaceChildren(frag);
    var heading = container.querySelector("h2");
    if (heading) heading.focus();
  }

  function crisisPanel() {
    var crisisLine = content.footer.filter(function (l) { return /crisis/i.test(l); })[0]
      || content.footer[content.footer.length - 1];
    var others = content.footer.filter(function (l) { return l !== crisisLine; });

    var panel = node("div", { className: "crisis-panel", role: "status" });
    panel.appendChild(node("p", { className: "footer-line strong", text: crisisLine }));
    panel.appendChild(node("p", { className: "footer-line", text: content.routeCrisisNote }));
    others.forEach(function (l) {
      panel.appendChild(node("p", { className: "footer-line", text: l }));
    });
    return panel;
  }

  function sendRoute(textarea, container, submit) {
    var text = textarea.value.trim();
    if (!text) return;

    submit.disabled = true;
    container.replaceChildren(node("p", { text: content.routeWorking }));

    fetch("/api/guide", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text })
    })
      .then(function (r) { return r.ok ? r.json() : { tags: [] }; })
      .catch(function () { return { tags: [] }; })
      .then(function (data) {
        submit.disabled = false;

        if (data && data.crisis) {
          container.replaceChildren(crisisPanel());
          return;
        }

        var returned = data && Array.isArray(data.tags) ? data.tags : [];
        var valid = content.buttons
          .map(function (b) { return b.tag; })
          .filter(function (t) { return returned.indexOf(t) !== -1; });

        if (!valid.length) {
          container.replaceChildren();
          return;
        }

        var frag = document.createDocumentFragment();
        valid.forEach(function (tag) {
          frag.appendChild(groupFor(labelFor(tag), tag, true));
        });
        container.replaceChildren(frag);
      });
  }

  // ---------- routing and startup ----------

  function route() {
    var view = (window.location.hash || "").replace(/^#\/?/, "");
    var out;
    if (view === "earlier") out = renderEarlier();
    else if (view === "find") out = renderFind();
    else if (view === "read") out = renderRead();
    else if (view === "about") out = renderAbout();
    else out = renderWelcome();

    appEl.replaceChildren.apply(appEl, out);
    window.scrollTo(0, 0);
  }

  function load() {
    fetch("/content.json")
      .then(function (r) {
        if (!r.ok) throw new Error("content status " + r.status);
        return r.json();
      })
      .then(function (data) {
        content = data;
        renderFooter();
        window.addEventListener("hashchange", route);
        route();
      })
      .catch(function () {
        appEl.replaceChildren(node("p", { text: "This page could not load. Please refresh." }));
      });
  }

  load();
})();
