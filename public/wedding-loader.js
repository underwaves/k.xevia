/* ==========================================================================
   XEVIE (เซวี่ เจ้าสาวผี) — Gothic Bridal Curtain Entrance
   ฉากผ้าม่านวิวาห์เจ้าสาวผีแหวกซ้าย-ขวา + กรอบแหวนวิวาห์ + ผีเสื้อกระพริบปีก + ลูกไฟดวงวิญญาณ
   ========================================================================== */
(function () {
  'use strict';

  var CONFIG = {
    storageKey: 'xevie_wedding_gate_seen',
    charStackedMp4Url: '/art/xevie-loader-char-stacked.mp4?v=1',
    charPosterUrl: '/art/xevie-loader-char-poster.webp',
    logoUrl: '/art/xevie-logo.webp',
    skipPaths: ['/admin', '/login', '/checkout', '/account'],
  };

  var BUTTERFLIES = [
    {
      id: 'sb-1',
      pos: 'left:13%;top:24%',
      size: 42,
      color: '#ffb3de',
      accent: '#9ad0ff',
      anim: 'xevieBfPath1',
      dur: 11,
      flap: 0.62,
      delay: 0.15,
      exitX: -220,
      exitY: -135,
      exitRot: -24,
      desktopOnly: false,
    },
    {
      id: 'sb-2',
      pos: 'right:15%;top:22%',
      size: 38,
      color: '#9ad0ff',
      accent: '#f0cf8a',
      anim: 'xevieBfPath2',
      dur: 12.5,
      flap: 0.56,
      delay: 0.35,
      exitX: 230,
      exitY: -125,
      exitRot: 26,
      desktopOnly: false,
    },
    {
      id: 'sb-3',
      pos: 'left:18%;bottom:24%',
      size: 35,
      color: '#f0cf8a',
      accent: '#ffb3de',
      anim: 'xevieBfPath3',
      dur: 10.5,
      flap: 0.68,
      delay: 0.55,
      exitX: -195,
      exitY: -160,
      exitRot: -18,
      desktopOnly: false,
    },
    {
      id: 'sb-4',
      pos: 'right:19%;bottom:26%',
      size: 38,
      color: '#e5c6ff',
      accent: '#ffb3de',
      anim: 'xevieBfPath4',
      dur: 13.2,
      flap: 0.58,
      delay: 0.25,
      exitX: 210,
      exitY: -155,
      exitRot: 22,
      desktopOnly: true,
    },
    {
      id: 'sb-5',
      pos: 'left:34%;top:16%',
      size: 28,
      color: '#ffd9ec',
      accent: '#f0cf8a',
      anim: 'xevieBfPath5',
      dur: 9.8,
      flap: 0.52,
      delay: 0.45,
      exitX: -90,
      exitY: -200,
      exitRot: -12,
      desktopOnly: true,
    },
    {
      id: 'sb-6',
      pos: 'right:33%;bottom:17%',
      size: 31,
      color: '#9ad0ff',
      accent: '#ffb3de',
      anim: 'xevieBfPath6',
      dur: 11.8,
      flap: 0.64,
      delay: 0.7,
      exitX: 135,
      exitY: -180,
      exitRot: 18,
      desktopOnly: true,
    },
  ];

  // ลูกไฟดวงวิญญาณ (Soul Fireballs / Hitodama) แทนหิ่งห้อย
  var SOUL_WISPS = [
    { id: 1, left: '8%', top: '22%', w: 26, h: 38, tone: 'pink', delay: 0, dur: 4.8, flicker: 2.2, exitX: -65 },
    { id: 2, left: '21%', top: '64%', w: 22, h: 32, tone: 'blue', delay: 1.1, dur: 5.5, flicker: 2.6, exitX: -50 },
    { id: 3, left: '30%', top: '18%', w: 24, h: 35, tone: 'pink', delay: 0.6, dur: 4.4, flicker: 2.1, exitX: -40 },
    { id: 4, left: '75%', top: '23%', w: 28, h: 41, tone: 'pink', delay: 0.3, dur: 4.7, flicker: 2.4, exitX: 65 },
    { id: 5, left: '85%', top: '59%', w: 24, h: 35, tone: 'blue', delay: 2.0, dur: 5.2, flicker: 2.5, exitX: 70 },
    { id: 6, left: '68%', top: '76%', w: 21, h: 31, tone: 'gold', delay: 1.4, dur: 4.9, flicker: 2.3, exitX: 50, desktopOnly: true },
    { id: 7, left: '14%', top: '79%', w: 23, h: 34, tone: 'pink', delay: 0.9, dur: 5.7, flicker: 2.7, exitX: -60, desktopOnly: true },
    { id: 8, left: '89%', top: '35%', w: 20, h: 30, tone: 'gold', delay: 1.6, dur: 5.1, flicker: 2.0, exitX: 75, desktopOnly: true },
    { id: 9, left: '27%', top: '43%', w: 21, h: 31, tone: 'blue', delay: 0.4, dur: 5.3, flicker: 2.4, exitX: -45, desktopOnly: true },
  ];

  var PETALS = [
    { id: 'p1', left: '18%', delay: 0, dur: 9.5 },
    { id: 'p2', left: '39%', delay: 2.2, dur: 11.2 },
    { id: 'p3', left: '65%', delay: 1.1, dur: 10.4 },
    { id: 'p4', left: '83%', delay: 3.4, dur: 12.0 },
  ];

  function buildButterflyHtml(uid, color, accent, flapDur, sizePx, glow) {
    var fL = 'bf-fl-' + uid;
    var hL = 'bf-hl-' + uid;
    var fR = 'bf-fr-' + uid;
    var hR = 'bf-hr-' + uid;
    var bodyFill = '#f0cf8a';
    var strokeTint = glow ? '#f0cf8a' : '#ffe4f4';

    function wingSvg(fId, hId, mirror) {
      return (
        '<svg viewBox="0 0 40 72" fill="none" xmlns="http://www.w3.org/2000/svg" class="bf-wing-svg' +
        (mirror ? ' bf-wing-svg--mirror' : '') +
        '">' +
        '<defs>' +
        '<linearGradient id="' + fId + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
        '<stop offset="0%" stop-color="' + color + '" stop-opacity="0.96"></stop>' +
        '<stop offset="65%" stop-color="' + accent + '" stop-opacity="0.88"></stop>' +
        '<stop offset="100%" stop-color="' + color + '" stop-opacity="0.44"></stop>' +
        '</linearGradient>' +
        '<linearGradient id="' + hId + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
        '<stop offset="0%" stop-color="' + accent + '" stop-opacity="0.92"></stop>' +
        '<stop offset="100%" stop-color="' + color + '" stop-opacity="0.82"></stop>' +
        '</linearGradient>' +
        '</defs>' +
        '<path d="M40 33 C30 9 7 4 4 21 C2 32 14 39 27 38 C33 38 37 37 40 36 Z" fill="url(#' +
        fId +
        ')" stroke="' +
        strokeTint +
        '" stroke-width="0.6" stroke-opacity="0.32"></path>' +
        '<path d="M40 37 C24 39 11 49 16 58 C19 63 23 60 24 67 C27 61 33 57 36 50 C38 46 39 42 40 38 Z" fill="url(#' +
        hId +
        ')" stroke="' +
        strokeTint +
        '" stroke-width="0.5" stroke-opacity="0.26"></path>' +
        '<path d="M38 33 Q24 22 12 18 M37 35 Q22 30 11 31 M37 39 Q25 46 21 56" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="0.7" stroke-linecap="round"></path>' +
        '<circle cx="17" cy="22" r="2.2" fill="#f0cf8a" fill-opacity="0.82"></circle>' +
        '<circle cx="24" cy="49" r="1.5" fill="#FFFFFF" fill-opacity="0.65"></circle>' +
        '</svg>'
      );
    }

    return (
      '<div aria-hidden="true" class="bf-bob" style="width:' +
      sizePx +
      'px;height:' +
      sizePx +
      'px;--bf-dur:' +
      flapDur +
      's">' +
      (glow ? '<span class="bf-halo"></span>' : '') +
      '<div class="bf-wing-left">' +
      wingSvg(fL, hL, false) +
      '</div>' +
      '<div class="bf-wing-right">' +
      wingSvg(fR, hR, true) +
      '</div>' +
      '<svg viewBox="0 0 80 72" fill="none" xmlns="http://www.w3.org/2000/svg" class="bf-body-svg">' +
      '<circle cx="40" cy="27" r="2.1" fill="' +
      bodyFill +
      '"></circle>' +
      '<ellipse cx="40" cy="39" rx="1.8" ry="11" fill="' +
      bodyFill +
      '"></ellipse>' +
      '<path d="M39 25 Q34 14 29 12 M41 25 Q46 14 51 12" stroke="' +
      bodyFill +
      '" stroke-width="1.25" stroke-linecap="round"></path>' +
      '<circle cx="29" cy="12" r="1.35" fill="#f0cf8a"></circle>' +
      '<circle cx="51" cy="12" r="1.35" fill="#f0cf8a"></circle>' +
      '</svg>' +
      '</div>'
    );
  }

  function buildSoulWispHtml(wisp) {
    var palette =
      wisp.tone === 'blue'
        ? {
            halo: 'radial-gradient(closest-side, rgba(224,245,255,0.56) 0%, rgba(154,208,255,0.28) 42%, rgba(154,208,255,0) 96%)',
            outerA: '#dff4ff',
            outerB: '#9ad0ff',
            outerC: '#6b8cff',
            core: '#ffffff',
          }
        : wisp.tone === 'gold'
          ? {
              halo: 'radial-gradient(closest-side, rgba(255,248,220,0.56) 0%, rgba(240,207,138,0.28) 42%, rgba(255,143,208,0) 96%)',
              outerA: '#fff9e2',
              outerB: '#f0cf8a',
              outerC: '#ff85cb',
              core: '#ffffff',
            }
          : {
              halo: 'radial-gradient(closest-side, rgba(255,232,247,0.62) 0%, rgba(255,111,192,0.32) 42%, rgba(186,112,255,0) 96%)',
              outerA: '#ffeaf7',
              outerB: '#ff8fd0',
              outerC: '#ff4da6',
              core: '#ffffff',
            };

    var gOuter = 'sw-go-' + wisp.id;
    var gInner = 'sw-gi-' + wisp.id;

    return (
      '<div class="xevie-soul-wisp' +
      (wisp.desktopOnly ? ' xevie-soul-wisp--desktop' : '') +
      '" style="left:' +
      wisp.left +
      ';top:' +
      wisp.top +
      ';width:' +
      wisp.w +
      'px;height:' +
      wisp.h +
      'px;--sw-dur:' +
      wisp.dur +
      's;--sw-delay:' +
      wisp.delay +
      's;--sw-flicker:' +
      wisp.flicker +
      's;--sw-exit-x:' +
      wisp.exitX +
      'px">' +
      '<span class="xevie-soul-wisp-halo" style="background:' +
      palette.halo +
      '"></span>' +
      '<svg viewBox="0 0 44 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="xevie-soul-wisp-svg">' +
      '<defs>' +
      '<radialGradient id="' +
      gOuter +
      '" cx="50%" cy="66%" r="58%">' +
      '<stop offset="0%" stop-color="' +
      palette.outerA +
      '" stop-opacity="0.96"></stop>' +
      '<stop offset="52%" stop-color="' +
      palette.outerB +
      '" stop-opacity="0.86"></stop>' +
      '<stop offset="100%" stop-color="' +
      palette.outerC +
      '" stop-opacity="0.2"></stop>' +
      '</radialGradient>' +
      '<radialGradient id="' +
      gInner +
      '" cx="50%" cy="55%" r="50%">' +
      '<stop offset="0%" stop-color="' +
      palette.core +
      '"></stop>' +
      '<stop offset="65%" stop-color="' +
      palette.outerA +
      '" stop-opacity="0.92"></stop>' +
      '<stop offset="100%" stop-color="' +
      palette.outerB +
      '" stop-opacity="0"></stop>' +
      '</radialGradient>' +
      '</defs>' +
      '<path d="M22 3 C25 14 36 22 36 38 C36 49 30 56 22 56 C14 56 8 49 8 38 C8 27 14 20 17 13 C17.6 18.5 20.2 20.5 21.2 19.5 C19.4 12.5 19.6 7.5 22 3 Z" fill="url(#' +
      gOuter +
      ')"></path>' +
      '<path d="M12.5 27 C10 21 11 14 14.5 9.5 C14 15 15.5 19 17.5 22.5 Z" fill="' +
      palette.outerB +
      '" fill-opacity="0.55"></path>' +
      '<path d="M31.5 29 C33.5 23.5 32.5 17 29.5 13 C30 17.8 28.8 21.5 27 24.5 Z" fill="' +
      palette.outerB +
      '" fill-opacity="0.45"></path>' +
      '<circle cx="22" cy="40" r="8.2" fill="url(#' +
      gInner +
      ')"></circle>' +
      '<circle cx="22" cy="40.5" r="4.2" fill="#ffffff" fill-opacity="0.96"></circle>' +
      '<circle cx="17" cy="59.5" r="1.5" fill="' +
      palette.outerA +
      '" fill-opacity="0.72"></circle>' +
      '<circle cx="26.5" cy="58" r="1.1" fill="' +
      palette.outerB +
      '" fill-opacity="0.62"></circle>' +
      '</svg>' +
      '</div>'
    );
  }

  function buildCornerEyeHtml(cls, tone) {
    var src =
      tone === 'blue'
        ? '/art/ornament-eye-blue.webp?v=3'
        : '/art/ornament-eye-red.webp?v=3';
    return (
      '<span class="xevie-curtain-corner-rose xevie-curtain-corner-eye--' +
      tone +
      ' ' +
      cls +
      '" aria-hidden="true">' +
      '<span class="xevie-curtain-eye-halo"></span>' +
      '<img src="' +
      src +
      '" alt="" class="xevie-curtain-eye-img" />' +
      '</span>'
    );
  }

  var weddingCrownHtml =
    '<svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" class="xevie-curtain-crown" aria-hidden="true">' +
    '<circle cx="26" cy="19" r="8" stroke="#f0cf8a" stroke-width="1.6"/>' +
    '<circle cx="38" cy="19" r="8" stroke="#ffb3de" stroke-width="1.6"/>' +
    '<path d="M32 3 L34.2 8.5 L40 9.2 L35.2 12.6 L36.6 18 L32 14.8 L27.4 18 L28.8 12.6 L24 9.2 L29.8 8.5 Z" fill="#f0cf8a"/>' +
    '</svg>';

  var weddingRingFrameHtml =
    '<svg viewBox="0 0 220 220" fill="none" xmlns="http://www.w3.org/2000/svg" class="xevie-curtain-ring-svg" aria-hidden="true">' +
    '<circle cx="110" cy="110" r="106" stroke="#f0cf8a" stroke-opacity="0.55" stroke-width="1.2" stroke-dasharray="3 7" stroke-linecap="round"/>' +
    '<circle cx="110" cy="110" r="99" stroke="#ffb3de" stroke-opacity="0.28" stroke-width="0.9"/>' +
    '<circle cx="110" cy="4" r="2.6" fill="#f0cf8a"/>' +
    '<circle cx="110" cy="216" r="2.6" fill="#f0cf8a"/>' +
    '<circle cx="4" cy="110" r="2.6" fill="#ffb3de"/>' +
    '<circle cx="216" cy="110" r="2.6" fill="#ffb3de"/>' +
    '</svg>';

  var sparklesIconHtml =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f0cf8a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"></path>' +
    '<path d="M20 3v4M22 5h-4M4 17v2M5 18H3"></path>' +
    '</svg>';

  var activeRoot = null;

  function hasSeenInSession() {
    try {
      return sessionStorage.getItem(CONFIG.storageKey) === '1';
    } catch (e) {
      return false;
    }
  }

  function markSeenInSession() {
    if (window.__XEVIE_DEMO_LOADER__ === true) return;
    try {
      sessionStorage.setItem(CONFIG.storageKey, '1');
    } catch (e) {}
  }

  function notifyLoaderDone() {
    window.__XEVIE_LOADER_ACTIVE__ = false;
    window.dispatchEvent(new CustomEvent('xevie:loader-done'));
  }

  function mountTransparentCharPlayer(root, prefersReducedMotion) {
    var portrait = root.querySelector('.xevie-curtain-portrait');
    var canvas = root.querySelector('.xevie-curtain-char-canvas');
    var vid = root.querySelector('.xevie-curtain-char-source');

    if (!portrait || !canvas || !vid) {
      return function () {};
    }

    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    vid.setAttribute('muted', '');
    vid.setAttribute('playsinline', '');
    vid.setAttribute('webkit-playsinline', '');

    if (prefersReducedMotion) {
      try {
        vid.pause();
      } catch (e) {}
      return function () {};
    }

    var gl = null;
    try {
      gl =
        canvas.getContext('webgl', {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'low-power',
        }) ||
        canvas.getContext('experimental-webgl', {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
        });
    } catch (e) {
      gl = null;
    }

    if (!gl) {
      try {
        vid.pause();
      } catch (e) {}
      return function () {};
    }

    function compileShader(type, src) {
      var sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    var vsSrc =
      'attribute vec2 aPos;' +
      'varying vec2 vUv;' +
      'void main(){' +
      '  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);' +
      '  gl_Position = vec4(aPos, 0.0, 1.0);' +
      '}';

    var fsSrc =
      'precision mediump float;' +
      'varying vec2 vUv;' +
      'uniform sampler2D uTex;' +
      'void main(){' +
      '  float eps = 0.75 / 1152.0;' +
      '  vec2 uvRgb = vec2(vUv.x, clamp(vUv.y * 0.5, eps, 0.5 - eps));' +
      '  vec2 uvAlp = vec2(vUv.x, clamp(0.5 + vUv.y * 0.5, 0.5 + eps, 1.0 - eps));' +
      '  vec3 rgb = texture2D(uTex, uvRgb).rgb;' +
      '  float rawA = texture2D(uTex, uvAlp).r;' +
      '  float a = clamp((rawA - 0.015) / 0.985, 0.0, 1.0);' +
      '  gl_FragColor = vec4(min(rgb, vec3(a)), a);' +
      '}';

    var vs = compileShader(gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
    var prog = vs && fs ? gl.createProgram() : null;
    if (!prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return function () {};
    }

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return function () {};
    }

    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    var aPosLoc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPosLoc);
    gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

    var tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    var uTexLoc = gl.getUniformLocation(prog, 'uTex');
    if (uTexLoc !== null) {
      gl.uniform1i(uTexLoc, 0);
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    var disposed = false;
    var rafId = 0;
    var renderedFrames = 0;
    var videoRevealed = false;
    var lastTime = -1;

    function tryPlay() {
      if (disposed) return;
      try {
        vid.muted = true;
        var p = vid.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {});
        }
      } catch (e) {}
    }

    function onContextLost(e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      videoRevealed = false;
      portrait.classList.remove('is-video-ready');
    }

    canvas.addEventListener('webglcontextlost', onContextLost, false);
    root.addEventListener('touchstart', tryPlay, { once: true, passive: true });
    root.addEventListener('pointerdown', tryPlay, { once: true, passive: true });

    function renderLoop() {
      if (disposed) return;
      if (
        !document.hidden &&
        vid.readyState >= 2 &&
        vid.videoWidth > 0 &&
        vid.currentTime > 0.02
      ) {
        var cur = vid.currentTime;
        if (cur !== lastTime || !videoRevealed) {
          lastTime = cur;
          try {
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            if (!videoRevealed) {
              if (gl.getError() === gl.NO_ERROR) {
                renderedFrames += 1;
                if (renderedFrames >= 2) {
                  videoRevealed = true;
                  portrait.classList.add('is-video-ready');
                }
              }
            }
          } catch (e) {
            portrait.classList.remove('is-video-ready');
          }
        }
      }
      rafId = window.requestAnimationFrame(renderLoop);
    }

    tryPlay();
    rafId = window.requestAnimationFrame(renderLoop);

    return function cleanup() {
      if (disposed) return;
      disposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      root.removeEventListener('touchstart', tryPlay);
      root.removeEventListener('pointerdown', tryPlay);
      try {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      } catch (e) {}
      try {
        if (tex) gl.deleteTexture(tex);
        if (buf) gl.deleteBuffer(buf);
        if (prog) gl.deleteProgram(prog);
      } catch (e) {}
    };
  }

  function mountCurtain() {
    if (activeRoot && activeRoot.parentNode) {
      activeRoot.parentNode.removeChild(activeRoot);
    }

    window.__XEVIE_LOADER_ACTIVE__ = true;

    var prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var root = document.createElement('div');
    root.className = 'xevie-curtain-root';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'ประตูวิวาห์สู่ห้องหอ Xevie');

    var wispsHtml = SOUL_WISPS.map(buildSoulWispHtml).join('');
    var petalsHtml = PETALS.map(function (p) {
      return (
        '<span class="xevie-falling-petal" style="left:' +
        p.left +
        ';--pt-delay:' +
        p.delay +
        's;--pt-dur:' +
        p.dur +
        's"></span>'
      );
    }).join('');

    var butterfliesHtml = BUTTERFLIES.map(function (b) {
      return (
        '<div class="xevie-bf-flight' +
        (b.desktopOnly ? ' xevie-bf-flight--desktop' : '') +
        '" style="' +
        b.pos +
        ';--bf-flight-anim:' +
        b.anim +
        ';--bf-flight-dur:' +
        b.dur +
        's;--bf-delay:' +
        b.delay +
        's;--bf-exit-x:' +
        b.exitX +
        'px;--bf-exit-y:' +
        b.exitY +
        'px;--bf-exit-rot:' +
        b.exitRot +
        'deg">' +
        buildButterflyHtml(b.id, b.color, b.accent, b.flap, b.size, true) +
        '</div>'
      );
    }).join('');

    root.innerHTML =
      /* เถากุหลาบกอธิกประดับมุมฉากหลัง + ลวดลายกุหลาบด้านบน (ไม่มีผ้าม่าน) */
      '<div class="xevie-bg-roses" aria-hidden="true">' +
      '  <img src="/art/ornament-rose-tl.png" alt="" class="xevie-drape-rose xevie-drape-rose--tl" />' +
      '  <img src="/art/ornament-rose-bl.png" alt="" class="xevie-drape-rose xevie-drape-rose--bl" />' +
      '  <img src="/art/ornament-rose-tl.png" alt="" class="xevie-drape-rose xevie-drape-rose--tr" />' +
      '  <img src="/art/ornament-rose-br.png" alt="" class="xevie-drape-rose xevie-drape-rose--br" />' +
      '  <span class="xevie-top-filigree"></span>' +
      '</div>' +
      '<div class="xevie-curtain-arch" aria-hidden="true"></div>' +
      '<div class="xevie-curtain-aura" aria-hidden="true"></div>' +
      '<div class="xevie-curtain-particles" aria-hidden="true">' +
      wispsHtml +
      petalsHtml +
      butterfliesHtml +
      '</div>' +
      '<div class="xevie-curtain-center">' +
      '  <div class="xevie-curtain-portrait-wrap">' +
      weddingCrownHtml +
      '    <div class="xevie-curtain-ring-backdrop" aria-hidden="true"></div>' +
      weddingRingFrameHtml +
      '    <div class="xevie-curtain-portrait">' +
      '      <span class="xevie-curtain-char-glow" aria-hidden="true"></span>' +
      '      <img src="' +
      CONFIG.charPosterUrl +
      '" alt="Xevie เจ้าสาวผี" class="xevie-curtain-char-poster" decoding="sync" />' +
      '      <canvas class="xevie-curtain-char-canvas" width="540" height="726" aria-hidden="true"></canvas>' +
      '      <video class="xevie-curtain-char-source" autoplay loop muted playsinline webkit-playsinline preload="auto" aria-hidden="true" tabindex="-1">' +
      '        <source src="' +
      CONFIG.charStackedMp4Url +
      '" type="video/mp4" />' +
      '      </video>' +
      '    </div>' +
      buildCornerEyeHtml('xevie-curtain-corner-rose--bl', 'red') +
      buildCornerEyeHtml('xevie-curtain-corner-rose--tr', 'blue') +
      '  </div>' +
      '  <div class="xevie-curtain-brand">' +
      '    <img src="' +
      CONFIG.logoUrl +
      '" alt="Xevie" class="xevie-curtain-logo" />' +
      '  </div>' +
      '  <div class="xevie-curtain-jp">the bridal ceremony</div>' +
      '  <div class="xevie-curtain-heart-filigree" aria-hidden="true"></div>' +
      '  <p class="xevie-curtain-tagline">' +
      '    สายลมยามค่ำพัดพาดวงไฟวิญญาณและปีกผีเสื้อ<br />มานำทางคุณเข้าสู่ห้องหอของเซวี่' +
      '  </p>' +
      '  <div class="xevie-curtain-cta-wrap">' +
      '    <button type="button" class="xevie-curtain-cta">' +
      '      <span class="xevie-curtain-cta-ring" aria-hidden="true"></span>' +
      sparklesIconHtml +
      '      <span>แตะเพื่อเข้าสู่ห้องหอ</span>' +
      buildButterflyHtml('cta', '#f0cf8a', '#ffb3de', 0.75, 21, false) +
      '    </button>' +
      '    <div class="xevie-curtain-caption">ประตูวิวาห์ยามราตรี • เข้าสู่ห้องหอ Xevie</div>' +
      '  </div>' +
      '</div>';

    var prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.appendChild(root);
    activeRoot = root;

    var stopCharPlayer = mountTransparentCharPlayer(root, prefersReducedMotion);

    var ctaBtn = root.querySelector('.xevie-curtain-cta');
    if (ctaBtn) {
      window.setTimeout(function () {
        try {
          ctaBtn.focus();
        } catch (e) {}
      }, 80);
    }

    var exiting = false;
    function openCurtain() {
      if (exiting) return;
      exiting = true;
      markSeenInSession();
      root.classList.add('is-exiting');
      document.body.style.overflow = prevOverflow;
      window.setTimeout(
        function () {
          stopCharPlayer();
          notifyLoaderDone();
          if (root.parentNode) {
            root.parentNode.removeChild(root);
          }
          if (activeRoot === root) {
            activeRoot = null;
          }
        },
        prefersReducedMotion ? 120 : 720
      );
    }

    if (ctaBtn) {
      ctaBtn.addEventListener('click', openCurtain);
    }
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Enter') {
        openCurtain();
      }
    });
  }

  window.XevieWeddingLoader = {
    replay: function () {
      mountCurtain();
    },
  };

  var params = new URLSearchParams(window.location.search);
  var forceReplay = params.get('replay-loader') === '1' || window.__XEVIE_DEMO_LOADER__ === true;
  var currentPath = window.location.pathname || '/';
  var isSkippedPath = CONFIG.skipPaths.some(function (prefix) {
    return currentPath.indexOf(prefix) === 0;
  });

  if (!forceReplay && (isSkippedPath || hasSeenInSession())) {
    notifyLoaderDone();
    return;
  }

  if (document.body) {
    mountCurtain();
  } else {
    document.addEventListener('DOMContentLoaded', mountCurtain, { once: true });
  }
})();
