<p align="center">
  <a href="https://jobly-noya.vercel.app"><img src="docs/readme/banner-en.svg" width="100%" alt="Jobly: search, apply and track student jobs, with AI cover letters"></a>
</p>

<p align="center"><a href="README.he.md"><img src="docs/readme/lang-he.svg" height="44" alt="קראו בעברית"></a></p>

<p align="center">
  <a href="https://jobly-noya.vercel.app"><img src="https://img.shields.io/badge/Live_site-FBD5E0?style=for-the-badge&logo=vercel&logoColor=A03A5C" alt="Live site"></a>
  <a href="#run-and-deploy"><img src="https://img.shields.io/badge/Quick_start-FFD5C9?style=for-the-badge&logo=rocket&logoColor=A8483A" alt="Quick start"></a>
  <a href="https://github.com/NoyaAdivi/jobly/archive/refs/heads/main.zip"><img src="https://img.shields.io/badge/Download_ZIP-D9F3E7?style=for-the-badge&logo=github&logoColor=1F7350" alt="Download ZIP"></a>
  <a href="#how-it-works"><img src="https://img.shields.io/badge/How_it_works-DAD5FF?style=for-the-badge&logo=databricks&logoColor=5548C8" alt="How it works"></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/NoyaAdivi/jobly?color=DAD5FF&labelColor=5548C8" alt="License"></a>
  <a href="https://github.com/NoyaAdivi/jobly/actions/workflows/tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/NoyaAdivi/jobly/tests.yml?branch=main&label=tests&labelColor=1F7350" alt="Tests"></a>
  <a href="https://github.com/NoyaAdivi/jobly/commits/main"><img src="https://img.shields.io/github/last-commit/NoyaAdivi/jobly?color=FFD5C9&labelColor=A8483A" alt="Last commit"></a>
  <a href="https://github.com/NoyaAdivi/jobly"><img src="https://img.shields.io/github/languages/top/NoyaAdivi/jobly?color=D9F3E7&labelColor=1F7350" alt="Top language"></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/cost-%240-FBD5E0?labelColor=A03A5C" alt="Cost: 0"></a>
</p>

<h3 align="center">Find a student job, apply without the headache, and never lose track of a recruiter.</h3>

<p align="center">
  Jobly opens a ready search on 10 job boards in one click, keeps every application on a colorful board<br>
  with follow-up reminders, and writes <b>cover letters and recruiter messages that sound like you</b>.<br>
  No sign up, no ads, and your data never leaves your browser.
</p>

<table align="center">
  <tr>
    <td align="center" width="25%"><a href="#highlights"><b>🔎 10 boards</b></a><br><sub>LinkedIn, Indeed, Comeet and more</sub></td>
    <td align="center" width="25%"><a href="#highlights"><b>✍️ 5 text types</b></a><br><sub>in Hebrew or English</sub></td>
    <td align="center" width="25%"><a href="#tech-stack"><b>💸 $0</b></a><br><sub>free Gemini tier and Vercel Hobby</sub></td>
    <td align="center" width="25%"><a href="#privacy"><b>🔒 100%</b></a><br><sub>stored only in your browser</sub></td>
  </tr>
</table>

<a name="highlights"></a>
<p align="center"><a href="#see-it-in-action"><img src="docs/readme/highlights-en.svg" width="100%" alt="What is inside Jobly"></a></p>

<table>
  <tr valign="top">
    <td valign="top" width="33%">
      <p><b>🔎 One-click search</b></p>
      <ul>
        <li><b>10 sources:</b> LinkedIn jobs and hiring posts, Indeed, Google Jobs, Comeet, Greenhouse, Lever, AllJobs, Drushim, JobMaster, GotFriends</li>
        <li><b>Filters</b> for role, city and posting date</li>
        <li><b>🚀 Open all</b> in one click, or one by one</li>
        <li><b>Quick chips</b> for common student roles</li>
      </ul>
    </td>
    <td valign="top" width="33%">
      <p><b>📋 Application tracker</b></p>
      <ul>
        <li><b>Board:</b> Saved, Applied, Interview, Offer, Not this time</li>
        <li><b>Drag and drop</b> or <b>⌨️ arrow keys</b></li>
        <li><b>🔔 Follow-up reminders</b> set a week after applying</li>
        <li><b>Search, backup and restore</b> as JSON, and 🎉 confetti on offers</li>
      </ul>
    </td>
    <td valign="top" width="33%">
      <p><b>✍️ Smart writing</b></p>
      <ul>
        <li><b>💌 Cover letter, 💬 recruiter message, ❓ application answer, 🔔 follow-up, 🌷 thank-you</b></li>
        <li><b>Tailored</b> to the job description and your profile</li>
        <li><b>4 tones</b>, Hebrew or English, feminine or masculine Hebrew</li>
        <li><b>Template fallback</b> when AI is not available</li>
      </ul>
    </td>
  </tr>
</table>

<a name="see-it-in-action"></a>
<p align="center"><a href="#how-it-works"><img src="docs/readme/screens-en.svg" width="100%" alt="See it in action"></a></p>

<p align="center">
  <a href="https://jobly-noya.vercel.app"><img src="docs/images/jobly-screens.jpg" width="100%" alt="Jobly tracker in dark mode next to smart writing in light mode"></a>
</p>

<p align="center">
  <b>🔎 Search</b> · <b>📋 Tracker</b> · <b>✍️ Writing</b> · <b>👩‍💻 Profile</b> · <b>🌙 Dark mode</b> · <b>🌐 Hebrew and English</b> · <b>♿ Accessibility menu</b> · <b>📲 Installable app</b>
</p>

<a name="how-it-works"></a>
<p align="center"><a href="#tech-stack"><img src="docs/readme/how-en.svg" width="100%" alt="How it works"></a></p>

```mermaid
flowchart LR
  P([👩‍💻 Your profile]) --> W
  S([🔎 Search on 10 boards]) --> T[📋 Tracker<br/>localStorage]
  T --> W[✍️ Writing form]
  W -->|job + profile| A[api/draft.js<br/>Vercel Function]
  A -->|key stays on the server| G[Google Gemini]
  G --> O([💌 Your text])
  A -.->|AI unavailable| F([📝 Template draft])
  style P fill:#E8E4FF,stroke:#6F60F0,color:#2C2668
  style S fill:#E8E4FF,stroke:#6F60F0,color:#2C2668
  style T fill:#FFE6DE,stroke:#E36E57,color:#2C2668
  style W fill:#FFE6DE,stroke:#E36E57,color:#2C2668
  style A fill:#FFF1C9,stroke:#B98A1E,color:#5C4410
  style G fill:#DAD5FF,stroke:#5548C8,color:#2C2668
  style O fill:#D9F3E7,stroke:#1F7350,color:#1F4D38
  style F fill:#FBD5E0,stroke:#A03A5C,color:#5C1F33
```

<p align="center"><sub>The Gemini key lives only in a Vercel environment variable. The prompt tells the model to use only facts from your profile, and the answer is cleaned before it reaches you.</sub></p>

<a name="tech-stack"></a>
<p align="center"><a href="#run-and-deploy"><img src="docs/readme/stack-en.svg" width="100%" alt="Tech stack"></a></p>

<p align="center"><b>Front end</b><br>
<a href="https://developer.mozilla.org/docs/Web/JavaScript"><img src="https://img.shields.io/badge/JavaScript-DAD5FF?style=for-the-badge&logo=javascript&logoColor=5548C8" alt="JavaScript"></a>
<a href="https://developer.mozilla.org/docs/Web/HTML"><img src="https://img.shields.io/badge/HTML5-DAD5FF?style=for-the-badge&logo=html5&logoColor=5548C8" alt="HTML5"></a>
<a href="https://developer.mozilla.org/docs/Web/CSS"><img src="https://img.shields.io/badge/CSS_animations-DAD5FF?style=for-the-badge&logo=css&logoColor=5548C8" alt="CSS animations"></a>
<a href="https://developer.mozilla.org/docs/Web/Progressive_web_apps"><img src="https://img.shields.io/badge/PWA-DAD5FF?style=for-the-badge&logo=pwa&logoColor=5548C8" alt="PWA"></a>
</p>

<p align="center"><b>AI and server</b><br>
<a href="https://ai.google.dev/gemini-api"><img src="https://img.shields.io/badge/Google_Gemini-FBD5E0?style=for-the-badge&logo=googlegemini&logoColor=A03A5C" alt="Google Gemini"></a>
<a href="https://vercel.com/docs/functions"><img src="https://img.shields.io/badge/Vercel_Functions-FBD5E0?style=for-the-badge&logo=vercel&logoColor=A03A5C" alt="Vercel Functions"></a>
<a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node.js-FBD5E0?style=for-the-badge&logo=nodedotjs&logoColor=A03A5C" alt="Node.js"></a>
</p>

<p align="center"><b>Quality</b><br>
<a href="https://nodejs.org/api/test.html"><img src="https://img.shields.io/badge/node:test-D9F3E7?style=for-the-badge&logo=nodedotjs&logoColor=1F7350" alt="node:test"></a>
<a href="https://github.com/NoyaAdivi/jobly/actions"><img src="https://img.shields.io/badge/GitHub_Actions-D9F3E7?style=for-the-badge&logo=githubactions&logoColor=1F7350" alt="GitHub Actions"></a>
<a href="https://www.w3.org/WAI/standards-guidelines/wcag/"><img src="https://img.shields.io/badge/WCAG_2.1_AA-D9F3E7?style=for-the-badge&logo=accessibleicon&logoColor=1F7350" alt="WCAG 2.1 AA"></a>
</p>

<a name="run-and-deploy"></a>
<p align="center"><a href="#contact"><img src="docs/readme/run-en.svg" width="100%" alt="Run and deploy"></a></p>

1. Fork this repo and import it in [Vercel](https://vercel.com/new).
2. Get a free API key at [Google AI Studio](https://aistudio.google.com/apikey).
3. In Vercel, add the environment variable `GEMINI_API_KEY` and deploy.

> [!TIP]
> Want a different model? Set `GEMINI_MODEL` (default: `gemini-flash-latest`). See [`api/draft.js`](api/draft.js).

> [!NOTE]
> Opening `index.html` straight from your computer works too: search, tracker and profile run fully, and writing falls back to templates.

<details>
<summary><b>🧪 Tests</b></summary>

```bash
npm test
```
Uses the built-in Node test runner, no packages to install. The tests check that every button and link leads somewhere, that the AI endpoint handles errors, and that Gemini is mocked so nothing is sent.
</details>

<details>
<summary><b>📂 Project structure</b></summary>

```
├── index.html            Single page: views, dialogs, accessibility menu
├── assets/
│   ├── app.js            Routing, search links, tracker board, writing, profile
│   ├── i18n.js           Hebrew and English switch
│   ├── a11y.js           Draggable accessibility menu and dark mode
│   ├── motion.js         Ripples, tilt, confetti, nav pill, dark mode reveal
│   ├── style.css         Pastel design system, light and dark
│   └── icons/            App icons and favicon
├── api/draft.js          Vercel Function that talks to Gemini
├── sw.js                 Service worker, works offline
├── manifest.webmanifest  Installable app settings
├── vercel.json           Security headers
├── tests/                node:test tests (run in CI)
└── docs/                 README images
```
</details>

<a name="privacy"></a>
<details>
<summary><b>🔒 Privacy</b></summary>
<br>
Jobs and profile are saved only in your browser (localStorage). When you ask for AI writing, only the job details and the profile you filled in are sent to the server and on to Google Gemini, and nothing is stored. No accounts, no tracking cookies.
</details>

<details>
<summary><b>♿ Accessibility</b></summary>
<br>
A draggable accessibility menu (bigger text, high contrast, stop animations, highlighted links, readable font), dark mode, full keyboard support, screen reader labels and an accessibility statement inside the site, following IS 5568 and WCAG 2.1 AA.
</details>

<a name="contact"></a>
<p align="center"><a href="https://www.linkedin.com/in/noya-adivi/"><img src="docs/readme/footer-en.svg" width="100%" alt="Made by Noya Adivi"></a></p>

<p align="center">
  <a href="https://github.com/NoyaAdivi/jobly"><img src="https://img.shields.io/badge/Star_Jobly-FFD5C9?style=for-the-badge&logo=github&logoColor=A8483A" alt="Star Jobly"></a>
  <a href="https://www.linkedin.com/in/noya-adivi/"><img src="https://img.shields.io/badge/LinkedIn-DAD5FF?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iIzU1NDhDOCIgZD0iTTIwLjQ1IDIwLjQ1aC0zLjU2di01LjU3YzAtMS4zMy0uMDMtMy4wNC0xLjg1LTMuMDQtMS44NiAwLTIuMTQgMS40NS0yLjE0IDIuOTR2NS42N0g5LjM1VjloMy40MXYxLjU2aC4wNWMuNDgtLjkgMS42NC0xLjg1IDMuMzctMS44NSAzLjYgMCA0LjI3IDIuMzcgNC4yNyA1LjQ2djYuMjh6TTUuMzQgNy40M2EyLjA2IDIuMDYgMCAxIDEgMC00LjEzIDIuMDYgMi4wNiAwIDAgMSAwIDQuMTN6TTcuMTIgMjAuNDVIMy41NlY5aDMuNTZ2MTEuNDV6TTIyLjIyIDBIMS43N0MuNzkgMCAwIC43NyAwIDEuNzN2MjAuNTRDMCAyMy4yMy43OSAyNCAxLjc3IDI0aDIwLjQ1Yy45OCAwIDEuNzgtLjc3IDEuNzgtMS43M1YxLjczQzI0IC43NyAyMy4yIDAgMjIuMjIgMHoiLz48L3N2Zz4=" alt="LinkedIn"></a>
  <a href="https://noyaadivi.github.io/noya-website"><img src="https://img.shields.io/badge/Portfolio-D9F3E7?style=for-the-badge&logo=githubpages&logoColor=1F7350" alt="Portfolio"></a>
  <a href="https://github.com/NoyaAdivi"><img src="https://img.shields.io/badge/More_projects-FBD5E0?style=for-the-badge&logo=github&logoColor=A03A5C" alt="More projects"></a>
</p>
