function drawDirectGostQr(ctx, text, boxX, boxY, boxSize) {
  if (typeof QRCode === 'undefined') return;
  const tmp = document.createElement('div');
  const qr = new QRCode(tmp, { text, width: boxSize, height: boxSize, correctLevel: QRCode.CorrectLevel.L });
  const mod = qr._oQRCode;
  if (!mod) return;
  if (mod.dataList && mod.dataList[0] && mod.dataList[0].parsedData[0] === 239) {
    mod.dataList[0].parsedData.splice(0, 3);
    mod.dataCache = null;
    mod.make();
  }
  const count = mod.getModuleCount();
  const cell = boxSize / count;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(boxX - 10, boxY - 10, boxSize + 20, boxSize + 20);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(boxX - 10, boxY - 10, boxSize + 20, boxSize + 20);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < count; r++) {
    for (let col = 0; col < count; col++) {
      if (mod.isDark(r, col)) {
        ctx.fillRect(Math.floor(boxX + col * cell), Math.floor(boxY + r * cell), Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
}

function buildDocJpgBase64(docTitle, invNum, dateStr, customer, extra, items, total, subTotal, discPct, discSum) {
  const c = document.createElement('canvas');
  c.width = 1240; c.height = 1754;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#000000';

  const wrap = (txt, x, y, maxW, lh) => {
    const words = String(txt).split(' ');
    let line = '';
    for (const w of words) {
      const test = line + w + ' ';
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = w + ' '; y += lh; }
      else line = test;
    }
    ctx.fillText(line, x, y);
    return y + lh;
  };

  ctx.font = 'bold 28px Arial';
  ctx.fillText(ORG.name, 70, 90);
  ctx.font = '20px Arial';
  let y = 128;
  [
    `ИНН ${ORG.inn} / КПП ${ORG.kpp} / ОГРН ${ORG.ogrn}`,
    `Адрес: ${ORG.addr}`,
    `Р/с ${ORG.acc} в ${ORG.bank}`,
    `БИК ${ORG.bik}, К/с ${ORG.corr}`,
    `Мед. лицензия: № ЛО-34-01-002390 (бессрочно)`
  ].forEach(l => { ctx.fillText(l, 70, y); y += 28; });

  if (docTitle.startsWith('СЧЁТ') && typeof buildGostQrText === 'function') {
    drawDirectGostQr(ctx, buildGostQrText(invNum, dateStr, total), 940, 75, 220);
  }

  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(70, 325); ctx.lineTo(1170, 325); ctx.stroke();

  ctx.font = 'bold 30px Arial';
  ctx.fillText(`${docTitle} № ${invNum} от ${dateStr} г.`, 70, 375);

  ctx.font = '21px Arial';
  y = wrap(`Исполнитель: ${ORG.name} (Dt. Arshak Petrosyan WORKSHOP, тел. 8 (917) 648-50-01)`, 70, 415, 1100, 28);
  y = wrap(`Заказчик: ${customer}`, 70, y, 1100, 28);
  if (extra) y = wrap(`Основание: ${extra}`, 70, y, 1100, 28);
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
    const endY = wrap(it.name, 235, y + 26, 590, 24);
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
  ctx.font = 'bold 26px Arial';
  ctx.fillText(`Итого: ${total.toLocaleString('ru-RU')},00 руб.`, 740, y);
  y += 30;
  ctx.font = '19px Arial';
  ctx.fillText('НДС не облагается на основании пп. 2 п. 2 ст. 149 НК РФ', 630, y);

  y += 65;
  ctx.font = '20px Arial';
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
