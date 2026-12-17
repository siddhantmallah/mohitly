// Builds docs/privacy.html from src/data/privacy.ts, so the web policy and the one in the app match.
// Run after changing the policy: node scripts/privacy-page.mjs
import { writeFileSync } from 'node:fs';
import { MEDICAL_NOTE, PRIVACY, PRIVACY_SUMMARY, PRIVACY_UPDATED } from '../src/data/privacy.ts';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const link = (s) => esc(s).replace(/https:\/\/[^\s]+?(?=\.?(\s|$))/g, (u) => `<a href="${u}">${u}</a>`);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mohitly privacy policy</title>
<style>
  :root { color-scheme: light dark; --bg: #f2f3f5; --card: #fff; --ink: #0f1012; --muted: #5b616a; --link: #4c5f00; }
  @media (prefers-color-scheme: dark) { :root { --bg: #08090a; --card: #1a1c21; --ink: #f4f5f6; --muted: #a9aeb6; --link: #d6f35b; } }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { max-width: 680px; margin: 0 auto; padding: 32px 18px 48px; }
  h1 { font-size: 30px; line-height: 1.2; margin: 0 0 4px; } h2 { font-size: 18px; margin: 28px 0 6px; }
  p { margin: 0 0 10px; } .muted { color: var(--muted); } .lead { font-weight: 600; background: var(--card); border-radius: 20px; padding: 18px; margin: 20px 0; }
  a { color: var(--link); overflow-wrap: anywhere; }
</style>
</head>
<body>
<main>
<h1>Mohitly privacy policy</h1>
<p class="muted">For the Mohitly app (com.mohitly.app). Last updated ${PRIVACY_UPDATED}.</p>
<p class="lead">${esc(PRIVACY_SUMMARY)}</p>
${PRIVACY.map((s) => `<h2>${esc(s.title)}</h2>\n${s.body.map((b) => `<p>${link(b)}</p>`).join('\n')}`).join('\n')}
<h2>Not medical advice</h2>
<p>${esc(MEDICAL_NOTE)}</p>
</main>
</body>
</html>
`;
writeFileSync(new URL('../../docs/privacy.html', import.meta.url), html);
console.log('docs/privacy.html written');
