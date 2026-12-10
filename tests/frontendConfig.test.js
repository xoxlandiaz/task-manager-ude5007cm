// public/js/config.js is overwritten only by the Vercel build. The committed
// copy must keep the API on the same site, or the pages served by Render,
// docker compose and `npm start` would call some other server.
const fs = require('fs');
const path = require('path');

it('the committed public/js/config.js points the API at the same site', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'config.js'), 'utf8');
  expect(source).toMatch(/window\.CREWDO_API_URL = '';/);
  expect(source).not.toMatch(/onrender\.com"/);
});
