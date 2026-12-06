const GAS_URL = 'https://google.com';

function getHist() {
  try { return JSON.parse(localStorage.getItem('zakaz_hist') || '[]'); } catch { return []; }
}

function renderHist() {
  const box = $('histList');
  const list = getHist();
  box.innerHTML = list.length ? '' : '<div style="font-size:12px;color:#555">Пока нет сохранённых счетов.</div>';
  list.slice().reverse().forEach(h => {
    const d = document.createElement('div');
    d.className = 'hist-item';
    d.innerHTML = `<div><b>Счёт №${h.num}</b> от ${h.date} — ${h.doc}<br><span style="color:#555">${h.items.length} поз. • Итого: <b>${h.total.toLocaleString('ru-RU')} ₽</b></span></div>` +
      `<button type="button" class="btn-out" style="width:auto;margin:0;padding:5px 8px" onclick="loadFromHist('${h.num}')">Открыть</button>`;
    box.appendChild(d);
  });
}

window.loadFromHist = num => {
  const h = getHist().find(x => String(x.num) === String(num));
  if (!h) return;
  $('pDoc').value = h.doc || '';
  $('pId').value = h.patient || '';
  $('pCol').value = h.col || '';
  $('pImp').value = h.imp || '';
  $('pNote').value = h.note || '';
  orderItems = JSON.parse(JSON.stringify(h.items || []));
  renderItems();
  document.querySelector('[data-t="tabOrder"]').click();
};

function saveAndSendOrder() {
  if (!orderItems.length) { alert('Добавьте позиции в счёт перед сохранением!'); return; }
  const num = Number(localStorage.getItem('zakaz_inv_num') || '1');
  const total = orderItems.reduce((a, b) => a + (Number(b.qty) || 0) * (Number(b.price) || 0), 0);
  const rec = {
    num, date: new Date().toLocaleDateString('ru-RU'),
    doc: $('pDoc').value.trim() || 'Частный заказчик',
    patient: $('pId').value.trim(), col: $('pCol').value.trim(),
    imp: $('pImp').value.trim(), note: $('pNote').value.trim(),
    items: orderItems, total
  };
  const list = getHist();
  list.push(rec);
  localStorage.setItem('zakaz_hist', JSON.stringify(list));
  localStorage.setItem('zakaz_inv_num', String(num + 1));
  $('invNumBadge').textContent = '№ ' + (num + 1);
  renderHist();

  const summary = orderItems.map(i => `${i.code} ${i.name} x${i.qty} = ${i.qty * i.price}р`).join('; ');
  const q = new URLSearchParams({
    action: 'sendEmail', pin: sessionStorage.getItem('zakaz_pin') || '',
    doc: rec.doc, id: rec.patient, type: summary, color: rec.col,
    implant: rec.imp, note: `Счёт №${num} на ${total} руб. ${rec.note}`, raw: $('rawText').value
  });
  fetch(GAS_URL + '?' + q.toString(), { mode: 'no-cors' }).catch(() => {});
  $('statusMsg').textContent = `✓ Счёт №${num} сохранён в архив и отправлен на почту!`;
}

document.addEventListener('DOMContentLoaded', () => {
  initPriceSelect();
  initSpeech();
  renderItems();
  renderHist();
  $('invNumBadge').textContent = '№ ' + (localStorage.getItem('zakaz_inv_num') || '1');
  if (localStorage.getItem('zakaz_doc')) $('pDoc').value = localStorage.getItem('zakaz_doc');

  document.querySelectorAll('.tab').forEach(btn => btn.onclick = () => {
    document.querySelectorAll('.tab, .pane').forEach(el => el.classList.remove('active'));
    btn.classList.add('active');
    $(btn.dataset.t).classList.add('active');
  });

  $('addItemBtn').onclick = () => addItemByCode($('priceSel').value, 1);
  $('parseBtn').onclick = () => { orderItems = []; parseVoiceText($('rawText').value); };
  $('clearBtn').onclick = () => { $('rawText').value = ''; orderItems = []; renderItems(); $('statusMsg').textContent = ''; };
  $('printA4Btn').onclick = generateAndPrintA4;
  $('saveSendBtn').onclick = saveAndSendOrder;

  $('expJsonBtn').onclick = () => {
    const blob = new Blob([localStorage.getItem('zakaz_hist') || '[]'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `workshop_baza_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  $('impJsonInp').onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { localStorage.setItem('zakaz_hist', r.result); renderHist(); alert('База успешно загружена!'); };
    r.readAsText(f);
  };

  if (sessionStorage.getItem('zakaz_pin')) $('pinLock').style.display = 'none';
  $('pinBtn').onclick = () => {
    const v = $('pinInput').value.trim();
    if (v.length >= 4) { sessionStorage.setItem('zakaz_pin', v); $('pinLock').style.display = 'none'; }
    else $('pinErr').textContent = 'Введите PIN-код (минимум 4 цифры)';
  };
});
