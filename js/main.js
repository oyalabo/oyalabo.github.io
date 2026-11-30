/* =========================================================
   OYA-LABO  main.js
   ・スマホのメニュー開閉
   ・ページ先頭へ戻るボタンの表示切り替え
   （ページ内リンクのなめらかなスクロールは CSS の scroll-behavior で行っています）
   ========================================================= */
(function () {
  'use strict';

  // ---------- スマホのメニュー ----------
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('is-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    // メニューの項目を押したら閉じる
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    // Esc キーで閉じる
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    // メニューの外側を押したら閉じる
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.site-header')) setMenu(false);
    });
  }

  // ---------- ページ先頭へ戻るボタン ----------
  var toTop = document.querySelector('.to-top');
  if (toTop) {
    var onScroll = function () {
      toTop.classList.toggle('is-visible', window.scrollY > 600);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();
