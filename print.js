function buildGostQrText(invNum, dateStr, totalRub) {
  const sumKop = Math.round((Number(totalRub) || 0) * 100);
  const cleanName = ORG.name.replace(/[«»]/g, '"');
  const purpose = `Оплата по счету N${invNum} от ${dateStr} за услуги по изготовлению ортопедических конструкций. Без НДС`;
  return ['ST00012', `Name=${cleanName}`, `PersonalAcc=${ORG.acc}`, `BankName=${ORG.bank}`, `BIC=${ORG.bik}`, `CorrespAcc=${ORG.corr}`, `PayeeINN=${ORG.inn}`, `KPP=${ORG.kpp}`, `Sum=${sumKop}`, `Purpose=${purpose}`].join('|');
}

function closePrintOverlay() {
  const pa = $('printArea');
  if (pa) { pa.style.display = 'none'; pa.innerHTML = ''; }
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closePrintOverlay(); });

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
  const signBlock = `<div style="margin-top:22px;font-size:10pt;line-height:2.2">` +
    `<div><b>Исполнитель (${ORG.name}):</b> _________________________ / _______________________ / &nbsp; <b>М.П.</b></div>` +
    `<div style="font-size:7.5pt;color:#555;line-height:1;margin:-6px 0 10px 235px">(должность, подпись) &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; (расшифровка ФИО)</div>` +
    `<div><b>Заказчик:</b> ____________________________________________ / _______________________ / &nbsp; <b>М.П.</b></div>` +
    `<div style="font-size:7.5pt;color:#555;line-height:1;margin:-6px 0 0 110px">(должность, подпись) &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; (расшифровка ФИО)</div></div>`;

  const pa = $('printArea');
  pa.style.cssText = 'display:block;position:fixed;inset:0;background:#fff;z-index:9999;overflow:auto;padding:0 14px 18px';
  pa.innerHTML = `<div class="no-print" style="position:sticky;top:0;z-index:10;display:flex;flex-wrap:wrap;gap:8px;margin:0 -14px 14px;padding:10px 14px;background:#FAF7F0;border-bottom:2px solid #141414"><button type="button" class="btn-out" style="width:auto;margin:0;font-weight:900" id="closePrevBtn">← Назад</button><button type="button" class="btn-green" style="width:auto" id="dlJpgBtn">📸 Скачать JPEG</button><button type="button" class="btn-dark" style="width:auto" onclick="window.print()">🖨 Печать / PDF</button><button type="button" class="btn-out" style="width:auto;margin:0" id="toActBtn">📋 Акт-накладная</button></div><div class="a4-hdr"><div><div style="font-size:13pt;font-weight:900">${ORG.name}</div><div style="font-size:8.5pt;line-height:1.35">ИНН ${ORG.inn} / КПП ${ORG.kpp} / ОГРН ${ORG.ogrn}<br>Адрес: ${ORG.addr}<br>Р/с ${ORG.acc} в ${ORG.bank}<br>БИК ${ORG.bik}, К/с ${ORG.corr}<br>Мед. лицензия: № ЛО-34-01-002390 (бессрочно)</div></div><div id="a4QrBox" style="padding:4px;border:1px solid #000"></div></div><h2 style="margin:6px 0;font-size:13pt">СЧЁТ НА ОПЛАТУ № ${invNum} от ${dateStr} г.</h2><div style="font-size:9.5pt;margin-bottom:6px"><b>Исполнитель:</b> ${ORG.name} (Лаборатория Dt. Arshak Petrosyan WORKSHOP, тел. 8 (917) 648-50-01)<br><b>Заказчик:</b> ${customer}<br>${extra ? `<b>Основание:</b> ${extra}` : ''}</div><table class="a4-tbl"><thead><tr><th>№</th><th>Код</th><th>Наименование работ / изделий</th><th>Кол-во</th><th>Цена, ₽</th><th>Сумма, ₽</th></tr></thead><tbody>${rowsHtml}</tbody></table><div style="text-align:right;font-size:11pt;margin:6px 0"><span style="font-size:9pt">${discLine}</span><b>Итого к оплате: ${total.toLocaleString('ru-RU')},00 руб.</b><br><span style="font-size:8.5pt">НДС не облагается на основании пп. 2 п. 2 ст. 149 НК РФ</span></div>${signBlock}`;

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
  $('closePrevBtn').onclick = closePrintOverlay;
  $('toActBtn').onclick = () => { if (typeof generateAndPrintAct === 'function') generateAndPrintAct(); };
}
