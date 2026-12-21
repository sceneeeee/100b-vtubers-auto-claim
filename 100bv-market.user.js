// ==UserScript==
// @name         100B VTubers 市场自动领包
// @namespace    local.100bv.market
// @version      1.0.0
// @description  进入简体中文市场后自动检查，之后每 5 分钟依次点击可领取的卡包。点右下角暂停或恢复。
// @match        https://laplace.live/100bv*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  const interval = 5 * 60 * 1000;
  const key = 'local.100bv.market.paused';
  const compact = el => (el?.innerText || '').replace(/\s+/g, '');
  const id = 'local-100bv-market-switch';
  if (document.getElementById(id)) return;

  function market() {
    if (!/^\/100bv\/?$/.test(location.pathname)) return;
    return [...document.querySelectorAll('main section')].find(s =>
      compact(s.querySelector('header h2')) === '市场' && s.getClientRects().length &&
      s.querySelector('h3') && s.querySelector('button'));
  }

  function eligible(section) {
    const result = [];
    for (const b of section.querySelectorAll('button')) {
      if (!b.getClientRects().length || b.matches(':disabled') ||
          b.closest('[inert],[aria-disabled="true"],[aria-hidden="true"]') ||
          getComputedStyle(b).visibility !== 'visible' || getComputedStyle(b).pointerEvents === 'none' ||
          !/^(免费)?领取$/.test(compact(b))) continue;
      const card = b.parentElement;
      const name = compact(card.querySelector('h3'));
      if (!/包(?:[×xX]\d+)?$/.test(name) || card.querySelectorAll('button').length !== 1) continue;
      const text = compact(card);
      if (/已领取|解锁|后可再领|冷却|购买|兑换|消耗|支付|付费|金币|钻石|[¥￥$]/.test(text)) continue;
      if (!/\d+张卡/.test(text) && !/^基础包(?:[×xX]\d+)?$/.test(name)) continue;
      result.push({b, name});
    }
    return result;
  }

  const ui = document.createElement('button');
  ui.id = id;
  ui.type = 'button';
  ui.style.cssText = 'position:fixed;right:12px;bottom:88px;z-index:99999;padding:8px 12px;border:1px solid #73bcac;border-radius:10px;background:#132521;color:#def8f1;font:13px/1.5 system-ui;cursor:pointer;box-shadow:0 2px 10px #0003';
  ui.hidden = true;
  document.body.appendChild(ui);
  let paused = sessionStorage.getItem(key) === '1';
  let next = 0, busy = false, generation = 0;
  let last = '';
  const clock = ms => new Date(ms).toLocaleTimeString('zh-CN', {hour12: false});
  function render() {
    ui.hidden = !market();
    if (ui.hidden) return;
    const label = paused ? '自动领包已暂停 · 点击恢复' : busy ? '正在检查卡包 · 暂停' :
      '自动领包 · ' + (next ? '下次 ' + clock(next) : '等待检查') + ' · 暂停';
    if (ui.textContent !== label) ui.textContent = label;
    ui.title = last || '只点击市场中可用的领取按钮';
  }

  async function check() {
    render();
    if (ui.hidden || paused || busy || Date.now() < next) return;
    if (document.querySelector('dialog[open],[aria-modal="true"]')) return;
    busy = true;
    const run = generation;
    const clicked = new Set();
    try {
      render();
      while (!paused && run === generation && clicked.size < 8) {
        const section = market();
        if (!section || document.querySelector('dialog[open],[aria-modal="true"]')) break;
        const item = eligible(section).find(x => !clicked.has(x.name));
        if (!item) break;
        clicked.add(item.name);
        item.b.click();
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      last = clock(Date.now()) + ' · ' + (clicked.size ?
        '已点击 ' + [...clicked].join('、') + '，到账以网页为准' : '没有可领取的卡包');
      console.info('[100BV]', last);
    } finally {
      busy = false;
      next = run === generation ? Date.now() + interval : 0;
      render();
    }
  }

  ui.addEventListener('click', () => {
    paused = !paused;
    sessionStorage.setItem(key, paused ? '1' : '0');
    generation++;
    next = 0;
    check();
  });
  // 等待单页应用渲染市场，后台标签被限速后在返回时补查。
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 3000);
  check();
})();
