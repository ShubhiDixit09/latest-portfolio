
const main = document.querySelector("main");
const dialog = document.querySelector("#detail");
const detailContent = document.querySelector("#detail-content");
const caseView = document.querySelector("#case");
const projectList = document.querySelector("#project-list");
const featureIds = ["taal", "dharti", "muskmelon", "chiraag", "grove-vcr"];
const views = ["work", "case", "record", "about", "contact"];
const categories = ["All", ...new Set(projects.map(project => project.category))];
const credentialTypes = ["All", ...new Set(credentials.map(credential => credential[4]))];
let activeCategory = "All";
let activeCredentialType = "All";
let activeLayout = "grid";
let activeView;
let activeCase;
let returnPosition;
let openingControl;

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function isCompetition(entry) {
  return entry.kind === "Kaggle competition";
}

function casePath(entry) {
  return (isCompetition(entry) ? "#competition/" : "#project/") + entry.id;
}

function themeFor(project) {
  return caseNotes[project.id]?.theme ?? (isCompetition(project) ? "vision" : undefined) ?? ({
    "AI & ML": "time", "Civic tech": "map", "Systems": "system",
    "Research": "vision", "Creative": "network", "Open source": "source"
  })[project.category];
}

function imageMarkup(name, description, classes = "", lazy = false) {
  if (!name) return "";
  return '<img class="' + classes + '" src="assets/' + escapeText(name) +
    '.webp" alt="' + escapeText(description) + '"' + (lazy ? ' loading="lazy"' : "") + '>';
}

function projectArt(project, lazy = false) {
  if (project.image) return imageMarkup(project.image, project.name + " interface preview", "", lazy);
  const theme = themeFor(project);
  return '<div class="project-art" data-theme="' + theme + '" aria-hidden="true">' +
    '<div class="art-grid"></div><i></i><i></i><i></i>' +
    '<span>' + escapeText(project.stack[0]) + '</span></div>';
}

function renderFeature(id) {
  const project = caseById(id);
  const notes = caseNotes[id];
  document.querySelector("#bench-stage").innerHTML =
    '<a class="spotlight" data-open-project="' + id + '" href="#project/' + id + '" data-theme="' + notes.theme + '">' +
    '<div class="spotlight-copy"><p class="eyebrow">' + escapeText(project.category) + ' / ' + escapeText(project.kind) +
    '</p><h2>' + escapeText(project.title) + '</h2><p class="spotlight-summary">' + escapeText(project.summary) +
    '</p><span class="spotlight-action">Case study <span aria-hidden="true">↗</span></span></div>' +
    '<div class="spotlight-art">' + projectArt(project) + '</div></a>';
  for (const tab of document.querySelectorAll("[data-feature]")) {
    tab.setAttribute("aria-pressed", String(tab.dataset.feature === id));
  }
}

function projectMatches() {
  const terms = document.querySelector("#search").value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return projects.filter(project => {
    const content = [project.name, project.category, project.title, project.kind, project.summary, project.build,
      project.evidence, ...project.stack].join(" ").toLowerCase();
    return (activeCategory === "All" || activeCategory === project.category) && terms.every(term => content.includes(term));
  });
}

function renderProjects() {
  const results = projectMatches();
  document.querySelector("#result-count").textContent = results.length + (results.length === 1 ? " project" : " projects");
  projectList.dataset.layout = activeLayout;
  projectList.innerHTML = results.map(project => catalogCard(project, activeLayout === "grid")).join("") ||
    '<p class="empty">No matches. Clear the search or switch to All.</p>';
}

function catalogCard(entry, showArt) {
  const art = showArt ? '<div class="catalog-art">' + projectArt(entry, true) + '</div>' : "";
  return '<a class="project-entry" data-open-project="' + entry.id + '" href="' + casePath(entry) +
    '" data-theme="' + themeFor(entry) + '">' + art +
    '<div class="entry-copy"><span class="entry-category">' + escapeText(entry.category) +
    '</span><h3>' + escapeText(entry.name) + '</h3><p>' + escapeText(entry.summary) +
    '</p><span class="entry-open" aria-hidden="true">↗</span></div></a>';
}

function showView(view) {
  if (view === activeView) return;
  for (const name of views) document.getElementById(name).hidden = name !== view;
  const navigationView = view === "case" ? "work" : view;
  for (const link of document.querySelectorAll("[data-view]")) {
    if (link.dataset.view === navigationView) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  activeView = view;
}

function caseSequence(project) {
  if (isCompetition(project)) return kaggleCompetitions;
  const related = projects.filter(item => item.category === project.category);
  return related.length > 1 ? related : projects;
}


function renderCaseEvidence(detail) {
  if (!detail) return "";
  let body;
  if (detail.measures) {
    body = '<p class="evidence-legend"><span>Baseline</span><span>With grounded views</span></p>' +
      '<div class="evidence-bars">' + detail.measures.map(([label, baseline, improved]) =>
        '<div><p>' + escapeText(label) + '<b>' + baseline + '% → ' + improved + '%</b></p>' +
        '<div class="bar-track" aria-hidden="true"><span style="width:' + improved + '%"></span><i style="width:' +
        baseline + '%"></i></div></div>'
      ).join("") + '</div><p class="metric-caption">' + escapeText(detail.caption) + '</p>';
  } else {
    body = '<dl class="evidence-metrics">' + detail.metrics.map(([value,label]) =>
      '<div><dt>' + escapeText(label) + '</dt><dd>' + escapeText(value) + '</dd></div>'
    ).join("") + '</dl>';
  }
  return '<section class="case-data"><h2>' + escapeText(detail.heading) + '</h2>' + body + '</section>';
}
function renderCase(project) {
  if (activeCase === project.id) return;
  activeCase = project.id;
  const notes = caseNotes[project.id];
  const theme = themeFor(project);
  const [fact, label] = notes?.fact ?? [project.kind, project.category];
  const links = project.links.map(([name, url], index) =>
    '<a class="button' + (index ? "" : " dark") + '" href="' + escapeText(url) +
    '" target="_blank" rel="noopener noreferrer">' + escapeText(name) + ' <span aria-hidden="true">↗</span></a>'
  ).join("");
  const trace = notes ? '<section class="trace" aria-labelledby="trace-title"><h2 id="trace-title">' +
    escapeText(notes.figure) + '</h2><div class="trace-buttons" aria-label="Explore the stages">' + notes.steps.map(([name], index) =>
      '<button type="button" data-step="' + index + '" aria-pressed="' + (index === 0) + '"><span aria-hidden="true">' +
      (index + 1) + '</span>' + escapeText(name) + '</button>'
    ).join("") + '</div><p id="trace-description" role="status">' + escapeText(notes.steps[0][1]) + '</p></section>' : "";
  const sequence = caseSequence(project);
  const index = sequence.indexOf(project);
  const prev = sequence[(index - 1 + sequence.length) % sequence.length];
  const next = sequence[(index + 1) % sequence.length];
  const competition = isCompetition(project);
  const returnPath = returnPosition?.path || (competition ? "#kaggle" : "#index");
  const backLabel = competition ? "Back to Kaggle competitions" :
    (returnPath === "#work" ? "Back to work" : "Back to projects");
  const navLabel = competition ? "competition" : "project";
  const image = project.image
    ? '<figure class="case-image">' + imageMarkup(project.image, project.name + " interface") +
      '<figcaption>' + escapeText(project.name) + ' interface</figcaption></figure>'
    : "";
  const back = '<a class="case-back" href="' + escapeText(returnPath) + '" data-return>← ' +
    backLabel + '</a>';

  caseView.innerHTML = '<article class="case-article" data-theme="' + theme + '">' +
    '<div class="case-bar">' + back + '<span class="eyebrow">' + escapeText(project.category) + ' / ' + escapeText(project.kind) + '</span></div>' +
    '<header class="case-cover"><div><h1 id="case-title" tabindex="-1">' + escapeText(project.name) + '</h1>' +
    '<p class="case-lede">' + escapeText(notes?.ask ?? project.summary) + '</p>' +
    '<div class="detail-actions">' + links + '</div></div>' +
    '<div class="case-fact"><strong>' + escapeText(fact) + '</strong><span>' + escapeText(label) + '</span></div></header>' +
    '<div class="case-body">' + image + trace +
    '<div class="case-evidence">' + renderCaseEvidence(notes?.detail) + '<section><h2>' + (project.kind === "Pull request" ? "Proposed changes" : "What I worked on") +
    '</h2><p>' + escapeText(project.build) + '</p></section>' +
    '<section><h2>Evidence &amp; scope</h2><p>' + escapeText(project.evidence) +
    '</p></section><section><h2>Technologies</h2><ul class="stack">' +
    project.stack.map(item => '<li>' + escapeText(item) + '</li>').join("") + '</ul></section></div></div>' +
    '<nav class="case-pagination" aria-label="More ' + navLabel + 's">' +
    '<a href="' + casePath(prev) + '" data-open-project="' + prev.id + '"><small>← Previous ' + navLabel + '</small><strong>' + escapeText(prev.name) + '</strong></a>' +
    '<a href="' + casePath(next) + '" data-open-project="' + next.id + '"><small>Next ' + navLabel + ' →</small><strong>' + escapeText(next.name) + '</strong></a>' +
    '</nav></article>';
}


function renderContributions() {
  const groups = new Map();
  for (const entry of openSourceContributions) {
    if (!groups.has(entry.group)) groups.set(entry.group, []);
    groups.get(entry.group).push(entry);
  }

  function proofLink(label, url) {
    return '<a href="' + escapeText(url) + '" target="_blank" rel="noopener noreferrer">' +
      escapeText(label) + ' <span aria-hidden="true">↗</span></a>';
  }

  function renderEntry(entry) {
    const links = entry.links.map(([label, url]) => proofLink(label, url)).join("");
    const related = entry.related?.length
      ? '<details class="contribution-history"><summary>' + entry.related.length + ' earlier merged PRs</summary>' +
        '<ul>' + entry.related.map(item => '<li>' + proofLink(item.title, item.url) +
          ' <time datetime="' + escapeText(item.mergedAt.slice(0, 10)) + '">' +
          escapeText(item.mergedAt.slice(0, 10)) + '</time></li>').join("") + '</ul></details>'
      : "";
    return '<article class="contribution-entry"><div><p class="contribution-repo">' + escapeText(entry.repository) +
      '</p><h4>' + escapeText(entry.name) + '</h4></div><div class="contribution-body">' +
      '<p>' + escapeText(entry.summary) + '</p><div class="contribution-links">' + links + '</div>' +
      related + '</div><p class="contribution-status">' + escapeText(entry.status) + '</p></article>';
  }

  document.querySelector("#contribution-list").innerHTML = Array.from(groups, ([group, entries]) =>
    '<section class="contribution-group"><h3>' + escapeText(group) + '</h3>' +
    entries.map(renderEntry).join("") + '</section>'
  ).join("");
}


function renderCredentials() {
  document.querySelector("#credentials").innerHTML = credentials.map(([title, issuer, date, image, kind, status], index) => {
    if (activeCredentialType !== "All" && kind !== activeCredentialType) return "";
    return '<button type="button" class="credential" data-credential="' + index +
      '" aria-label="View ' + escapeText(title) + ' certificate">' +
      '<div class="credential-preview">' + imageMarkup(image + "-thumb", "", "", true) + '</div>' +
      '<div class="credential-caption"><span class="meta">' + escapeText(status) + '</span><strong>' +
      escapeText(title) + '</strong><small>' + escapeText([issuer, date].filter(Boolean).join(" · ")) +
      '</small><span class="credential-arrow" aria-hidden="true">↗</span></div></button>';
  }).join("");
}

function openCredential(index) {
  const [title, issuer, date, image, kind, status, badge] = credentials[index];
  document.querySelector("#detail-kind").textContent = kind + " / " + status;
  const link = (name, text) => '<a class="button" href="assets/' + escapeText(name) +
    '.webp" target="_blank" rel="noopener noreferrer">' + text + ' ↗</a>';
  detailContent.innerHTML = '<h2 id="detail-title" class="detail-title">' + escapeText(title) + '</h2>' +
    '<p class="detail-deck">' + escapeText([issuer, date].filter(Boolean).join(" · ")) + '</p>' +
    imageMarkup(image, title + " certificate", "detail-image") + '<div class="detail-actions">' +
    link(image, "Open full image") + (badge ? link(badge, "View badge") : "") + '</div>';
  dialog.showModal();
  dialog.scrollTop = 0;
}

function navigate() {
  let path = window.location.hash.slice(1);
  if (path === "project/mergetober") {
    path = "open-source";
    history.replaceState(history.state, "", "#open-source");
  }
  if (path === "main") return;
  const route = path.match(/^(project|competition)\/([^/]+)$/);
  let project = route ? caseById(route[2]) : undefined;
  if (project && route[1] === "competition" && !isCompetition(project)) project = undefined;

  if (project) {
    if (window.location.hash !== casePath(project)) history.replaceState(history.state, "", casePath(project));
    const changed = activeCase !== project.id || activeView !== "case";
    showView("case");
    renderCase(project);
    document.title = project.name + " — Shubhi Dixit";
    if (changed) {
      window.scrollTo({top: 0, behavior: "instant"});
      document.querySelector("#case-title").focus({preventScroll: true});
    }
    return;
  }

  const view = views.includes(path) && path !== "case" ? path : "work";
  const changed = view !== activeView;
  activeCase = undefined;
  showView(view);
  document.title = "Shubhi Dixit — Project portfolio";

  if (returnPosition && changed && view === "work" && window.location.hash === returnPosition.path) {
    window.scrollTo({top: returnPosition.top, behavior: "instant"});
    returnPosition.control?.focus({preventScroll: true});
    returnPosition = undefined;
  } else if (path === "index" || path === "kaggle" || path === "open-source") {
    document.getElementById(path).scrollIntoView();
  } else if (changed) {
    window.scrollTo({top: 0, behavior: "instant"});
  }
}

function renderFilterButtons(items, active, attribute) {
  return items.map(item => '<button type="button" ' + attribute + '="' + escapeText(item) +
    '" aria-pressed="' + (item === active) + '">' + escapeText(item) + '</button>').join("");
}

function updatePressed(container, selected, selector) {
  for (const button of container.querySelectorAll(selector)) button.setAttribute("aria-pressed", String(button === selected));
}

document.querySelector("#featured-controls").innerHTML = featureIds.map(id =>
  '<button type="button" data-feature="' + id + '">' + escapeText(caseById(id).name) + '</button>'
).join("");
document.querySelector("#milestones").innerHTML = milestones.map(([value, title, context, group]) =>
  '<article class="milestone"><span class="eyebrow">' + escapeText(group) + '</span><b>' + escapeText(value) +
  '</b><h3>' + escapeText(title) + '</h3><p>' + escapeText(context) + '</p></article>'
).join("");
document.querySelector("#filters").innerHTML = renderFilterButtons(categories, activeCategory, "data-category");
document.querySelector("#credential-filters").innerHTML = renderFilterButtons(credentialTypes, activeCredentialType, "data-credential-type");

document.querySelector("#search").addEventListener("input", renderProjects);
document.querySelector("#filters").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button || activeCategory === button.dataset.category) return;
  activeCategory = button.dataset.category;
  updatePressed(event.currentTarget, button, "[data-category]");
  renderProjects();
});
document.querySelector("#credential-filters").addEventListener("click", event => {
  const button = event.target.closest("[data-credential-type]");
  if (!button || activeCredentialType === button.dataset.credentialType) return;
  activeCredentialType = button.dataset.credentialType;
  updatePressed(event.currentTarget, button, "[data-credential-type]");
  renderCredentials();
});
document.querySelector("#layouts").addEventListener("click", event => {
  const button = event.target.closest("[data-layout]");
  if (!button || activeLayout === button.dataset.layout) return;
  activeLayout = button.dataset.layout;
  updatePressed(event.currentTarget, button, "[data-layout]");
  renderProjects();
});
document.querySelector("#featured-controls").addEventListener("click", event => {
  const button = event.target.closest("[data-feature]");
  if (button && button.getAttribute("aria-pressed") !== "true") renderFeature(button.dataset.feature);
});

main.addEventListener("click", event => {
  const link = event.target.closest("[data-open-project]");
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    if (activeView === "work") {
      const path = window.location.hash || "#work";
      returnPosition = {path, top: window.scrollY, control: link};
      if (!window.location.hash) history.replaceState(null, "", path);
      history.pushState({fromWork: true}, "", link.hash);
    } else {
      history.replaceState(history.state, "", link.hash);
    }
    navigate();
  }

  const back = event.target.closest("[data-return]");
  if (back && history.state?.fromWork) {
    event.preventDefault();
    history.back();
  }

  const tile = event.target.closest("[data-credential]");
  if (tile) {
    openingControl = tile;
    openCredential(Number(tile.dataset.credential));
  }

  const step = event.target.closest("[data-step]");
  if (step) {
    const selected = caseNotes[activeCase].steps[Number(step.dataset.step)];
    document.querySelector("#trace-description").textContent = selected[1];
    updatePressed(step.parentElement, step, "[data-step]");
  }
});
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  openingControl?.focus({preventScroll: true});
  openingControl = undefined;
});

window.addEventListener("hashchange", navigate);

renderFeature(featureIds[0]);
document.querySelector("#competition-list").innerHTML = kaggleCompetitions.map(entry => catalogCard(entry, true)).join("");
renderProjects();
renderContributions();
renderCredentials();
navigate();

