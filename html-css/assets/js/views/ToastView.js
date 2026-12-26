/*
 * ToastView — bottom-left stack of sensor offline / recovered toasts.
 * Toasts stay until dismissed (same as the original).
 */
(function (S) {
  "use strict";

  class ToastView extends S.core.View {
    constructor(root, { onDismiss }) {
      super(root);
      this.on("click", '[data-action="dismiss"]', (event, button) => {
        onDismiss(button.closest("[data-key]").dataset.key);
      });
    }

    render(toasts) {
      this.show(toasts.length > 0);
      this.renderList(this.root, toasts, {
        template: "tpl-toast",
        update: (toast, data) => {
          toast.dataset.type = data.type;
          S.core.View.fill(toast, { message: data.message });
        },
      });
    }
  }

  S.views.ToastView = ToastView;
})(window.Seismic);
