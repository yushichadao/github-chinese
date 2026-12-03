/* 下载站交互：体积/校验值注入 + 截图灯箱 */
(function () {
  'use strict';

  function humanSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  }

  fetch('assets/downloads.json', { cache: 'no-store' })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !data.files) return;
      Object.keys(data.files).forEach(function (name) {
        var file = data.files[name];
        document.querySelectorAll('[data-size="' + name + '"]').forEach(function (el) {
          el.textContent = humanSize(file.size);
        });
        document.querySelectorAll('[data-hash="' + name + '"]').forEach(function (el) {
          el.textContent = 'SHA-256 ' + file.sha256;
        });
      });
    })
    .catch(function () { /* 本地直接打开时保持静态占位，不影响下载 */ });

  var lightbox = document.getElementById('lightbox');
  var lightboxImg = lightbox && lightbox.querySelector('img');
  var closeBtn = lightbox && lightbox.querySelector('.lightbox-close');

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lightboxImg) lightboxImg.src = '';
  }

  document.querySelectorAll('.shot').forEach(function (figure) {
    figure.addEventListener('click', function () {
      var img = figure.querySelector('img');
      openLightbox(figure.dataset.full || (img && img.src), img && img.alt);
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });
})();
