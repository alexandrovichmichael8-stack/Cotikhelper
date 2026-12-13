const $ = (s, root = document) => root.querySelector(s);
const log = $('#log');
const form = $('#form');
const input = $('#input');
const cat = $('#cat');
const soundBtn = $('#sound');
const clearBtn = $('#clear');
const closeBtn = $('#close');
const net = $('#net');

const KEY = 'cotik-memory-v2';
const SOUND_KEY = 'cotik-sound-v1';
const emptyMemory = () => ({ name: '', likes: [], facts: [] });
let memory = emptyMemory();
try { memory = { ...emptyMemory(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const saveMemory = () => { try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch {} };

let soundOn = localStorage.getItem(SOUND_KEY) === '1';
const pick = (items) => items[Math.floor(Math.random() * items.length)];
const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const nya = () => pick(['Ня!', 'Ня~', 'Мур-ня!', 'Ня-ня!', 'Мррр-ня!']);

const JOKES = [
  'Кот прошёлся по клавиатуре и написал «ывапролд». Это был мой лучший код. Ня!',
  'Сколько котов нужно, чтобы поменять лампочку? Ни одного: они просто столкнут её со стола. Ня!',
  'Что сказал кот, когда его погладили? Мур-рекрасно! Ня!',
  'Я не ленивый, я в энергосберегающем режиме. Ня!',
  'У программиста есть кот. Кот есть. Программа не работает. Совпадение? Ня!',
];

function updateSoundButton() {
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-label', soundOn ? 'Выключить озвучивание' : 'Включить озвучивание');
  soundBtn.title = soundOn ? 'Выключить озвучивание' : 'Включить озвучивание';
}

function speak(text) {
  if (!soundOn || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[•⚡]/g, '').slice(0, 240));
    u.lang = 'ru-RU';
    u.rate = 1.03;
    u.pitch = 1.25;
    speechSynthesis.speak(u);
  } catch {}
}

async function wiki(query) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  const url = 'https://ru.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=1' +
    '&prop=extracts&exintro=1&explaintext=1&exsentences=3&format=json&origin=*&gsrsearch=' +
    encodeURIComponent(query);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('network');
    const data = await response.json();
    const pages = data.query && data.query.pages;
    const page = pages ? Object.values(pages)[0] : null;
    return page ? { title: page.title, text: page.extract || '' } : null;
  } finally {
    clearTimeout(timer);
  }
}

async function search(query) {
  const web = { href: 'https://duckduckgo.com/?q=' + encodeURIComponent(query), label: 'Искать дальше в интернете' };
  try {
    const hit = await wiki(query);
    if (!hit || !hit.text) {
      return { text: `Ня… в Википедии про «${query}» ничего не нашлось.`, link: web };
    }
    return {
      text: `${hit.title}\n${hit.text}`,
      link: { href: 'https://ru.wikipedia.org/wiki/' + encodeURIComponent(hit.title.replace(/ /g, '_')), label: 'Читать в Википедии' },
    };
  } catch {
    return { text: 'Ой, не получилось достучаться до интернета. Проверь соединение и попробуй ещё раз. Ня…', link: web };
  }
}

async function answer(text) {
  const low = text.toLowerCase().replace(/ё/g, 'е').trim();
  let m;

  if (/^(забудь все|забудь меня|очисти память)/.test(low)) {
    memory = emptyMemory();
    saveMemory();
    return { text: 'Всё забыл. Ня… Давай знакомиться заново! Как тебя зовут?' };
  }
  if ((m = text.match(/меня зовут\s+([\p{L}-]+)/iu))) {
    memory.name = cap(m[1]);
    saveMemory();
    return { text: `Приятно познакомиться, ${memory.name}! ${nya()} Я запомнил.` };
  }
  if ((m = low.match(/(?:я люблю|мне нравится|мне нравятся)\s+(.+)/))) {
    const like = m[1].replace(/[.!]+$/, '').trim();
    if (like && !memory.likes.includes(like)) memory.likes.push(like);
    saveMemory();
    return { text: `Запомнил: тебе нравится «${like}». ${nya()}` };
  }
  if ((m = low.match(/^запомни,?\s*(?:что\s+)?(.+)/))) {
    memory.facts.push(m[1].trim());
    saveMemory();
    return { text: `Записал в свою кошачью память: «${m[1].trim()}». ${nya()}` };
  }
  if (/что (ты )?(знаешь|помнишь) (обо мне|про меня)|что ты обо мне/.test(low)) {
    const parts = [];
    if (memory.name) parts.push(`Тебя зовут ${memory.name}.`);
    if (memory.likes.length) parts.push(`Тебе нравится: ${memory.likes.join(', ')}.`);
    if (memory.facts.length) parts.push(`Ты просил запомнить: ${memory.facts.join('; ')}.`);
    return { text: parts.length ? parts.join('\n') + ' Ня!' : 'Пока я ничего о тебе не знаю. Скажи «меня зовут …» или «я люблю …». Ня!' };
  }
  if (/как меня зовут/.test(low)) {
    return { text: memory.name ? `Тебя зовут ${memory.name}! ${nya()}` : 'Пока не знаю. Скажи: «меня зовут …». Ня?' };
  }
  if ((m = text.match(/^(?:найди|поищи|погугли|загугли|что такое|кто такой|кто такая|расскажи (?:про|о|об))\s+(.+)/iu))) {
    return search(m[1].replace(/[?!.]+$/, '').trim());
  }
  if (/который час|сколько времени/.test(low)) {
    return { text: `Сейчас ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}. ${nya()}` };
  }
  if (/какое сегодня число|какой сегодня день|какая сегодня дата/.test(low)) {
    return { text: `Сегодня ${new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}. ${nya()}` };
  }
  if (/^(привет|здравствуй|хай|добрый|ку)\b/.test(low)) {
    return { text: memory.name ? `Привет, ${memory.name}! ${nya()}` : `Привет! ${nya()} Как тебя зовут?` };
  }
  if (/как дела|как поживаешь|как ты/.test(low)) return { text: `Отлично, я сыт и пушист! А у тебя как? ${nya()}` };
  if (/кто ты|как тебя зовут/.test(low)) return { text: `Я Котик-помощник. Болтаю, запоминаю тебя и ищу информацию. ${nya()}` };
  if (/энергетик|энергия|монстр|флеш|flash|monster/.test(low)) {
    return { text: `Я проснулся от энергетика и теперь заряжен на 100%! ⚡ ${nya()} Только не пей слишком много: лучше попроси у меня поддержку.` };
  }
  if (/что ты умеешь|помощь|помоги|команды/.test(low)) {
    return { text: 'Ня! Я умею:\n• искать: «найди …», «что такое …» или любой вопрос со знаком «?»\n• запоминать: «меня зовут …», «я люблю …», «запомни, что …»\n• вспоминать: «что ты обо мне знаешь?»\n• очищать память: «забудь всё»\n• шутить, говорить время и дату' };
  }
  if (/шутк|анекдот|рассмеши/.test(low)) return { text: pick(JOKES) };
  if (/спасибо|благодар/.test(low)) return { text: `Мур, обращайся! ${nya()}` };
  if (/^(пока|до свидания|споки|спокойной ночи)/.test(low)) {
    return { text: `Пока${memory.name ? ', ' + memory.name : ''}! Возвращайся скорее. ${nya()}` };
  }
  if (/скучно|грустно|плохо|устал/.test(low)) {
    return { text: `Иди сюда, я побуду рядом. Ты уже молодец, что дошёл до этого момента. ${nya()} Может, попьёшь воды и немного отдохнёшь?` };
  }
  if (text.trim().endsWith('?')) return search(text.trim().slice(0, -1));

  return { text: 'Ня? Я не совсем понял. Попробуй: «найди …», «расскажи шутку» или «что ты умеешь?».' };
}

function addMessage(text, who, link) {
  const el = document.createElement('div');
  el.className = 'msg ' + who;
  el.textContent = text;
  if (link) {
    const a = document.createElement('a');
    a.href = link.href;
    a.textContent = link.label;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    el.append(document.createElement('br'), a);
  }
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

function animateCat() {
  cat.classList.remove('talk');
  void cat.offsetWidth;
  cat.classList.add('talk');
}

async function send(raw) {
  const text = raw.trim();
  if (!text) return;
  addMessage(text, 'me');
  input.value = '';
  input.focus();
  const wait = addMessage('Ня… думаю', 'cat');
  try {
    const result = await answer(text);
    wait.remove();
    addMessage(result.text, 'cat', result.link);
    speak(result.text);
    animateCat();
  } catch {
    wait.remove();
    addMessage('Ой, у меня что-то заклинило. Попробуй ещё раз. Ня…', 'cat');
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  send(input.value);
});
document.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => send(b.dataset.q)));

soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0');
  updateSoundButton();
  if (soundOn) speak(`Озвучивание включено. ${nya()}`);
  else if ('speechSynthesis' in window) speechSynthesis.cancel();
});

clearBtn.addEventListener('click', () => {
  log.textContent = '';
  addMessage(memory.name ? `Чат очищен. С возвращением, ${memory.name}! ${nya()}` : 'Чат очищен. Я здесь! Ня!', 'cat');
});

closeBtn.addEventListener('click', () => window.close());

function updateNet() { net.textContent = navigator.onLine ? 'онлайн' : 'офлайн'; }
window.addEventListener('online', updateNet);
window.addEventListener('offline', updateNet);

if (location.search.includes('desktop')) document.body.classList.add('desktop');
updateSoundButton();
updateNet();
addMessage(memory.name ? `С возвращением, ${memory.name}! ${nya()} Чем помочь?` : 'Привет! Я Котик-помощник. Ня! Как тебя зовут?', 'cat');

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
