if (!window.$) window.$ = id => document.getElementById(id);
window.orderItems = window.orderItems || [];

function initPriceSelect() {
  const colInp = $('pCol');
  if (colInp && !$('pDisc')) {
    const grid = colInp.closest('.grid');
    if (grid) {
      grid.style.gridTemplateColumns = '1fr 1fr 1.6fr';
      const dField = document.createElement('div');
      dField.className = 'field';
      dField.innerHTML = '<label>Скидка, %</label><input type="number" id="pDisc" min="0" max="100" value="0" placeholder="0">';
      grid.insertBefore(dField, colInp.parentElement.nextSibling);
      $('pDisc').oninput = renderItems;
    }
  }

  const sel = $('priceSel');
  if (!sel || typeof PRICE === 'undefined') return;
  const wrap = sel.parentElement;
  wrap.style.display = 'block';
  wrap.innerHTML = '<select id="priceSel" hidden></select><button type="button" id="addItemBtn" hidden></button>';

  const groups = [
    ['1', '1. Несъёмные конструкции', 'Коронки, виниры, вкладки, промежутки...'],
    ['2', '2. Съёмные конструкции', 'Съёмные протезы, микропротезы, ложки, починки...'],
    ['3', '3. Бюгельные конструкции', 'Бюгель кламмерный, замковый SG-1.7; МК-1, телескопы...'],
    ['4', '4. Конструкции на имплантатах', 'Коронки на имплантатах, балки, трансфер-чеки, All-on-X, абатменты'],
    ['5', '5. Модели (гипсовые и 3D-печатные)', 'Гипсовые, печатные, разборные со штампиками, с аналогами...']
  ];

  groups.forEach(([prefix, title, hint]) => {
    const row = document.createElement('div');
    row.style.marginBottom = '8px';
    row.innerHTML = `<label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:3px">${title}</label>` +
      `<div style="display:flex;gap:6px"><select style="flex:1"><option value="">${hint}</option></select>` +
      `<button type="button" class="btn-dark" style="width:auto;padding:8px 14px">+</button></div>`;
    const s = row.querySelector('select');
    PRICE.filter(p => p[0].startsWith(prefix + '.')).forEach(([code, name, price]) => {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = `${code} — ${name} (${price} ₽)`;
      s.appendChild(opt);
    });
    row.querySelector('button').onclick = () => { if (s.value) addItemByCode(s.value, 1); };
    wrap.appendChild(row);
  });
}

function getOrderTotals() {
  let subTotal = 0;
  orderItems.forEach(it => { subTotal += (Number(it.qty) || 0) * (Number(it.price) || 0); });
  const discPct = Math.min(100, Math.max(0, Number($('pDisc')?.value) || 0));
  const discSum = Math.round(subTotal * discPct / 100);
  const total = Math.max(0, subTotal - discSum);
  return { subTotal, discPct, discSum, total };
}

function addItemByCode(code, qty = 1) {
  const found = PRICE.find(p => p[0] === code) || PRICE[0];
  orderItems.push({ code: found[0], name: found[1], qty: qty || 1, price: found[2] });
  renderItems();
}

function renderItems() {
  const tb = $('itemsBody');
  tb.innerHTML = '';
  orderItems.forEach((it, idx) => {
    const rowSum = (Number(it.qty) || 0) * (Number(it.price) || 0);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${it.code}</td><td>${it.name}</td>` +
      `<td><input type="number" min="1" value="${it.qty}" onchange="updItem(${idx},'qty',this.value)"></td>` +
      `<td><input type="number" min="0" step="100" value="${it.price}" onchange="updItem(${idx},'price',this.value)"></td>` +
      `<td><b>${rowSum.toLocaleString('ru-RU')}</b></td>` +
      `<td><button type="button" class="link-btn" onclick="delItem(${idx})">✕</button></td>`;
    tb.appendChild(tr);
  });
  const { subTotal, discPct, discSum, total } = getOrderTotals();
  $('totalSum').innerHTML = discPct > 0
    ? `${total.toLocaleString('ru-RU')} ₽ <span style="font-size:11px;font-weight:400">(прайс ${subTotal.toLocaleString('ru-RU')} ₽ − скидка ${discPct}%: ${discSum.toLocaleString('ru-RU')} ₽)</span>`
    : `${total.toLocaleString('ru-RU')} ₽`;
}
window.updItem = (i, k, v) => { orderItems[i][k] = Number(v) || 0; renderItems(); };
window.delItem = i => { orderItems.splice(i, 1); renderItems(); };
function parseVoiceText(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return;
  $('pDoc').value = ''; $('pId').value = '';
  if ($('pCol')) $('pCol').value = '';
  const low = txt.toLowerCase();
  const cap = s => String(s || '').trim().replace(/\s+/g, ' ').replace(/(^|\s)\S/g, l => l.toUpperCase());

  const numRx = '(\\d{1,2}|двадцать\\s+(?:одна|два|две|три|четыре|пять|шесть|семь|восемь)|одна|один|одну|две|два|три|четыре|тыри|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|тринадцать|четырнадцать|пятнадцать|шестнадцать|семнадцать|восемнадцать|девятнадцать|двадцать)';
  const workRx = '(?:корон|промежут|винир|вклад|культев|ш[\\s-]*к[\\s-]*к|абатмент|протез|анатом|циркон|диоксид|[ei][\\s.-]*max|емакс|имакс|и\\s+макс|аймакс|дисиликат|металлокерам|(?:^|[^а-яёa-z])(?:мк|mk|эмк[аи]?|мка|мкшк[аи])(?=$|[^а-яёa-z])|(?:^|[^а-яё])лит(?:ая|ые|ых|ым|ую|ой|ое|ух[аи]?)(?=$|[^а-яё])|бюгел|телескоп|кап|шаблон|ложк|модел|антагонист|штампик|разборн|штифтов|комбинирован|all[\\s-]*on|дуг[аи]|трансфер|transfer|чек|check|перебазиров|починк|иммедиат|бабочк|времянк)';
  const stopAll = '(?:за\\s+пациент|пациент|фамили|ид|id|номер|№|цвет|оттен|скидк|имплант|на\\s+имплант|верхн|нижн|' + numRx + '|' + workRx + ')';

  const docM = txt.match(new RegExp('(?:клиник[ауеи]?|врач[ауе]?|доктор[ауе]?)\\s+([а-яёa-z-]+(?:\\s+(?!' + stopAll + ')[а-яёa-z-]+)?)(?=\\s+' + stopAll + '|[,.;\\d]|$)', 'i'));
  if (docM && !/^(?:за|пациент)/i.test(docM[1])) { $('pDoc').value = cap(docM[1]); }

  const famM = txt.match(new RegExp('(?:пациент[а-я]*|фамили[яи])\\s+([а-яёa-z-]+(?:\\s+(?!' + stopAll + ')[а-яёa-z-]+){0,2})', 'i'));
  const idM = txt.match(/(?:пациент[а-я]*|ид|id|номер|№)\s*(\d{2,6})/i) || txt.match(/\b(\d{3,6})\b/);
  const pParts = [];
  if (famM) pParts.push(cap(famM[1]));
  if (idM) pParts.push(idM[1]);
  if (pParts.length) $('pId').value = pParts.join(' ');

  const numC = {'один':'1','два':'2','три':'3','четыре':'4'};
  const cM = txt.match(/(?:цвет[а-я]*|оттен[а-я]*)?\s*(?:^|[^а-яёa-z])([аaбbсcдd]\s*[1-4](?:[\.,]5)?|bl\s*[1-4]|ом\s*[1-3])(?=$|[^а-яёa-z0-9])/i);
  const caM = low.match(/(?:цвет[а-я]*|оттен[а-я]*)\s*([1-4]|один|два|три|четыре)(?:[\.,]5)?(?=$|[^а-яёa-z0-9])/i);
  if ($('pCol')) {
    if (cM) $('pCol').value = cM[1].toUpperCase().replace(/\s+/g, '').replace('А','A').replace('Б','B').replace('С','C').replace('Д','D');
    else if (caM) $('pCol').value = 'A' + (numC[caM[1].toLowerCase()] || caM[1]);
  }

  const dMap = {'пять':5,'десять':10,'пятнадцать':15,'двадцать':20,'двадцать пять':25,'тридцать':30,'сорок':40,'пятьдесят':50};
  const dM = low.match(/(?:скидк[а-я]*|со\s+скидк[а-я]*)\s*(\d{1,2}|пять|десять|пятнадцать|двадцать\s+пять|двадцать|тридцать|сорок|пятьдесят)\s*(?:%|процент[а-я]*)?/i);
  if ($('pDisc')) $('pDisc').value = dM ? (dMap[dM[1].toLowerCase()] || parseInt(dM[1], 10) || 0) : 0;

  let sysImp = /мультиюнит|мульти[\s-]*юнит|\bмю\b|\bмуа\b/i.test(low);
  for (const [pat] of IMP_SYS) { if (new RegExp(pat, 'i').test(low)) { sysImp = true; break; } }

  orderItems = [];
  let clean = low
    .replace(/transfer[\s-]*check/gi, 'трансфер-чек')
    .replace(/(?:со\s+)?скидк[а-я]*\s*(?:\d{1,2}|пять|десять|пятнадцать|двадцать\s+пять|двадцать|тридцать|сорок|пятьдесят)\s*(?:%|процент[а-я]*)?/gi, ' ')
    .replace(/(?:цвет[а-я]*|оттен[а-я]*)\s*(?:[аaбbсcдd]\s*)?(?:[1-4]|один|два|три|четыре)(?:[\.,]5)?/gi, ' ')
    .replace(/(?:на\s+)?(?:верхн[а-я]*|нижн[а-я]*)\s+челюст[ьи]/g, ' | ')
    .replace(new RegExp('(?:^|\\s)(' + numRx + '\\s+промежут[а-я]*|промежут[а-я]*|модел[а-я]*|трансфер[\\s-]*чек|индивидуальн[а-я]*\\s+ложк[а-я]*)', 'gi'), ' | $1');

  const workStarted = new RegExp(workRx, 'i');
  const numTok = new RegExp('^' + numRx + '$', 'i');
  const tokens = clean.split(/[\s,]+/);
  let segs = [], cur = [];

  tokens.forEach(tok => {
    if (!tok) return;
    if (tok === '|' || tok === 'и' || tok === 'плюс') {
      if (cur.length) { segs.push(cur.join(' ')); cur = []; }
    } else if (numTok.test(tok) && cur.length && workStarted.test(cur.join(' '))) {
      segs.push(cur.join(' '));
      cur = [tok];
    } else {
      cur.push(tok);
    }
  });
  if (cur.length) segs.push(cur.join(' '));

  segs.forEach(part => {
    if (workStarted.test(part)) {
      const qM = part.match(new RegExp('(?:^|\\s)' + numRx + '(?=\\s|$)', 'i'));
      const qty = qM ? toNum(qM[1]) : 1;
      addItemByCode(matchPriceCode(part, sysImp), qty);
    }
  });
  if (!orderItems.length) addItemByCode(matchPriceCode(low, sysImp), 1);
  renderItems();
}
function initSpeech() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { if ($('micStatus')) $('micStatus').textContent = 'Используйте Chrome или Яндекс Браузер'; return; }
  const rec = new SR();
  rec.lang = 'ru-RU'; rec.continuous = true; rec.interimResults = true;
  let active = false, baseTxt = '', autoSending = false;
  const stopCmdRx = /(?:готов[оаы]?|гатов[оа]?)\s+отправля(?:й|ть|ем|ю)\s*[.!?,]*$/i;

  $('micBtn').onclick = () => {
    if (active) rec.stop();
    else { autoSending = false; baseTxt = $('rawText').value.trim(); rec.start(); }
  };

  rec.onstart = () => {
    active = true;
    $('micBtn').classList.add('rec');
    $('micStatus').textContent = 'Говорите... (в конце: «Готово, отправляй»)';
  };

  rec.onend = () => {
    active = false;
    $('micBtn').classList.remove('rec');
    const cleanFinal = $('rawText').value.replace(stopCmdRx, '').trim();
    $('rawText').value = cleanFinal;
    parseVoiceText(cleanFinal);

    if (autoSending) {
      autoSending = false;
      $('micStatus').textContent = '🚀 Отправляю счёт...';
      if (typeof saveAndSendOrder === 'function') saveAndSendOrder(false);
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance('Счёт отправлен, мастер');
        u.lang = 'ru-RU';
        window.speechSynthesis.speak(u);
      }
    } else {
      $('micStatus').textContent = 'Готово! Проверьте расчёт';
    }
  };

  rec.onresult = e => {
    let cur = '';
    for (let i = 0; i < e.results.length; i++) cur += e.results[i][0].transcript;
    const full = (baseTxt ? baseTxt + ' ' : '') + cur.trim();
    if (stopCmdRx.test(full)) {
      const cleaned = full.replace(stopCmdRx, '').trim();
      $('rawText').value = cleaned;
      parseVoiceText(cleaned);
      if (!autoSending) {
        autoSending = true;
        rec.stop();
      }
    } else {
      $('rawText').value = full;
      parseVoiceText(full);
    }
  };
}
