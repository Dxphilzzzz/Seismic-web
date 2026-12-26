/*
 * LoaderView — full-screen "Connecting…" overlay; fades out once data arrives.
 */
(function (S) {
  "use strict";

  class LoaderView extends S.core.View {
    setLoading(isLoading) {
      this.root.classList.toggle("loader--done", !isLoading);
      this.root.setAttribute("aria-hidden", String(!isLoading));
    }
  }

  S.views.LoaderView = LoaderView;
})(window.Seismic);
