/**
 * Celebrity Finder — app.js
 * Phase 1: UI Foundation
 *
 * This file handles:
 *   1. Single-page navigation (switching visible views)
 *   2. Dark / light theme toggling
 *   3. Mobile hamburger menu
 *
 * Written in plain ES5-compatible JavaScript — no imports, no modules.
 * Everything runs after the DOM is fully loaded (script is at bottom of body).
 */


/* ============================================================
   SECTION 1 — NAVIGATION
   ============================================================
   The page has four <section class="view"> elements:
     #view-home, #view-algorithms, #view-how-to-play, #view-about
   Only the active one is visible. All others have the HTML
   "hidden" attribute, which sets display:none via CSS.

   Every link or button that carries a data-view="..." attribute
   triggers a view switch when clicked.
   ============================================================ */

/**
 * showView — makes one view visible and hides all others.
 *
 * @param {string} viewId - The value of the data-view attribute
 *                          e.g. "home", "algorithms", "how-to-play", "about"
 */
function showView(viewId, extra) {
  /* Build the full section ID: "home" → "view-home" */
  var sectionId = 'view-' + viewId;

  /* Grab every view section on the page */
  var allViews = document.querySelectorAll('.view');

  /* Loop through each view: show the target, hide the rest */
  for (var i = 0; i < allViews.length; i++) {
    var view = allViews[i];

    if (view.id === sectionId) {
      /* Activate: remove hidden + add active class */
      view.removeAttribute('hidden');
      view.classList.add('active');
    } else {
      /* Deactivate: add hidden + remove active class */
      view.setAttribute('hidden', '');
      view.classList.remove('active');
    }
  }

  /* Update active styling on desktop nav links */
  updateNavActive(viewId);

  /* Scroll to top so the new view starts from the beginning */
  window.scrollTo({ top: 0, behavior: 'smooth' });

  /* Close mobile menu if it is open */
  closeMobileMenu();

  /* Notify Player Mode UI when navigating to Play view */
  if (viewId === 'play' && typeof PlayerUI !== 'undefined' && PlayerUI.onEnterView) {
    PlayerUI.onEnterView();
  }

  /* Notify Algorithm Visualizer when navigating to Visualizer view */
  if (viewId === 'visualizer' && typeof Visualizer !== 'undefined' && Visualizer.onEnterView) {
    Visualizer.onEnterView(extra);
  }

  /* Notify Compare module when navigating to Compare view */
  if (viewId === 'compare' && typeof Compare !== 'undefined' && Compare.onEnterView) {
    Compare.onEnterView();
  }
}


/**
 * updateNavActive — syncs the "active" class on nav links
 * to reflect the currently shown view.
 *
 * @param {string} viewId - e.g. "home", "algorithms"
 */
function updateNavActive(viewId) {
  /* Desktop nav links */
  var desktopLinks = document.querySelectorAll('.nav-link');
  for (var i = 0; i < desktopLinks.length; i++) {
    var link = desktopLinks[i];
    if (link.getAttribute('data-view') === viewId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  }

  /* Mobile nav links */
  var mobileLinks = document.querySelectorAll('.mobile-nav-link');
  for (var j = 0; j < mobileLinks.length; j++) {
    var mLink = mobileLinks[j];
    if (mLink.getAttribute('data-view') === viewId) {
      mLink.classList.add('active');
    } else {
      mLink.classList.remove('active');
    }
  }
}


/**
 * attachNavListeners — attaches click listeners to every element
 * that has a data-view="..." attribute.
 * This covers nav links, logo, hero buttons, and mode card buttons.
 */
function attachNavListeners() {
  /* Select all elements that have a data-view attribute */
  var navItems = document.querySelectorAll('[data-view]');

  for (var i = 0; i < navItems.length; i++) {
    /* Use an IIFE to capture the current element's data-view value
       so the closure inside addEventListener sees the right value */
    (function(el) {
      el.addEventListener('click', function(event) {
        /* Prevent the browser from following a href="#" and jumping */
        event.preventDefault();

        /* Read which view to switch to */
        var targetView = el.getAttribute('data-view');
        var algoPref = el.getAttribute('data-algo');

        /* Switch the view */
        showView(targetView, algoPref);
      });
    })(navItems[i]);
  }
}


/* ============================================================
   SECTION 2 — THEME SWITCHING
   ============================================================
   The theme is stored as a data-theme attribute on <html>.
   CSS variables in :root (light) and [data-theme="dark"] (dark)
   handle all colour differences — no inline style changes needed.

   The preference is saved to localStorage so it persists across
   browser sessions.
   ============================================================ */

/* Key used to save the theme preference in localStorage */
var THEME_STORAGE_KEY = 'celebrity-finder-theme';

/**
 * setTheme — applies a theme by updating the HTML data attribute
 * and saving the choice to localStorage.
 *
 * @param {string} theme - Either "light" or "dark"
 */
function setTheme(theme) {
  /* Apply the theme to the root element */
  document.documentElement.setAttribute('data-theme', theme);

  /* Remember the choice for next visit */
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (e) {
    /* localStorage may be unavailable in some private modes — ignore */
  }
}


/**
 * toggleTheme — flips between light and dark.
 * Called each time the theme-toggle button is clicked.
 */
function toggleTheme() {
  /* Read the current theme from the HTML element */
  var current = document.documentElement.getAttribute('data-theme');

  /* Switch to the opposite theme */
  if (current === 'dark') {
    setTheme('light');
  } else {
    setTheme('dark');
  }
}


/**
 * loadSavedTheme — on page load, restores the user's last theme choice.
 * If no preference is saved, it checks the OS/browser preference
 * via the prefers-color-scheme media query.
 */
function loadSavedTheme() {
  var saved = null;

  /* Attempt to read from localStorage */
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch (e) {
    /* Ignore if unavailable */
  }

  if (saved === 'dark' || saved === 'light') {
    /* User has a saved preference — use it */
    setTheme(saved);
  } else {
    /* No saved preference — check OS setting */
    var prefersDark = window.matchMedia &&
                      window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(prefersDark ? 'dark' : 'light');
  }
}


/**
 * attachThemeListener — wires up the theme toggle button.
 */
function attachThemeListener() {
  var toggleBtn = document.getElementById('theme-toggle');

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function() {
      toggleTheme();
    });
  }
}


/* ============================================================
   SECTION 3 — MOBILE HAMBURGER MENU
   ============================================================
   On narrow screens the desktop nav links are hidden.
   The hamburger button opens/closes a dropdown drawer
   (#mobile-menu) by toggling the "is-open" class.
   ============================================================ */

/**
 * openMobileMenu — opens the mobile drawer.
 */
function openMobileMenu() {
  var menu    = document.getElementById('mobile-menu');
  var burger  = document.getElementById('hamburger');

  if (!menu || !burger) return;

  menu.classList.add('is-open');
  menu.setAttribute('aria-hidden', 'false');
  burger.classList.add('is-open');
  burger.setAttribute('aria-expanded', 'true');
  burger.setAttribute('aria-label', 'Close menu');
}


/**
 * closeMobileMenu — closes the mobile drawer.
 */
function closeMobileMenu() {
  var menu    = document.getElementById('mobile-menu');
  var burger  = document.getElementById('hamburger');

  if (!menu || !burger) return;

  /* Move focus out of the drawer before hiding it from assistive tech */
  if (document.activeElement && menu.contains(document.activeElement)) {
    burger.focus();
  }

  menu.classList.remove('is-open');
  menu.setAttribute('aria-hidden', 'true');
  burger.classList.remove('is-open');
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-label', 'Open menu');
}


/**
 * attachHamburgerListener — wires up the hamburger toggle.
 */
function attachHamburgerListener() {
  var burger = document.getElementById('hamburger');

  if (!burger) return;

  burger.addEventListener('click', function() {
    /* Check whether the menu is currently open */
    var isOpen = burger.getAttribute('aria-expanded') === 'true';

    if (isOpen) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  });

  /* Also close the menu if the user clicks outside of it */
  document.addEventListener('click', function(event) {
    var menu   = document.getElementById('mobile-menu');
    var navbar = document.querySelector('.navbar');

    /* If the click target is not inside the navbar, close the menu */
    if (navbar && !navbar.contains(event.target)) {
      closeMobileMenu();
    }
  });
}


/* ============================================================
   SECTION 4 — KEYBOARD ACCESSIBILITY
   ============================================================
   Allow keyboard users to trigger nav links and buttons
   using the Enter or Space keys when they are focused.
   ============================================================ */

/**
 * attachKeyboardNav — adds keydown listeners to algo-cards
 * which have tabindex="0" so they receive keyboard focus.
 */
function attachKeyboardNav() {
  var cards = document.querySelectorAll('.algo-card[tabindex="0"]');

  for (var i = 0; i < cards.length; i++) {
    cards[i].addEventListener('keydown', function(event) {
      /* Activate card on Enter or Space */
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        /* Focus the button inside this card if present */
        var btn = this.querySelector('button');
        if (btn && !btn.disabled) btn.click();
      }
    });
  }
}


/* ============================================================
   SECTION 5 — INITIALISATION
   ============================================================
   Called once when the page finishes loading.
   Sets up all listeners and applies the saved theme.
   ============================================================ */

/**
 * init — entry point; runs after the DOM is ready.
 */
function init() {
  /* 1. Restore the user's preferred colour theme */
  loadSavedTheme();

  /* 2. Wire up all data-view navigation items */
  attachNavListeners();

  /* 3. Wire up the dark/light theme toggle button */
  attachThemeListener();

  /* 4. Wire up the mobile hamburger button */
  attachHamburgerListener();

  /* 5. Add keyboard support for algo-cards */
  attachKeyboardNav();

  /* 6. Make sure the Home view is shown first */
  showView('home');

  /* Log a friendly message to the browser console */
  console.log(
    '%c★ CelebrityFinder — Ready',
    'color: #E6002D; font-weight: bold; font-size: 14px;'
  );
}


/* ── Start the application ── */
init();
