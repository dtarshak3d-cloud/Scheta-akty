function buildGostQrText(invNum, dateStr, totalRub) {
  const sumKop = Math.round((Number(totalRub) || 0) * 100);
  const cleanName = ORG.name.replace(/[«»]/g, '"');
  const purpose = `Оплата по счету N${invNum} от ${dateStr} за услуги по изготовлению ортопедических конструкций. Без НДС`;
  return ['ST00012', `Name=${cleanName}`, `PersonalAcc=${ORG.acc}`, `BankName=${ORG.bank}`, `BIC=${ORG.bik}`, `CorrespAcc=${ORG.corr}`, `PayeeINN=${ORG.inn}`, `KPP=${ORG.kpp}`, `Sum=${sumKop}`, `Purpose=${purpose}`].join('|');
}

function generateAndPrintA4() {
  if (!orderItems.length) { alert('Добавьте хотя бы одну позицию в счёт!'); return; }
  const invNum = localStorage.getItem('zakaz_inv_num') || '1';
  const dateStr = new Date().toLocaleDateString('ru-RU');
  const customer = $('pDoc').value.trim() || 'Частный заказчик';
  const patient = $('pId').value.trim();
  const extra = patient ? `Пациент: ${patient}` : '';
  const { subTotal, discPct, discSum, total } = getOrderTotals();

  const rowsHtml = orderItems.map((it, i) => {
    const s = (Number(it.qty) || 0) * (Number(it.price) || 0);
    return `<tr><td>${i + 1}</td><td>${it.code}</td><td>${it.name}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">${Number(it.price).toLocaleString('ru-RU')}</td><td style="text-align:right"><b>${s.toLocaleString('ru-RU')}</b></td></tr>`;
  }).join('');

  const discLine = discPct > 0 ? `Сумма по прайсу: ${subTotal.toLocaleString('ru-RU')},00 руб. | Скидка ${discPct}%: −${discSum.toLocaleString('ru-RU')},00 руб.<br>` : '';
  const pa = $('printArea');
  pa.style.cssText = 'display:block;position:fixed;inset:0;background:#fff;z-index:9999;overflow:auto;padding:18px';
  pa.innerHTML = `<div class="no-print" style="display:flex;gap:8px;margin-bottom:14px;padding:10px;background:#FAF7F0;border:1.5px solid #141414"><button type="button" class="btn-green" id="dlJpgBtn">📸 Скачать JPEG</button><button type="button" class="btn-dark" onclick="window.print()">🖨 Печать / PDF</button><button type="button" class="btn-out" style="width:auto;margin:0" id="closePrevBtn">✕ Закрыть</button></div><div class="a4-hdr"><div><div style="font-size:13pt;font-weight:900">${ORG.name}</div><div style="font-size:8.5pt;line-height:1.35">ИНН ${ORG.inn} / КПП ${ORG.kpp} / ОГРН ${ORG.ogrn}<br>Адрес: ${ORG.addr}<br>Р/с ${ORG.acc} в ${ORG.bank}<br>БИК ${ORG.bik}, К/с ${ORG.corr}<br>Мед. лицензия: № ЛО-34-01-002390 (бессрочно)</div></div><div id="a4QrBox" style="padding:4px;border:1px solid #000"></div></div><h2 style="margin:6px 0;font-size:13pt">СЧЁТ НА ОПЛАТУ № ${invNum} от ${dateStr} г.</h2><div style="font-size:9.5pt;margin-bottom:6px"><b>Исполнитель:</b> ${ORG.name} (Лаборатория Dt. Arshak Petrosyan WORKSHOP, тел. 8 (917) 648-50-01)<br><b>Заказчик:</b> ${customer}<br>${extra ? `<b>Основание:</b> ${extra}` : ''}</div><table class="a4-tbl"><thead><tr><th>№</th><th>Код</th><th>Наименование работ / изделий</th><th>Кол-во</th><th>Цена, ₽</th><th>Сумма, ₽</th></tr></thead><tbody>${rowsHtml}</tbody></table><div style="text-align:right;font-size:11pt;margin:6px 0"><span style="font-size:9pt">${discLine}</span><b>Итого к оплате: ${total.toLocaleString('ru-RU')},00 руб.</b><br><span style="font-size:8.5pt">НДС не облагается на основании пп. 2 п. 2 ст. 149 НК РФ</span></div><div class="a4-sign"><div>Исполнитель: ООО «Стоматология «Прима» _____________</div><div>Заказчик: _________________ / __________________ /</div></div>`;

  const qrStr = buildGostQrText(invNum, dateStr, total);
  const qr = new QRCode($('a4QrBox'), { text: qrStr, width: 135, height: 135, correctLevel: QRCode.CorrectLevel.L });
  if (qr._oQRCode && qr._oQRCode.dataList[0].parsedData[0] === 239) {
    qr._oQRCode.dataList[0].parsedData.splice(0, 3);
    qr._oQRCode.dataCache = null;
    qr._oQRCode.make();
    qr._oDrawing.draw(qr._oQRCode);
    qr.makeImage();
  }
  $('dlJpgBtn').onclick = () => downloadInvoiceJpg(invNum, dateStr, customer, extra, orderItems, total, subTotal, discPct, discSum);
  $('closePrevBtn').onclick = () => { pa.style.display = 'none'; };
}

function generateAndPrintAct() {
  if (!orderItems.length) { alert('Добавьте хотя бы одну позицию в акт!'); return; }
  const invNum = localStorage.getItem('zakaz_inv_num') || '1';
  const dateStr = new Date().toLocaleDateString('ru-RU');
  const customer = $('pDoc').value.trim() || '_____________________________________';
  const patient = $('pId').value.trim() || '—';
  const { subTotal, discPct, discSum, total } = getOrderTotals();

  const rowsHtml = orderItems.map((it, i) => {
    const s = (Number(it.qty) || 0) * (Number(it.price) || 0);
    return `<tr><td style="text-align:center">${i + 1}</td><td>${it.name}</td><td style="text-align:center">${patient}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">${Number(it.price).toLocaleString('ru-RU')}</td><td style="text-align:right"><b>${s.toLocaleString('ru-RU')}</b></td></tr>`;
  }).join('');

  const discRow = discPct > 0 ? `<tr><td colspan="5" style="text-align:right">Скидка (${discPct}%):</td><td style="text-align:right">−${discSum.toLocaleString('ru-RU')}</td></tr><tr><td colspan="5" style="text-align:right"><b>ИТОГО СО СКИДКОЙ (НДС не облагается):</b></td><td style="text-align:right"><b>${total.toLocaleString('ru-RU')}</b></td></tr>` : '';
  const pa = $('printArea');
   pa.style.cssText = 'display:block;position:fixed;inset:0;background:#fff;z-index:9999;overflow:auto;padding:14px';
  pa.innerHTML = `<div class="no-print" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px;padding:10px;background:#FAF7F0;border:1.5px solid #141414"><label style="font-size:12px;font-weight:700">Предоплата, ₽: <input type="number" id="prepayInp" value="0" min="0" step="500" style="width:110px;padding:6px;border:1.5px solid #141414"></label><button type="button" class="btn-dark" style="width:auto" onclick="window.print()">🖨 Печать / PDF А4</button><button type="button" class="btn-out" style="width:auto;margin:0" id="closeActBtn">✕ Закрыть</button></div><div style="max-width:195mm;margin:0 auto;font-family:Arial,sans-serif;color:#000;font-size:8.5pt;line-height:1.3"><div style="border-bottom:1.5px solid #000;padding-bottom:6px;margin-bottom:6px"><div style="font-size:11.5pt;font-weight:900">Исполнитель: ${ORG.name}</div><div>Адрес: ${ORG.addr}</div><div>Лицензия: № ЛО-34-01-002390 (бессрочно) | Тел.: 8 (917) 648-50-01 | E-mail: dt.arshak3d@gmail.com</div></div><table style="width:100%;border-collapse:collapse;margin-bottom:6px;font-size:8.5pt"><tr><td style="width:55%;border:1px solid #000;padding:5px;vertical-align:top"><b>Заказчик:</b> ${customer}<br>Адрес: ________________________________________<br>ИНН/КПП: _____________________________________<br>Договор №: ____________________________________</td><td style="width:45%;border:1px solid #000;padding:5px;vertical-align:middle;text-align:center"><div style="font-size:11pt;font-weight:900">АКТ-НАКЛАДНАЯ № ${invNum}</div><div>от <b>${dateStr} г.</b></div><div style="font-size:8pt;margin-top:2px">приема-передачи выполненных ортопедических работ</div></td></tr></table><table class="a4-tbl" style="font-size:8.5pt;margin-bottom:6px"><thead><tr><th style="width:28px">№</th><th>Наименование выполненных работ (ортопедических конструкций)</th><th>Пациент (ID)</th><th style="width:48px">Кол-во (ед.)</th><th style="width:65px">Цена (руб.)</th><th style="width:75px">Сумма (руб.)</th></tr></thead><tbody>${rowsHtml}<tr><td colspan="5" style="text-align:right"><b>ИТОГО ПО ПРАЙСУ (НДС не облагается):</b></td><td style="text-align:right"><b>${subTotal.toLocaleString('ru-RU')}</b></td></tr>${discRow}<tr><td colspan="5" style="text-align:right">Внесено предоплаты:</td><td style="text-align:right" id="actPrepayCell">0</td></tr><tr><td colspan="5" style="text-align:right"><b>ОСТАТОК К ОПЛАТЕ:</b></td><td style="text-align:right"><b id="actRestCell">${total.toLocaleString('ru-RU')}</b></td></tr></tbody></table><div style="font-size:7.8pt;text-align:justify;margin-bottom:8px">Вышеперечисленные услуги выполнены в полном объеме, в согласованные сроки и полностью соответствуют требованиям Заказ-наряда. Заказчик обязуется осмотреть Изделие в течение 3 (трех) рабочих дней с даты фактического получения от курьера. В случае отсутствия мотивированного письменного отказа от подписания настоящего Акта в течение 3 (трех) рабочих дней, услуги считаются оказанными Исполнителем надлежащим образом, в полном объеме и принятыми Заказчиком без замечаний.</div><table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:8.5pt"><tr><td style="width:50%;border:1px solid #000;padding:6px"><b>От Исполнителя (${ORG.name}):</b><br><br>______________________ / М.П.</td><td style="width:50%;border:1px solid #000;padding:6px"><b>От Заказчика (Клиники):</b><br><br>Руководитель ______________ / ______________ / М.П.</td></tr></table><div style="text-align:center;font-size:8pt;letter-spacing:1px;margin:8px 0;border-top:1px dashed #000;padding-top:4px">- - - - - - - - - - - - - - - ✂ Линия отреза для курьера ✂ - - - - - - - - - - - - - - -</div><div style="text-align:center;font-weight:900;font-size:9pt">ОТРЫВНОЙ ТАЛОН КУРЬЕРСКОЙ ДОСТАВКИ</div><div style="text-align:center;font-size:7.5pt;margin-bottom:4px">(Подписывается администратором клиники-заказчика в момент передачи коробки и забирается курьером)</div><table style="width:100%;border-collapse:collapse;font-size:8pt"><tr><td style="width:50%;border:1px solid #000;padding:4px">Клиника-заказчик: <b>${customer}</b></td><td style="width:50%;border:1px solid #000;padding:4px">Номер договора: ___________________________</td></tr><tr><td style="border:1px solid #000;padding:4px">Изделия по Заказ-нарядам №: <b>${invNum}</b> (Пациент: ${patient})</td><td style="border:1px solid #000;padding:4px">Комплектация (коробки/модели): ____________</td></tr><tr><td style="border:1px solid #000;padding:4px">Груз принял уполномоченный сотрудник клиники:<br>Должность: _________________________________<br>Расшифровка ФИО: ___________ / ___________ /</td><td style="border:1px solid #000;padding:4px">Подпись: ___________________________________<br>Дата: «___» ____________ 202__ г. &nbsp; Время: _____</td></tr></table></div>`;

  $('prepayInp').oninput = e => {
    const pre = Math.max(0, Number(e.target.value) || 0);
    $('actPrepayCell').textContent = pre.toLocaleString('ru-RU');
    $('actRestCell').textContent = Math.max(0, total - pre).toLocaleString('ru-RU');
  };
  $('closeActBtn').onclick = () => { pa.style.display = 'none'; };
}

if ($('topActTab')) $('topActTab').onclick = generateAndPrintAct;

