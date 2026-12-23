// Which quality of Split Apart V suits this PC. Everything is worked out in the browser, nothing is sent anywhere.
// Points: a laptop RTX 4070, on which the game is made, is 100.
const CARDS = { nvidia: { 5090: 300, 5080: 230, 5070: 160, 5060: 115, 5050: 75, 4090: 270, 4080: 210, 4070: 130, 4060: 92, 4050: 68, 3090: 180, 3080: 160, 3070: 120, 3060: 80, 3050: 50, 2080: 100, 2070: 80, 2060: 65, 1660: 50, 1650: 33, 1630: 20, 1080: 75, 1070: 58, 1060: 40, 1050: 20, 1030: 8 },
  amd: { 9070: 180, 9060: 115, 7900: 230, 7800: 155, 7700: 130, 7600: 92, 6950: 200, 6900: 185, 6800: 155, 6750: 115, 6700: 105, 6650: 85, 6600: 72, 6500: 33, 6400: 24, 5700: 75, 5600: 62, 5500: 40, 590: 40, 580: 36, 570: 31, 480: 34, 470: 29 }, intel: { B580: 105, B570: 88, A770: 85, A750: 78, A580: 70, A380: 28 } };
const LEVELS = [[80, 'Ультра', 'Всё на максимуме, сглаживание TSR.'], [50, 'Высоко', 'Почти та же картинка, но легче для видеокарты.'], [25, 'Средне', 'Проще свет и тени. Сглаживание поставь TAA.'], [12, 'Низко', 'Поставь масштаб разрешения 70–80% и сглаживание FXAA.']];

// The points of a card by its name, or 0 if it is not known. Firefox says "or similar" instead of the true name.
function byName(name) {
  if (!name || /similar/i.test(name)) return 0;
  const maker = /nvidia|geforce/i.test(name) ? 'nvidia' : /intel|arc/i.test(name) ? 'intel' : /amd|radeon/i.test(name) ? 'amd' : ''; if (!maker) return 0;
  const m = maker === 'intel' ? name.match(/\b([AB]\d{3})M?\b/i) : maker === 'nvidia' ? name.match(/(?:RTX|GTX|GT)\s*(\d{4})/i) : name.match(/RX\s*(\d{4}|\d{3})(?!\d)/i);
  const p = m && CARDS[maker][m[1].toUpperCase()]; return p ? Math.round(p * (/laptop|mobile|\d{3}M\b|\d{4}M\b|max-q/i.test(name) ? .77 : 1)) : 0;
}
const level = p => LEVELS.find(l => p >= l[0]) || null;

// Draws a heavy picture again and again for about a second and counts how much of it is done in a millisecond
async function draw(onStep) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false }); if (!g) return null;
  const info = g.getExtension('WEBGL_debug_renderer_info'), raw = g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER) || '', name = (raw.match(/ANGLE \([^,]*, (.+?)(?: \(0x| Direct3D| OpenGL|,)/) || [, raw])[1].trim();
  const mk = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }, p = g.createProgram();
  g.attachShader(p, mk(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}'));
  g.attachShader(p, mk(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform float t;out vec4 o;void main(){vec3 a=vec3(gl_FragCoord.xy/1024.,t);for(int i=0;i<256;i++){a=a*mat3(.8,.6,0,-.6,.8,0,0,0,1)+.31*sin(a.yzx*3.1+t);a=abs(a)-.4*inversesqrt(1.+dot(a,a));}o=vec4(a*.5+.5,1);}'));
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p); const t = g.getUniformLocation(p, 't'), px = new Uint8Array(4), runs = [];
  const go = n => { const s = performance.now(); for (let i = 0; i < n; i++) { g.uniform1f(t, i * .01); g.drawArrays(g.TRIANGLES, 0, 3); } g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - s; };
  go(1); let n = 1, ms = go(1); while (ms < 60 && n < 512) { n *= 2; ms = go(n); await new Promise(requestAnimationFrame); }
  for (let i = 0; i < 8; i++) { runs.push(n / go(n)); onStep((i + 1) / 8); await new Promise(requestAnimationFrame); }
  g.getExtension('WEBGL_lose_context')?.loseContext(); runs.sort((a, b) => a - b); return { name, raw: runs[5], points: Math.round(runs[5] * SCALE) };
}
const SCALE = 155;   // measured on that laptop RTX 4070: 0.645 pictures a millisecond

const box = document.getElementById('pctest');
if (box) {
  const out = box.querySelector('output'), bar = box.querySelector('progress'), btn = box.querySelector('button');
  btn.onclick = async () => {
    const d = document.createElement('dialog'); d.innerHTML = '<h2>Проверить компьютер?</h2><p>Страница пару секунд порисует на видеокарте и прочитает её название, число ядер и память. Всё считается у тебя в браузере и никуда не отправляется.</p><form method="dialog" class="btns"><button class="btn" value="yes">Проверить</button><button class="btn quiet" value="no">Не надо</button></form>'; document.body.append(d); d.showModal();
    const yes = await new Promise(ok => d.addEventListener('close', () => { ok(d.returnValue === 'yes'); d.remove(); })); if (!yes) return;
    btn.disabled = true; bar.hidden = false; bar.value = 0; out.textContent = ''; const r = await draw(v => bar.value = v).catch(() => null); btn.disabled = false; bar.hidden = true; btn.textContent = 'Проверить ещё раз';
    const say = (tag, text) => { const e = document.createElement(tag); e.textContent = text; out.append(e); }; if (!r) { say('h3', 'Не получилось'); say('p', 'Браузер не дал доступа к видеокарте. Включи в его настройках аппаратное ускорение или проверь прямо в игре: Настройки, «Проверить мой ПК».'); return; }
    // the name is surer than a short test in a browser; the test speaks when the name says nothing
    const known = byName(r.name), points = known || r.points, l = level(points); say('h3', l ? l[1] : 'Скорее всего, не потянет'); say('p', l ? l[2] : 'Видеокарта слабее, чем нужно игре. Попробовать можно на «Низко» с масштабом разрешения 50%.');
    say('p', 'Видеокарта: ' + (r.name || 'браузер не назвал') + (known ? '' : '. Её нет в списке, оценка только по тесту') + '.'); if (/intel(?!.*arc)|radeon\(tm\) graphics|radeon graphics|swiftshader|basic render/i.test(r.name)) say('p', 'Похоже, браузер работает на встроенной графике. Если в компьютере есть ещё одна видеокарта, игра возьмёт её, и результат будет лучше.');
    const cores = navigator.hardwareConcurrency || 0, mem = navigator.deviceMemory || 0; if (cores && cores < 8) say('p', 'Потоков процессора: ' + cores + '. Когда на полу много тел, возможны рывки.'); if (mem && mem < 8) say('p', 'Памяти меньше 8 ГБ. Игре этого мало.');
    say('p', 'Это оценка, а не обещание. Точнее проверит сама игра при первом запуске.');
  };
}
// python -m http.server, then ?selftest in the address: the names of cards and what is said about them
if (location.search === '?selftest') { const T = [['NVIDIA GeForce RTX 4070 Laptop GPU', 'Ультра'], ['NVIDIA GeForce RTX 3060', 'Ультра'], ['NVIDIA GeForce GTX 1060 6GB', 'Средне'], ['NVIDIA GeForce GTX 1050 Ti', 'Низко'], ['AMD Radeon RX 6600', 'Высоко'], ['AMD Radeon RX 580 Series', 'Средне'], ['Intel(R) Arc(TM) A750 Graphics', 'Высоко'], ['Intel(R) UHD Graphics 630', undefined], ['GeForce GTX 980, or similar', undefined], ['AMD Radeon(TM) Graphics', undefined]]; for (const [n, w] of T) { const p = byName(n), g = p ? level(p)[1] : undefined; console.assert(g === w, n, g, w); if (g !== w) console.error('selftest', n, g, w); } console.log('selftest done'); }
