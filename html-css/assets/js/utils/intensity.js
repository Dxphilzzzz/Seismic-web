/*
 * Intensity — seismic domain rules (single place for thresholds logic).
 */
(function (S) {
  "use strict";

  const Intensity = {
    LEVELS: Object.freeze(["WEAK", "MODERATE", "STRONG"]),

    /** WEAK < 10.5 ≤ MODERATE < 12 ≤ STRONG */
    classify(magnitude) {
      const { moderate, strong } = S.config.thresholds;
      if (magnitude >= strong) return "STRONG";
      if (magnitude >= moderate) return "MODERATE";
      return "WEAK";
    },
  };

  S.utils.Intensity = Intensity;
})(window.Seismic);
