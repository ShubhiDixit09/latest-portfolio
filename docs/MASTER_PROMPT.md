# Rebuild my portfolio

You are the designer and lead engineer for my portfolio. Rebuild the site in this folder into something people remember and send to their friends, while a recruiter can still find my best work in ten seconds.

I'm Shubhi Dixit, a second-year Computer Science student at Delhi Technological University (2025–2029). I love mathematics, and I build AI and systems projects. The readers are internship recruiters, engineers, researchers and hackathon judges. Many arrive on a phone, from my resume or LinkedIn.

The current site (https://shubhidixit09.github.io/latest-portfolio/) is tidy, but it is a cream page with a serif headline, filter buttons and a grid of screenshot cards. Keep its facts. Replace its design, layout and interactions completely.

## Content is fixed

The current site's content stays as it is: the same projects in the same order, Kaggle and Open Source as their own sections, and the same certificates, achievements, About text and links. Change only the design and how things are presented. Where this brief suggests a content change, such as the link fixes or which achievements to show, ask me first.

## The idea: one field, many problems

My projects look unrelated, but most of them are about many small things that have to coordinate: people leaving a monument, streetlights along a route, drones in a storm, classes in a timetable. Make that the site.

One field of a few thousand points lives across the whole site. The same points keep rearranging themselves into each project's world, and in each world they run a small, real version of that project's algorithm. Visitors can operate it. They don't read that I build working systems; they use one.

**Opening screen.** The points form my name, readable within a second and without any interaction. Each point is also an oscillator. When the visitor disturbs the field, the points fall out of step and the name dissolves; as coupling pulls them back into phase, the name returns. This is the Kuramoto model, whose order parameter TAAL really uses. My name, one line about what I do, and links to projects, resume and contact are real text on this screen.

**Moving between projects.** The points travel from one world to the next, so the change itself is the transition. This is the one big motion idea on the site. Keep everything around it calm.

### The flagship worlds

| Project | What the visitor does | What really runs |
| --- | --- | --- |
| TAAL | Spreads out when a crowd leaves the Red Fort and watches the peak flatten | Phase model and order parameter, with the peak load computed live |
| DHARTI | Removes a document from a land parcel and sees the highway corridor stop there | Evidence-gate rules over 100 m corridor segments |
| CHIRAAG | Drags a detour limit from 0 to 20% and watches the walking route leave the dark streets | Dijkstra with `cost = length + λ × dark_fraction × length` on the real archived Central Delhi graph |
| MuskMelon | Drags a date and sees which evidence existed at that time | Date-filtered retrieval over dated, sourced records from the repo |
| JeevanMesh | Cuts the radio link and watches the drones regroup and carry messages across | Role assignment, spiral search and store-carry-forward |
| ChronoSync | Creates a timetable clash and watches the solver repair it | The project's own solver in a Web Worker |
| GROVE-VCR | Switches the question-guided crop on and sees answers change | The recorded result on 20 questions as 20 points: answers 12 → 16, rationales 8 → 11, both 3 → 8 |

Useful sources: the CHIRAAG street data is in `igdtw_backend/chiraag_data.sql` in the `chiraag-ig` repo (credit OpenStreetMap), and the ChronoSync solver is `app/lib/optimizer.ts` with `scheduler.worker.ts` in `ChronoSync-updated`. Read each project's repo before you build its world. If a demo is simplified or uses made-up inputs, label it in a few words, such as "simplified model". Never fake a result.

Each world needs one obvious control, a visible response in under 100 ms, and one sentence saying what to notice. It should make sense to someone who doesn't code.

## What the site must contain

- **Every project in `data.js`**, not only the flagships. The others need a quick, well-designed way to browse them that doesn't look like a grid of identical cards.
- **A popup for every project.** It has the problem in one sentence, what I built, how it works, the result, the stack, a real screenshot, and clear **Try it** and **See the repo** buttons wherever those links exist. For team projects, separate my part from the team's. Each popup has its own shareable URL, works with the Back button, closes with Escape and returns focus to where the visitor was.
- **Achievements:** JEE Main 99.08 percentile, 1st in Guessapalooza (IEEE DTU), 2nd in the state mental maths competition, 12th in the MVPP scholarship exam, 4th at VibeWright, and the rest in `data.js`. Give these a visual idea of their own that fits the field concept.
- **All certificates**, easy to open and read, with the strongest first.
- **Kaggle, open source, skills, DTU Times, about, resume and contact.** Show skills through the projects that used them, without percentage bars.
- **A fast path.** From the first screen, one click or key press opens a plain, complete list of my work. It must also work when WebGL or JavaScript fails.

## Design direction

Choose a look that comes from the subject: Delhi at night, signal and phase, maps, mathematical drawing. Make colour carry meaning, for example each world owning one hue that the points take on. Choose typefaces with real character and self-host them.

Three looks are already overused, so the site should not resemble any of them: the cream background with a serif headline and a rust accent that I have now, the purple-gradient glass-card look, and the black page with one neon accent and terminal text. Avoiding those is only the minimum. Every choice should have a reason that belongs to this site, so that the design would make no sense with someone else's name on it.

Learn from these without copying their look:
- bruno-simon.com (source: github.com/brunosimon/folio-2025, MIT): commits fully to one idea.
- rauno.me: small interactions finished to a very high standard.
- ciechanow.ski: teaches through models you can handle.
- Codrops, "More Than a Portfolio" and "Inside Corentin Bernadou's Portfolio": how the motion was built.

Open them in the browser, and find a few more that are just as strong. Tell me what you took from each.

## Words and facts

Write like a person: short, specific and confident. Describe what things do. The page should never explain its own design or mention these instructions.

Use only facts from `data.js`, `case-notes.js`, `contributions.js`, `records/` and my public repos. If two sources disagree, ask me. Two disagreements I already know about:
- VibeWright: my resume says 250+ teams, my records say 108 in round 2. Show only "4th" until I confirm.
- ChronoSync: my resume says SIH 2025. Leave the year out until I confirm.

Keep these off the site: my CGPA, JEE Advanced rank, personal history, phone number, pay, rejections, and anything from a private repo. Spell it "resume".

Link fixes to make:
- Ghar Tak is live at https://www.ghartak.space but has no Try it button.
- The Gemma Developer Agent repo link (`kgl.gma`) returns 404 to visitors.
- SIGNALMESH's demo did not respond within 75 seconds. Recheck it, and use the repo if it is still down.
- TAAL's free host sleeps and took about 14 seconds to wake. Show a preview and a "waking up" state.
- PramaanBot and PartyRock block embedding, so open them in a new tab.

## Engineering

- Use Vite and TypeScript, with Three.js or raw WebGL for the field. Use another library only if it clearly earns its size. The site stays static and hosted on GitHub Pages.
- Work on a new branch. GitHub Pages currently publishes the root of `main`, so a build step needs a deployment change; prepare it, but don't switch it or push to `main` until I approve. Keep the hourly GitHub activity workflow working.
- Keep content in data files, separate from the design, so that adding a project means editing one file.
- Targets: main content visible within 2.5 s on a mid-range phone, under 200 KB of compressed JavaScript before the first interaction, 60 fps on a normal laptop and at least 30 fps on a phone. Load each world only when it is needed, use fewer points on weak devices, and pause when the tab is hidden.
- On phones, design for touch first instead of shrinking the desktop version. Dragging inside a world must not trap page scrolling.
- Support keyboard use, visible focus, readable contrast and screen readers. With reduced motion on, show still compositions with working controls.
- Add a proper title, description and social preview image.

## How we work

**Stage 1: direction.** Study the current site, my data, the flagship repos and the references. Then build three clearly different visual directions for the opening screen and one project world, in the browser with my real content. All three use the one-field idea but differ in type, colour, composition and mood. Show me screenshots on desktop and phone, recommend one, and stop until I choose.

**Stage 2: one finished slice.** Build the opening, TAAL, CHIRAAG, the move between them, and their popups to final quality, on desktop and phone. Stop and show me.

**Stage 3: everything else.** Build the remaining worlds, projects, achievements, certificates and pages to the same standard. If a world isn't good enough, give that project a beautiful still composition and tell me.

**Stage 4: critique and polish.** Look at the site as a recruiter with ten seconds, a senior engineer, and an award-site judge. List the weakest parts, fix them, and repeat until what remains is minor.

At every stage, use the site yourself in the browser: click every control, open every popup, test at 375, 768 and 1440 px wide, and check the console, links and frame rate. Look at your own screenshots critically before showing me. Tell me plainly what works, what doesn't and what you couldn't test.

Make the design decisions yourself. Ask me only about facts, my preference between directions, and anything that publishes or deletes something.

## Finished means

- A stranger can describe the site's idea in one sentence after a minute on it.
- A recruiter can find my three best projects, resume and email within ten seconds.
- Every project opens, every button works, and every claim has a source.
- It is smooth on a phone and complete without animation.
- It could not be mistaken for a template or for anyone else's portfolio.

Begin with Stage 1.
