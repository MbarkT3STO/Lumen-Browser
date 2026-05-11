/**
 * Pre-defined userscripts that ship with Lumen.
 * Users can enable/disable them like any other userscript.
 */

export const BUILTIN_SCRIPTS: Array<{ code: string }> = [
  {
    code: `// ==UserScript==
// @name        YouTube Ad Blocker
// @description Blocks video ads, skips ad overlays, and hides sponsored content on YouTube
// @version     2.0.0
// @author      Lumen
// @match       *://*.youtube.com/*
// @run-at      document-idle
// ==/UserScript==

(function() {
  'use strict';

  // CSS to hide ad elements, sponsored content, and promotions
  const style = document.createElement('style');
  style.textContent = \`
    /* Video ad overlays */
    .ytp-ad-module,
    .ytp-ad-overlay-container,
    .ytp-ad-overlay-slot,
    .ytp-ad-image-overlay,
    .ytp-ad-text-overlay,
    .ytp-ad-skip-ad-slot,
    .ytp-ad-player-overlay-instream-info,
    .ytp-ad-action-interstitial,
    .ytp-ad-action-interstitial-background-container,
    .ytp-ad-action-interstitial-slot,
    .ytp-ad-visit-advertiser-button,
    .ytp-ad-progress-list,
    .ytp-ad-persistent-progress-bar-container,

    /* Homepage & feed sponsored content */
    ytd-promoted-sparkles-web-renderer,
    ytd-promoted-video-renderer,
    ytd-display-ad-renderer,
    ytd-ad-slot-renderer,
    ytd-in-feed-ad-layout-renderer,
    ytd-banner-promo-renderer,
    ytd-statement-banner-renderer,
    ytd-brand-video-shelf-renderer,
    ytd-brand-video-singleton-renderer,
    ytd-masthead-ad-renderer,

    /* Sidebar ads */
    #player-ads,
    #masthead-ad,
    #panels .ytd-ads-engagement-panel-content-renderer,
    ytd-merch-shelf-renderer,
    ytd-action-companion-ad-renderer,
    ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],

    /* Sponsored labels and badges */
    .ytd-promoted-sparkles-text-search-renderer,
    [class*="sparkles-light-cta"],
    .badge-style-type-ad,

    /* Premium upsell */
    ytd-mealbar-promo-renderer,
    tp-yt-paper-dialog.ytd-mealbar-promo-renderer,
    ytd-popup-container:has(a[href*="premium"]),

    /* Shorts shelf ads */
    ytd-reel-shelf-renderer:has(.badge-style-type-ad),

    /* Search result ads */
    ytd-search-pyv-renderer,

    /* Movie/show purchase prompts */
    ytd-movie-offer-module-renderer {
      display: none !important;
    }

    /* Hide "Sponsored" text labels */
    #contents > ytd-rich-item-renderer:has(.badge-style-type-ad),
    #contents > ytd-video-renderer:has(.badge-style-type-ad),
    #items > ytd-compact-video-renderer:has(.badge-style-type-ad) {
      display: none !important;
    }
  \`;
  document.head.appendChild(style);

  // Auto-skip video ads
  function skipAds() {
    // Click skip button
    const skipBtns = document.querySelectorAll(
      '.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, ' +
      'button.ytp-ad-skip-button-modern, .ytp-ad-skip-button-slot button'
    );
    skipBtns.forEach(btn => btn.click());

    // Fast-forward unskippable ads
    const adShowing = document.querySelector('.ad-showing, .ad-interrupting');
    if (adShowing) {
      const video = document.querySelector('video');
      if (video) {
        video.muted = true;
        if (video.duration && isFinite(video.duration)) {
          video.currentTime = video.duration;
        }
        video.playbackRate = 16;
      }
    }

    // Close overlay ads
    const closeButtons = document.querySelectorAll(
      '.ytp-ad-overlay-close-button, .ytp-ad-overlay-close-container, ' +
      '[id^="close-button"], .ytp-ad-timed-pie-countdown-container'
    );
    closeButtons.forEach(btn => btn.click());
  }

  // Remove ad containers that appear dynamically
  function cleanPage() {
    // Remove "Ad" badge items from feed
    document.querySelectorAll('ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer').forEach(el => {
      if (el.querySelector('.badge-style-type-ad, [aria-label="Sponsored"]')) {
        el.remove();
      }
    });
  }

  // Run on mutations
  const observer = new MutationObserver(() => {
    skipAds();
    cleanPage();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Initial run
  skipAds();
  cleanPage();

  // Periodic check for stubborn ads
  setInterval(skipAds, 500);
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
