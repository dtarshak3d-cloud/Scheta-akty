(function() {
  const pane = document.getElementById('tabPrice');
  if (!pane || typeof PRICE === 'undefined') return;

  const groups = [
    ['1', '1. Несъёмные конструкции'],
    ['2', '2. Съёмные конструкции'],
    ['3', '3. Бюгельные конструкции'],
    ['4', '4. Конструкции на имплантатах'],
    ['5', '5. Модели (гипсовые и 3D-печатные)']
  ];

  function buildTables(filter = '', compact = false) {
    const q = filter.trim().toLowerCase();
    const fs = compact ? '8.5pt' : '12px';
    const pad = compact ? '2px 5px' : '5px 6px';
    return groups.map(([pref, title]) => {
      const rows = PRICE.filter(p => p[0].startsWith(pref + '.') && (!q || p[1].toLowerCase().includes(q) || p[0].includes(q)));
      if (!rows.length) return '';
      const trs = rows.map(([c, n, pr]) => `<tr style="break-inside:avoid"><td style="width:44px;padding:${pad};text-align:center">${c}</td><td style="padding:${pad}">${n}</td><td style="width:74px;padding:${pad};text-align:right;white-space:nowrap"><b>${pr.toLocaleString('ru-RU')} ₽</b></td></tr>`).join('');
      return `<div style="break-inside:avoid-page"><h4 style="margin:${compact ? '7px 0 2px' : '12px 0 4px'};font-size:${compact ? '9pt' : '12px'};text-transform:uppercase">${title}</h4><table class="a4-tbl" style="width:100%;font-size:${fs};border-collapse:collapse"><tbody>${trs}</tbody></table></div>`;
    }).join('');
  }

  pane.innerHTML = `<div class="card"><div class="card-head"><span>Актуальный прайс-лист</span><button type="button" class="btn-dark" style="width:auto;padding:6px 12px" id="printPriceBtn">🖨 Печать / PDF</button></div><input id="priceSearchInp" placeholder="Быстрый поиск по прайсу (например: циркон, модель, винир)..." style="margin-bottom:6px"><div id="priceListView">${buildTables()}</div></div>`;

  document.getElementById('priceSearchInp').oninput = e => {
    document.getElementById('priceListView').innerHTML = buildTables(e.target.value);
  };

  document.getElementById('printPriceBtn').onclick = () => {
    const pa = document.getElementById('printArea');
    pa.style.cssText = 'display:block;position:fixed;inset:0;background:#fff;z-index:9999;overflow:auto;padding:0 14px 18px';
    pa.innerHTML = `<style>@media print{#printArea{position:static!important;overflow:visible!important;padding:0!important}}</style>` +
      `<div class="no-print" style="position:sticky;top:0;z-index:10;display:flex;gap:8px;margin:0 -14px 12px;padding:10px 14px;background:#FAF7F0;border-bottom:2px solid #141414"><button type="button" class="btn-out" style="width:auto;margin:0;font-weight:900" onclick="document.getElementById('printArea').style.display='none'">← Назад</button><button type="button" class="btn-dark" style="width:auto" onclick="window.print()">🖨 Печать / Сохранить PDF</button></div>` +
      `<div style="max-width:190mm;margin:0 auto;font-family:Arial,sans-serif;color:#000">` +
      `<div style="border-bottom:2px solid #000;padding-bottom:5px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:flex-end;gap:12px">` +
      `<div><div style="font-size:13pt;font-weight:900">Dt. Arshak Petrosyan WORKSHOP</div><div style="font-size:8pt">${ORG.name} | ИНН ${ORG.inn} | Лицензия ${ORG.lic}</div></div>` +
      `<div style="text-align:right;font-size:8.5pt;white-space:nowrap;flex-shrink:0"><b>+7 919 544-48-88<br>+7 917 648-50-01</b></div></div>` +
      `<div style="text-align:center;font-size:10.5pt;font-weight:900;margin:4px 0">ПРАЙС-ЛИСТ НА ЗУБОТЕХНИЧЕСКИЕ РАБОТЫ (от ${new Date().toLocaleDateString('ru-RU')} г.)</div>` +
      `${buildTables('', true)}` +
      `<div style="font-size:7.5pt;margin-top:6px">НДС не облагается на основании пп. 2 п. 2 ст. 149 НК РФ.</div></div>`;
  };
})();
