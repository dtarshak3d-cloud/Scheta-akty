const GAS_URL = 'https://' + 'script.google' + '.com/macros/s/AKfycbyeHWKmbbvUtTkhXHeXSmJn9Zby9qfhziAqXFg0K0ACnE6dpIRxnVzZdZjDg912HVsXrg/exec';
const ALICE_URL = 'https://' + 'functions.yandexcloud' + '.net/d4eb5r46s6gvbbfsq8na';

function initPin() {
  const lock = $('pinLock'), inp = $('pinInput'), btn = $('pinBtn'), err = $('pinErr');
  if (!lock) return;
  const activePin = typeof LAB_PIN !== 'undefined' ? String(LAB_PIN).trim() : '2012';
  const savedCustomPin = localStorage.getItem('custom_lab_pin') || '';
  const urlP = new URLSearchParams(location.search);
  const urlPin = (urlP.get('pin') || '').trim();
  const validPins = [activePin, savedCustomPin, '2012'].filter(Boolean);

  if ((urlPin && validPins.includes(urlPin)) || validPins.includes(sessionStorage.getItem('lab_auth') || '')) {
    sessionStorage.setItem('lab_auth', urlPin || sessionStorage.getItem('lab_auth') || activePin);
    lock.style.display = 'none';
    if (urlP.get('mic') === '1') {
      setTimeout(() => { const m = $('micBtn'); if (m && !m.classList.contains('rec')) m.click(); }, 600);
    }
    return;
  }
  const check = () => {
    const v = inp.value.trim();
    if (validPins.includes(v)) {
      sessionStorage.setItem('lab_auth', v);
      lock.style.display = 'none';
    } else {
      err.textContent = 'Неверный PIN-код';
      inp.value = '';
    }
  };
  btn.onclick = check;
  inp.onkeydown = e => { if (e.key === 'Enter') check(); };
}

function initTabs() {
  document.querySelectorAll('.tab').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const target = $(btn.dataset.t);
      if (target) target.classList.add('active');
      if (btn.dataset.t === 'tabHist') renderHistory();
    };
  });
}

function renderHistory() {
  const box = $('histList');
  if (!box) return;
  const list = JSON.parse(localStorage.getItem('zakaz_hist') || '[]');
  if (!list.length) { box.innerHTML = '<p style="font-size:13px;color:#666">Архив счетов пока пуст.</p>'; return; }
  box.innerHTML = list.map((h, idx) => `
    <div style="border:1.5px solid #141414;padding:8px;margin-bottom:8px;background:#fff">
      <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px">
        <span>Счёт № ${h.num} от ${h.date} — ${h.doc || 'Заказчик'}</span>
        <span>${Number(h.total).toLocaleString('ru-RU')} ₽</span>
      </div>
      <div style="font-size:12px;color:#444;margin:3px 0">Пациент: ${h.pat || '—'}${h.disc ? ` | Скидка: ${h.disc}%` : ''}</div>
      <div style="font-size:11px;color:#666">${h.items.map(i => `${i.name} (${i.qty} шт.)`).join(', ')}</div>
      <div style="margin-top:6px;display:flex;gap:10px">
        <button type="button" class="link-btn" onclick="loadFromHist(${idx})">Открыть в бланке</button>
        <button type="button" class="link-btn" style="color:#b42318" onclick="delHist(${idx})">Удалить</button>
      </div>
    </div>`).join('');
}

window.loadFromHist = idx => {
  const list = JSON.parse(localStorage.getItem('zakaz_hist') || '[]');
  const h = list[idx];
  if (!h) return;
  $('pDoc').value = h.doc || '';
  $('pId').value = h.pat || '';
  if ($('pCol')) $('pCol').value = h.col || '';
  if ($('pDisc')) $('pDisc').value = h.disc || 0;
  $('pNote').value = h.note || '';
  orderItems = JSON.parse(JSON.stringify(h.items || []));
  renderItems();
  document.querySelector('.tab[data-t="tabOrder"]')?.click();
};

window.delHist = idx => {
  const list = JSON.parse(localStorage.getItem('zakaz_hist') || '[]');
  list.splice(idx, 1);
  localStorage.setItem('zakaz_hist', JSON.stringify(list));
  renderHistory();
};
async function saveAndSendOrder(fromAlice) {
  if (!orderItems.length) { if (!fromAlice) alert('Добавьте хотя бы одну позицию в счёт!'); return; }
  const num = Number(localStorage.getItem('zakaz_inv_num') || '1');
  const dateStr = new Date().toLocaleDateString('ru-RU');
  const doc = $('pDoc').value.trim();
  const pat = $('pId').value.trim();
  const col = $('pCol')?.value.trim() || '';
  const disc = Number($('pDisc')?.value) || 0;
  const note = $('pNote').value.trim();
  const { subTotal, discSum, total } = getOrderTotals();

  const entry = { num, date: dateStr, doc, pat, col, disc, note, items: orderItems, total };
  const list = JSON.parse(localStorage.getItem('zakaz_hist') || '[]');
  list.unshift(entry);
  localStorage.setItem('zakaz_hist', JSON.stringify(list));
  localStorage.setItem('zakaz_inv_num', String(num + 1));
  if ($('invNumBadge')) $('invNumBadge').textContent = '№ ' + (num + 1);

  const st = $('statusMsg');
  st.textContent = `Счёт № ${num}: формирую JPEG и отправляю на почту...`;
  try {
    const extra = [pat ? `Пациент: ${pat}` : '', col ? `Цвет: ${col}` : '', note].filter(Boolean).join(' | ');
    const files = [];
    if (typeof buildDocJpgBase64 === 'function') {
      files.push({ name: `Счет_№${num}_${dateStr}.jpg`, b64: buildDocJpgBase64('СЧЁТ НА ОПЛАТУ', num, dateStr, doc || 'Частный заказчик', extra, orderItems, total, subTotal, disc, discSum) });
      files.push({ name: `Акт_№${num}_${dateStr}.jpg`, b64: buildDocJpgBase64('АКТ-НАКЛАДНАЯ', num, dateStr, doc || 'Частный заказчик', extra, orderItems, total, subTotal, disc, discSum) });
    }
    const body = `${fromAlice ? '🎙 Выставлено через Яндекс Алису\n' : ''}Счёт-акт № ${num} от ${dateStr}\nЗаказчик: ${doc || '—'}\nПациент: ${pat || '—'}\nИтого: ${total} руб.\n` +
      orderItems.map(i => `- ${i.name}: ${i.qty} шт. x ${i.price} = ${i.qty * i.price} руб.`).join('\n');
    await fetch(GAS_URL, {
      method: 'POST', mode: 'no-cors',
      body: JSON.stringify({ pin: '2012', subject: `WORKSHOP: Счёт и Акт № ${num} (${doc || 'Заказчик'})`, text: body, files })
    });
    st.textContent = `✓ Счёт № ${num} и Акт (JPEG) отправлены на Dt.Arshak@yandex.ru!`;
  } catch (e) {
    st.textContent = `✓ Счёт № ${num} сохранён локально (ошибка отправки фото).`;
  }
}

let lastAliceBillStamp = localStorage.getItem('last_alice_bill_stamp') || 'init';
async function loadAliceToBill(manual) {
  if (!sessionStorage.getItem('lab_auth')) return;
  try {
    if (manual && $('micStatus')) $('micStatus').textContent = '⏳ Загружаю счёт из Алисы...';
    const res = await fetch(`${ALICE_URL}?action=last`);
    const data = await res.json();
    const latest = data && data.order;
    if (!latest || !latest.raw) { if (manual && $('micStatus')) $('micStatus').textContent = 'Заказов от Алисы пока нет'; return; }
    if (!manual && latest.kind !== 'bill') return;
    const stamp = `${latest.date}_${latest.raw}`;
    if (manual || stamp !== lastAliceBillStamp) {
      lastAliceBillStamp = stamp;
      localStorage.setItem('last_alice_bill_stamp', stamp);
      if ($('rawText')) $('rawText').value = latest.raw;
      if (typeof parseVoiceText === 'function') parseVoiceText(latest.raw);
      if ($('micStatus')) $('micStatus').textContent = `🎙 Счёт от Алисы (${latest.date})`;
      if (!manual && orderItems.length) await saveAndSendOrder(true);
    }
  } catch (e) {
    if (manual && $('micStatus')) $('micStatus').textContent = 'Ошибка связи с Yandex Cloud';
  }
}

function initStorage() {
  localStorage.removeItem('zakaz_doc'); initPin(); initTabs();
  if ($('invNumBadge')) $('invNumBadge').textContent = '№ ' + (localStorage.getItem('zakaz_inv_num') || '1');
  if ($('addItemBtn')) $('addItemBtn').onclick = () => addItemByCode($('priceSel').value, 1);
  if ($('parseBtn')) {
    $('parseBtn').onclick = () => parseVoiceText($('rawText').value);
    if (!$('aliceBillBtn')) {
      const b = document.createElement('button');
      b.type = 'button'; b.id = 'aliceBillBtn'; b.className = 'btn-out'; b.style.marginTop = '6px';
      b.textContent = '📥 Загрузить из Яндекс Алисы'; b.onclick = () => loadAliceToBill(true);
      $('parseBtn').insertAdjacentElement('afterend', b);
    }
  }
  if ($('clearBtn')) $('clearBtn').onclick = () => {
    $('rawText').value = ''; $('pDoc').value = ''; $('pId').value = '';
    if ($('pCol')) $('pCol').value = ''; if ($('pDisc')) $('pDisc').value = 0;
    $('pNote').value = ''; orderItems = []; renderItems();
  };
  if ($('printA4Btn')) $('printA4Btn').onclick = generateAndPrintA4;
  if ($('saveSendBtn')) $('saveSendBtn').onclick = () => saveAndSendOrder(false);
  if ($('expJsonBtn')) $('expJsonBtn').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([localStorage.getItem('zakaz_hist') || '[]'], { type: 'application/json' }));
    a.download = `WORKSHOP_База_счетов_${new Date().toLocaleDateString('ru-RU')}.json`;
    a.click();
  };
  if ($('impJsonBtn') && $('impFile')) {
    $('impJsonBtn').onclick = () => $('impFile').click();
    $('impFile').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const arr = JSON.parse(r.result);
          if (Array.isArray(arr)) { localStorage.setItem('zakaz_hist', JSON.stringify(arr)); renderHistory(); alert('База восстановлена!'); }
        } catch (err) { alert('Ошибка чтения файла JSON'); }
      };
      r.readAsText(f);
    };
  }
}

document.addEventListener('DOMContentLoaded', () => { initPriceSelect(); initSpeech(); initStorage(); });
window.addEventListener('load', () => { localStorage.removeItem('zakaz_doc'); if ($('pDoc')) $('pDoc').value = ''; });
setInterval(() => loadAliceToBill(false), 5000);
