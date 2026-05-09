/**
 * Pure mortgage savings estimation (MVP placeholders — swap for Monetas IP).
 * No I/O, no DOM, deterministic for same inputs + config.
 * UMD-style: works in browser (globalThis.MonetasMortgageEngine) and Node (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MonetasMortgageEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function factory() {
  'use strict';

  function monthlyPayment(principal, annualRate, termMonths) {
    if (!Number.isFinite(principal) || principal <= 0) return 0;
    if (!Number.isFinite(termMonths) || termMonths <= 0) return 0;
    if (!Number.isFinite(annualRate) || annualRate < 0) return 0;
    if (annualRate === 0) return principal / termMonths;

    const r = annualRate / 12;
    const n = termMonths;
    const factor = Math.pow(1 + r, n);
    return (principal * r * factor) / (factor - 1);
  }

  function totalInterest(principal, annualRate, termMonths) {
    const pmt = monthlyPayment(principal, annualRate, termMonths);
    if (pmt <= 0) return 0;
    return Math.max(0, pmt * termMonths - principal);
  }

  function refinanceEventCount(termYears, intervalYears) {
    if (!Number.isFinite(termYears) || termYears <= 0) return 0;
    if (!Number.isFinite(intervalYears) || intervalYears <= 0) return 0;
    return Math.floor(termYears / intervalYears);
  }

  function calculateMortgageSavings(loanAmountAud, remainingYears, config) {
    const loan = Number(loanAmountAud);
    const years = Number(remainingYears);
    const {
      currentAnnualRate,
      annualRateImprovement,
      refinanceFeeAud,
      refinanceIntervalYears,
    } = config;

    const termMonths = Math.round(years * 12);
    const newRate = Math.max(0, currentAnnualRate - annualRateImprovement);

    if (!Number.isFinite(loan) || loan <= 0 || !Number.isFinite(years) || years <= 0) {
      return {
        totalSavingsAud: 0,
        yearOneSavingsAud: 0,
        monthlyPaymentCurrentAud: 0,
        monthlyPaymentNewAud: 0,
        refinanceEvents: 0,
      };
    }

    const monthlyPaymentCurrentAud = monthlyPayment(loan, currentAnnualRate, termMonths);
    const monthlyPaymentNewAud = monthlyPayment(loan, newRate, termMonths);

    const interestCurrent = totalInterest(loan, currentAnnualRate, termMonths);
    const interestNew = totalInterest(loan, newRate, termMonths);
    const refinanceEvents = refinanceEventCount(years, refinanceIntervalYears);
    const feesTotal = refinanceEvents * refinanceFeeAud;
    const rawTotal = interestCurrent - interestNew - feesTotal;
    const totalSavingsAud = Math.round(Math.max(0, rawTotal));

    const monthsY1 = Math.min(12, termMonths);
    const yearOneSavingsAud = Math.round(
      Math.max(0, (monthlyPaymentCurrentAud - monthlyPaymentNewAud) * monthsY1),
    );

    return {
      totalSavingsAud,
      yearOneSavingsAud,
      monthlyPaymentCurrentAud,
      monthlyPaymentNewAud,
      refinanceEvents,
    };
  }

  return {
    monthlyPayment,
    totalInterest,
    refinanceEventCount,
    calculateMortgageSavings,
  };
});
