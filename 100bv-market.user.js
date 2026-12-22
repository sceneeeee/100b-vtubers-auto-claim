// ==UserScript==
// @name         100B VTubers 市场自动领包
// @namespace    local.100bv.market
// @version      1.1.1
// @description  主页开包时也能自动领包。每 5 分钟检查一次，显示实时倒计时，支持暂停。
// @match        https://laplace.live/100bv*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  const helperName = 'local100bvMarketHelper';
  if (window.top !== window || window.name === helperName || location.hash === '#100bv-market-helper') return;

  const interval = 5 * 60 * 1000;
  const key = 'local.100bv.market.paused';
  const id = 'local-100bv-market-switch';
  const compact = el => (el?.innerText || '').replace(/\s+/g, '');
  const inGame = doc => doc?.location?.origin === location.origin && /^\/100bv\/?$/.test(doc.location.pathname);
  if (!inGame(document) || document.getElementById(id)) return;

  function market(doc) {
    return [...doc.querySelectorAll('main section')].find(s =>
      compact(s.querySelector('header h2')) === '市场' && s.getClientRects().length &&
      s.querySelector('h3') && s.querySelector('button'));
  }

  function eligible(section) {
    const view = section.ownerDocument.defaultView;
    const result = [];
    for (const b of section.querySelectorAll('button')) {
      if (!b.getClientRects().length || b.matches(':disabled') ||
          b.closest('[inert],[aria-disabled="true"],[aria-hidden="true"]') ||
          view.getComputedStyle(b).visibility !== 'visible' || view.getComputedStyle(b).pointerEvents === 'none' ||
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
  ui.style.fontVariantNumeric = 'tabular-nums';
  document.body.appendChild(ui);

  const fallback = document.createElement('button');
  fallback.type = 'button';
  fallback.style.cssText = ui.style.cssText + ';bottom:134px';
  fallback.textContent = '启用备用市场标签页';
  fallback.hidden = true;
  document.body.appendChild(fallback);

  let paused = sessionStorage.getItem(key) === '1';
  let next = 0, running = false, generation = 0;
  let status = '', last = '', problem = '';
  let helper = null, allowFallback = false;
  const pad = n => String(n).padStart(2, '0');
  function remaining() {
    const seconds = Math.max(0, Math.ceil((next - Date.now()) / 1000));
    return pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60);
  }

  function render() {
    ui.hidden = !inGame(document);
    fallback.hidden = ui.hidden || paused || running || !allowFallback || !!market(document);
    const state = running ? status : problem ? problem + ' · ' + remaining() + ' 后重试' :
      next > Date.now() ? remaining() + ' 后检查' : '等待检查';
    const label = paused ? '自动领包已暂停 · 点击恢复' : '自动领包 · ' + state + ' · 暂停';
    if (ui.textContent !== label) ui.textContent = label;
    ui.title = last || '仅领取简体中文市场中的免费卡包';
  }

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const blocked = doc => doc.querySelector('dialog[open],[aria-modal="true"]');
  const active = run => run === generation && !paused && inGame(document);

  // 主页的领包按钮已卸载。只在独立的同源页面内导航，绝不切换玩家的页面。
  async function prepare(run, context) {
    if (market(document)) return document;
    if (helper && !helper.closed) {
      context.tab = helper;
    } else {
      const frame = document.createElement('iframe');
      frame.title = '100B VTubers 后台市场';
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position:fixed;left:-1200px;top:0;width:960px;height:800px;opacity:0;pointer-events:none;border:0';
      frame.src = location.origin + location.pathname + location.search;
      context.frame = frame;
      document.body.appendChild(frame);
    }

    let lastNav = -Infinity;
    for (let i = 0; i < 60 && active(run); i++) {
      if (market(document)) return document;
      const doc = context.frame ? context.frame.contentDocument : context.tab.document;
      if (doc && inGame(doc) && !blocked(doc)) {
        if (market(doc)) {
          await sleep(500);
          if (!active(run)) return;
          if (inGame(doc) && market(doc)) return doc;
          continue;
        }
        // 有包可领时，按钮内的 <small> 数字角标会让 innerText 变成“市场\n1”。
        const nav = [...doc.querySelectorAll('main nav button')]
          .find(b => /^市场(?:\d+\+?)?$/.test(compact(b)));
        if (nav && !nav.disabled && nav.getAttribute('aria-current') !== 'page' &&
            Date.now() - lastNav >= 3000) {
          lastNav = Date.now();
          nav.click();
        }
      }
      await sleep(350);
    }
    if (active(run)) throw new Error('后台市场未就绪');
  }

  async function check() {
    render();
    if (ui.hidden || paused || running) return;
    if (Date.now() < next && !(allowFallback && market(document))) return;
    if (market(document) && blocked(document)) return;

    running = true;
    const run = generation;
    const context = {};
    const clicked = new Set();
    let delay = interval;
    try {
      status = '正在加载市场';
      problem = '';
      allowFallback = false;
      render();
      const doc = await prepare(run, context);
      if (!active(run) || !doc) return;
      status = '正在检查卡包';
      render();
      while (active(run) && clicked.size < 8) {
        // 切出市场或出现确认框时，绝不点击另一个页面的按钮。
        const section = inGame(doc) && market(doc);
        if (!section || blocked(doc)) {
          delay = 5000;
          break;
        }
        const item = eligible(section).find(x => !clicked.has(x.name));
        if (!item) break;
        clicked.add(item.name);
        item.b.click();
        // 给游戏时间确认领取，避免最后一次点击刚发出就卸载页面。
        await sleep(1000);
        for (let i = 0; i < 8 && active(run); i++) {
          if (!item.b.isConnected || compact(item.b) === '已领取' ||
              /后可再领|冷却/.test(compact(item.b.parentElement))) break;
          await sleep(500);
        }
      }
      last = new Date().toLocaleTimeString('zh-CN', {hour12: false}) + ' · ' +
        (clicked.size ? '已点击 ' + [...clicked].join('、') + '，到账以游戏为准' : '没有可领取的卡包');
      console.info('[100BV]', last);
    } catch (error) {
      if (active(run)) {
        allowFallback = !market(document);
        problem = allowFallback ? '市场加载失败' : '检查失败';
        delay = 60000;
        last = allowFallback ? '可启用备用标签页，或进入市场直接检查' : '请检查市场页是否加载完成';
        console.warn('[100BV]', error);
      }
    } finally {
      context.frame?.remove();
      next = generation === run ? Date.now() + delay : 0;
      running = false;
      render();
    }
  }

  ui.addEventListener('click', () => {
    paused = !paused;
    generation++;
    sessionStorage.setItem(key, paused ? '1' : '0');
    problem = '';
    allowFallback = false;
    next = 0;
    check();
  });

  // 仅当内嵌加载失败且用户主动点击时，才打开备用页。
  fallback.addEventListener('click', () => {
    if (running || paused || !inGame(document)) return;
    helper = window.open(location.origin + location.pathname + location.search + '#100bv-market-helper', helperName);
    if (!helper) {
      problem = '备用页被拦截';
      last = '请允许本站打开备用标签页，或手动进入市场';
      render();
      return;
    }
    next = 0;
    check();
  });

  // 直接用截止时间计算剩余秒数，后台限速后也不会逐秒累积误差。
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 1000);
  check();
})();
