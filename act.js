function generateAndPrintAct() {
  if (!orderItems.length) { alert('Добавьте хотя бы одну позицию в акт!'); return; }
  const invNum = localStorage.getItem('zakaz_inv_num') || '1';
  const dateStr = new Date().toLocaleDateString('ru-RU');
  const customer = $('pDoc').value.trim() || '_____________________________________';
  const patient = $('pId').value.trim() || '—';
  const { subTotal, discPct, discSum, total } = getOrderTotals();
  const initPrepay = discPct > 0 ? total : 0;

  const rowsHtml = orderItems.map((it, i) => {
    const s = (Number(it.qty) || 0) * (Number(it.price) || 0);
    return `<tr><td style="text-align:center">${i + 1}</td><td>${it.name}</td><td style="text-align:center">${patient}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">${Number(it.price).toLocaleString('ru-RU')}</td><td style="text-align:right"><b>${s.toLocaleString('ru-RU')}</b></td></tr>`;
  }).join('');

  const discRow = discPct > 0 ? `<tr><td colspan="5" style="text-align:right">Скидка за предоплату (${discPct}%):</td><td style="text-align:right">−${discSum.toLocaleString('ru-RU')}</td></tr><tr><td colspan="5" style="text-align:right"><b>ИТОГО СО СКИДКОЙ (НДС не облагается):</b></td><td style="text-align:right"><b>${total.toLocaleString('ru-RU')}</b></td></tr>` : '';
  const actSigns = `<table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:8.5pt">` +
    `<tr><td style="border:1px solid #000;padding:8px 8px 12px"><b>От Исполнителя (${ORG.name}):</b><br><br>` +
    `Должность: ____________________________ &nbsp; Подпись: ______________________ &nbsp; Расшифровка ФИО: _______________________ &nbsp; <b>М.П.</b></td></tr>` +
    `<tr><td style="border:1px solid #000;padding:8px 8px 12px"><b>От Заказчика (Клиники):</b><br><br>` +
    `Должность: ____________________________ &nbsp; Подпись: ______________________ &nbsp; Расшифровка ФИО: _______________________ &nbsp; <b>М.П.</b></td></tr></table>`;

  const pa = $('printArea');
  pa.style.cssText = 'display:block;position:fixed;inset:0;background:#fff;z-index:9999;overflow:auto;padding:0 14px 18px';
  pa.innerHTML = `<div class="no-print" style="position:sticky;top:0;z-index:10;display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 -14px 12px;padding:10px 14px;background:#FAF7F0;border-bottom:2px solid #141414"><button type="button" class="btn-out" style="width:auto;margin:0;font-weight:900" id="closeActBtn">← Назад</button><label style="display:flex;align-items:center;gap:5px;font-size:12px;font-weight:700;cursor:pointer"><input type="checkbox" id="fullPayChk" ${initPrepay > 0 ? 'checked' : ''} style="width:16px;height:16px"> Предоплата внесена (100%)</label><label style="font-size:12px;font-weight:700">Сумма, ₽: <input type="number" id="prepayInp" value="${initPrepay}" min="0" step="500" style="width:90px;padding:5px;border:1.5px solid #141414"></label><button type="button" class="btn-dark" style="width:auto" onclick="window.print()">🖨 Печать / PDF</button><button type="button" class="btn-out" style="width:auto;margin:0" id="toInvBtn">🖨 Счёт с QR</button></div><div style="max-width:195mm;margin:0 auto;font-family:Arial,sans-serif;color:#000;font-size:8.5pt;line-height:1.3"><div style="border-bottom:1.5px solid #000;padding-bottom:6px;margin-bottom:6px"><div style="font-size:11.5pt;font-weight:900">Исполнитель: ${ORG.name}</div><div>Адрес: ${ORG.addr}</div><div>Лицензия: № ЛО-34-01-002390 (бессрочно) | Тел.: 8 (917) 648-50-01 | E-mail: dt.arshak3d@gmail.com</div></div><table style="width:100%;border-collapse:collapse;margin-bottom:6px;font-size:8.5pt"><tr><td style="width:55%;border:1px solid #000;padding:5px;vertical-align:top"><b>Заказчик:</b> ${customer}<br>Адрес: ________________________________________<br>ИНН/КПП: _____________________________________<br>Договор №: ____________________________________</td><td style="width:45%;border:1px solid #000;padding:5px;vertical-align:middle;text-align:center"><div style="font-size:11pt;font-weight:900">АКТ-НАКЛАДНАЯ № ${invNum}</div><div>от <b>${dateStr} г.</b></div><div style="font-size:8pt;margin-top:2px">приема-передачи выполненных ортопедических работ</div></td></tr></table><table class="a4-tbl" style="font-size:8.5pt;margin-bottom:6px"><thead><tr><th style="width:28px">№</th><th>Наименование выполненных работ (ортопедических конструкций)</th><th>Пациент (ID)</th><th style="width:48px">Кол-во (ед.)</th><th style="width:65px">Цена (руб.)</th><th style="width:75px">Сумма (руб.)</th></tr></thead><tbody>${rowsHtml}<tr><td colspan="5" style="text-align:right"><b>ИТОГО ПО ПРАЙСУ (НДС не облагается):</b></td><td style="text-align:right"><b>${subTotal.toLocaleString('ru-RU')}</b></td></tr>${discRow}<tr><td colspan="5" style="text-align:right">Внесено предоплаты (оплачено):</td><td style="text-align:right" id="actPrepayCell"></td></tr><tr><td colspan="5" style="text-align:right"><b>ОСТАТОК К ОПЛАТЕ:</b></td><td style="text-align:right"><b id="actRestCell"></b></td></tr></tbody></table><div style="font-size:7.8pt;text-align:justify;margin-bottom:8px">Вышеперечисленные услуги выполнены в полном объеме, в согласованные сроки и полностью соответствуют требованиям Заказ-наряда. Заказчик обязуется осмотреть Изделие в течение 3 (трех) рабочих дней с даты фактического получения от курьера. В случае отсутствия мотивированного письменного отказа от подписания настоящего Акта в течение 3 (трех) рабочих дней, услуги считаются оказанными Исполнителем надлежащим образом, в полном объеме и принятыми Заказчиком без замечаний.</div>${actSigns}<div style="text-align:center;font-size:8pt;letter-spacing:1px;margin:8px 0;border-top:1px dashed #000;padding-top:4px">- - - - - - - - - - - - - - - ✂ Линия отреза для курьера ✂ - - - - - - - - - - - - - - -</div><div style="text-align:center;font-weight:900;font-size:9pt">ОТРЫВНОЙ ТАЛОН КУРЬЕРСКОЙ ДОСТАВКИ</div><div style="text-align:center;font-size:7.5pt;margin-bottom:4px">(Подписывается администратором клиники-заказчика в момент передачи коробки и забирается курьером)</div><table style="width:100%;border-collapse:collapse;font-size:8pt"><tr><td style="width:50%;border:1px solid #000;padding:4px">Клиника-заказчик: <b>${customer}</b></td><td style="width:50%;border:1px solid #000;padding:4px">Номер договора: ___________________________</td></tr><tr><td style="border:1px solid #000;padding:4px">Изделия по Заказ-нарядам №: <b>${invNum}</b> (Пациент: ${patient})</td><td style="border:1px solid #000;padding:4px">Комплектация (коробки/модели): ____________</td></tr><tr><td style="border:1px solid #000;padding:4px">Груз принял уполномоченный сотрудник клиники:<br>Должность: _________________________________<br>Расшифровка ФИО: ___________ / ___________ /</td><td style="border:1px solid #000;padding:4px">Подпись: ___________________________________<br>Дата: «___» ____________ 202__ г. &nbsp; Время: _____</td></tr></table></div>`;

  const syncActPay = () => {
    const pre = Math.max(0, Number($('prepayInp').value) || 0);
    const rest = Math.max(0, total - pre);
    $('fullPayChk').checked = pre >= total && total > 0;
    $('actPrepayCell').textContent = pre > 0 ? `${pre.toLocaleString('ru-RU')} (предоплата произведена)` : '0';
    $('actRestCell').textContent = rest === 0 && pre > 0 ? '0 (Оплачено 100%)' : rest.toLocaleString('ru-RU');
  };
  syncActPay();

  $('fullPayChk').onchange = e => { $('prepayInp').value = e.target.checked ? total : 0; syncActPay(); };
  $('prepayInp').oninput = syncActPay;
  $('closeActBtn').onclick = closePrintOverlay;
  $('toInvBtn').onclick = generateAndPrintA4;
}

if ($('topActTab')) $('topActTab').onclick = generateAndPrintAct;
