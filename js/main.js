/* Shepherdex frontend — theme, auth, nav, PWA */
(function () {
  var stored = localStorage.getItem('shepherdex_theme');
  var theme = stored || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
})();

function getPreferredTheme() {
  var stored = localStorage.getItem('shepherdex_theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('shepherdex_theme', theme);
  updateThemeIcons(theme);
  var meta = document.querySelector('meta[name="theme-color"]:not([media])');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = theme === 'dark' ? '#0f1115' : '#343a40';
}

function toggleTheme() {
  var current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

function updateThemeIcons(theme) {
  document.querySelectorAll('[data-theme-icon]').forEach(function (el) {
    el.innerHTML = theme === 'dark'
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  });
}

var deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', function (event) {
  event.preventDefault();
  deferredInstallPrompt = event;
  setupInstallBanner();
});

window.addEventListener('appinstalled', function () {
  deferredInstallPrompt = null;
  var banner = document.getElementById('installBanner');
  if (banner) banner.classList.remove('show');
});

document.addEventListener('DOMContentLoaded', function () {
  applyTheme(getPreferredTheme());
  setupSidebarNavigation();
  setupPublicNavigation();
  var loginError = document.getElementById('loginError');
  var loginReason = new URLSearchParams(window.location.search).get('reason');
  if (loginError && loginReason === 'admin-only') {
    loginError.textContent = 'This account does not have permission to access the admin panel.';
    loginError.style.display = 'block';
  } else if (loginError && loginReason === 'invalid-session') {
    loginError.textContent = 'Your sign-in session was invalid. Please sign in again.';
    loginError.style.display = 'block';
  }
  setupInstallBanner();
  if ('serviceWorker' in navigator && window.isSecureContext) {
    var serviceWorkerPath = window.location.pathname.indexOf('/admin/') !== -1 ? '../sw.js' : './sw.js';
    navigator.serviceWorker.register(serviceWorkerPath).catch(function (error) {
      console.error('Shepherdex offline support could not start:', error);
    });
  }
});

function setupInstallBanner() {
  if (!document.body) {
    document.addEventListener('DOMContentLoaded', setupInstallBanner, { once: true });
    return;
  }
  if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) return;

  var isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!deferredInstallPrompt && !isIos) return;

  var banner = document.getElementById('installBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.className = 'install-banner';
    banner.id = 'installBanner';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');

    var message = document.createElement('p');
    message.id = 'installMessage';
    banner.appendChild(message);

    var actions = document.createElement('div');
    actions.className = 'install-actions';
    var installButton = document.createElement('button');
    installButton.type = 'button';
    installButton.className = 'btn btn-primary btn-sm';
    installButton.id = 'installAppButton';
    installButton.textContent = 'Install';
    installButton.addEventListener('click', async function () {
      if (!deferredInstallPrompt) return;
      var installPrompt = deferredInstallPrompt;
      deferredInstallPrompt = null;
      try {
        await installPrompt.prompt();
        await installPrompt.userChoice;
        banner.classList.remove('show');
      } catch (error) {
        console.error('Shepherdex installation prompt failed:', error);
      }
    });
    actions.appendChild(installButton);

    var dismissButton = document.createElement('button');
    dismissButton.type = 'button';
    dismissButton.className = 'btn btn-ghost btn-sm';
    dismissButton.textContent = 'Not now';
    dismissButton.setAttribute('aria-label', 'Dismiss install instructions');
    dismissButton.addEventListener('click', function () {
      banner.classList.remove('show');
    });
    actions.appendChild(dismissButton);
    banner.appendChild(actions);
    document.body.appendChild(banner);
  }

  var message = document.getElementById('installMessage');
  var installButton = document.getElementById('installAppButton');
  if (deferredInstallPrompt) {
    message.textContent = 'Install Shepherdex on this device for quick access.';
    installButton.hidden = false;
  } else {
    message.textContent = 'To install, tap Share in Safari, then choose “Add to Home Screen”.';
    installButton.hidden = true;
  }
  banner.classList.add('show');
}

function toggleMobileMenu(forceOpen) {
  var nav = document.getElementById('mobileNav');
  if (!nav) return;
  var button = document.querySelector('.public-header .mobile-menu-btn');
  var shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !nav.classList.contains('open');
  nav.classList.toggle('open', shouldOpen);
  nav.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
  if (button) {
    button.setAttribute('aria-expanded', String(shouldOpen));
    if (!shouldOpen && document.activeElement !== button) button.focus();
  }
}

function setupPublicNavigation() {
  var header = document.querySelector('.public-header');
  if (!header) return;
  var nav = header.querySelector('.mobile-nav');
  var button = header.querySelector('.mobile-menu-btn');
  var desktopNav = header.querySelector('.nav-desktop');
  if (!nav) return;
  if (desktopNav) desktopNav.setAttribute('aria-label', 'Main navigation');
  nav.setAttribute('aria-label', 'Mobile navigation');

  var currentPage = window.location.pathname.split('/').pop() || 'index.html';
  header.querySelectorAll('.nav-desktop a, .mobile-nav a').forEach(function (link) {
    var linkedPage = new URL(link.getAttribute('href'), window.location.href).pathname.split('/').pop();
    var isCurrent = linkedPage === currentPage;
    link.classList.toggle('active', isCurrent);
    if (isCurrent) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  nav.setAttribute('aria-hidden', String(!nav.classList.contains('open')));
  if (button) {
    button.type = 'button';
    button.setAttribute('aria-label', 'Toggle navigation menu');
    button.setAttribute('aria-controls', 'mobileNav');
    button.setAttribute('aria-expanded', String(nav.classList.contains('open')));
  }
  nav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () { toggleMobileMenu(false); });
  });
  document.addEventListener('click', function (event) {
    if (nav.classList.contains('open') && !header.contains(event.target)) toggleMobileMenu(false);
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && nav.classList.contains('open')) toggleMobileMenu(false);
  });
  window.addEventListener('resize', function () {
    if (window.matchMedia('(min-width: 769px)').matches) {
      nav.classList.remove('open');
      nav.setAttribute('aria-hidden', 'true');
      if (button) button.setAttribute('aria-expanded', 'false');
    }
  });
}

function toggleSidebar() {
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('sidebarOverlay');
  if (!sidebar) return;
  var shouldOpen = !sidebar.classList.contains('open');
  sidebar.classList.toggle('open', shouldOpen);
  if (overlay) {
    overlay.classList.toggle('open', shouldOpen);
    overlay.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
  }
  var isMobile = window.matchMedia('(max-width: 768px)').matches;
  sidebar.setAttribute('aria-hidden', isMobile && !shouldOpen ? 'true' : 'false');
  document.body.classList.toggle('sidebar-open', isMobile && shouldOpen);
  document.querySelectorAll('button[onclick="toggleSidebar()"]').forEach(function (button) {
    if (!sidebar.contains(button)) button.setAttribute('aria-expanded', String(shouldOpen));
  });
  if (isMobile) {
    if (shouldOpen) {
      var closeButton = sidebar.querySelector('button[onclick="toggleSidebar()"]');
      if (closeButton) closeButton.focus();
    } else {
      var menuButton = document.querySelector('.admin-header button[onclick="toggleSidebar()"]');
      if (menuButton) menuButton.focus();
    }
  }
}

function setupSidebarNavigation() {
  var sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  var overlay = document.getElementById('sidebarOverlay');
  var isMobile = window.matchMedia('(max-width: 768px)').matches;
  sidebar.setAttribute('aria-hidden', isMobile ? 'true' : 'false');
  if (overlay) overlay.setAttribute('aria-hidden', 'true');

  var sidebarNav = sidebar.querySelector('.sidebar-nav');
  if (sidebarNav) {
    var groups = [
      { title: 'Overview', links: [['Dashboard', 'dashboard.html']] },
      { title: 'People', links: [['Members', 'members.html'], ['Visitors', 'visitors.html'], ['Church Card', 'church-card.html']] },
      { title: 'Church Life', links: [['Events', 'events.html'], ['Ministries', 'ministries.html'], ['Tasks', 'tasks.html']] },
      { title: 'Pastoral', links: [['Prayer Requests', 'prayer.html'], ['Pastoral Care', 'pastoral.html']] },
      { title: 'Finance & Trust', links: [['Accountability', 'accountability.html'], ['Audit Log', 'audit.html']] },
      { title: 'Knowledge', links: [['Archives', 'archives.html'], ['Data Analysis', 'intelligence.html']] },
      { title: 'Admin', links: [['Communication', 'communication.html'], ['Settings', 'settings.html']] }
    ];
    var currentPage = window.location.pathname.split('/').pop();
    var basePath = window.location.pathname.indexOf('/admin/') !== -1 ? '' : 'admin/';
    sidebarNav.replaceChildren();
    groups.forEach(function (group) {
      var section = document.createElement('div');
      section.className = 'nav-group';
      var title = document.createElement('div');
      title.className = 'nav-group-title';
      title.textContent = group.title;
      section.appendChild(title);
      group.links.forEach(function (item) {
        var link = document.createElement('a');
        link.className = 'nav-link';
        link.href = basePath + item[1];
        link.textContent = item[0];
        if (item[1] === currentPage) {
          link.classList.add('active');
          link.setAttribute('aria-current', 'page');
        }
        section.appendChild(link);
      });
      sidebarNav.appendChild(section);
    });
  }

  document.querySelectorAll('button[onclick="toggleSidebar()"]').forEach(function (button) {
    button.type = 'button';
    if (sidebar.contains(button)) {
      if (!button.hasAttribute('aria-label')) button.setAttribute('aria-label', 'Close navigation menu');
    } else {
      button.setAttribute('aria-label', 'Open navigation menu');
      button.setAttribute('aria-controls', 'sidebar');
      button.setAttribute('aria-expanded', 'false');
    }
  });

  sidebar.querySelectorAll('.nav-link').forEach(function (link) {
    link.addEventListener('click', function () {
      if (window.matchMedia('(max-width: 768px)').matches && sidebar.classList.contains('open')) {
        toggleSidebar();
      }
    });
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && sidebar.classList.contains('open')) toggleSidebar();
  });
  window.addEventListener('resize', function () {
    var mobile = window.matchMedia('(max-width: 768px)').matches;
    if (!mobile) {
      sidebar.classList.remove('open');
      sidebar.setAttribute('aria-hidden', 'false');
      document.body.classList.remove('sidebar-open');
      if (overlay) {
        overlay.classList.remove('open');
        overlay.setAttribute('aria-hidden', 'true');
      }
      document.querySelectorAll('.admin-header button[onclick="toggleSidebar()"]').forEach(function (button) {
        button.setAttribute('aria-expanded', 'false');
      });
    } else {
      var isOpen = sidebar.classList.contains('open');
      sidebar.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
      document.body.classList.toggle('sidebar-open', isOpen);
      if (overlay) {
        overlay.classList.toggle('open', isOpen);
        overlay.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
      }
    }
  });
}

function toggleLang() {
  var btn = document.getElementById('langBtn');
  if (!btn) return;
  btn.textContent = btn.textContent.trim() === 'EN' ? 'FR' : 'EN';
}

function handleLogin(e) {
  e.preventDefault();
  var errorEl = document.getElementById('loginError');
  if (errorEl) {
    errorEl.textContent = 'Authentication is not configured. Contact the site administrator.';
    errorEl.style.display = 'block';
  }
}

function getLoginPath() {
  return window.location.pathname.indexOf('/admin/') !== -1 ? '../login.html' : 'login.html';
}

function requireAuth() {
  var storedUser = localStorage.getItem('shepherdex_user');
  if (!storedUser) {
    window.location.href = getLoginPath();
    return;
  }

  var user;
  try {
    user = JSON.parse(storedUser);
  } catch (error) {
    localStorage.removeItem('shepherdex_user');
    window.location.href = getLoginPath() + '?reason=invalid-session';
    return;
  }

  if (!user || user.role !== 'admin') {
    window.location.href = getLoginPath() + '?reason=admin-only';
    return;
  }

  var el = document.getElementById('userName');
  if (el && user.name) el.textContent = user.name + ' · admin';
}

function logout() {
  localStorage.removeItem('shepherdex_user');
  window.location.href = getLoginPath();
}

function handleVisitorSubmit(e) {
  showUnavailableForm(e);
}

function showUnavailableForm(e) {
  e.preventDefault();
  var message = e.currentTarget.querySelector('[data-form-message]');
  if (message) {
    message.textContent = e.currentTarget.getAttribute('data-unavailable-message') || 'This form is not connected to a service yet. Your information was not sent.';
    message.hidden = false;
  }
}

function filterTable(inputId, tableId) {
  var q = (document.getElementById(inputId) || {}).value || '';
  q = q.toLowerCase();
  var table = document.getElementById(tableId);
  if (!table) return;
  var rows = table.querySelectorAll('tbody tr');
  rows.forEach(function (row) {
    var text = row.textContent.toLowerCase();
    row.style.display = text.indexOf(q) !== -1 ? '' : 'none';
  });
}
