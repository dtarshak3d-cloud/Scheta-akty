const GAS_URL = 'https://' + 'script.google' + '.com/macros/s/AKfycbyeHWKmbbvUtTkhXHeXSmJn9Zby9qfhziAqXFg0K0ACnE6dpIRxnVzZdZjDg912HVsXrg/exec';

function getOrders() {
  try { return JSON.parse(localStorage.getItem('lab_orders') || '[]'); }
  catch (e) { return []; }
}

function saveOrders(list) {
  localStorage.setItem('lab_orders', JSON.stringify(list));
}

function getNextInvNum() {
  return Number(localStorage.getItem('lab_inv_num') || '1');
}

function incInvNum() {
  localStorage.setItem('lab_inv_num', String(getNextInvNum() + 1));
}

function initPin() {
  const lock = $('pinLock'), inp = $('pinInput'), btn = $('pinBtn'), err = $('pinErr');
  if (!lock) return;
  const activePin = typeof LAB_PIN !== 'undefined' ? String(LAB_PIN).trim() : '2012';
  if (sessionStorage.getItem('zakaz_pin') === activePin) { lock.style.display = 'none'; return; }
  const check = () => {
    const v = inp.value.trim();
    if (v === activePin) { sessionStorage.setItem('zakaz_pin', v); lock.style.display = 'none'; }
    else { err.textContent = 'Неверный код доступа'; inp.value = ''; }
  };
  btn.onclick = check;
  inp.onkeydown = e => { if (e.key === 'Enter') check(); };
  document.onkeydown = e => { if (e.key === 'F12' || (e.ctrlKey && ['u','U','s','S','г','Г','ы','Ы'].includes(e.key))) return false; };
}

function renderArchive() {
  const box = $('archiveList');
  if (!box) return;
  const q = ($('archSearch')?.value || '').toLowerCase().trim();
  const list = getOrders().filter(o => !q || (o.doc + ' ' + o.pat + ' ' + o.num).toLowerCase().includes(q));
  if (!list.length) { box.innerHTML = '<div style="font-size:12px;color:#555;text-align:center;padding:12px">Архив пока пуст</div>'; return; }
  box.innerHTML = list.map((o, i) => `
    <div style="background:#fff;border:1px solid #9E998E;padding:8px;margin-bottom:6px;border-radius:3px">
      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
        <span>Счёт № ${o.num} от ${o.date}</span>
        <span>${Number(o.total).toLocaleString('ru-RU')} ₽</span>
      </div>
      <div style="font-size:11.5px;color:#333;margin:3px 0">${o.doc || 'Без врача'} • Пациент: ${o.pat || '—'} (${(o.items || []).length} поз.)</div>
      <div style="display:flex;gap:6px;margin-top:5px">
        <button type="button" class="btn-out" style="margin:0;padding:4px 8px;font-size:11px" onclick="loadOrderToForm(${i})">Открыть</button>
        <button type="button" class="btn-out" style="margin:0;padding:4px 8px;font-size:11px;color:#D93838" onclick="deleteOrder(${i})">Удалить</button>
      </div>
    </div>
  `).join('');
}

function loadOrderToForm(idx) {
  const o = getOrders()[idx];
  if (!o) return;
  $('fDoc').value = o.doc || '';
  $('fPat').value = o.pat || '';
  $('fDisc').value = o.disc || 0;
  items = JSON.parse(JSON.stringify(o.items || []));
  renderItems();
  document.querySelector('[data-tab="calc"]').click();
}

function deleteOrder(idx) {
  const list = getOrders();
  list.splice(idx, 1);
  saveOrders(list);
  renderArchive();
}

async function fetchIncomingOrders() {
  const box = $('incomingList');
  if (!box) return;
  box.innerHTML = '<div style="font-size:12px;color:#555">Загружаем заказы из базы...</div>';
  const pinVal = sessionStorage.getItem('zakaz_pin') || (typeof LAB_PIN !== 'undefined' ? String(LAB_PIN).trim() : '2012');
  try {
    const res = await fetch(`${GAS_URL}?action=getOrders&pin=${encodeURIComponent(pinVal)}`);
    const data = await res.json();
    window._incOrders = data.orders || [];
    if (!window._incOrders.length) { box.innerHTML = '<div style="font-size:12px;color:#555">Новых нарядов пока нет</div>'; return; }
    box.innerHTML = window._incOrders.map((o, i) => `
      <div style="background:#EEF4FA;border:1px solid #141414;padding:8px;margin-bottom:6px;border-radius:3px">
        <div style="font-size:12px;font-weight:800">${o.id} • ${o.doc || 'Без врача'}</div>
        <div style="font-size:11px;color:#333;margin:3px 0">${o.type || '—'} (${o.mat || '—'})</div>
        <div style="font-size:10.5px;color:#555">${o.note || ''}</div>
        <button type="button" class="btn-green" style="margin-top:5px;padding:5px 8px;font-size:11px" onclick="importOrderToCalc(${i})">➔ Выставить счёт по наряду</button>
      </div>
    `).join('');
  } catch (e) {
    box.innerHTML = '<div style="font-size:12px;color:#D93838">Ошибка загрузки: ' + e.message + '</div>';
  }
}

function importOrderToCalc(idx) {
  const o = (window._incOrders || [])[idx];
  if (!o) return;
  $('fDoc').value = o.doc || '';
  $('fPat').value = String(o.id || '').replace(/^№\d+\s*—\s*/, '');
  const fullDesc = [o.type, o.mat, o.implant, o.raw].filter(Boolean).join(' ');
  $('rawText').value = fullDesc;
  if (typeof parseVoiceText === 'function') parseVoiceText(fullDesc);
  document.querySelector('[data-tab="calc"]').click();
}

async function sendToLab() {
  if (!items.length) { $('statusMsg').textContent = 'Добавьте хотя бы одну позицию в смету'; return; }
  const btn = $('sendBtn');
  btn.disabled = true;
  const num = getNextInvNum();
  const dateStr = new Date().toLocaleDateString('ru-RU');
  const doc = $('fDoc').value.trim();
  const pat = $('fPat').value.trim();
  const disc = Math.max(0, Math.min(100, Number($('fDisc').value) || 0));
  const sub = items.reduce((s, it) => s + it.qty * it.price, 0);
  const total = Math.round(sub * (1 - disc / 100));
  const lines = items.map((it, i) => `${i + 1}. ${it.name} — ${it.qty} шт. × ${it.price} ₽ = ${it.qty * it.price} ₽`).join('\n');
  const pinVal = sessionStorage.getItem('zakaz_pin') || (typeof LAB_PIN !== 'undefined' ? String(LAB_PIN).trim() : '2012');

  $('statusMsg').textContent = 'Сохраняем в архив и отправляем на Dt.Arshak@yandex.ru...';
  const list = getOrders();
  list.unshift({ num, date: dateStr, doc, pat, disc, total, items: JSON.parse(JSON.stringify(items)) });
  saveOrders(list);
  renderArchive();

  try {
    const q = new URLSearchParams({
      action: 'sendEmail',
      pin: pinVal,
      doc: doc,
      doctor: doc,
      id: `Счёт №${num} — ${pat || 'без имени'}`,
      type: `Смета (${items.length} поз.) на сумму ${total} ₽${disc ? ` (скидка ${disc}%)` : ''}`,
      mat: 'По прайсу WORKSHOP',
      material: 'По прайсу WORKSHOP',
      color: '—',
      implant: '—',
      delivery: 'Счёт / Акт выполненных работ',
      courier: 'Счёт / Акт выполненных работ',
      note: lines,
      photo: '—',
      raw: $('rawText').value.trim(),
      rawText: $('rawText').value.trim()
    });
    await fetch(GAS_URL + '?' + q.toString(), { mode: 'no-cors' });
    incInvNum();
    $('statusMsg').textContent = `✓ Счёт № ${num} (${total.toLocaleString('ru-RU')} ₽) сохранён и отправлен на Dt.Arshak@yandex.ru!`;
  } catch (e) {
    $('statusMsg').textContent = `✓ Сохранено в архив (ошибка сети: ${e.message})`;
  } finally {
    btn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initPin();
  initSpeech();
  renderPriceList();
  renderArchive();
  if ($('syncOrdersBtn')) $('syncOrdersBtn').onclick = fetchIncomingOrders;
  $('parseBtn').onclick = () => parseVoiceText($('rawText').value);
  $('addManualBtn').onclick = () => { items.push({ name: 'Новая работа', qty: 1, price: 0 }); renderItems(); };
  $('fDisc').oninput = renderItems;
  $('clearAllBtn').onclick = () => { $('rawText').value = ''; $('fDoc').value = ''; $('fPat').value = ''; $('fDisc').value = '0'; items = []; renderItems(); };
  $('sendBtn').onclick = sendToLab;
  $('printInvBtn').onclick = () => printDoc('invoice');
  $('printActBtn').onclick = () => printDoc('act');
  $('saveJpgBtn').onclick = saveInvoiceJpg;
  $('archSearch').oninput = renderArchive;

  document.querySelectorAll('.tab-btn').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(x => x.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      $('tab-' + b.dataset.tab).classList.add('active');
    };
  });
});

window.addEventListener('load', () => { if ($('fDoc')) $('fDoc').value = ''; });
