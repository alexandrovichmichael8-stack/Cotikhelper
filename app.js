const $ = (s) => document.querySelector(s);
const log = $('#log');
const form = $('#form');
const input = $('#input');
const cat = $('#cat');

// ---------- Память о пользователе (хранится только в браузере) ----------
const KEY = 'cat-memory-v1';
const empty = () => ({ name: '', likes: [], facts: [] });
let mem = empty();
try { mem = { ...empty(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const nya = () => pick(['Ня!', 'Ня~', 'Мур-ня!', 'Ня-ня!']);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const JOKES = [
  'Кот прошёлся по клавиатуре и написал «ывапролд». Это был мой лучший код. Ня!',
  'Сколько котов нужно, чтобы поменять лампочку? Ни одного: они просто столкнут её со стола. Ня!',
  'Что сказал кот, когда его погладили? Мур-рекрасно! Ня!',
];

// ---------- Поиск в русской Википедии ----------
async function wiki(q) {
  const url = 'https://ru.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=1' +
    '&prop=extracts&exintro=1&explaintext=1&exsentences=3&format=json&origin=*&gsrsearch=' + encodeURIComponent(q);
  const data = await (await fetch(url)).json();
  const page = data.query && Object.values(data.query.pages)[0];
  return page ? { title: page.title, text: page.extract } : null;
}

async function search(q) {
  const web = { href: 'https://duckduckgo.com/?q=' + encodeURIComponent(q), label: 'Искать дальше в интернете' };
  try {
    const hit = await wiki(q);
    if (!hit) return { text: `Ня… в Википедии про «${q}» ничего не нашёл.`, link: web };
    return {
      text: `${hit.title}\n${hit.text}`,
      link: { href: 'https://ru.wikipedia.org/wiki/' + encodeURIComponent(hit.title.replace(/ /g, '_')), label: 'Читать в Википедии' },
    };
  } catch {
    return { text: 'Ой, не получилось достучаться до интернета. Проверь соединение и попробуй ещё раз. Ня…', link: web };
  }
}

// ---------- Ответы ----------
async function answer(text) {
  const low = text.toLowerCase().replace(/ё/g, 'е').trim();
  let m;

  if (/забудь (все|меня)/.test(low)) {
    mem = empty(); save();
    return { text: 'Всё забыл. Ня… Давай знакомиться заново! Как тебя зовут?' };
  }
  if ((m = text.match(/меня зовут\s+([\p{L}-]+)/iu))) {
    mem.name = cap(m[1]); save();
    return { text: `Приятно познакомиться, ${mem.name}! ${nya()} Я запомнил.` };
  }
  if ((m = low.match(/(?:я люблю|мне нравится|мне нравятся)\s+(.+)/))) {
    const like = m[1].replace(/[.!]+$/, '');
    if (!mem.likes.includes(like)) mem.likes.push(like);
    save();
    return { text: `Запомнил: тебе нравится «${like}». ${nya()}` };
  }
  if ((m = low.match(/^запомни,?\s*(?:что\s+)?(.+)/))) {
    mem.facts.push(m[1]); save();
    return { text: `Записал в свою кошачью память: «${m[1]}». ${nya()}` };
  }
  if (/что (ты )?(знаешь|помнишь) (обо мне|про меня)|что ты обо мне/.test(low)) {
    const parts = [];
    if (mem.name) parts.push(`Тебя зовут ${mem.name}.`);
    if (mem.likes.length) parts.push(`Тебе нравится: ${mem.likes.join(', ')}.`);
    if (mem.facts.length) parts.push(`Ты просил запомнить: ${mem.facts.join('; ')}.`);
    return { text: parts.length ? parts.join('\n') + ' Ня!' : 'Пока я ничего о тебе не знаю. Скажи «меня зовут …» или «я люблю …». Ня!' };
  }
  if (/как меня зовут/.test(low)) {
    return { text: mem.name ? `Тебя зовут ${mem.name}! ${nya()}` : 'Пока не знаю. Скажи: «меня зовут …». Ня?' };
  }
  if ((m = text.match(/^(?:найди|поищи|погугли|загугли|что такое|кто такой|кто такая|расскажи (?:про|о|об))\s+(.+)/iu))) {
    return search(m[1].replace(/[?!.]+$/, ''));
  }
  if (/который час|сколько времени/.test(low)) {
    return { text: `Сейчас ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}. ${nya()}` };
  }
  if (/какое сегодня число|какой сегодня день|какая сегодня дата/.test(low)) {
    return { text: `Сегодня ${new Date().toLocaleDateString('ru-RU', { dateStyle: 'full' })}. ${nya()}` };
  }
  if (/^(привет|здравствуй|хай|добрый)/.test(low)) {
    return { text: mem.name ? `Привет, ${mem.name}! ${nya()}` : `Привет! ${nya()} Как тебя зовут?` };
  }
  if (/как дела|как поживаешь/.test(low)) return { text: `Отлично, я сыт и пушист! А у тебя как? ${nya()}` };
  if (/кто ты|как тебя зовут/.test(low)) return { text: `Я котик-помощник. Болтаю, запоминаю тебя и ищу информацию. ${nya()}` };
  if (/что ты умеешь|помощь|помоги|команды/.test(low)) {
    return { text: 'Ня! Я умею:\n• искать: «найди …», «что такое …» или любой вопрос со знаком «?»\n• запоминать: «меня зовут …», «я люблю …», «запомни, что …»\n• отвечать: «что ты обо мне знаешь?», «забудь всё»\n• шутить, говорить время и дату' };
  }
  if (/шутк|анекдот|рассмеши/.test(low)) return { text: pick(JOKES) };
  if (/спасибо|благодар/.test(low)) return { text: `Мур, обращайся! ${nya()}` };
  if (/^(пока|до свидания|споки|спокойной ночи)/.test(low)) return { text: `Пока${mem.name ? ', ' + mem.name : ''}! Возвращайся скорее. ${nya()}` };
  if (text.trim().endsWith('?')) return search(text.trim().slice(0, -1));

  return { text: `Ня? Я не совсем понял. Попробуй: «найди …», «расскажи шутку» или «что ты умеешь?».` };
}

// ---------- Интерфейс ----------
function add(text, who, link) {
  const el = document.createElement('div');
  el.className = 'msg ' + who;
  el.textContent = text;
  if (link) {
    const a = document.createElement('a');
    Object.assign(a, { href: link.href, textContent: link.label, target: '_blank', rel: 'noopener' });
    el.append(document.createElement('br'), a);
  }
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

async function send(text) {
  text = text.trim();
  if (!text) return;
  add(text, 'me');
  const wait = add('Ня… думаю', 'cat');
  const r = await answer(text);
  wait.remove();
  add(r.text, 'cat', r.link);
  cat.classList.remove('talk');
  void cat.offsetWidth;
  cat.classList.add('talk');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const t = input.value;
  input.value = '';
  send(t);
});
document.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => send(b.dataset.q)));

add(mem.name ? `С возвращением, ${mem.name}! ${nya()} Чем помочь?` : 'Привет! Я котик-помощник. Ня! Как тебя зовут?', 'cat');

// ---------- Режим окна на рабочем столе (Windows) ----------
if (location.search.includes('desktop')) document.body.classList.add('desktop');
$('#close').addEventListener('click', () => window.close());
