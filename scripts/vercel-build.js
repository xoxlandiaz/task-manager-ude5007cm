/*
 * Vercel build step (vercel.json "buildCommand"). The site on Vercel is the
 * static public/ folder; the API stays on Render. This writes the Render URL
 * from the CREWDO_API_URL environment variable (set in the Vercel project)
 * into public/js/config.js, which api.js reads.
 */
const fs = require('fs');
const path = require('path');

const url = (process.env.CREWDO_API_URL || '').trim().replace(/\/+$/, '');
if (!/^https:\/\/[a-z0-9.-]+\.onrender\.com$/i.test(url)) {
  // The CSP in vercel.json only allows https://*.onrender.com for API calls
  console.error('Set CREWDO_API_URL to the Render service URL, e.g. https://crewdo.onrender.com');
  process.exit(1);
}

const file = path.join(__dirname, '..', 'public', 'js', 'config.js');
fs.writeFileSync(file, `// Written by scripts/vercel-build.js\nwindow.CREWDO_API_URL = ${JSON.stringify(url)};\n`);
console.log(`API URL for this build: ${url}`);
