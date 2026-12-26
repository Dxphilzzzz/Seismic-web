/*
 * AnnouncementBannerView — newest active announcement on the public page.
 * Tone (info / maintenance / warning) is a data attribute; CSS picks the
 * colour and icon.
 */
(function (S) {
  "use strict";

  class AnnouncementBannerView extends S.core.View {
    constructor(root) {
      super(root);
      this.banner = this.$(".announcement");
    }

    render(announcement) {
      this.show(Boolean(announcement));
      if (!announcement) return;
      this.banner.dataset.tone = announcement.tone;
      S.core.View.fill(this.banner, { title: announcement.title, message: announcement.message });
    }
  }

  S.views.AnnouncementBannerView = AnnouncementBannerView;
})(window.Seismic);
