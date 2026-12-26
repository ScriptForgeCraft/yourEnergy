import { formatConsumerCommercialRange } from './commercial-range.js';
import { createCalculatorSession } from './calculator-session.js';

const finite = (value) => {
  if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const meaningfulAddress = (value) =>
  typeof value === 'string' && value.trim().length >= 3 ? value.trim() : null;

const numberRange = (value) => {
  const minimum = finite(value?.min);
  const maximum = finite(value?.max);
  return minimum !== null && maximum !== null && minimum >= 0 && maximum >= minimum
    ? { min: minimum, max: maximum }
    : null;
};

/**
 * Presentation data for the home Hero. It deliberately reads completed
 * SolarAnalysis values only: it does not size a system, estimate savings or
 * manufacture a PVGIS/environmental fallback.
 */
export const buildHeroAnalysisPresentation = (analysis, { status = 'idle' } = {}) => {
  const scenario = analysis?.selectedScenario ?? null;
  const annualGenerationKwh = finite(scenario?.generation?.annualKwh);
  const monthlyCandidate = scenario?.generation?.monthlyKwh;
  const monthlyGenerationKwh =
    Array.isArray(monthlyCandidate) &&
    monthlyCandidate.length === 12 &&
    monthlyCandidate.every((value) => finite(value) !== null && finite(value) >= 0)
      ? monthlyCandidate.map(Number)
      : null;
  const rawCoveragePercent = finite(scenario?.coveragePercent);
  const annualSavingsAmd = finite(scenario?.financial?.annualSavingsAmd);
  const annualSavingsRangeAmd = numberRange(scenario?.financial?.annualSavingsRangeAmd);
  const avoidedCo2Tons = finite(analysis?.environmental?.avoidedCo2Tons);
  const capacityKwp = finite(scenario?.system?.capacityKwp);
  const panelCount = finite(scenario?.system?.panelCount);
  const paybackYears = finite(scenario?.financial?.paybackYears);
  const paybackRangeYears = numberRange(scenario?.financial?.paybackRangeYears);
  const property = analysis?.property ?? null;
  const locationKind =
    property?.confirmed && meaningfulAddress(property.address)
      ? 'address'
      : property?.confirmed
        ? 'selected'
        : analysis?.scope === 'regional-preliminary'
          ? 'regional'
          : 'pending';

  return {
    loading: status === 'loading',
    ready: annualGenerationKwh !== null,
    locationKind,
    location: locationKind === 'address' ? meaningfulAddress(property.address) : null,
    annualGenerationKwh,
    monthlyGenerationKwh,
    // The underlying analysis preserves any generation surplus. The Hero is a
    // consumer-facing coverage label, so its display is capped at 100% only.
    coveragePercent:
      rawCoveragePercent === null ? null : Math.min(Math.max(rawCoveragePercent, 0), 100),
    annualSavingsAmd: annualSavingsAmd !== null && annualSavingsAmd > 0 ? annualSavingsAmd : null,
    annualSavingsRangeAmd,
    avoidedCo2Tons: avoidedCo2Tons !== null && avoidedCo2Tons >= 0 ? avoidedCo2Tons : null,
    capacityKwp: capacityKwp !== null && capacityKwp > 0 ? capacityKwp : null,
    panelCount: panelCount !== null && panelCount > 0 ? panelCount : null,
    paybackYears: paybackYears !== null && paybackYears > 0 ? paybackYears : null,
    paybackRangeYears,
    regionId:
      typeof analysis?.regionalBenchmark?.id === 'string' ? analysis.regionalBenchmark.id : null
  };
};

const formatNumber = (value, locale, options = {}) =>
  new Intl.NumberFormat(locale, options).format(value);

const text = (root, selector, value) => {
  const target = root.querySelector(selector);
  if (target) target.textContent = value;
  return target;
};

const counter = (target, value, { decimals = 0 } = {}) => {
  if (!target) return;
  if (value === null) {
    target.removeAttribute('data-hero-countup');
    target.removeAttribute('data-hero-countup-value');
    target.removeAttribute('data-hero-countup-decimals');
    return;
  }
  target.setAttribute('data-hero-countup', '');
  target.dataset.heroCountupValue = String(value);
  target.dataset.heroCountupDecimals = String(decimals);
};

const renderMetric = ({
  root,
  valueSelector,
  unitSelector,
  value,
  fallback,
  locale,
  decimals = 0,
  range = null
}) => {
  const output = root.querySelector(valueSelector);
  const unitOutput = root.querySelector(unitSelector);
  const available = value !== null || range !== null;
  if (output) {
    output.textContent =
      value !== null
        ? formatNumber(value, locale, {
            maximumFractionDigits: decimals,
            minimumFractionDigits: decimals
          })
        : range !== null
          ? `${formatNumber(range.min, locale, {
              maximumFractionDigits: decimals,
              minimumFractionDigits: decimals
            })}–${formatNumber(range.max, locale, {
              maximumFractionDigits: decimals,
              minimumFractionDigits: decimals
            })}`
          : fallback;
    counter(output, value, { decimals });
  }
  if (unitOutput) unitOutput.hidden = !available;
  return available;
};

const hidden = (root, selector, value) => {
  const target = root.querySelector(selector);
  if (target) target.hidden = value;
  return target;
};

const renderExampleFact = ({ root, selector, valueSelector, value, locale, decimals = 0 }) => {
  const output = root.querySelector(valueSelector);
  if (!output || value === null) {
    hidden(root, selector, true);
    return;
  }
  output.textContent = formatNumber(value, locale, {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals
  });
  counter(output, value, { decimals });
  hidden(root, selector, false);
};

const renderCompactFact = ({
  root,
  selector,
  valueSelector,
  value,
  locale,
  decimals = 0,
  prefix = '',
  range = null
}) => {
  const output = root.querySelector(valueSelector);
  const available = value !== null || range !== null;
  if (output) {
    output.textContent =
      value !== null
        ? `${prefix}${formatNumber(value, locale, {
            maximumFractionDigits: decimals,
            minimumFractionDigits: decimals
          })}`
        : range !== null
          ? `${formatNumber(range.min, locale, {
              maximumFractionDigits: decimals,
              minimumFractionDigits: decimals
            })}–${formatNumber(range.max, locale, {
              maximumFractionDigits: decimals,
              minimumFractionDigits: decimals
            })}`
          : '—';
    counter(output, value, { decimals });
  }
  hidden(root, selector, !available);
  return available;
};

const renderBars = (root, monthlyGenerationKwh) => {
  const chart = root.querySelector('[data-hero-analysis-bars]');
  if (!chart) return;
  const maximum = monthlyGenerationKwh ? Math.max(...monthlyGenerationKwh) : 0;
  const available = maximum > 0;
  chart.hidden = !available;
  if (!available) return;
  [...chart.querySelectorAll('i')].forEach((bar, index) => {
    const value = monthlyGenerationKwh[index] ?? 0;
    bar.style.setProperty('--hero-bar-height', `${Math.max((value / maximum) * 100, 5)}%`);
  });
};

const locationLabel = (presentation, copy) => {
  if (presentation.locationKind === 'address') return presentation.location;
  if (presentation.locationKind === 'selected') return copy.dashboardLocationSelected;
  if (presentation.locationKind === 'regional') {
    const quick = copy.quickCalculator ?? {};
    const region = quick.regions?.find(({ id }) => id === presentation.regionId);
    return region
      ? [region.label, quick.country].filter(Boolean).join(', ')
      : copy.dashboardLocationRegional;
  }
  return copy.dashboardLocationSelected;
};

const renderExampleCard = ({ root, copy, locale }) => {
  const example = copy.dashboardExample;
  if (!example) return null;
  const compactCalculator = root.hasAttribute('data-hero-quick-calculator');
  root.dataset.dashboardMode = compactCalculator ? 'input' : 'example';
  root.dataset.co2Available = String(finite(example.co2Tons) !== null);
  if (compactCalculator) {
    hidden(root, '[data-hero-quick-form-panel]', false);
    hidden(root, '[data-hero-quick-result]', true);
  }
  text(root, '[data-hero-analysis-location]', example.location);
  text(root, '[data-hero-analysis-status]', example.status);
  text(root, '[data-hero-analysis-note]', example.note);
  renderMetric({
    root,
    valueSelector: '[data-hero-analysis-generation]',
    unitSelector: '[data-hero-analysis-generation-unit]',
    value: finite(example.annualGenerationKwh),
    fallback: '—',
    locale
  });
  renderBars(root, example.monthlyGenerationKwh);
  text(root, '[data-hero-analysis-co2-label]', example.co2Label);
  renderMetric({
    root,
    valueSelector: '[data-hero-analysis-co2-value]',
    unitSelector: '[data-hero-analysis-co2-unit]',
    value: finite(example.co2Tons),
    fallback: '—',
    locale,
    decimals: 1
  });
  renderExampleFact({
    root,
    selector: '[data-hero-example-trees]',
    valueSelector: '[data-hero-example-trees-value]',
    value: finite(example.trees),
    locale
  });
  hidden(root, '[data-hero-analysis-coverage]', true);
  hidden(root, '[data-hero-analysis-savings]', true);
  hidden(root, '[data-hero-analysis-co2]', finite(example.co2Tons) === null);
  hidden(root, '[data-hero-analysis-capacity]', true);
  hidden(root, '[data-hero-analysis-panels]', true);
  hidden(root, '[data-hero-analysis-payback]', true);
  return { mode: 'example', ...example };
};

/** Updates existing semantic Hero markup from a SolarAnalysis snapshot. */
const renderHeroAnalysisCard = ({
  root,
  analysis,
  status = 'idle',
  copy = {},
  locale = 'en-US'
}) => {
  if (!analysis && status !== 'loading') return renderExampleCard({ root, copy, locale });
  const presentation = buildHeroAnalysisPresentation(analysis, { status });
  const ready = presentation.ready;
  const price = ready ? formatConsumerCommercialRange(analysis?.commercialEstimate, locale) : null;
  hidden(root, '[data-hero-budget]', !price);
  hidden(
    root,
    '[data-hero-atlas]',
    !ready || analysis?.production?.source?.provider !== 'Global Solar Atlas'
  );
  text(root, '[data-hero-price]', price ?? '');
  const compactCalculator = root.hasAttribute('data-hero-quick-calculator');
  root.dataset.dashboardMode = presentation.loading ? 'loading' : 'analysis';
  root.dataset.co2Available = String(presentation.avoidedCo2Tons !== null);
  if (compactCalculator) {
    hidden(root, '[data-hero-quick-form-panel]', true);
    hidden(root, '[data-hero-quick-result]', false);
  }
  text(root, '[data-hero-analysis-location]', locationLabel(presentation, copy));
  text(
    root,
    '[data-hero-analysis-status]',
    ready ? copy.dashboardStatusPreliminary : copy.dashboardLoading
  );
  text(
    root,
    '[data-hero-analysis-note]',
    ready ? copy.dashboardNotePreliminary : copy.dashboardLoading
  );

  renderMetric({
    root,
    valueSelector: '[data-hero-analysis-generation]',
    unitSelector: '[data-hero-analysis-generation-unit]',
    value: presentation.annualGenerationKwh,
    fallback: presentation.loading ? copy.dashboardLoading : '—',
    locale
  });

  renderCompactFact({
    root,
    selector: '[data-hero-analysis-capacity]',
    valueSelector: '[data-hero-analysis-capacity-value]',
    value: presentation.capacityKwp,
    locale,
    decimals: 2
  });
  renderCompactFact({
    root,
    selector: '[data-hero-analysis-panels]',
    valueSelector: '[data-hero-analysis-panels-value]',
    value: presentation.panelCount,
    locale
  });
  renderCompactFact({
    root,
    selector: '[data-hero-analysis-payback]',
    valueSelector: '[data-hero-analysis-payback-value]',
    value: presentation.paybackRangeYears ? null : presentation.paybackYears,
    locale,
    decimals: 1,
    prefix: '≈',
    range: presentation.paybackRangeYears
  });
  renderMetric({
    root,
    valueSelector: '[data-hero-analysis-coverage-value]',
    unitSelector: '[data-hero-analysis-coverage-unit]',
    value: presentation.coveragePercent,
    fallback: copy.dashboardNeedConsumption,
    locale
  });
  renderMetric({
    root,
    valueSelector: '[data-hero-analysis-savings-value]',
    unitSelector: '[data-hero-analysis-savings-unit]',
    value: presentation.annualSavingsAmd,
    fallback: copy.dashboardNeedTariff,
    locale,
    range: presentation.annualSavingsRangeAmd
  });

  const co2 = root.querySelector('[data-hero-analysis-co2]');
  if (co2) {
    co2.hidden = compactCalculator || presentation.avoidedCo2Tons === null;
    text(root, '[data-hero-analysis-co2-label]', copy.dashboardCo2);
    const value = root.querySelector('[data-hero-analysis-co2-value]');
    if (value && presentation.avoidedCo2Tons !== null) {
      value.textContent = formatNumber(presentation.avoidedCo2Tons, locale, {
        maximumFractionDigits: 1,
        minimumFractionDigits: 1
      });
      counter(value, presentation.avoidedCo2Tons, { decimals: 1 });
    }
  }
  hidden(root, '[data-hero-example-trees]', true);
  hidden(root, '[data-hero-analysis-coverage]', compactCalculator);
  hidden(root, '[data-hero-analysis-savings]', false);
  renderBars(root, presentation.monthlyGenerationKwh);
  return presentation;
};

/**
 * The homepage is a separate static route, so it reads the same session
 * snapshot created by Quick, Roof Refinement and Professional Calculator.
 * The event listener is useful for embedded/home contexts and never performs
 * a network request or a new calculation.
 */
export const initHeroAnalysisCard = ({ hero, copy, locale, onRender = () => {} } = {}) => {
  const root = hero?.querySelector?.('[data-hero-dashboard]');
  if (!root) return () => {};
  const session = createCalculatorSession();
  const refresh = ({ analysis, status } = {}) => {
    const snapshot = analysis === undefined ? session.read() : null;
    const preferred = snapshot?.professionalAnalysis
      ? {
          analysis: snapshot.professionalAnalysis,
          status: snapshot.professionalAnalysisStatus
        }
      : {
          analysis: snapshot?.quickAnalysis ?? null,
          status: snapshot?.quickAnalysisStatus ?? 'idle'
        };
    const presentation = renderHeroAnalysisCard({
      root,
      analysis: analysis ?? preferred.analysis,
      status: status ?? preferred.status,
      copy,
      locale
    });
    document.documentElement.removeAttribute('data-hero-calculation-state');
    onRender(presentation);
  };
  const handleAnalysisUpdate = (event) => refresh(event.detail ?? {});
  refresh();
  window.addEventListener('solar:analysis-updated', handleAnalysisUpdate);
  return () => window.removeEventListener('solar:analysis-updated', handleAnalysisUpdate);
};
