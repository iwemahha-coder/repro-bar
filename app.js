'use strict';

// 営業案内は日本時間で切り替える。1/3の案内は翌日の閉店時刻まで残す。
function setupOpeningNotice() {
  const ranges = Array.from(document.querySelectorAll('[data-from], [data-until]'), node => ({
    node,
    from: node.dataset.from ? Date.parse(node.dataset.from) : -Infinity,
    until: node.dataset.until ? Date.parse(node.dataset.until) : Infinity
  }));
  if (!ranges.length) return;
  let timer;
  function update() {
    clearTimeout(timer);
    const now = Date.now();
    let next = Infinity;
    for (const {node, from, until} of ranges) {
      node.hidden = !(from <= now && now < until);
      if (from > now) next = Math.min(next, from);
      if (until > now) next = Math.min(next, until);
    }
    if (Number.isFinite(next)) timer = setTimeout(update, Math.min(next - now, 86400000));
  }
  update();
  window.addEventListener('pageshow', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
}
setupOpeningNotice();

// native dialog でフォーカスを保持。画像は拡大ボタンと別画面表示にも対応。
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightbox-image');
let zoom = 1;
let fittedWidth = 0;
let opener = null;
function resetZoom() {
  zoom = 1;
  lightboxImage.classList.remove('isZoomed');
  lightboxImage.style.width = '';
  const viewport = lightbox.querySelector('.lightboxViewport');
  viewport.scrollTop = 0;
  viewport.scrollLeft = 0;
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-lightbox]');
  if (!link || !lightbox || typeof lightbox.showModal !== 'function') return;
  event.preventDefault();
  opener = link;
  resetZoom();
  lightboxImage.alt = link.querySelector('img')?.alt || link.getAttribute('aria-label') || '拡大画像';
  lightboxImage.src = link.href;
  document.getElementById('lightbox-original').href = link.href;
  document.body.classList.add('lightbox-open');
  lightbox.showModal();
  document.getElementById('lightbox-close').focus();
});
lightboxImage.addEventListener('load', () => { fittedWidth = lightboxImage.getBoundingClientRect().width; });
document.getElementById('lightbox-close').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
lightbox.addEventListener('close', () => { document.body.classList.remove('lightbox-open'); resetZoom(); opener?.focus(); });
document.querySelectorAll('[data-zoom]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.zoom === 'reset') { resetZoom(); return; }
  if (!lightboxImage.complete || !lightboxImage.naturalWidth) return;
  if (zoom === 1) fittedWidth = lightboxImage.getBoundingClientRect().width;
  zoom = Math.max(1, Math.min(3, zoom + (button.dataset.zoom === 'in' ? 0.5 : -0.5)));
  lightboxImage.classList.toggle('isZoomed', zoom > 1);
  lightboxImage.style.width = zoom > 1 ? `${fittedWidth * zoom}px` : '';
}));

// 外部の埋め込みは開いた時のみ読み込む。失敗時も元投稿へのリンクは残す。
const instagramDetails = document.querySelector('.instagramDetails');
let instagramRequested = false;
instagramDetails?.addEventListener('toggle', () => {
  if (!instagramDetails.open || instagramRequested) return;
  instagramRequested = true;
  const script = document.createElement('script');
  script.src = 'https://www.instagram.com/embed.js';
  script.async = true;
  script.addEventListener('error', () => { instagramRequested = false; script.remove(); });
  document.body.append(script);
});

// ボタンのクリック操作を記録する。
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-action]');
  if (!link || typeof window.gtag !== 'function') return;

  // 既存のGA4への送信
  window.gtag('event', 'site_action', {
    action_name: link.dataset.action,
    placement: link.dataset.placement || 'body',
    transport_type: 'beacon'
  });

  // 地図ボタンを押したときだけGoogle広告へ送信
  if (link.dataset.action === 'open_map') {
    window.gtag('event', 'conversion', {
      send_to: 'AW-18415992816/xTvoCI-9-PwcEPD_ts1E'
    });
  }
});
