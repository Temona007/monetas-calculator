/**
 * Demo analytics sink: in-memory store + console. Swap for GTM / Segment / Clarity.
 */
(function (root) {
  'use strict';

  /** @type {Array<Object>} */
  const demoLog = [];

  function nowIso() {
    return new Date().toISOString();
  }

  function payload(inputs, extra) {
    return {
      t: nowIso(),
      loanAmountAud: inputs.loanAmountAud,
      remainingYears: inputs.remainingYears,
      ...(extra || {}),
    };
  }

  function record(name, data) {
    const row = { name, ...data };
    demoLog.push(row);
    if (typeof console !== 'undefined' && console.debug) {
      console.debug('[MonetasAnalytics demo]', name, data);
    }
  }

  root.MonetasAnalytics = {
    /** Read-only demo “DB” */
    getDemoLog: function () {
      return demoLog.slice();
    },
    clearDemoLog: function () {
      demoLog.length = 0;
    },

    calculatorVisibleFirstTime: function (inputs) {
      record('calculator_visible', payload(inputs));
    },
    firstInputInteraction: function (inputs, field) {
      record('first_input_interaction', payload(inputs, { field }));
    },
    inputChangeDebounced: function (inputs, field) {
      record('input_change', payload(inputs, { field }));
    },
    calculationCompleted: function (inputs, result) {
      record(
        'calculation_completed',
        payload(inputs, {
          totalSavingsAud: result.totalSavingsAud,
          yearOneSavingsAud: result.yearOneSavingsAud,
        }),
      );
    },
    resultsDetailViewed: function (inputs) {
      record('results_detail_viewed', payload(inputs));
    },
    ctaClicked: function (inputs) {
      record('cta_clicked', payload(inputs));
    },
    abandoned: function (inputs) {
      record('abandoned', payload(inputs));
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
