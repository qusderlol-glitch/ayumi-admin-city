// The files to download come from the newest releases on GitHub. Without them a button says "Скоро".
const API = 'https://api.github.com/repos/', LAUNCHER = 'qusderlol-glitch/split-apart-v';
const ask = {}; const release = r => ask[r] ??= fetch(API + r + '/releases/latest').then(x => x.ok ? x.json() : Promise.reject(x.status));
const file = (rel, end) => (rel.assets || []).find(a => a.name.endsWith(end));
const size = b => b >= 2 ** 30 ? (b / 2 ** 30).toFixed(1).replace('.', ',') + ' ГБ' : Math.round(b / 2 ** 20) + ' МБ';

// "Тебе есть 18?" before a game for adults; the answer is kept until the tab is closed
function adult(name) {
  if (sessionStorage.getItem('adult')) return Promise.resolve(true);
  const d = document.createElement('dialog'); d.innerHTML = '<h2>Тебе есть 18?</h2><p></p><form method="dialog" class="btns"><button class="btn" value="yes">Да, есть</button><button class="btn quiet" value="no">Нет</button></form>';
  d.querySelector('p').textContent = name + ': в игре много крови и насилия. Она только для взрослых.'; document.body.append(d); d.showModal();
  return new Promise(ok => d.addEventListener('close', () => { const y = d.returnValue === 'yes'; if (y) sessionStorage.setItem('adult', 1); d.remove(); ok(y); }));
}

document.querySelectorAll('[data-launcher]').forEach(a => release(LAUNCHER).then(r => { const f = file(r, '.exe'); if (f) a.href = f.browser_download_url; }).catch(() => {}));
document.querySelectorAll('[data-zip]').forEach(a => release(a.dataset.zip).then(r => { const f = file(r, '.zip'); if (!f) throw 0; a.href = f.browser_download_url; a.textContent = 'Скачать архив, ' + size(f.size); }).catch(st => { if (st === 404) { a.removeAttribute('href'); a.classList.add('off'); a.textContent = 'Скоро'; } }));
document.querySelectorAll('[data-adult]').forEach(a => a.addEventListener('click', async e => { if (!a.href || sessionStorage.getItem('adult')) return; e.preventDefault(); if (await adult(a.dataset.adult)) location.href = a.href; }));

const shots = document.querySelectorAll('.shots button');
if (shots.length) { const z = document.createElement('dialog'); z.id = 'zoom'; z.innerHTML = '<img alt="">'; document.body.append(z); z.onclick = () => z.close(); shots.forEach(b => b.onclick = () => { const i = b.querySelector('img'), o = z.querySelector('img'); o.src = i.src; o.alt = i.alt; z.showModal(); }); }
