/*
 * EventTableView — searchable, filterable, sortable, paginated event log.
 *
 * The query (search / filter / sort / page) is view state; the filtering
 * itself is delegated to SeismicModel.query so the rules live in the model.
 */
(function (S) {
  "use strict";

  const { View } = S.core;
  const { Format } = S.utils;
  const { SeismicModel } = S.models;
  const { pageSize } = S.config;

  const ARIA_SORT = { asc: "ascending", desc: "descending" };

  class EventTableView extends View {
    #history = [];
    #filtered = [];
    #query = { search: "", status: "ALL", sortKey: "timestamp", sortDir: "desc", page: 0 };

    constructor(root, { onExport }) {
      super(root);
      this.list = this.$("[data-list]");
      this.emptyBody = this.$("[data-empty]");
      this.pagination = this.$("[data-pagination]");

      this.$('[data-input="search"]').addEventListener("input", (e) => this.#update({ search: e.target.value, page: 0 }));
      this.$('[data-input="status"]').addEventListener("change", (e) => this.#update({ status: e.target.value, page: 0 }));

      this.on("click", "[data-sort]", (event, button) => {
        const key = button.dataset.sort;
        const { sortKey, sortDir } = this.#query;
        this.#update(
          key === sortKey ? { sortDir: sortDir === "asc" ? "desc" : "asc", page: 0 } : { sortKey: key, sortDir: "desc", page: 0 },
        );
      });

      this.on("click", "[data-page]", (event, button) => this.#update({ page: this.#query.page + Number(button.dataset.page) }));
      this.on("click", "[data-export]", (event, button) => onExport(button.dataset.export, this.#filtered));
    }

    render(history) {
      this.#history = history;
      this.#draw();
    }

    #update(patch) {
      Object.assign(this.#query, patch);
      this.#draw();
    }

    #draw() {
      const q = this.#query;
      this.#filtered = SeismicModel.query(this.#history, q);
      const total = this.#filtered.length;
      const pages = Math.max(1, Math.ceil(total / pageSize));
      q.page = Math.min(Math.max(0, q.page), pages - 1);

      const rows = this.#filtered.slice(q.page * pageSize, (q.page + 1) * pageSize);
      this.renderList(this.list, rows, {
        template: "tpl-event-row",
        update: (tr, r) => {
          View.fill(tr, {
            timestamp: Format.timestamp(r.timestamp),
            magnitude: r.magnitude.toFixed(4),
            status: r.status,
            x: r.x.toFixed(4),
            y: r.y.toFixed(4),
            z: r.z.toFixed(4),
          });
          tr.querySelector('[data-bind="status"]').dataset.status = r.status;
        },
      });
      this.emptyBody.hidden = rows.length > 0;

      this.$$("th[data-col]").forEach((th) => {
        if (th.dataset.col === q.sortKey) th.setAttribute("aria-sort", ARIA_SORT[q.sortDir]);
        else th.removeAttribute("aria-sort");
      });

      this.setText("count", `${total} of ${this.#history.length} records`);
      this.pagination.hidden = total <= pageSize;
      this.setText("pageInfo", `Page ${q.page + 1} of ${pages} - ${total} records`);
      this.$('[data-page="-1"]').disabled = q.page === 0;
      this.$('[data-page="1"]').disabled = q.page >= pages - 1;
    }
  }

  S.views.EventTableView = EventTableView;
})(window.Seismic);
