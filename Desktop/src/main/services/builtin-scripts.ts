/**
 * Pre-defined userscripts that ship with Lumen.
 * Users can enable/disable them like any other userscript.
 */

export const BUILTIN_SCRIPTS: Array<{ code: string }> = [
  {
    code: `// ==UserScript==
// @name        Auto-Skip YouTube Ads
// @description Automatically skips YouTube video ads
// @version     1.0.0
// @author      Lumen
// @match       *://*.youtube.com/*
// @run-at      document-idle
// ==/UserScript==

(function() {
  'use strict';
  const observer = new MutationObserver(() => {
    const skipBtn = document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern');
    if (skipBtn) skipBtn.click();
    const ad = document.querySelector('.ad-showing');
    if (ad) {
      const video = document.querySelector('video');
      if (video && video.duration) video.currentTime = video.duration;
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();`,
  },
  {
    code: `// ==UserScript==
// @name        Remove Cookie Banners
// @description Hides common cookie consent popups
// @version     1.0.0
// @author      Lumen
// @match       *://*/*
// @run-at      document-idle
// ==/UserScript==

(function() {
  'use strict';
  const selectors = [
    '#cookie-banner', '#cookie-consent', '#cookieConsent',
    '.cookie-banner', '.cookie-consent', '.cookie-notice',
    '.cc-banner', '.cc-window', '.cc-dialog',
    '#onetrust-banner-sdk', '#onetrust-consent-sdk',
    '.gdpr-banner', '.gdpr-consent', '#gdpr-consent',
    '[class*="cookie-banner"]', '[class*="cookie-consent"]',
    '[id*="cookie-banner"]', '[id*="cookie-consent"]',
    '.fc-consent-root', '#usercentrics-root',
    '.qc-cmp2-container', '#sp_message_container_',
  ];

  function removeBanners() {
    for (const sel of selectors) {
      document.querySelectorAll(sel).forEach(el => {
        el.remove();
      });
    }
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
  }

  removeBanners();
  const observer = new MutationObserver(removeBanners);
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(removeBanners, 2000);
})();`,
  },
  {
    code: `// ==UserScript==
// @name        Force Dark Mode
// @description Applies a dark color scheme to all websites
// @version     1.0.0
// @author      Lumen
// @match       *://*/*
// @exclude     *://*.youtube.com/*
// @exclude     *://*.github.com/*
// @run-at      document-start
// ==/UserScript==

(function() {
  'use strict';
  const style = document.createElement('style');
  style.textContent = \`
    html {
      filter: invert(0.9) hue-rotate(180deg) !important;
      background: #111 !important;
    }
    img, video, canvas, svg, [style*="background-image"] {
      filter: invert(1) hue-rotate(180deg) !important;
    }
  \`;
  (document.head || document.documentElement).appendChild(style);
})();`,
  },
  {
    code: `// ==UserScript==
// @name        Scroll to Top Button
// @description Adds a floating button to quickly scroll back to the top
// @version     1.0.0
// @author      Lumen
// @match       *://*/*
// @run-at      document-idle
// ==/UserScript==

(function() {
  'use strict';
  const btn = document.createElement('button');
  btn.innerHTML = '↑';
  btn.setAttribute('aria-label', 'Scroll to top');
  Object.assign(btn.style, {
    position: 'fixed', bottom: '24px', right: '24px', zIndex: '99999',
    width: '40px', height: '40px', borderRadius: '50%',
    background: 'rgba(0,0,0,0.7)', color: '#fff', border: 'none',
    fontSize: '18px', cursor: 'pointer', display: 'none',
    boxShadow: '0 2px 8px rgba(0,0,0,0.3)', transition: 'opacity 0.2s',
    alignItems: 'center', justifyContent: 'center',
  });
  document.body.appendChild(btn);

  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  window.addEventListener('scroll', () => {
    btn.style.display = window.scrollY > 400 ? 'flex' : 'none';
  });
})();`,
  },
  {
    code: `// ==UserScript==
// @name        Highlight Search Terms
// @description Highlights your search query terms on result pages
// @version     1.0.0
// @author      Lumen
// @match       *://*.google.com/search*
// @match       *://*.duckduckgo.com/*
// @match       *://*.bing.com/search*
// @run-at      document-idle
// ==/UserScript==

(function() {
  'use strict';
  const params = new URLSearchParams(window.location.search);
  const query = params.get('q') || params.get('query') || '';
  if (!query) return;

  const terms = query.split(/\\s+/).filter(t => t.length > 2);
  const colors = ['#fff3bf', '#d4edda', '#cce5ff', '#f8d7da', '#e2d9f3'];

  function highlight(node) {
    if (node.nodeType === 3) {
      for (let i = 0; i < terms.length; i++) {
        const term = terms[i];
        const regex = new RegExp('(' + term.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&') + ')', 'gi');
        if (regex.test(node.textContent)) {
          const span = document.createElement('span');
          span.innerHTML = node.textContent.replace(regex, '<mark style="background:' + colors[i % colors.length] + ';padding:1px 2px;border-radius:2px">$1</mark>');
          node.parentNode.replaceChild(span, node);
        }
      }
    } else if (node.nodeType === 1 && !['SCRIPT','STYLE','MARK'].includes(node.tagName)) {
      Array.from(node.childNodes).forEach(highlight);
    }
  }

  setTimeout(() => highlight(document.body), 500);
})();`,
  },
];
