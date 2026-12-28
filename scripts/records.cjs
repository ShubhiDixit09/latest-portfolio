
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const local = file => path.join(root, file);
const load = file => fs.readFileSync(local(file), "utf8");
const fileIsPresent = file => assert(fs.statSync(local(file)).size > 0, file);

const {projects, kaggleCompetitions, openSourceContributions, milestones, credentials, caseNotes} = vm.runInNewContext(
  ["data.js", "case-notes.js", "contributions.js"].map(load).join("\n") +
    "\n({projects, kaggleCompetitions, openSourceContributions, milestones, credentials, caseNotes})"
);

const types = {
  credential: ["title", "issuer", "date", "image", "category", "status", "badge"],
  milestone: ["result", "title", "description", "category"]
};
const entries = (keys, values) => Object.fromEntries(keys.map((key, index) => [key, values[index]]));
const withWalkthrough = entry => ({...entry, walkthrough: caseNotes[entry.id] ?? null});
const records = {
  projects: projects.map(withWalkthrough),
  kaggleCompetitions: kaggleCompetitions.map(withWalkthrough),
  openSourceContributions,
  milestones: milestones.map(row => entries(types.milestone, row)),
  credentials: credentials.map(row => entries(types.credential, row))
};
const contents = JSON.stringify(records, null, 2) + "\n";
const snapshot = "records/portfolio.json";
if (process.argv.includes("--write")) fs.writeFileSync(local(snapshot), contents, "utf8");
assert.deepEqual(JSON.parse(load(snapshot)), JSON.parse(contents), "Refresh records/portfolio.json with --write.");

const allEntries = [...projects, ...kaggleCompetitions];
const ids = new Set(allEntries.map(entry => entry.id));
assert.equal(ids.size, allEntries.length, "Catalog IDs must be unique.");
for (const id of Object.keys(caseNotes)) assert(ids.has(id), "Walkthrough has no project: " + id);
for (const project of allEntries) {
  assert(project.links.length, project.id + " requires a source or demo link.");
  if (project.image) fileIsPresent("assets/" + project.image + ".webp");
  for (const [, url] of project.links) assert.equal(new URL(url).protocol, "https:");
}
const contributionIds = new Set(openSourceContributions.map(entry => entry.id));
assert.equal(contributionIds.size, openSourceContributions.length, "Contribution IDs must be unique.");
for (const entry of openSourceContributions) {
  assert(!ids.has(entry.id), "A contribution also appears in the project or competition catalog: " + entry.id);
  assert(entry.links.length > 0, entry.id + " requires GitHub evidence.");
  for (const [, url] of entry.links) assert.equal(new URL(url).origin, "https://github.com");
  for (const link of entry.related ?? []) assert.equal(new URL(link.url).origin, "https://github.com");
}
for (const [, , , image, , , badge] of credentials) {
  for (const name of [image, image + "-thumb", badge].filter(Boolean)) fileIsPresent("assets/" + name + ".webp");
}
for (const item of JSON.parse(load("records/certificate-sources.json")).originalFiles) {
  const original = fs.readFileSync(local(item.file));
  assert.equal(crypto.createHash("sha256").update(original).digest("hex"), item.sha256, item.file);
  fileIsPresent(item.preview);
}
for (const file of ["index.html", "styles.css", "edition.css", "app.js", "assets/shubhi-dixit-resume.pdf"]) {
  fileIsPresent(file);
}
console.log("Verified " + projects.length + " projects, " + kaggleCompetitions.length +
  " Kaggle competitions, " + openSourceContributions.length + " contribution entries, " + credentials.length +
  " credential entries, and their local records and previews.");
