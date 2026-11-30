/* =========================================================
   OYA-LABO  news.js
   お知らせを data/news.json から読み込んで表示します。

   並び順（自動）
     1. 固定表示（"pinned": true）… ファイルに書いた順で常に先頭
     2. これからのイベント … 開催日（eventDate）が近い順
     3. 開催日のないお知らせ … 掲載日（date）の新しい順
     4. 終わったイベント … 開催日の新しい順（「終了」ラベルが自動で付く）
   固定表示以外は INITIAL_COUNT 件まで表示し、「さらに表示」で残りを出します。
   カードを押すと全文をモーダルで表示し、URLを #news=記事ID にします。

   将来 Google スプレッドシートから読み込む場合は、
   loadNews() の中身だけを差し替えれば、表示部分はそのまま使えます。
   ========================================================= */
(function () {
  'use strict';

  var NEWS_URL = 'data/news.json';
  var INITIAL_COUNT = 3;          // 固定表示のほかに最初に表示する件数
  var EXCERPT_LENGTH = 70;        // カードに出す本文冒頭の文字数

  var CATEGORY_LABELS = {         // カテゴリの表示名（増やすときはここと CSS に追加）
    EVENT: 'EVENT',
    RECRUIT: 'RECRUIT',
    INFO: 'INFO'
  };
  var WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

  var listEl = document.getElementById('news-list');
  var moreBtn = document.getElementById('news-more');
  var modal = document.getElementById('news-modal');
  var modalMeta = document.getElementById('news-modal-meta');
  var modalWhen = document.getElementById('news-modal-when');
  var modalTitle = document.getElementById('news-modal-title');
  var modalDetails = document.getElementById('news-modal-details');
  var modalBody = document.getElementById('news-modal-body');
  var modalActions = document.getElementById('news-modal-actions');
  var modalClose = document.getElementById('news-modal-close');

  var pinnedItems = [];
  var items = [];                 // 固定表示以外
  var openedFromList = false;     // ページ内のカードから開いたかどうか

  // ---------- データの読み込み ----------
  function loadNews() {
    return fetch(NEWS_URL, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        return Array.isArray(data) ? data : (data.items || []);
      });
  }

  // ---------- 日付 ----------
  // "2027-01-17" / "2027.1.17" / "2027/1/17" … 日付
  // "2027-01" / "2027.1" / "2027/1"          … 月だけ（日にち未定）
  function parseDate(str) {
    var s = String(str || '');
    var m = s.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    m = s.match(/(\d{4})\D+(\d{1,2})/);
    if (m) return { y: +m[1], m: +m[2], d: 0 };
    return null;
  }
  function dateKey(p) { return p ? p.y * 10000 + p.m * 100 + p.d : 0; }
  function dateLabel(p) { return p ? p.y + '.' + p.m + (p.d ? '.' + p.d : '') : ''; }
  function dateIso(p) {
    if (!p) return '';
    var s = p.y + '-' + String(p.m).padStart(2, '0');
    return p.d ? s + '-' + String(p.d).padStart(2, '0') : s;
  }
  function weekday(p) { return WEEKDAYS[new Date(p.y, p.m - 1, p.d).getDay()]; }

  var now = new Date();
  var todayKey = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  function isPast(p) {
    if (!p) return false;
    // 月だけの場合は、その月が終わったら終了
    return p.d ? dateKey(p) < todayKey : (p.y * 100 + p.m) < Math.floor(todayKey / 100);
  }

  function safeUrl(u) {
    u = String(u || '');
    return /^(https?:\/\/|#)/.test(u) ? u : '';
  }

  function normalize(raw, index) {
    var posted = parseDate(raw.date);
    var ev = parseDate(raw.eventDate);
    var details = [];
    if (raw.details && typeof raw.details === 'object') {
      Object.keys(raw.details).forEach(function (k) {
        if (raw.details[k] !== '' && raw.details[k] != null) details.push([k, String(raw.details[k])]);
      });
    }
    var btn = raw.button && safeUrl(raw.button.url)
      ? { text: String(raw.button.text || '詳しく見る'), url: safeUrl(raw.button.url) }
      : null;
    return {
      id: String(raw.id || (dateIso(ev || posted) + '-' + index)),
      pinned: raw.pinned === true || raw.pinned === 'TRUE',
      category: String(raw.category || '').trim().toUpperCase(),
      date: posted,
      eventDate: ev,
      title: String(raw.title || '').trim(),
      details: details,
      body: String(raw.body || ''),
      ended: raw.ended === true || raw.ended === 'TRUE' || isPast(ev),
      button: btn,
      blog: /^https?:\/\//.test(raw.blog || '') ? String(raw.blog) : ''
    };
  }

  function sortItems(list) {
    var upcoming = [], undated = [], ended = [];
    list.forEach(function (it) {
      if (it.ended) ended.push(it);
      else if (it.eventDate) upcoming.push(it);
      else undated.push(it);
    });
    upcoming.sort(function (a, b) { return dateKey(a.eventDate) - dateKey(b.eventDate); });
    undated.sort(function (a, b) { return dateKey(b.date) - dateKey(a.date); });
    ended.sort(function (a, b) { return dateKey(b.eventDate || b.date) - dateKey(a.eventDate || a.date); });
    return upcoming.concat(undated, ended);
  }

  // ---------- 表示用の部品 ----------
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildMeta(item, container) {
    container.textContent = '';
    if (item.category) {
      var cat = el('span', 'news-meta__cat', CATEGORY_LABELS[item.category] || item.category);
      cat.setAttribute('data-cat', item.category.toLowerCase());
      container.appendChild(cat);
    }
    if (item.ended) container.appendChild(el('span', 'news-meta__ended', '終了'));
    if (!item.eventDate && item.date && !item.pinned) {
      var t = el('time', 'news-meta__date', dateLabel(item.date));
      t.setAttribute('datetime', dateIso(item.date));
      container.appendChild(t);
    }
    return container;
  }

  // 開催日の表示：「2027 / 1月17日(土)」や「2027 / 1月 予定」
  function buildWhen(item, container) {
    container.textContent = '';
    var p = item.eventDate;
    if (!p) { container.hidden = true; return container; }
    container.hidden = false;
    var t = el('time');
    t.setAttribute('datetime', dateIso(p));
    t.appendChild(el('span', 'news-when__year', String(p.y)));
    if (p.d) {
      t.appendChild(el('span', 'news-when__date', p.m + '月' + p.d + '日'));
      t.appendChild(el('span', 'news-when__wd', '(' + weekday(p) + ')'));
    } else {
      t.appendChild(el('span', 'news-when__date', p.m + '月'));
      t.appendChild(el('span', 'news-when__wd', '予定'));
    }
    container.appendChild(t);
    return container;
  }

  function excerpt(body) {
    var flat = body.replace(/\s+/g, ' ').trim();
    return flat.length > EXCERPT_LENGTH ? flat.slice(0, EXCERPT_LENGTH) + '…' : flat;
  }

  function buildCard(item) {
    var cls = 'news-card';
    if (item.pinned) cls += ' is-pinned';
    if (item.ended) cls += ' is-ended';
    var li = el('li', cls);
    var a = el('a', 'news-card__link');
    a.href = '#news=' + encodeURIComponent(item.id);
    a.appendChild(buildMeta(item, el('div', 'news-meta')));
    if (item.eventDate) a.appendChild(buildWhen(item, el('p', 'news-when')));
    a.appendChild(el('h3', 'news-card__title', item.title));
    if (item.body) a.appendChild(el('p', 'news-card__excerpt', excerpt(item.body)));
    a.appendChild(el('span', 'news-card__more', '続きを読む'));
    a.addEventListener('click', function () { openedFromList = true; });
    li.appendChild(a);
    return li;
  }

  // 本文：空行で段落を分け、改行は <br>、URL は自動でリンクにする
  // （HTML として解釈しないので、何を書いても表示が崩れません）
  var URL_RE = /(https?:\/\/[^\s<>"'）」]+)/g;
  function appendLinkified(parent, text) {
    text.split(URL_RE).forEach(function (part, i) {
      if (i % 2 === 1) {
        var a = el('a', null, part);
        a.href = part;
        a.target = '_blank';
        a.rel = 'noopener';
        parent.appendChild(a);
      } else if (part) {
        parent.appendChild(document.createTextNode(part));
      }
    });
  }
  function renderBody(container, body) {
    container.textContent = '';
    var text = body.replace(/\r\n?/g, '\n').trim();
    if (!text) return;
    text.split(/\n\s*\n/).forEach(function (para) {
      var p = el('p');
      para.split('\n').forEach(function (line, i) {
        if (i > 0) p.appendChild(document.createElement('br'));
        appendLinkified(p, line);
      });
      container.appendChild(p);
    });
  }

  function renderDetails(container, details) {
    container.textContent = '';
    container.hidden = !details.length;
    details.forEach(function (row) {
      var wrap = el('div', 'news-details__row');
      wrap.appendChild(el('dt', null, row[0]));
      var dd = el('dd');
      appendLinkified(dd, row[1]);
      wrap.appendChild(dd);
      container.appendChild(wrap);
    });
  }

  function renderActions(container, item) {
    container.textContent = '';
    function add(text, url, primary) {
      var a = el('a', 'btn ' + (primary ? 'btn--primary' : 'btn--outline'), text);
      a.href = url;
      if (url.charAt(0) !== '#') {
        a.target = '_blank';
        a.rel = 'noopener';
        a.classList.add('btn--ext');
      }
      container.appendChild(a);
    }
    if (item.button) add(item.button.text, item.button.url, true);
    if (item.blog) add(item.ended ? 'ブログでレポートを見る' : 'ブログで詳しく見る', item.blog, !item.button);
    container.hidden = !container.children.length;
  }

  // ---------- 一覧 ----------
  var shown = 0;
  function renderList(count) {
    listEl.textContent = '';
    pinnedItems.forEach(function (it) { listEl.appendChild(buildCard(it)); });
    if (!items.length && !pinnedItems.length) {
      listEl.appendChild(el('li', 'news-list__status', '現在お知らせはありません。'));
      moreBtn.hidden = true;
      return;
    }
    shown = Math.min(count, items.length);
    for (var i = 0; i < shown; i++) listEl.appendChild(buildCard(items[i]));
    moreBtn.hidden = shown >= items.length;
  }

  moreBtn.addEventListener('click', function () {
    var firstNew = pinnedItems.length + shown;
    renderList(items.length);
    // 追加された最初の記事にフォーカスを移す（キーボード操作・読み上げ用）
    var link = listEl.children[firstNew] && listEl.children[firstNew].querySelector('a');
    if (link) link.focus({ preventScroll: true });
  });

  // ---------- モーダル ----------
  function findById(id) {
    var all = pinnedItems.concat(items);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  var baseTitle = document.title;

  function openModal(item) {
    buildMeta(item, modalMeta);
    buildWhen(item, modalWhen);
    modalTitle.textContent = item.title;
    renderDetails(modalDetails, item.details);
    renderBody(modalBody, item.body);
    renderActions(modalActions, item);
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    document.title = item.title + '｜OYA-LABO';
  }

  function clearHash() {
    if (location.hash.indexOf('#news=') !== 0) { openedFromList = false; return; }
    if (openedFromList) {
      history.back();      // カードから開いた場合は「戻る」で元の位置へ
    } else {
      history.replaceState(null, '', location.pathname + location.search + '#info');
    }
    openedFromList = false;
  }

  function syncFromHash() {
    var h = location.hash;
    if (h.indexOf('#news=') === 0) {
      var item = findById(decodeURIComponent(h.slice(6)));
      if (item) { openModal(item); return; }
    }
    if (modal.open) modal.close();
  }

  modalClose.addEventListener('click', function () { modal.close(); });
  // 背景（暗い部分）を押したら閉じる
  modal.addEventListener('click', function (e) {
    if (e.target === modal) modal.close();
  });
  // モーダル内のページ内リンク（例：#contact）は、閉じてからその場所へ移動
  modalActions.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a || a.getAttribute('href').charAt(0) !== '#') return;
    e.preventDefault();
    var target = a.getAttribute('href');
    openedFromList = false;
    modal.close();
    history.replaceState(null, '', location.pathname + location.search + target);
    var dest = document.querySelector(target);
    if (dest) dest.scrollIntoView();
  });
  // ×ボタン・Escキー・背景クリック・ブラウザの戻る、どれで閉じても後片付けする
  modal.addEventListener('close', function () {
    document.title = baseTitle;
    clearHash();
  });
  window.addEventListener('hashchange', syncFromHash);

  // ---------- 開始 ----------
  loadNews()
    .then(function (data) {
      var all = data.map(normalize).filter(function (it) { return it.title; });
      pinnedItems = all.filter(function (it) { return it.pinned; });
      items = sortItems(all.filter(function (it) { return !it.pinned; }));
      renderList(INITIAL_COUNT);
      syncFromHash();
    })
    .catch(function (err) {
      console.error('お知らせの読み込みに失敗しました:', err);
      listEl.textContent = '';
      var msg = location.protocol === 'file:'
        ? 'お知らせを表示するには、ローカルサーバーで開いてください（README.md 参照）。'
        : 'お知らせを読み込めませんでした。時間をおいて再度お試しください。';
      listEl.appendChild(el('li', 'news-list__status', msg));
    });
})();
