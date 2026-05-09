/**
 * Calculator UI & wiring — separate from mortgage-savings-engine.js
 */
(function () {
  'use strict';

  var engine = globalThis.MonetasMortgageEngine;
  var config = globalThis.MonetasCalculatorConfig;
  var analytics = globalThis.MonetasAnalytics;

  if (!engine || !config || !analytics) {
    console.error('Monetas: missing script load order (engine, config, analytics)');
    return;
  }

  var DEBOUNCE_MS = 320;
  var ctaClickedFlag = false;
  var firstInteractionDone = false;
  var calculatorVisibleFired = false;

  var root = document.getElementById('monetas-calculator');
  var loanInput = document.getElementById('loan-amount');
  var yearsInput = document.getElementById('loan-term-years');
  var totalEl = document.getElementById('result-total');
  var y1El = document.getElementById('result-year-one');
  var resultsPanel = document.getElementById('results-panel');
  var detailsSection = document.getElementById('results-details');
  var ctaBtn = document.getElementById('cta-find-savings');
  var form = document.getElementById('calculator-form');

  var debounceTimer = null;

  function getNumericLoan() {
    var raw = loanInput.value.replace(/[^0-9.]/g, '');
    var n = parseFloat(raw);
    return Number.isFinite(n) ? n : 0;
  }

  function getNumericYears() {
    var n = parseFloat(yearsInput.value);
    return Number.isFinite(n) ? n : 0;
  }

  function getInputs() {
    return {
      loanAmountAud: getNumericLoan(),
      remainingYears: getNumericYears(),
    };
  }

  /** Format as AUD for display in input (whole dollars, grouped). */
  function formatAudInput(value) {
    if (!Number.isFinite(value) || value <= 0) return '';
    var intPart = Math.round(value).toString();
    var withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return withCommas;
  }

  function readLoanFromInput() {
    return getNumericLoan();
  }

  function onLoanBlur() {
    var n = readLoanFromInput();
    if (n > 0) loanInput.value = formatAudInput(n);
  }

  function onLoanFocus() {
    loanInput.value = loanInput.value.replace(/,/g, '');
  }

  function formatCurrencyAud(n) {
    return new Intl.NumberFormat('en-AU', {
      style: 'currency',
      currency: 'AUD',
      maximumFractionDigits: 0,
    }).format(n);
  }

  function runCalculation() {
    var inputs = getInputs();
    var t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    var result = engine.calculateMortgageSavings(inputs.loanAmountAud, inputs.remainingYears, config);
    if (typeof performance !== 'undefined' && performance.now) {
      var ms = performance.now() - t0;
      if (ms > 5 && typeof console !== 'undefined' && console.warn) {
        console.warn('Monetas: calculation took ' + ms.toFixed(2) + 'ms (target <5ms)');
      }
    }

    totalEl.textContent = formatCurrencyAud(result.totalSavingsAud);
    y1El.textContent = formatCurrencyAud(result.yearOneSavingsAud);

    resultsPanel.classList.remove('is-stale');
    resultsPanel.classList.add('is-ready');
    analytics.calculationCompleted(inputs, result);
  }

  function scheduleCalculation(fieldFromEvent) {
    if (fieldFromEvent && !firstInteractionDone) {
      firstInteractionDone = true;
      analytics.firstInputInteraction(getInputs(), fieldFromEvent);
    }
    resultsPanel.classList.add('is-stale');
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      debounceTimer = null;
      if (fieldFromEvent) {
        analytics.inputChangeDebounced(getInputs(), fieldFromEvent);
      }
      runCalculation();
    }, DEBOUNCE_MS);
  }

  function wireInput(el, fieldName) {
    el.addEventListener('input', function () {
      resultsPanel.classList.add('is-stale');
      scheduleCalculation(fieldName);
    });
    el.addEventListener('change', function () {
      scheduleCalculation(fieldName);
    });
  }

  wireInput(loanInput, 'loan_amount');
  wireInput(yearsInput, 'remaining_years');

  loanInput.addEventListener('blur', onLoanBlur);
  loanInput.addEventListener('focus', onLoanFocus);

  /** Initial values */
  loanInput.value = formatAudInput(500000);
  yearsInput.value = '25';

  /** Visibility: calculator first paint in viewport */
  if (root && 'IntersectionObserver' in window) {
    var visObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !calculatorVisibleFired) {
            calculatorVisibleFired = true;
            analytics.calculatorVisibleFirstTime(getInputs());
            visObserver.disconnect();
          }
        });
      },
      { threshold: 0.25 },
    );
    visObserver.observe(root);
  } else {
    calculatorVisibleFired = true;
    analytics.calculatorVisibleFirstTime(getInputs());
  }

  /** Detailed results block viewed */
  if (detailsSection && 'IntersectionObserver' in window) {
    var detailSeen = false;
    var dObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !detailSeen) {
            detailSeen = true;
            analytics.resultsDetailViewed(getInputs());
            dObs.disconnect();
          }
        });
      },
      { threshold: 0.5 },
    );
    dObs.observe(detailsSection);
  }

  ctaBtn.addEventListener('click', function () {
    ctaClickedFlag = true;
    analytics.ctaClicked(getInputs());
  });

  var abandonReported = false;
  function maybeReportAbandon() {
    if (ctaClickedFlag || abandonReported) return;
    abandonReported = true;
    analytics.abandoned(getInputs());
  }
  window.addEventListener('pagehide', maybeReportAbandon);
  window.addEventListener('beforeunload', maybeReportAbandon);

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = null;
    runCalculation();
  });

  /** First run (immediate, no debounce for paint) */
  runCalculation();
})();
