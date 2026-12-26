/*
 * View — base class binding one region of static HTML.
 *
 * Markup lives in the .html pages; views never build layout. They only:
 *   - write text into  [data-bind="name"]  elements,
 *   - toggle state attributes (data-status, data-state, hidden, aria-*),
 *   - clone <template> elements for repeated items (keyed, so DOM is reused),
 *   - forward user intent to the controller through callbacks.
 */
(function (S) {
  "use strict";

  class View {
    constructor(root) {
      this.root = typeof root === "string" ? document.querySelector(root) : root;
      if (!this.root) throw new Error(`${this.constructor.name}: root element "${root}" not found`);
    }

    $(selector) {
      return this.root.querySelector(selector);
    }

    $$(selector) {
      return [...this.root.querySelectorAll(selector)];
    }

    /** Set textContent of every [data-bind=name] inside this view. */
    setText(name, value) {
      View.fill(this.root, { [name]: value });
    }

    show(visible = true) {
      this.root.hidden = !visible;
    }

    /** Delegated event listener: handler(event, matchedElement). */
    on(type, selector, handler) {
      this.root.addEventListener(type, (event) => {
        const target = event.target.closest(selector);
        if (target && this.root.contains(target)) handler(event, target);
      });
    }

    /**
     * Keyed list rendering: reuses existing elements by key, creates missing
     * ones from a <template>, removes stale ones and keeps the given order.
     */
    renderList(container, items, { template, key = (item) => item.id, update }) {
      const existing = new Map();
      for (const el of container.children) if (el.dataset.key) existing.set(el.dataset.key, el);

      items.forEach((item, index) => {
        const id = String(key(item));
        let el = existing.get(id);
        if (el) existing.delete(id);
        else {
          el = View.clone(template);
          el.dataset.key = id;
        }
        update(el, item, index);
        if (container.children[index] !== el) container.insertBefore(el, container.children[index] ?? null);
      });

      existing.forEach((el) => el.remove());
    }

    /** Write values into [data-bind] descendants of an element. */
    static fill(el, values) {
      for (const [name, value] of Object.entries(values)) {
        el.querySelectorAll(`[data-bind="${name}"]`).forEach((node) => {
          node.textContent = value;
        });
      }
    }

    /** Clone the first element of a <template id="..."> and hydrate its icons. */
    static clone(templateId) {
      const template = document.getElementById(templateId);
      if (!template) throw new Error(`Template #${templateId} not found`);
      const el = template.content.firstElementChild.cloneNode(true);
      S.core.Icons.hydrate(el);
      return el;
    }
  }

  S.core.View = View;
})(window.Seismic);
