/* =========================================================
   OYA-LABO  news.js
   お知らせを data/news.json から読み込んで表示します。
   ・日付の新しい順に並べる（ファイル内の順番は気にしなくてよい）
   ・最初は INITIAL_COUNT 件だけ表示し、「さらに表示」で残りを出す
   ・カードを押すと全文をモーダルで表示し、URLを #news=記事ID にする
     （このURLを送ると、その記事が開いた状態で表示されます）

   将来 Google スプレッドシートから読み込む場合は、
   loadNews() の中身だけを差し替えれば、表示部分はそのまま使えます。
   ========================================================= */
(function () {
  'use strict';

  var NEWS_URL = 'data/news.json';
  var INITIAL_COUNT = 3;          // 最初に表示する件数
  var EXCERPT_LENGTH = 70;        // カードに出す本文冒頭の文字数

  var listEl = document.getElementById('news-list');
  var moreBtn = document.getElementById('news-more');
  var modal = document.getElementById('news-modal');
  var modalMeta = document.getElementById('news-modal-meta');
  var modalTitle = document.getElementById('news-modal-title');
  var modalBody = document.getElementById('news-modal-body');
  var modalClose = document.getElementById('news-modal-close');
  var modalBlog = document.getElementById('news-modal-blog');

  var items = [];
  var openedFromList = false;     // ページ内のカードから開いたかどうか

  // ---------- データの読み込み ----------
  // 返す形：[{ id, date, category, title, body, ended }, ...]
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
  // "2026-07-11" でも "2026.7.11" でも "2026/7/11" でも読めるようにする
  function parseDate(str) {
    var m = String(str || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }
  function dateKey(p) { return p ? p.y * 10000 + p.m * 100 + p.d : 0; }
  function dateLabel(p) { return p ? p.y + '.' + p.m + '.' + p.d : ''; }
  function dateIso(p) {
    if (!p) return '';
    return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0');
  }

  function normalize(raw, index) {
    var p = parseDate(raw.date);
    return {
      id: String(raw.id || (dateIso(p) + '-' + index)),
      date: p,
      category: String(raw.category || '').trim(),
      title: String(raw.title || '').trim(),
      body: String(raw.body || ''),
      ended: raw.ended === true || raw.ended === 'TRUE' || raw.ended === '終了',
      blog: /^https?:\/\//.test(raw.blog || '') ? String(raw.blog) : ''   // アメブロ記事のURL（任意）
    };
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
    if (item.category) container.appendChild(el('span', 'news-meta__cat', item.category));
    if (item.date) {
      var t = el('time', 'news-meta__date', dateLabel(item.date));
      t.setAttribute('datetime', dateIso(item.date));
      container.appendChild(t);
    }
    if (item.ended) container.appendChild(el('span', 'news-meta__ended', '終了'));
    return container;
  }

  function excerpt(body) {
    var flat = body.replace(/\s+/g, ' ').trim();
    return flat.length > EXCERPT_LENGTH ? flat.slice(0, EXCERPT_LENGTH) + '…' : flat;
  }

  function buildCard(item) {
    var li = el('li', 'news-card' + (item.ended ? ' is-ended' : ''));
    var a = el('a', 'news-card__link');
    a.href = '#news=' + encodeURIComponent(item.id);
    a.appendChild(buildMeta(item, el('div', 'news-meta')));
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
    body.replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/).forEach(function (para) {
      var p = el('p');
      para.split('\n').forEach(function (line, i) {
        if (i > 0) p.appendChild(document.createElement('br'));
        appendLinkified(p, line);
      });
      container.appendChild(p);
    });
  }

  // ---------- 一覧 ----------
  var shown = 0;
  function renderList(count) {
    listEl.textContent = '';
    if (!items.length) {
      listEl.appendChild(el('li', 'news-list__status', '現在お知らせはありません。'));
      moreBtn.hidden = true;
      return;
    }
    shown = Math.min(count, items.length);
    for (var i = 0; i < shown; i++) listEl.appendChild(buildCard(items[i]));
    moreBtn.hidden = shown >= items.length;
  }

  moreBtn.addEventListener('click', function () {
    var firstNew = shown;
    renderList(items.length);
    // 追加された最初の記事にフォーカスを移す（キーボード操作・読み上げ用）
    var link = listEl.children[firstNew] && listEl.children[firstNew].querySelector('a');
    if (link) link.focus({ preventScroll: true });
  });

  // ---------- モーダル ----------
  function findById(id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }

  function openModal(item) {
    buildMeta(item, modalMeta);
    modalTitle.textContent = item.title;
    renderBody(modalBody, item.body || '');
    modalBlog.hidden = !item.blog;
    modalBlog.querySelector('a').href = item.blog || '';
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    document.title = item.title + '｜OYA-LABO';
  }

  var baseTitle = document.title;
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
  // ×ボタン・Escキー・背景クリック・ブラウザの戻る、どれで閉じても後片付けする
  modal.addEventListener('close', function () {
    document.title = baseTitle;
    clearHash();
  });
  window.addEventListener('hashchange', syncFromHash);

  // ---------- 開始 ----------
  loadNews()
    .then(function (data) {
      items = data.map(normalize)
        .filter(function (it) { return it.title; })
        .sort(function (a, b) { return dateKey(b.date) - dateKey(a.date); });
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
