/*
 * SidebarView — admin navigation: collapse toggle, modal shortcuts, theme.
 */
(function (S) {
  "use strict";

  class SidebarView extends S.core.View {
    constructor(root, { onToggleCollapse, onToggleTheme, onOpen }) {
      super(root);
      this.on("click", '[data-action="collapse"]', () => onToggleCollapse());
      this.on("click", '[data-action="toggle-theme"]', () => onToggleTheme());
      this.on("click", "[data-open]", (event, el) => onOpen(el.dataset.open));
    }

    setCollapsed(collapsed) {
      this.root.dataset.collapsed = String(collapsed);
      const toggle = this.$('[data-action="collapse"]');
      const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
      toggle.setAttribute("aria-expanded", String(!collapsed));
    }
  }

  S.views.SidebarView = SidebarView;
})(window.Seismic);
