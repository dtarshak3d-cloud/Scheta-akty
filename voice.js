const $ = id => document.getElementById(id);
let orderItems = [];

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
    ['1', '1. Несъёмные конструкции'],
    ['2', '2. Съёмные конструкции'],
    ['3', '3. Бюгельные конструкции'],
    ['4', '4. Конструкции на имплантатах']
  ];

  groups.forEach(([prefix, title]) => {
    const row = document.createElement('div');
    row.style.marginBottom = '8px';
    row.innerHTML = `<label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:3px">${title}</label>` +
      `<div style="display:flex;gap:6px"><select style="flex:1"></select>` +
      `<button type="button" class="btn-dark" style="width:auto;padding:8px 14px">+</button></div>`;
    const s = row.querySelector('select');
    PRICE.filter(p => p[0].startsWith(prefix + '.')).forEach(([code, name, price]) => {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = `${code} — ${name} (${price} ₽)`;
      s.appendChild(opt);
    });
    row.querySelector('button').onclick = () => addItemByCode(s.value, 1);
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
  const low = txt.toLowerCase();
  const cap = s => String(s || '').trim().replace(/\s+/g, ' ').replace(/(^|\s)\S/g, l => l.toUpperCase());

  const stopDoc = '(?:пациент|фамили|ид|id|номер|№|цвет|скидк|одна|один|одну|две|два|три|четыре|пять|шесть|семь|восемь|корон|винир|протез|полн|частич|с[ъь]?[её]мн|бюгел|вклад|\\bш[\\s-]*к[\\s-]*к\\b|кап|шаблон|циркон|диоксид|анатом|емакс|имакс|и\\s+макс|дисиликат|металлокерам|\\bмк\\b|времянк|абатмент|дуг)';
  const docM = txt.match(new RegExp('(?:клиника|врач|доктор)\\s+([а-яёa-z-]+(?:\\s+[а-яёa-z-]+)?)(?=\\s+' + stopDoc + '|[,.;\\d]|$)', 'i'));
  if (docM && !/^пациент/i.test(docM[1])) { $('pDoc').value = cap(docM[1]); localStorage.setItem('zakaz_doc', $('pDoc').value); }

  const stopW = '(?:цвет|оттен|скидк|одна|один|одну|две|два|три|четыре|пять|шесть|семь|восемь|девять|десять|корон|винир|протез|полн|частич|с[ъь]?[её]мн|бюгел|вклад|\\bш[\\s-]*к[\\s-]*к\\b|кап|шаблон|циркон|диоксид|анатом|металлокерам|\\bмк\\b|времянк|емакс|имакс|и\\s+макс|дисиликат|абатмент|дуг|имплант|на\\s+имплант|верхн|нижн)';
  const famM = txt.match(new RegExp('(?:пациент[а-я]*|фамили[яи])\\s+([а-яёa-z-]+(?:\\s+(?!' + stopW + ')[а-яёa-z-]+){0,2})', 'i'));
  const idM = txt.match(/(?:пациент[а-я]*|ид|id|номер|№)\s*(\d{2,6})/i) || txt.match(/\b(\d{3,6})\b/);
  const pParts = [];
  if (famM) pParts.push(cap(famM[1]));
  if (idM) pParts.push(idM[1]);
  if (pParts.length) $('pId').value = pParts.join(' ');

  const numC = {'один':'1','два':'2','три':'3','четыре':'4'};
  const caM = low.match(/(?:цвета|оттенка)\s*([1-4]|один|два|три|четыре)(?:[\.,]5)?/i);
  const cM = txt.match(/(?:цвет[а-я]*|оттенок[а-я]*)?\s*\b([аaбbсcдd]\s*[1-4](?:[\.,]5)?|bl\s*[1-4]|ом\s*[1-3])\b/i);
  if ($('pCol')) {
    if (caM) $('pCol').value = 'A' + (numC[caM[1].toLowerCase()] || caM[1]);
    else if (cM) $('pCol').value = cM[1].toUpperCase().replace(/\s+/g, '').replace('А','A').replace('Б','B').replace('С','C').replace('Д','D');
  }

  const dMap = {'пять':5,'десять':10,'пятнадцать':15,'двадцать':20,'двадцать пять':25,'тридцать':30,'сорок':40,'пятьдесят':50};
  const dM = low.match(/(?:скидк[а-я]*|со\s+скидк[а-я]*)\s*(\d{1,2}|пять|десять|пятнадцать|двадцать\s+пять|двадцать|тридцать|сорок|пятьдесят)\s*(?:%|процент[а-я]*)?/i);
  if ($('pDisc')) $('pDisc').value = dM ? (dMap[dM[1].toLowerCase()] || parseInt(dM[1], 10) || 0) : 0;

  let hasImp = /мультиюнит|мульти[\s-]*юнит|\bмю\b|\bмуа\b|на\s+имплант/i.test(low);
  for (const [pat] of IMP_SYS) {
    if (new RegExp(pat, 'i').test(low)) { hasImp = true; break; }
  }

  const numRx = '(\\d{1,2}|двадцать\\s+(?:одна|два|две|три|четыре|пять|шесть|семь|восемь)|одна|один|одну|две|два|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|тринадцать|четырнадцать|пятнадцать|шестнадцать|семнадцать|восемнадцать|девятнадцать|двадцать)';
  orderItems = [];

  const clean = low
    .replace(/(?:со\s+)?скидк[а-я]*\s*(?:\d{1,2}|пять|десять|пятнадцать|двадцать\s+пять|двадцать|тридцать|сорок|пятьдесят)\s*(?:%|процент[а-я]*)?/gi, ' ')
    .replace(/(?:на\s+)?(?:верхн[а-я]*|нижн[а-я]*)\s+челюст[ьи]/g, ' | ');
  const parts = clean.split(/(?:,|\||\bи\b|\bплюс\b)/);

  parts.forEach(part => {
    const hasWork = /(?:корон|винир|вклад|культев|\bш[\s-]*к[\s-]*к\b|абатмент|протез|полн[а-яё\s-]*анатом|анатом|циркон|диоксид|[ei][\s.-]*max|емакс|имакс|и\s+макс|аймакс|дисиликат|металлокерам|\bмк\b|эмк[аи]|бюгел|телескоп|кап|шаблон|ложк|модел|all[\s-]*on|дуг[аи]|трансфер|чек|перебазиров|починк|иммедиат|бабочк|времянк)/i.test(part);
    if (hasWork) {
      const qM = part.match(new RegExp('(?:^|\\s)' + numRx + '(?=\\s|$)', 'i'));
      const qty = qM ? toNum(qM[1]) : 1;
      addItemByCode(matchPriceCode(part, hasImp), qty);
    }
  });
  if (!orderItems.length) addItemByCode(matchPriceCode(low, hasImp), 1);
  $('pNote').value = txt;
}

function initSpeech() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $('micStatus').textContent = 'Используйте Chrome или Яндекс Браузер'; return; }
  const rec = new SR();
  rec.lang = 'ru-RU';
  rec.continuous = true;
  rec.interimResults = true;
  let active = false, baseTxt = '';

  $('micBtn').onclick = () => { if (active) rec.stop(); else { baseTxt = $('rawText').value.trim(); rec.start(); } };
  rec.onstart = () => { active = true; $('micBtn').classList.add('rec'); $('micStatus').textContent = 'Говорите... (нажмите ещё раз, чтобы остановить)'; };
  rec.onend = () => { active = false; $('micBtn').classList.remove('rec'); $('micStatus').textContent = 'Нажмите микрофон и продиктуйте заказ'; parseVoiceText($('rawText').value); };
  rec.onerror = e => { $('micStatus').textContent = 'Ошибка микрофона: ' + e.error; };
  rec.onresult = e => {
    let cur = '';
    for (let i = 0; i < e.results.length; i++) cur += e.results[i][0].transcript;
    $('rawText').value = (baseTxt ? baseTxt + ' ' : '') + cur.trim();
    parseVoiceText($('rawText').value);
  };
}
