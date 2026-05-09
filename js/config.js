/**
 * Demo configuration — replace with production values from Monetas.
 */
(function (root) {
  root.MonetasCalculatorConfig = {
    currentAnnualRate: 0.06,
    annualRateImprovement: 0.0041,
    refinanceFeeAud: 800,
    refinanceIntervalYears: 2,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
