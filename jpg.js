function drawDirectGostQr(ctx, text, boxX, boxY, boxSize) {
  if (typeof QRCode === 'undefined') return;
  const tmp = document.createElement('div');
  const qr = new QRCode(tmp, { text, width: boxSize, height: boxSize, correctLevel: QRCode.CorrectLevel.L });
  const mod = qr._oQRCode;
  if (!mod) return;
  if (mod.dataList && mod.dataList[0] && mod.dataList[0].parsedData[0] === 239) {
    mod.dataList[0].parsedData.splice(0, 3);
    mod.dataCache = null; mod.make();
  }
  const count = mod.getModuleCount();
  const cell = boxSize / count;
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(boxX - 10, boxY - 10, boxSize + 20, boxSize + 20);
  ctx.strokeStyle = '#000000'; ctx.lineWidth = 1.5; ctx.strokeRect(boxX - 10, boxY - 10, boxSize + 20, boxSize + 20);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < count; r++) {
    for (let col = 0; col < count; col++) {
      if (mod.isDark(r, col)) ctx.fillRect(Math.floor(boxX + col * cell), Math.floor(boxY + r * cell), Math.ceil(cell), Math.ceil(cell));
    }
  }
}

function wrapJpgText(ctx, txt, x, y, maxW, lh) {
  const words = String(txt).split(' ');
  let line = '';
  for (const w of words) {
    const test = line + w + ' ';
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = w + ' '; y += lh; }
    else line = test;
  }
  ctx.fillText(line, x, y);
  return y + lh;
}

function buildActJpgBase64(invNum, dateStr, customer, patient, items, total, subTotal, discPct, discSum) {
  const c = document.createElement('canvas'); c.width = 1240; c.height = 1754;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = '#000000';
  const prepay = discPct > 0 ? total : 0;
  const rest = Math.max(0, total - prepay);

  ctx.font = 'bold 24px Arial'; ctx.fillText(`Исполнитель: ${ORG.name}`, 60, 65);
  ctx.font = '18px Arial';
  ctx.fillText(`Адрес: ${ORG.addr}`, 60, 92);
  ctx.fillText(`Лицензия: № ЛО-34-01-002390 (бессрочно) | Тел.: 8 (917) 648-50-01 | E-mail: dt.arshak3d@gmail.com`, 60, 116);
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(60, 130); ctx.lineTo(1180, 130); ctx.stroke();

  ctx.lineWidth = 1.5; ctx.strokeRect(60, 142, 620, 118); ctx.strokeRect(680, 142, 500, 118);
  ctx.font = 'bold 18px Arial'; ctx.fillText(`Заказчик: ${customer}`, 72, 168);
  ctx.font = '17px Arial';
  ctx.fillText('Адрес: _____________________________________________', 72, 194);
  ctx.fillText('ИНН/КПП: _________________________________________', 72, 220);
  ctx.fillText('Договор №: ________________________________________', 72, 246);

  ctx.font = 'bold 24px Arial'; ctx.fillText(`АКТ-НАКЛАДНАЯ № ${invNum}`, 785, 182);
  ctx.font = '19px Arial'; ctx.fillText(`от ${dateStr} г.`, 865, 212);
  ctx.font = '16px Arial'; ctx.fillText('приема-передачи выполненных ортопедических работ', 715, 240);

  let y = 275;
  ctx.fillStyle = '#EEEEEE'; ctx.fillRect(60, y, 1120, 40); ctx.fillStyle = '#000000'; ctx.strokeRect(60, y, 1120, 40);
  ctx.font = 'bold 17px Arial';
  ctx.fillText('№', 72, y + 26); ctx.fillText('Наименование выполненных работ', 120, y + 26);
  ctx.fillText('Пациент', 660, y + 26); ctx.fillText('Кол', 845, y + 26);
  ctx.fillText('Цена, ₽', 920, y + 26); ctx.fillText('Сумма, ₽', 1045, y + 26);
  y += 40;
  ctx.font = '17px Arial';
  items.forEach((it, i) => {
    const s = (Number(it.qty) || 0) * (Number(it.price) || 0);
    const sy = y;
    const ey = wrapJpgText(ctx, it.name, 120, y + 24, 520, 22);
    const h = Math.max(36, ey - sy + 4);
    ctx.strokeRect(60, sy, 1120, h);
    ctx.fillText(String(i + 1), 72, sy + 24);
    ctx.fillText(String(patient || '—').slice(0, 16), 660, sy + 24);
    ctx.fillText(String(it.qty), 855, sy + 24);
    ctx.fillText(Number(it.price).toLocaleString('ru-RU'), 920, sy + 24);
    ctx.fillText(s.toLocaleString('ru-RU'), 1045, sy + 24);
    y += h;
  });

  const sumRows = [
    ['ИТОГО ПО ПРАЙСУ (НДС не облагается):', `${subTotal.toLocaleString('ru-RU')} руб.`, true],
    ...(discPct > 0 ? [[`Скидка за предоплату (${discPct}%):`, `−${discSum.toLocaleString('ru-RU')} руб.`, false], ['ИТОГО СО СКИДКОЙ (НДС не облагается):', `${total.toLocaleString('ru-RU')} руб.`, true]] : []),
    ['Внесено предоплаты (оплачено):', prepay > 0 ? `${prepay.toLocaleString('ru-RU')} руб.` : '0 руб.', false],
    ['ОСТАТОК К ОПЛАТЕ:', rest === 0 && prepay > 0 ? '0 (Оплачено 100%)' : `${rest.toLocaleString('ru-RU')} руб.`, true]
  ];
  sumRows.forEach(([lbl, val, bold]) => {
    ctx.strokeRect(60, y, 1120, 32);
    ctx.font = bold ? 'bold 17px Arial' : '17px Arial';
    ctx.fillText(lbl, 520, y + 22); ctx.fillText(val, 970, y + 22);
    y += 32;
  });

  y += 18; ctx.font = '15px Arial';
  y = wrapJpgText(ctx, 'Вышеперечисленные услуги выполнены в полном объеме, в согласованные сроки и полностью соответствуют требованиям Заказ-наряда. Заказчик обязуется осмотреть Изделие в течение 3 (трех) рабочих дней с даты фактического получения от курьера. В случае отсутствия мотивированного письменного отказа в течение 3 рабочих дней услуги считаются принятыми без замечаний.', 60, y, 1120, 20);

  y += 10;
  ['От Исполнителя (' + ORG.name + '):', 'От Заказчика (Клиники):'].forEach(side => {
    ctx.strokeRect(60, y, 1120, 74);
    ctx.font = 'bold 17px Arial'; ctx.fillText(side, 72, y + 24);
    ctx.font = '16px Arial'; ctx.fillText('Должность: _______________________   Подпись: ___________________   Расшифровка ФИО: _____________________   М.П.', 72, y + 58);
    y += 80;
  });

  y += 12; ctx.font = '16px Arial';
  ctx.fillText('- - - - - - - - - - - - - - - - - - - - - - - - ✂ Линия отреза для курьера ✂ - - - - - - - - - - - - - - - - - - - - - - - -', 130, y);
  y += 26; ctx.font = 'bold 18px Arial'; ctx.fillText('ОТРЫВНОЙ ТАЛОН КУРЬЕРСКОЙ ДОСТАВКИ', 420, y);
  y += 22; ctx.font = '15px Arial'; ctx.fillText('(Подписывается администратором клиники-заказчика в момент передачи коробки и забирается курьером)', 240, y);
  y += 12;
  ctx.strokeRect(60, y, 560, 34); ctx.strokeRect(620, y, 560, 34);
  ctx.font = '16px Arial'; ctx.fillText(`Клиника-заказчик: ${customer}`, 72, y + 23); ctx.fillText('Номер договора: _________________________', 632, y + 23);
  y += 34; ctx.strokeRect(60, y, 560, 34); ctx.strokeRect(620, y, 560, 34);
  ctx.fillText(`Изделия по Заказ-нарядам №: ${invNum} (${patient || '—'})`, 72, y + 23); ctx.fillText('Комплектация (коробки/модели): __________', 632, y + 23);
  y += 34; ctx.strokeRect(60, y, 560, 66); ctx.strokeRect(620, y, 560, 66);
  ctx.fillText('Груз принял уполномоченный сотрудник клиники:', 72, y + 22); ctx.fillText('Подпись: _______________________________', 632, y + 24);
  ctx.fillText('ФИО / Должность: __________________________', 72, y + 50); ctx.fillText('Дата: «___» _________ 202__ г.  Время: ____', 632, y + 52);

  return c.toDataURL('image/jpeg', 0.92);
}
function buildDocJpgBase64(docTitle, invNum, dateStr, customer, extra, items, total, subTotal, discPct, discSum) {
  if (docTitle.startsWith('АКТ')) {
    const patOnly = String(extra || '').replace(/^Пациент:\s*/i, '').split('|')[0].trim();
    return buildActJpgBase64(invNum, dateStr, customer, patOnly, items, total, subTotal, discPct, discSum);
  }
  const c = document.createElement('canvas'); c.width = 1240; c.height = 1754;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = '#000000';

  ctx.font = 'bold 28px Arial'; ctx.fillText(ORG.name, 70, 90);
  ctx.font = '20px Arial'; let y = 128;
  [
    `ИНН ${ORG.inn} / КПП ${ORG.kpp} / ОГРН ${ORG.ogrn}`, `Адрес: ${ORG.addr}`,
    `Р/с ${ORG.acc} в ${ORG.bank}`, `БИК ${ORG.bik}, К/с ${ORG.corr}`,
    `Мед. лицензия: № ЛО-34-01-002390 (бессрочно)`
  ].forEach(l => { ctx.fillText(l, 70, y); y += 28; });

  if (typeof buildGostQrText === 'function') {
    drawDirectGostQr(ctx, buildGostQrText(invNum, dateStr, total), 940, 75, 220);
  }

  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(70, 325); ctx.lineTo(1170, 325); ctx.stroke();
  ctx.font = 'bold 30px Arial'; ctx.fillText(`СЧЁТ НА ОПЛАТУ № ${invNum} от ${dateStr} г.`, 70, 375);

  ctx.font = '21px Arial';
  y = wrapJpgText(ctx, `Исполнитель: ${ORG.name} (Dt. Arshak Petrosyan WORKSHOP, тел. 8 (917) 648-50-01)`, 70, 415, 1100, 28);
  y = wrapJpgText(ctx, `Заказчик: ${customer}`, 70, y, 1100, 28);
  if (extra) y = wrapJpgText(ctx, `Основание: ${extra}`, 70, y, 1100, 28);
  y += 15;

  ctx.fillStyle = '#EEEEEE'; ctx.fillRect(70, y, 1100, 42);
  ctx.fillStyle = '#000000'; ctx.lineWidth = 1.5; ctx.strokeRect(70, y, 1100, 42);
  ctx.font = 'bold 19px Arial';
  ctx.fillText('№', 82, y + 28); ctx.fillText('Код', 135, y + 28); ctx.fillText('Наименование работ / изделий', 235, y + 28);
  ctx.fillText('Кол', 845, y + 28); ctx.fillText('Цена, ₽', 925, y + 28); ctx.fillText('Сумма, ₽', 1050, y + 28);
  y += 42;

  ctx.font = '19px Arial';
  items.forEach((it, i) => {
    const s = (Number(it.qty) || 0) * (Number(it.price) || 0);
    const startY = y;
    const endY = wrapJpgText(ctx, it.name, 235, y + 26, 590, 24);
    const h = Math.max(40, endY - startY + 6);
    ctx.strokeRect(70, startY, 1100, h);
    ctx.fillText(String(i + 1), 82, startY + 26); ctx.fillText(it.code, 135, startY + 26);
    ctx.fillText(String(it.qty), 855, startY + 26); ctx.fillText(Number(it.price).toLocaleString('ru-RU'), 925, startY + 26);
    ctx.fillText(s.toLocaleString('ru-RU'), 1050, startY + 26);
    y += h;
  });

  y += 38;
  if (discPct > 0) {
    ctx.font = '20px Arial';
    ctx.fillText(`По прайсу: ${subTotal.toLocaleString('ru-RU')} руб. | Скидка ${discPct}%: −${discSum.toLocaleString('ru-RU')} руб.`, 580, y);
    y += 32;
  }
  ctx.font = 'bold 26px Arial'; ctx.fillText(`Итого к оплате: ${total.toLocaleString('ru-RU')},00 руб.`, 710, y);
  y += 30; ctx.font = '19px Arial'; ctx.fillText('НДС не облагается на основании пп. 2 п. 2 ст. 149 НК РФ', 630, y);

  y += 65; ctx.font = '20px Arial';
  ctx.fillText(`Исполнитель (${ORG.name}): ______________________ / ____________________ /  М.П.`, 70, y);
  y += 55;
  ctx.fillText(`Заказчик: _______________________________________ / ____________________ /  М.П.`, 70, y);

  return c.toDataURL('image/jpeg', 0.92);
}

function downloadInvoiceJpg(invNum, dateStr, customer, extra, items, total, subTotal, discPct, discSum) {
  const a = document.createElement('a');
  a.download = `Счет_${invNum}_${dateStr}.jpg`;
  a.href = buildDocJpgBase64('СЧЁТ НА ОПЛАТУ', invNum, dateStr, customer, extra, items, total, subTotal, discPct, discSum);
  a.click();
}
