/*
 * AdminModalView — native <dialog> with two views:
 *   "announcements"  publish / edit / remove public notices
 *   "activities"     read-only admin activity log
 */
(function (S) {
  "use strict";

  const { View } = S.core;
  const { Format } = S.utils;

  const TITLES = { announcements: "Announcements", activities: "Activity logs" };

  class AdminModalView extends View {
    #announcements = [];
    #editingId = null;

    constructor(root, { onSubmit, onRemove }) {
      super(root);
      this.form = this.$("form");
      this.submitButton = this.$('[data-role="submit"]');
      this.error = this.$('[data-bind="error"]');

      this.on("click", '[data-action="close"]', () => this.close());
      // Click on the backdrop (the dialog element itself) closes it.
      this.root.addEventListener("click", (event) => {
        if (event.target === this.root) this.close();
      });

      this.form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const { title, message, tone } = Object.fromEntries(new FormData(this.form));
        this.#setBusy(true);
        try {
          await onSubmit({ id: this.#editingId, title: title.trim(), message: message.trim(), tone });
          this.resetForm();
        } catch {
          this.error.textContent = "Unable to publish. Check the database configuration and rules.";
          this.error.hidden = false;
        } finally {
          this.#setBusy(false);
        }
      });

      this.on("click", '[data-action="cancel-edit"]', () => this.resetForm());
      this.on("click", '[data-action="edit"]', (event, button) => this.#startEdit(this.#itemFor(button)));
      this.on("click", '[data-action="remove"]', (event, button) => {
        const item = this.#itemFor(button);
        if (item && window.confirm(`Remove “${item.title}” from the public dashboard?`)) onRemove(item);
      });
    }

    open(view) {
      this.root.dataset.view = view;
      this.setText("title", TITLES[view]);
      if (!this.root.open) this.root.showModal();
    }

    close() {
      this.root.close();
    }

    render({ announcements, activities }) {
      this.#announcements = announcements;

      this.$('[data-empty="announcements"]').hidden = announcements.length > 0;
      this.renderList(this.$('[data-list="announcements"]'), announcements, {
        template: "tpl-announcement-item",
        update: (el, a) => View.fill(el, { title: a.title, message: a.message }),
      });

      this.$('[data-empty="activities"]').hidden = activities.length > 0;
      this.renderList(this.$('[data-list="activities"]'), activities, {
        template: "tpl-activity-item",
        update: (el, log) => View.fill(el, { message: log.message, meta: `${Format.timestamp(log.timestamp)} · ${log.actor}` }),
      });
    }

    resetForm() {
      this.form.reset();
      this.#editingId = null;
      delete this.root.dataset.editing;
      this.error.hidden = true;
      this.setText("formTitle", "Make an announcement");
      this.setText("submitLabel", "Publish");
    }

    #startEdit(item) {
      if (!item) return;
      this.#editingId = item.id;
      this.root.dataset.editing = "";
      const { elements } = this.form;
      elements.namedItem("title").value = item.title;
      elements.namedItem("message").value = item.message;
      elements.namedItem("tone").value = item.tone;
      this.setText("formTitle", "Edit announcement");
      this.setText("submitLabel", "Save changes");
      elements.namedItem("title").focus();
    }

    #itemFor(button) {
      const key = button.closest("[data-key]")?.dataset.key;
      return this.#announcements.find((a) => a.id === key);
    }

    #setBusy(busy) {
      this.submitButton.disabled = busy;
      if (busy) this.setText("submitLabel", "Saving...");
      else this.setText("submitLabel", this.#editingId ? "Save changes" : "Publish");
    }
  }

  S.views.AdminModalView = AdminModalView;
})(window.Seismic);
