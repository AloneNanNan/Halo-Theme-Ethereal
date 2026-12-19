// @ts-nocheck
import { lockPageScroll, unlockPageScroll } from "../../utils/scroll-lock";
if (!window.__navbarPanelToggleBound) {
  window.__navbarPanelToggleBound = true;

  var drawerMode = !!document.getElementById("nav-menu-root");

  var navPanelRootMoved = false;

  function ensureNavPanelInBody() {
    var root = document.getElementById("nav-menu-root");
    if (!root) return;
    if (root.parentElement !== document.body) {
      document.body.appendChild(root);
    }
    if (!navPanelRootMoved) {
      navPanelRootMoved = true;
      var observer = new MutationObserver(function () {
        if (root.parentElement !== document.body) {
          document.body.appendChild(root);
          observer.disconnect();
        }
      });
      observer.observe(document.body, { childList: true });
    }
  }

  // 切换抽屉模式开关；滚动锁与模态框共用 scroll-lock.ts（锁 html，勿改回 body overflow）
  function setNavMenuOpen(open) {
    if (open) {
      ensureNavPanelInBody();
      document.body.classList.add("nav-menu-open");
      lockPageScroll();
    } else {
      document.body.classList.remove("nav-menu-open");
      unlockPageScroll();
    }
  }

  function toggleAccordionPanel(force) {
    var panel = document.getElementById("nav-menu-panel");
    if (!panel) return;
    if (typeof force === "boolean") {
      panel.classList.toggle("float-panel-closed", !force);
    } else {
      panel.classList.toggle("float-panel-closed");
    }
  }

  function toggleSubmenu(buttonEl, submenuId) {
    var submenu = document.getElementById(submenuId);
    if (!submenu) return;
    var arrow = buttonEl.querySelector("span");
    var isExpanded = !submenu.classList.contains("hidden");

    var panel = document.getElementById("nav-menu-panel");
    if (panel) {
      var openSubmenus = panel.querySelectorAll(
        '[id^="submenu-"]:not(.hidden)',
      );
      openSubmenus.forEach(function (openSm) {
        if (openSm.id !== submenuId) {
          openSm.classList.add("hidden");
          var flexDiv = openSm.previousElementSibling;
          if (flexDiv) {
            var toggleBtn = flexDiv.querySelector(".submenu-toggle");
            if (toggleBtn) {
              var btnArrow = toggleBtn.querySelector("span");
              if (btnArrow) btnArrow.classList.remove("rotate-90");
              toggleBtn.setAttribute("aria-expanded", "false");
            }
          }
        }
      });
    }

    submenu.classList.toggle("hidden");
    if (arrow) arrow.classList.toggle("rotate-90");
    buttonEl.setAttribute("aria-expanded", String(!isExpanded));
  }

  function updateNavMenuActive() {
    var panel = document.getElementById("nav-menu-panel");
    if (!panel) return;
    var path = window.location.pathname;
    var links = panel.querySelectorAll("a[data-nav-link]");
    links.forEach(function (link) {
      var href = link.getAttribute("href");
      var match = false;
      if (href) {
        if (href !== "#" && href.charAt(0) !== "#") {
          try {
            var url = new URL(href, window.location.origin);
            // 必须连 origin 一起比：只比 pathname 时，与当前页 path 相同的外链
            // （首页 / 最典型）会误高亮
            match =
              url.origin === window.location.origin && url.pathname === path;
          } catch (e) {
            match = false;
          }
        }
      }
      link.classList.toggle("nav-drawer-link-active", match);
    });
  }

  ensureNavPanelInBody();

  document.addEventListener("click", function (e) {
    var target =
      e.target && e.target.closest
        ? e.target.closest("#display-settings-switch, #nav-menu-switch")
        : null;
    if (target) {
      if (target.id === "display-settings-switch") {
        var panel = document.getElementById("display-setting");
        if (panel) panel.classList.toggle("float-panel-closed");
      } else if (drawerMode) {
        setNavMenuOpen(!document.body.classList.contains("nav-menu-open"));
      } else {
        toggleAccordionPanel();
      }
      return;
    }

    if (!drawerMode) {
      var toggleBtn =
        e.target && e.target.closest
          ? e.target.closest(".submenu-toggle")
          : null;
      if (toggleBtn) {
        var submenuId = toggleBtn.getAttribute("data-submenu-id");
        if (submenuId) toggleSubmenu(toggleBtn, submenuId);
        return;
      }
      var panelLink =
        e.target && e.target.closest
          ? e.target.closest("#nav-menu-panel a")
          : null;
      if (panelLink) {
        if (panelLink.getAttribute("href") === "#") {
          var linkRow = panelLink.parentElement;
          var rowToggle = linkRow
            ? linkRow.querySelector(".submenu-toggle")
            : null;
          if (rowToggle) {
            e.preventDefault();
            var rowSubmenuId = rowToggle.getAttribute("data-submenu-id");
            if (rowSubmenuId) toggleSubmenu(rowToggle, rowSubmenuId);
            return;
          }
        }
        toggleAccordionPanel(false);
        return;
      }
      if (
        e.target &&
        e.target.closest &&
        !e.target.closest("#nav-menu-panel")
      ) {
        var ap = document.getElementById("nav-menu-panel");
        if (ap && !ap.classList.contains("float-panel-closed")) {
          toggleAccordionPanel(false);
        }
      }
      return;
    }

    if (e.target && e.target.closest && e.target.closest("#nav-menu-overlay")) {
      setNavMenuOpen(false);
      return;
    }
    if (
      e.target &&
      e.target.closest &&
      e.target.closest("#nav-menu-close, #nav-menu-panel a[data-nav-link]")
    ) {
      setNavMenuOpen(false);
    }
  });

  if (drawerMode) updateNavMenuActive();

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawerMode) {
      if (document.body.classList.contains("nav-menu-open")) {
        setNavMenuOpen(false);
      }
    }
  });

  function bindSwupHooks() {
    if (!window.swup || !window.swup.hooks) return;
    window.swup.hooks.on("page:view", function () {
      if (drawerMode) {
        updateNavMenuActive();
        setNavMenuOpen(false);
      }
    });
  }
  if (window.swup && window.swup.hooks) {
    bindSwupHooks();
  } else {
    document.addEventListener("swup:enable", bindSwupHooks);
  }
}

(function () {
  if (!window.matchMedia("(pointer: coarse)").matches) return;
  if (window.matchMedia("(max-width: 1023px)").matches) return;

  function closeAll() {
    document.querySelectorAll(".group.submenu-open").forEach(function (g) {
      g.classList.remove("submenu-open");
    });
  }

  window.addEventListener(
    "click",
    function (e) {
      if (e.target.closest(".submenu-panel")) {
        closeAll();
        return;
      }

      var group = e.target.closest("#navbar .group");
      if (!group) {
        closeAll();
        return;
      }
      if (!group.querySelector(":scope > .submenu-panel")) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      var isOpen = group.classList.contains("submenu-open");
      closeAll();
      if (!isOpen) group.classList.add("submenu-open");
    },
    { capture: true },
  );
})();

if (!window.__navbarScrollGlassBound) {
  window.__navbarScrollGlassBound = true;

  var NAVBAR_SCROLL_THRESHOLD = 50;
  var navbarScrollTicking = false;

  function updateNavbarScrolled() {
    navbarScrollTicking = false;
    var root = document.documentElement;
    if (
      root.classList.contains("is-changing") ||
      root.classList.contains("is-animating")
    ) {
      return;
    }
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    root.classList.toggle("navbar-scrolled", y > NAVBAR_SCROLL_THRESHOLD);
  }

  function requestNavbarScrollUpdate() {
    if (navbarScrollTicking) return;
    navbarScrollTicking = true;
    requestAnimationFrame(updateNavbarScrolled);
  }

  window.addEventListener("scroll", requestNavbarScrollUpdate, {
    passive: true,
  });
  window.addEventListener("resize", requestNavbarScrollUpdate, {
    passive: true,
  });

  var navbarRoot = document.documentElement;
  var navbarWasTransitioning = false;

  function checkNavbarTransitionEnd() {
    var now =
      navbarRoot.classList.contains("is-changing") ||
      navbarRoot.classList.contains("is-animating");
    if (navbarWasTransitioning && !now) requestNavbarScrollUpdate();
    navbarWasTransitioning = now;
  }

  new MutationObserver(checkNavbarTransitionEnd).observe(navbarRoot, {
    attributes: true,
    attributeFilter: ["class"],
  });

  updateNavbarScrolled();
}
