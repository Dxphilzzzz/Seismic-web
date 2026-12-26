/*
 * ErrorBannerView — data-source error with a Retry (reload) button.
 */
(function (S) {
  "use strict";

  class ErrorBannerView extends S.core.View {
    constructor(root) {
      super(root);
      this.on("click", '[data-action="retry"]', () => window.location.reload());
    }

    render(error) {
      this.show(Boolean(error));
      if (error) this.setText("message", error);
    }
  }

  S.views.ErrorBannerView = ErrorBannerView;
})(window.Seismic);
