import fs from 'fs';
const R = f => fs.readFileSync(f, 'utf8');
const html = R('site/qr.src.html').replace('/*__CORE__*/', () => R('src/core.js')).replace('/*__HELPERS__*/', () => R('src/keepsake.js') + '\n' + R('src/heirloom.js'));
fs.writeFileSync('site/qr.html', html); console.log('qr', (html.length / 1024).toFixed(0), 'KB');
