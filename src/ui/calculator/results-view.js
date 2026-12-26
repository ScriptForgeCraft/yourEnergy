import { showArrayPreview } from './array-preview.js';
import { consumptionBreakdown } from './energy-balance.js';
import { calculatePreliminaryRoofCapacity } from '../../domain/roof-capacity.js';
import { equipmentImageSrcset, equipmentImageUrl } from '../../config/equipment-images.js';
import { formatTariffProvenance } from '../tariff-provenance.js';
import { number, format, formatApproximate, text, element, localeCode } from './view-helpers.js';

const inverterTechnology = (technology, wizard) =>
  technology === 'hybrid'
    ? (wizard.hybridInverter ?? 'Hybrid inverter')
    : (wizard.gridTiedInverter ?? 'Grid-tied inverter');

const inverterReason = (reason, wizard) =>
  reason === 'EXACT_CATALOG_AC_VARIANT_FOR_CALCULATED_PV_DC_CAPACITY'
    ? (wizard.inverterExactVariantReason ??
      'The selected AC variant exactly matches the calculated PV DC capacity.')
    : reason === 'SMALLEST_CATALOG_AC_VARIANT_NOT_BELOW_CALCULATED_PV_DC_CAPACITY'
      ? (wizard.inverterNextVariantReason ??
        'The smallest available catalog AC variant not below the calculated PV DC capacity was selected.')
      : (wizard.inverterRecommendationCopy ??
        'Selected for the calculated PV DC capacity. Final compatibility is confirmed during engineering.');

export const equipmentProductHref = (productId, locale) => {
  if (typeof productId !== 'string' || !productId.trim()) return null;
  const language = localeCode(locale);
  const route = language === 'hy' ? '/equipment/' : `/${language}/equipment/`;
  return `${route}${encodeURIComponent(productId)}/`;
};

// Rendering reads the controller's single state object; it owns no session or requests.
export const createCalculatorResultsView = ({
  wizard,
  product,
  locale,
  displayProductsById,
  resultDashboard,
  resultSummary,
  resultHeroActions,
  passportContent,
  renderBars,
  state
}) => {
  const tariffText = (tariff) =>
    formatTariffProvenance({
      tariff,
      locale,
      strings: product.consumption ?? {},
      formatRate: (value) => format(value, locale, { maximumFractionDigits: 2 })
    });
  const normalizedRange = (value) => {
    const minimum = number(value?.min, 0);
    const maximum = number(value?.max, 0);
    return minimum !== null && maximum !== null && minimum <= maximum
      ? { min: minimum, max: maximum }
      : null;
  };
  const formatMoneyEstimate = (value, range) => {
    const normalized = normalizedRange(range);
    if (normalized) {
      return `≈ ${format(normalized.min, locale)}–${format(normalized.max, locale)} ֏`;
    }
    const scalar = number(value, 0);
    return scalar === null ? '—' : `≈ ${format(scalar, locale)} ֏`;
  };
  const formatYearsEstimate = (value, range) => {
    const yearsUnit = wizard.pdfReport?.years ?? wizard.years ?? 'years';
    const normalized = normalizedRange(range);
    if (normalized) {
      return `≈ ${format(normalized.min, locale, { maximumFractionDigits: 1 })}–${format(
        normalized.max,
        locale,
        { maximumFractionDigits: 1 }
      )} ${yearsUnit}`;
    }
    return formatApproximate(value, locale, yearsUnit, {
      maximumFractionDigits: 1
    });
  };
  const passportNote = (note) => {
    const localized = product.ledger?.assumptions?.[note];
    if (localized) return localized;
    const gridFactor = /^VERIFIED_HISTORICAL_GRID_FACTOR_(\d{4}|UNKNOWN)$/u.exec(note);
    return gridFactor
      ? text(product.ledger?.assumptions?.VERIFIED_HISTORICAL_GRID_FACTOR, {
          year: gridFactor[1]
        })
      : null;
  };
  const dashboardMetric = (label, value, kind = '') => {
    const wrapper = element('div', `result-metric${kind ? ` result-metric--${kind}` : ''}`);
    wrapper.append(element('dt', '', label), element('dd', '', value));
    return wrapper;
  };

  const resultIcon = (name) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `/icons.svg#${name}`);
    svg.append(use);
    return svg;
  };

  const overviewMetric = ({ label, value, icon, kind }) => {
    const wrapper = element('div', `pro-result-hero__metric pro-result-hero__metric--${kind}`);
    const symbol = element('span', 'pro-result-hero__icon');
    symbol.append(resultIcon(icon));
    const term = element('dt', '', label);
    term.prepend(symbol);
    wrapper.append(term, element('dd', '', value));
    return wrapper;
  };

  const monthlyComparisonChart = ({ consumption, generation, months }) => {
    const chart = element(
      'figure',
      'pro-result-card pro-result-card--production pro-result-monthly'
    );
    chart.append(
      element(
        'figcaption',
        '',
        wizard.results?.monthlyComparison ?? 'Monthly consumption vs solar production'
      )
    );
    const legend = element('p', 'monthly-comparison-chart__legend');
    legend.append(
      element(
        'span',
        'monthly-comparison-chart__legend-consumption',
        wizard.monthlyConsumption ?? 'Consumption'
      ),
      element(
        'span',
        'monthly-comparison-chart__legend-generation',
        wizard.production ?? 'Solar production'
      )
    );
    const values = [...consumption, ...generation].map((value) => number(value, 0) ?? 0);
    const maximum = Math.max(...values, 1);
    const bars = element('div', 'monthly-comparison-chart__bars');
    months.forEach((month, index) => {
      const item = element('div', 'monthly-comparison-chart__item');
      const pair = element('div', 'monthly-comparison-chart__pair');
      const consumptionValue = number(consumption[index], 0) ?? 0;
      const generationValue = number(generation[index], 0) ?? 0;
      const consumptionBar = element(
        'span',
        'monthly-comparison-chart__bar monthly-comparison-chart__bar--consumption'
      );
      consumptionBar.style.setProperty('--chart-height', `${(consumptionValue / maximum) * 100}%`);
      consumptionBar.setAttribute(
        'title',
        `${month?.name ?? index + 1}: ${format(consumptionValue, locale)} kWh`
      );
      const generationBar = element(
        'span',
        'monthly-comparison-chart__bar monthly-comparison-chart__bar--generation'
      );
      generationBar.style.setProperty('--chart-height', `${(generationValue / maximum) * 100}%`);
      generationBar.setAttribute(
        'title',
        `${month?.name ?? index + 1}: ${format(generationValue, locale)} kWh`
      );
      pair.append(consumptionBar, generationBar);
      item.append(pair, element('small', '', month?.short ?? String(index + 1)));
      bars.append(item);
    });
    chart.append(legend, bars);
    return chart;
  };

  const calculationBasisDetail = (basis) => {
    if (!basis) return null;
    const basisCopy = wizard.calculationBasis ?? {};
    const sourceType = (type) => basisCopy.sourceTypes?.[type] ?? type ?? '';
    const withSource = (value, type) => `${value} · ${sourceType(type)}`.replace(/\s*·\s*$/u, '');
    const detail = element('details', 'wizard-details pro-result-details calculation-basis');
    detail.append(element('summary', '', wizard.calculationBasisTitle ?? 'Calculation basis'));
    const list = element('dl', 'passport-ledger');
    const add = (label, value, type) => {
      if (!value) return;
      list.append(dashboardMetric(label, withSource(value, type)));
    };
    const coordinates = basis.coordinates;
    if (coordinates) {
      const label =
        coordinates.sourceType === 'regional-reference'
          ? (basisCopy.regionalCoordinates ?? 'Regional reference point')
          : (basisCopy.coordinates ?? 'Coordinates');
      const region = coordinates.regionId ? ` · ${coordinates.regionId}` : '';
      add(
        label,
        `${format(coordinates.latitude, locale, { maximumFractionDigits: 5 })}, ${format(coordinates.longitude, locale, { maximumFractionDigits: 5 })}${region}`,
        coordinates.sourceType
      );
    }
    if (basis.consumption) {
      add(
        wizard.annualConsumption ?? 'Annual consumption',
        `${format(basis.consumption.annualKwh, locale)} kWh`,
        basis.consumption.sourceType
      );
    }
    const solarYield = basis.solarYield;
    if (solarYield) {
      const loss = solarYield.configuration?.systemLossPercent;
      const lossCopy =
        loss === null || loss === undefined
          ? ''
          : ` · ${basisCopy.systemLoss ?? 'System loss'}: ${format(loss, locale, { maximumFractionDigits: 1 })}%`;
      add(
        basisCopy.solarYield ?? 'Solar yield',
        `${format(solarYield.annualYieldKwhPerKwp, locale)} kWh/kWp${lossCopy}`,
        solarYield.sourceType
      );
    }
    const roof = basis.roof;
    if (roof) {
      const mountingMode =
        roof.mountingMode === 'elevated'
          ? (wizard.elevated ?? 'Tilted rows on supports')
          : roof.mountingMode === 'roof-parallel'
            ? (wizard.parallel ?? 'Along the roof plane')
            : '—';
      add(
        basisCopy.roof ?? 'Roof data',
        `${format(roof.areaSqm, locale, { maximumFractionDigits: 1 })} m² · ${wizard.roofAzimuth ?? 'Roof azimuth'} ${format(roof.roofAzimuthDegrees, locale, { maximumFractionDigits: 1 })}° · ${wizard.roofTilt ?? 'Roof tilt'} ${format(roof.roofTiltDegrees, locale, { maximumFractionDigits: 1 })}°${roof.mountingMode === 'elevated' ? ` · ${wizard.arrayAzimuth ?? 'Array azimuth'} ${format(roof.arrayAzimuthDegrees, locale, { maximumFractionDigits: 1 })}° · ${wizard.arrayTilt ?? 'Array tilt'} ${format(roof.arrayTiltDegrees, locale, { maximumFractionDigits: 1 })}°` : ''} · ${mountingMode}`,
        roof.sourceType
      );
    }
    if (basis.elevatedRowDensity) {
      add(
        wizard.preliminaryGcr ?? 'Preliminary row-density GCR',
        `${format(basis.elevatedRowDensity.layoutGcr * 100, locale, { maximumFractionDigits: 0 })}% · ${wizard.rowSpacingLimitAngle ?? 'Row-spacing limit angle'} ${format(basis.elevatedRowDensity.limitProfileAngleDegrees, locale, { maximumFractionDigits: 0 })}°`,
        basis.elevatedRowDensity.sourceType
      );
    }
    if (basis.usableRoofRatio) {
      add(
        basisCopy.usableRoofRatio ?? 'Usable roof ratio',
        `${format(basis.usableRoofRatio.ratio * 100, locale, { maximumFractionDigits: 0 })}%`,
        basis.usableRoofRatio.sourceType
      );
    }
    const solarModule = basis.solarModule;
    if (solarModule) {
      add(
        basisCopy.solarModule ?? 'Calculation solar module',
        `${solarModule.brand ?? ''} ${solarModule.model ?? ''} · ${format(solarModule.panelWatts, locale)} W · ${format(solarModule.panelAreaSqm, locale, { maximumFractionDigits: 2 })} m² · ${solarModule.productId}`.trim(),
        solarModule.sourceType
      );
    }
    const inverter = basis.inverter;
    if (inverter) {
      add(
        basisCopy.inverter ?? 'Recommended inverter',
        `${inverter.brand ?? ''} ${inverter.productName ?? inverter.model ?? ''} · ${format(inverter.selectedAcPowerKw, locale, { maximumFractionDigits: 1 })} kW · ${inverter.productId}`.trim(),
        inverter.sourceType
      );
    }
    const storage = basis.storage;
    if (storage) {
      add(
        basisCopy.storage ?? 'Storage option',
        `${storage.brand ?? ''} ${storage.productName ?? storage.model ?? ''}${storage.selectedUsableCapacityKwh ? ` · ${format(storage.selectedUsableCapacityKwh, locale, { maximumFractionDigits: 2 })} kWh` : ''} · ${storage.productId}`.trim(),
        storage.sourceType
      );
    }
    const mounting = basis.mounting;
    if (mounting) {
      add(
        basisCopy.mounting ?? 'Mounting option',
        `${mounting.brand ?? ''} ${mounting.productName ?? mounting.model ?? ''}${mounting.practicalInclinationDeg === null ? '' : ` · ${format(mounting.practicalInclinationDeg, locale, { maximumFractionDigits: 1 })}°`} · ${mounting.productId}`.trim(),
        mounting.sourceType
      );
    }
    const tariff = basis.tariff;
    if (
      (tariff?.rateAmdPerKwh !== null && tariff?.rateAmdPerKwh !== undefined) ||
      (tariff?.minRateAmdPerKwh !== null && tariff?.minRateAmdPerKwh !== undefined)
    ) {
      add(basisCopy.tariff ?? 'Electricity tariff', tariffText(tariff), tariff.sourceType);
    } else {
      add(
        basisCopy.tariff ?? 'Electricity tariff',
        basisCopy.noTariff ?? 'No tariff selected',
        tariff?.sourceType
      );
    }
    const surplus = basis.surplusCompensation;
    if (surplus?.rateAmdPerKwh !== null && surplus?.rateAmdPerKwh !== undefined) {
      const identity = [surplus.id, surplus.revision].filter(Boolean).join(' · ');
      add(
        basisCopy.surplusCompensation ?? 'Surplus compensation',
        `${identity ? `${identity} · ` : ''}${format(surplus.rateAmdPerKwh, locale, { maximumFractionDigits: 2 })} AMD/kWh`,
        surplus.sourceType
      );
    } else {
      add(
        basisCopy.surplusCompensation ?? 'Surplus compensation',
        basisCopy.noSurplusCompensation ?? 'No verified compensation rate is configured',
        surplus?.sourceType
      );
    }
    detail.append(list);
    return detail;
  };

  const equipmentCard = ({ title, recommendation, value, reason }) => {
    const productId = recommendation?.productId;
    if (typeof productId !== 'string' || !productId) return null;
    const displayProduct = displayProductsById.get(productId) ?? null;
    const card = document.createElement(displayProduct ? 'a' : 'article');
    card.className = 'pro-result-equipment-card';
    card.dataset.recommendedProduct = productId;
    if (displayProduct) {
      card.href = equipmentProductHref(productId, locale);
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
    } else {
      card.classList.add('pro-result-equipment-card--unlinked');
    }

    const displayName = displayProduct?.name ?? recommendation.productName ?? '';
    const displayModel = displayProduct?.model ?? recommendation.model ?? '';
    const displayBrand = displayProduct?.brand ?? recommendation.brand ?? '';
    const media = element('div', 'pro-result-equipment-card__media');
    const imageUnavailable = element(
      'span',
      'pro-result-equipment-card__image-unavailable',
      wizard.equipmentImageUnavailable ?? 'Product image unavailable'
    );
    if (displayProduct?.image) {
      const image = document.createElement('img');
      image.src = equipmentImageUrl(displayProduct.image, 320);
      const srcset = equipmentImageSrcset(displayProduct.image, [160, 320, 640]);
      if (srcset) {
        image.srcset = srcset;
        image.sizes = '(max-width: 620px) 40vw, 240px';
      }
      image.alt = [displayBrand, displayName, displayModel].filter(Boolean).join(' · ');
      image.loading = 'lazy';
      image.decoding = 'async';
      imageUnavailable.hidden = true;
      image.addEventListener('error', () => {
        image.hidden = true;
        imageUnavailable.hidden = false;
      });
      media.append(image, imageUnavailable);
    } else {
      media.append(imageUnavailable);
    }

    const content = element('div', 'pro-result-equipment-card__content');
    content.append(
      element('p', 'pro-result-equipment-card__label', title),
      element('p', 'pro-result-equipment-card__brand', displayBrand),
      element('h4', '', displayName),
      element('p', 'pro-result-equipment-card__model', displayModel),
      element('p', 'pro-result-equipment-card__value', value),
      element('p', 'pro-result-equipment-card__reason', reason),
      element(
        'p',
        'pro-result-equipment-card__status',
        wizard.recommendationPreliminary ?? 'Preliminary recommendation'
      )
    );
    if (displayProduct)
      content.append(
        element('span', 'pro-result-equipment-card__cta', wizard.viewProduct ?? 'View product')
      );
    card.append(media, content);
    return card;
  };

  const equipmentRecommendationCards = (recommendation) => {
    const cards = [];
    const solarModule = recommendation?.solarModule;
    if (solarModule?.productId) {
      cards.push(
        equipmentCard({
          title: wizard.moduleRecommendationTitle ?? 'Recommended solar module',
          recommendation: solarModule,
          value: `${format(solarModule.quantity, locale)} × ${format(solarModule.watts, locale)} W · ${format(solarModule.totalDcCapacityKwp, locale, { maximumFractionDigits: 2 })} kWp DC`,
          reason:
            wizard.moduleRecommendationReason ??
            'The catalog module count and rating produce the calculated DC capacity.'
        })
      );
    }
    const inverter = recommendation?.inverter;
    if (inverter?.productId && number(inverter.selectedAcPowerKw, 0) !== null) {
      cards.push(
        equipmentCard({
          title: wizard.inverterRecommendationTitle ?? 'Recommended inverter',
          recommendation: inverter,
          value: `${format(inverter.selectedAcPowerKw, locale, { maximumFractionDigits: 1 })} kW AC · ${inverterTechnology(inverter.technology, wizard)}`,
          reason: inverterReason(inverter.reason, wizard)
        })
      );
    }
    const availableCards = cards.filter(Boolean);
    if (!availableCards.length) return null;
    const section = element('section', 'pro-result-card pro-result-card--equipment');
    const heading = element('div', 'pro-result-section-heading');
    const icon = element('span', 'pro-result-section-heading__icon');
    icon.append(resultIcon('electrical-panel'));
    heading.append(
      icon,
      element('h3', '', wizard.results?.equipmentTitle ?? 'Recommended equipment')
    );
    section.append(
      heading,
      element(
        'p',
        'pro-result-equipment__subtitle',
        wizard.results?.equipmentCopy ??
          'Preliminary selection. Final compatibility is confirmed by an engineer.'
      ),
      ...availableCards
    );
    return section;
  };

  const renderResult = (analysis) => {
    const scenario = analysis.selectedScenario;
    if (!scenario || !resultDashboard) return;
    const monthly = scenario.generation?.monthlyKwh ?? [];
    const actualMonthlyConsumption =
      state?.consumption?.mode === 'monthly' &&
      Array.isArray(analysis.consumption?.monthlyKwh) &&
      analysis.consumption.monthlyKwh.length === 12 &&
      analysis.consumption.monthlyKwh.every((value) => number(value, 0) !== null)
        ? analysis.consumption.monthlyKwh
        : null;
    const financial = scenario.financial ?? {};
    const storagePriceUnavailable = financial.storagePriceUnavailable === true;
    const annualSavings = storagePriceUnavailable
      ? financial.solarOnlyAnnualSavingsAmd
      : financial.annualSavingsAmd;
    const annualSavingsRange = storagePriceUnavailable
      ? financial.solarOnlyAnnualSavingsRangeAmd
      : financial.annualSavingsRangeAmd;
    const annualConsumptionKwh = number(scenario.energyBalance?.annualConsumptionKwh, 0);
    const annualGenerationKwh = number(scenario.generation?.annualKwh, 0);
    const retailOffsetValueAmd = number(financial.retailOffsetValueAmd, 0);
    const retailOffsetValueRangeAmd = normalizedRange(financial.retailOffsetValueRangeAmd);
    const displayedSavings = number(annualSavings, 0) ?? retailOffsetValueAmd;
    const displayedSavingsRange = normalizedRange(annualSavingsRange) ?? retailOffsetValueRangeAmd;
    const savingsAreOffsetOnly =
      number(annualSavings, 0) === null &&
      normalizedRange(annualSavingsRange) === null &&
      (retailOffsetValueAmd !== null || retailOffsetValueRangeAmd !== null);
    const hasUnpricedSurplus =
      number(scenario.energyBalance?.surplusEnergyKwh, 0) > 0 &&
      number(financial.surplusCompensationValueAmd, 0) === null;
    const { coveredKwh, remainingKwh: remainingGridDemandKwh } = consumptionBreakdown(scenario);
    resultDashboard.replaceChildren();
    const resultsCopy = wizard.results ?? {};
    const recommendedEquipment = analysis.equipment ?? scenario.system?.equipment;
    const capacityKwp = format(scenario.system?.capacityKwp, locale, {
      maximumFractionDigits: 2
    });
    const overview = element('section', 'pro-result-hero');
    const overviewHeading = element('div', 'pro-result-hero__content');
    overviewHeading.append(
      element(
        'h3',
        '',
        `${resultsCopy.overviewTitle ?? 'Recommended solar system'} ${capacityKwp} kWp`
      ),
      element(
        'p',
        'pro-result-hero__system',
        `${format(scenario.system?.panelCount, locale)} × ${recommendedEquipment?.panelBrand ? `${recommendedEquipment.panelBrand} ` : ''}${format(scenario.system?.panelWatts, locale)} W`
      ),
      element(
        'p',
        'pro-result-hero__copy',
        resultsCopy.overviewCopy ??
          'Sized from your location, annual consumption and actual roof inputs.'
      )
    );
    const primaryMetrics = element('dl', 'pro-result-hero__metrics');
    primaryMetrics.append(
      overviewMetric({
        label: resultsCopy.metrics?.recommendedPower ?? 'Recommended power',
        value: `${format(scenario.system?.capacityKwp, locale, {
          maximumFractionDigits: 2
        })} kWp`,
        icon: 'zap',
        kind: 'power'
      }),
      overviewMetric({
        label: resultsCopy.metrics?.panelCount ?? 'Panel count',
        value: `${format(scenario.system?.panelCount, locale)} ${
          resultsCopy.panelsUnit ?? 'panels'
        }`,
        icon: 'electrical-panel',
        kind: 'panels'
      }),
      overviewMetric({
        label:
          resultsCopy.metrics?.annualProduction ?? wizard.metrics?.annualGeneration ?? 'kWh/year',
        value: `${format(scenario.generation?.annualKwh, locale)} ${
          resultsCopy.annualGenerationUnit ?? 'kWh/year'
        }`,
        icon: 'chart-bars',
        kind: 'production'
      }),
      overviewMetric({
        label:
          resultsCopy.metrics?.annualCoverage ??
          wizard.annualCoverage ??
          'Annual consumption coverage',
        value: `≈ ${format(scenario.coveragePercent, locale, { maximumFractionDigits: 0 })}%`,
        icon: 'faq-home',
        kind: 'coverage'
      }),
      overviewMetric({
        label: storagePriceUnavailable
          ? (wizard.solarOnlyAnnualSavings ?? 'Solar-only annual value')
          : savingsAreOffsetOnly || hasUnpricedSurplus
            ? (wizard.retailOffsetSavings ?? 'Savings from covered consumption')
            : (resultsCopy.metrics?.annualSavings ??
              wizard.metrics?.annualSavings ??
              'Annual savings'),
        value: formatMoneyEstimate(displayedSavings, displayedSavingsRange),
        icon: 'calculator',
        kind: 'savings'
      })
    );
    const roofLimited = scenario.limitations?.includes('ROOF_CAPACITY_LIMIT');
    const requiresLayoutReview =
      analysis.roof?.mountingMode === 'elevated' &&
      !Number.isFinite(scenario.system?.maximumPanelCount);
    const roofStatus = element(
      'p',
      'pro-result-hero__roof-status',
      requiresLayoutReview
        ? resultsCopy.roofReview
        : roofLimited
          ? wizard.roofLimit
          : (resultsCopy.roofStatus ?? 'Preliminary area check')
    );
    if (!requiresLayoutReview && !roofLimited) roofStatus.prepend(resultIcon('check'));
    else roofStatus.classList.add('is-limited');
    if (resultHeroActions)
      overview.append(overviewHeading, primaryMetrics, resultHeroActions, roofStatus);
    else overview.append(overviewHeading, primaryMetrics, roofStatus);
    resultDashboard.append(overview);
    showArrayPreview(overview, { system: scenario.system, roof: analysis.roof, locale });
    const commercialEstimate = analysis.commercialEstimate ?? scenario.commercialEstimate;
    const budgetRange = commercialEstimate?.available
      ? `${format(commercialEstimate.rangeAmd?.p25, locale)} – ${format(
          commercialEstimate.rangeAmd?.p75,
          locale
        )} ֏`
      : '—';
    const financialSummary = element('section', 'pro-result-finance');
    const financialHeading = element('div', 'pro-result-finance__heading');
    financialHeading.append(
      element('h3', '', resultsCopy.financialTitle ?? 'Financial result'),
      element(
        'p',
        '',
        resultsCopy.financialCopy ??
          'A preliminary view of the investment, savings and simple payback.'
      )
    );
    const financialValues = element('dl', 'pro-result-finance__metrics');
    financialValues.append(
      dashboardMetric(
        storagePriceUnavailable
          ? (wizard.solarOnlyBudget ?? 'Solar-only preliminary budget range')
          : (resultsCopy.financial?.budget ?? wizard.budget ?? 'Preliminary budget range'),
        budgetRange,
        'budget'
      ),
      dashboardMetric(
        storagePriceUnavailable
          ? (wizard.solarOnlyEstimate ?? 'Solar-only estimated cost')
          : (resultsCopy.financial?.central ?? 'Estimated cost'),
        commercialEstimate?.available && number(commercialEstimate.primaryAmd, 0) !== null
          ? `≈ ${format(commercialEstimate.primaryAmd, locale)} ֏`
          : '—',
        'central'
      ),
      dashboardMetric(
        storagePriceUnavailable
          ? (wizard.solarOnlyAnnualSavings ?? 'Solar-only annual value')
          : savingsAreOffsetOnly || hasUnpricedSurplus
            ? wizard.retailOffsetSavings
            : (resultsCopy.metrics?.annualSavings ??
              wizard.metrics?.annualSavings ??
              'Annual savings'),
        formatMoneyEstimate(displayedSavings, displayedSavingsRange),
        'savings'
      ),
      dashboardMetric(
        storagePriceUnavailable
          ? (wizard.solarOnlyPayback ?? 'Solar-only payback period')
          : (resultsCopy.financial?.payback ?? wizard.metrics?.payback ?? 'Payback period'),
        formatYearsEstimate(
          storagePriceUnavailable ? financial.solarOnlyPaybackYears : financial.paybackYears,
          storagePriceUnavailable
            ? financial.solarOnlyPaybackRangeYears
            : financial.paybackRangeYears
        ),
        'payback'
      ),
      dashboardMetric(
        storagePriceUnavailable
          ? (wizard.solarOnlyTwentyFiveYears ?? 'Solar-only 25-year value')
          : (resultsCopy.financial?.twentyFiveYears ?? '25-year value'),
        formatMoneyEstimate(
          storagePriceUnavailable
            ? financial.solarOnlyGrossSavings25YearsAmd
            : financial.grossSavings25YearsAmd,
          storagePriceUnavailable
            ? financial.solarOnlyGrossSavings25YearsRangeAmd
            : financial.grossSavings25YearsRangeAmd
        ),
        'lifetime'
      )
    );
    financialSummary.append(
      financialHeading,
      financialValues,
      element(
        'p',
        'pro-result-finance__notice',
        storagePriceUnavailable
          ? (wizard.storagePriceUnavailableCopy ??
              'Battery and hybrid-system costs are not in the current price book. The figures above are explicitly solar-only; full-system budget and payback require battery sizing.')
          : displayedSavings === null && displayedSavingsRange === null
            ? (wizard.tariffNeeded ?? 'Add your electricity tariff to see savings and payback.')
            : savingsAreOffsetOnly || hasUnpricedSurplus
              ? text(wizard.surplusCompensationUnavailableCopy, {
                  surplus: format(scenario.energyBalance?.surplusEnergyKwh, locale)
                })
              : (resultsCopy.financialDisclaimer ??
                'This is a preliminary estimate, not a commercial offer.')
      )
    );
    resultDashboard.append(financialSummary);
    if (annualConsumptionKwh !== null || annualGenerationKwh !== null) {
      const balance = element('section', 'pro-result-card pro-result-card--energy');
      balance.append(
        element(
          'h3',
          '',
          resultsCopy.energy?.title ?? wizard.energyBalanceTitle ?? 'Energy balance'
        )
      );
      const values = element('dl', 'pro-result-energy__primary');
      values.append(
        dashboardMetric(
          wizard.annualConsumption ?? 'Annual consumption',
          annualConsumptionKwh === null ? '—' : `${format(annualConsumptionKwh, locale)} kWh`
        ),
        dashboardMetric(
          wizard.results?.metrics?.annualProduction ??
            wizard.metrics?.annualGeneration ??
            'kWh/year',
          `${format(annualGenerationKwh, locale)} kWh`
        )
      );
      const coverage = Math.max(0, Math.min(100, number(scenario.coveragePercent, 0) ?? 0));
      const coverageMeter = element('div', 'pro-result-energy__meter');
      coverageMeter.setAttribute('role', 'progressbar');
      coverageMeter.setAttribute('aria-valuemin', '0');
      coverageMeter.setAttribute('aria-valuemax', '100');
      coverageMeter.setAttribute('aria-valuenow', String(Math.round(coverage)));
      coverageMeter.setAttribute(
        'aria-label',
        resultsCopy.metrics?.annualCoverage ??
          wizard.annualCoverage ??
          'Annual consumption coverage'
      );
      const coverageFill = element('span', 'pro-result-energy__meter-fill');
      coverageFill.style.setProperty('--coverage', `${coverage}%`);
      coverageFill.append(
        element('strong', '', `≈ ${format(coverage, locale, { maximumFractionDigits: 0 })}%`)
      );
      coverageMeter.append(coverageFill);
      const breakdown = element('dl', 'pro-result-energy__breakdown');
      breakdown.append(
        dashboardMetric(
          resultsCopy.energy?.solar ?? 'Solar production',
          coveredKwh === null ? '—' : `${format(coveredKwh, locale)} kWh`
        ),
        dashboardMetric(
          resultsCopy.energy?.grid ?? wizard.remainingGridDemand ?? 'Remaining grid demand',
          remainingGridDemandKwh === null ? '—' : `${format(remainingGridDemandKwh, locale)} kWh`
        ),
        ...(number(scenario.energyBalance?.surplusEnergyKwh, 0) > 0
          ? [
              dashboardMetric(
                wizard.surplusEnergy ?? 'Annual net surplus',
                `${format(scenario.energyBalance.surplusEnergyKwh, locale)} kWh`
              )
            ]
          : [])
      );
      balance.append(values, coverageMeter, breakdown);
      resultDashboard.append(balance);
    }
    if (actualMonthlyConsumption && monthly.length === 12) {
      resultDashboard.append(
        monthlyComparisonChart({
          consumption: actualMonthlyConsumption,
          generation: monthly,
          months: product.passport?.months ?? []
        })
      );
    } else {
      const chart = element('figure', 'pro-result-card pro-result-card--production');
      const chartHeading = element('div', 'pro-result-production__heading');
      const productionUnit = 'kWh';
      chartHeading.append(
        element(
          'figcaption',
          '',
          `${resultsCopy.monthlyProduction ?? wizard.production ?? 'Monthly solar production'} · ${productionUnit}`
        ),
        element(
          'strong',
          '',
          `${resultsCopy.totalAnnualProduction ?? 'Annual total'}: ${format(annualGenerationKwh, locale)} ${productionUnit}`
        )
      );
      const bars = element('div', 'chart-bars');
      renderBars(bars, monthly, product.passport?.months ?? [], productionUnit);
      chart.append(chartHeading, bars);
      resultDashboard.append(chart);
    }
    const equipmentRecommendation = analysis.equipmentRecommendation;
    const renderedEquipmentCards = equipmentRecommendationCards(equipmentRecommendation);
    if (renderedEquipmentCards) resultDashboard.append(renderedEquipmentCards);
    const roofCapacity = calculatePreliminaryRoofCapacity({
      roofAreaSqm: analysis.roof?.areaSqm,
      projectedRoofAreaSqm: analysis.roof?.projectedAreaSqm,
      areaMethod: analysis.roof?.areaMethod,
      mountingMode: analysis.roof?.mountingMode,
      roofTiltDegrees: analysis.roof?.roofTiltDegrees ?? analysis.roof?.tiltDegrees,
      arrayTiltDegrees: analysis.roof?.arrayTiltDegrees,
      usableAreaRatio: analysis.roof?.usableAreaRatio,
      panelAreaSqm: scenario.system?.panelAreaSqm,
      panelWatts: scenario.system?.panelWatts
    });
    if (roofCapacity) {
      const roofFit = element('section', 'pro-result-card pro-result-card--roof');
      const heading = element('div', 'pro-result-section-heading');
      const icon = element('span', 'pro-result-section-heading__icon');
      icon.append(resultIcon('check'));
      heading.append(icon, element('h3', '', resultsCopy.roofTitle ?? 'Roof compatibility'));
      const isLimiting = roofLimited;
      const status = element('div', 'pro-result-roof__status');
      const statusCopy = element('div');
      statusCopy.append(
        element(
          'strong',
          '',
          isLimiting
            ? (wizard.roofCapacityLimiting ?? 'The roof capacity limits the selected system.')
            : (wizard.roofCapacityNotLimiting ?? 'Roof does not limit the selected system.')
        ),
        element(
          'p',
          '',
          isLimiting
            ? (wizard.roofCapacityExplanation ??
                'The physical roof limit is not the recommended system size; the recommendation is sized from consumption, solar yield and the other calculation inputs.')
            : (resultsCopy.roofCopy ??
                'The available roof area is sufficient for the recommended system.')
        )
      );
      status.append(statusCopy);
      const values = element('dl', 'pro-result-roof__comparison');
      values.append(
        dashboardMetric(
          resultsCopy.roofRecommended ?? 'Recommended',
          `${format(scenario.system?.panelCount, locale)} ${resultsCopy.panelsUnit ?? 'panels'} · ${format(scenario.system?.capacityKwp, locale, { maximumFractionDigits: 2 })} kWp`,
          'recommended'
        ),
        dashboardMetric(
          resultsCopy.roofMaximum ?? 'Preliminary module capacity',
          `${resultsCopy.upTo ?? 'up to'} ${format(roofCapacity.maximumPanelCount, locale)} ${resultsCopy.panelsUnit ?? 'panels'} · ${resultsCopy.upTo ?? 'up to'} ${format(roofCapacity.maximumCapacityKwp, locale, { maximumFractionDigits: 2 })} kWp`,
          'maximum'
        )
      );
      const facts = element('dl', 'pro-result-roof__facts');
      facts.append(
        dashboardMetric(
          resultsCopy.roofArea ?? 'Roof area',
          `${format(roofCapacity.roofAreaSqm, locale, { maximumFractionDigits: 1 })} m²`
        ),
        dashboardMetric(
          analysis.roof?.mountingMode === 'elevated'
            ? (wizard.preliminaryModuleArea ?? 'Preliminary module area')
            : (resultsCopy.usableArea ?? 'Usable area'),
          `${format(roofCapacity.preliminaryModuleAreaSqm ?? roofCapacity.usableRoofAreaSqm, locale, { maximumFractionDigits: 1 })} m²`
        ),
        dashboardMetric(
          wizard.roofOrientation ?? 'Orientation',
          `${format(analysis.roof?.orientationDegrees, locale, { maximumFractionDigits: 3 })}°`
        ),
        dashboardMetric(
          wizard.roofTilt ?? 'Tilt',
          `${format(analysis.roof?.roofTiltDegrees ?? analysis.roof?.tiltDegrees, locale, { maximumFractionDigits: 3 })}°`
        )
      );
      if (analysis.roof?.mountingMode === 'elevated') {
        facts.append(
          dashboardMetric(
            wizard.arrayTilt ?? 'Array tilt',
            `${format(analysis.roof?.arrayTiltDegrees, locale, { maximumFractionDigits: 3 })}°`
          ),
          dashboardMetric(
            wizard.arrayAzimuth ?? 'Array azimuth',
            `${format(analysis.roof?.arrayAzimuthDegrees, locale, { maximumFractionDigits: 3 })}°`
          ),
          dashboardMetric(
            wizard.preliminaryGcr ?? 'Preliminary row-density GCR',
            `${format((roofCapacity.layoutGcr ?? 0) * 100, locale, { maximumFractionDigits: 0 })}%`
          )
        );
      }
      const explanationId = 'professional-roof-capacity-explanation';
      const explanation = element(
        'p',
        'pro-result-roof__explanation',
        wizard.roofCapacityExplanation ??
          'The physical roof limit is not the recommended system size; the recommendation is sized from consumption, solar yield and the other calculation inputs.'
      );
      explanation.id = explanationId;
      explanation.hidden = true;
      const whyButton = element(
        'button',
        'pro-result-roof__link',
        resultsCopy.roofWhy ?? 'Why is the recommended system smaller?'
      );
      whyButton.type = 'button';
      whyButton.setAttribute('aria-controls', explanationId);
      whyButton.setAttribute('aria-expanded', 'false');
      whyButton.addEventListener('click', () => {
        const expanded = whyButton.getAttribute('aria-expanded') === 'true';
        whyButton.setAttribute('aria-expanded', String(!expanded));
        explanation.hidden = expanded;
      });
      roofFit.append(heading, status, values, facts);
      if (scenario.system?.panelCount < roofCapacity.maximumPanelCount)
        roofFit.append(whyButton, explanation);
      resultDashboard.append(roofFit);
    }
    const mountingHardware = analysis.mountingHardwareRecommendation;
    if (mountingHardware?.status === 'matched' && mountingHardware.productId) {
      const recommendation = element('section', 'pro-result-details');
      const availableAngles = (mountingHardware.availableInclinationDeg ?? [])
        .map((angle) => format(angle, locale, { maximumFractionDigits: 1 }))
        .join(' / ');
      recommendation.append(
        element('h3', '', wizard.mountingHardwareTitle ?? 'Catalog mounting option'),
        element('p', '', `${mountingHardware.brand} ${mountingHardware.productName}`),
        element('p', '', mountingHardware.model),
        element(
          'p',
          '',
          text(wizard.mountingHardwareCopy, {
            optimum: format(mountingHardware.pvgisOptimumTiltDegrees, locale, {
              maximumFractionDigits: 1
            }),
            available: availableAngles,
            practical: format(mountingHardware.practicalInclinationDeg, locale, {
              maximumFractionDigits: 1
            })
          })
        )
      );
      if (
        number(mountingHardware.kitLengthMm, 0) !== null ||
        number(mountingHardware.railLengthMm, 0) !== null
      ) {
        recommendation.append(
          element(
            'p',
            '',
            text(wizard.mountingHardwareDimensionsCopy, {
              kit:
                number(mountingHardware.kitLengthMm, 0) !== null
                  ? format(mountingHardware.kitLengthMm, locale)
                  : '—',
              rail:
                number(mountingHardware.railLengthMm, 0) !== null
                  ? format(mountingHardware.railLengthMm, locale)
                  : '—'
            })
          )
        );
      }
      recommendation.append(
        element(
          'p',
          '',
          wizard.mountingHardwareReason ??
            'The catalog-supported inclination nearest the calculated optimum was selected.'
        )
      );
      recommendation.append(
        element(
          'small',
          '',
          wizard.mountingHardwareEngineeringCopy ??
            'The catalog angle does not change the calculated roof plane. Structure and wind-load design are confirmed during engineering.'
        )
      );
      resultDashboard.append(recommendation);
    } else if (mountingHardware?.status === 'no-catalog-match') {
      resultDashboard.append(
        element(
          'p',
          'pro-result-details',
          text(wizard.mountingHardwareNoMatchCopy, {
            optimum: format(mountingHardware.pvgisOptimumTiltDegrees, locale, {
              maximumFractionDigits: 1
            })
          })
        )
      );
    }
    const storage = analysis.storageRecommendation;
    if (storage) {
      const recommendation = element('section', 'pro-result-details');
      recommendation.append(
        element('h3', '', wizard.storageRecommendationTitle ?? 'Energy-storage option')
      );
      if (storage.status === 'sized' && storage.productId) {
        recommendation.append(
          element('p', '', `${storage.brand} ${storage.productName}`),
          element('p', '', storage.model),
          element(
            'p',
            '',
            text(wizard.storageSizingCopy, {
              required: format(storage.requiredUsableCapacityKwh, locale, {
                maximumFractionDigits: 2
              }),
              modules: storage.moduleCount,
              selected: format(storage.selectedUsableCapacityKwh, locale, {
                maximumFractionDigits: 2
              })
            })
          ),
          element(
            'p',
            '',
            wizard.storageSizingReason ??
              'A whole module count was rounded up to cover the required usable capacity.'
          )
        );
      } else if (storage.status === 'catalog-capacity-exceeded') {
        recommendation.append(
          element(
            'p',
            '',
            text(wizard.storageCapacityExceededCopy, {
              maximum: format(storage.systemUsableCapacityMaxKwh, locale, {
                maximumFractionDigits: 2
              })
            })
          )
        );
      } else {
        recommendation.append(
          element(
            'p',
            '',
            wizard.storageProfileRequiredCopy ??
              'Storage is optional. Exact battery sizing requires a load and backup profile.'
          )
        );
      }
      recommendation.append(
        element(
          'small',
          '',
          wizard.storageEngineeringCopy ??
            'Final compatibility, backup output and connection design are confirmed during engineering.'
        )
      );
      resultDashboard.append(recommendation);
    }
    const basis = calculationBasisDetail(analysis.calculationBasis);
    if (basis) resultDashboard.append(basis);
    if (roofLimited) {
      const limit = element(
        'p',
        'pro-result-details pro-result-details--warning',
        wizard.roofLimit
      );
      limit.append(
        ` ${format(scenario.system?.requestedCapacityKwp, locale, { maximumFractionDigits: 2 })} kWp → ${format(scenario.system?.capacityKwp, locale, { maximumFractionDigits: 2 })} kWp · ${format(scenario.system?.maximumPanelCount, locale)} ${resultsCopy.panelsUnit ?? 'panels'}.`
      );
      resultDashboard.append(limit);
    }
    const environmental = analysis.environmental;
    if (Number.isFinite(Number(environmental?.avoidedCo2Tons))) {
      const impact = element('section', 'pro-result-card pro-result-card--impact');
      impact.append(
        element(
          'h3',
          '',
          wizard.results?.impactTitle ?? wizard.environmental?.co2 ?? 'Environmental impact'
        )
      );
      const values = element('dl', 'wizard-kpis');
      values.append(
        dashboardMetric(
          wizard.results?.impact?.co2 ?? wizard.environmental?.co2 ?? 'Avoided CO₂ emissions',
          `${format(environmental.avoidedCo2Tons, locale, { maximumFractionDigits: 2 })} t CO₂`
        )
      );
      if (Number.isFinite(Number(environmental.treeEquivalent))) {
        values.append(
          dashboardMetric(
            wizard.results?.impact?.trees ??
              wizard.environmental?.trees ??
              'Tree CO₂ absorption equivalent',
            `≈ ${format(environmental.treeEquivalent, locale)}`
          )
        );
      }
      impact.append(values);
      const factor = environmental.factor ?? {};
      if (Number.isFinite(Number(factor.valueKgCo2PerKwh))) {
        impact.append(
          element(
            'small',
            'pro-result-impact__source',
            `${wizard.environmentalFactorSource ?? 'Historical grid-emission factor'}${
              factor.dataYear ? ` (${factor.dataYear})` : ''
            }: ${format(factor.valueKgCo2PerKwh, locale, {
              maximumFractionDigits: 3
            })} kgCO₂/kWh`
          )
        );
      }
      resultDashboard.append(impact);
    }
    if (resultSummary)
      resultSummary.textContent = wizard.results?.intro ?? product.result?.ready ?? '';
  };

  const renderPassport = () => {
    if (!passportContent || !state.solarPassport) return;
    const analysis = state.solarPassport.analysis;
    passportContent.replaceChildren();
    const list = element('dl', 'passport-ledger');
    const add = (label, value) => list.append(dashboardMetric(label, value));
    add(
      wizard.steps?.[0] ?? 'Property',
      `${format(analysis.property?.coordinates?.lat, locale, { maximumFractionDigits: 5 })}, ${format(analysis.property?.coordinates?.lng, locale, { maximumFractionDigits: 5 })}`
    );
    add(
      wizard.steps?.[2] ?? 'Roof',
      `${format(analysis.roof?.areaSqm, locale, { maximumFractionDigits: 1 })} m² · ${format(analysis.roof?.orientationDegrees, locale)}° · ${format(analysis.roof?.tiltDegrees, locale)}°`
    );
    const pvgisLoss = analysis.calculationBasis?.solarYield?.configuration?.systemLossPercent;
    add(
      wizard.metrics?.pvgis ?? 'Solar data',
      `${format(analysis.production?.annualYieldKwhPerKwp, locale)} kWh/kWp · ${analysis.providerRetrievedAt ?? '—'}${pvgisLoss === null || pvgisLoss === undefined ? '' : ` · ${format(pvgisLoss, locale, { maximumFractionDigits: 1 })}%`}`
    );
    add(
      wizard.metrics?.system ?? 'System',
      `${format(analysis.selectedScenario?.system?.capacityKwp, locale, { maximumFractionDigits: 2 })} kWp · ${format(analysis.selectedScenario?.system?.panelCount, locale)} × ${format(analysis.selectedScenario?.system?.panelWatts, locale)} W${analysis.equipment?.panelBrand && analysis.equipment?.panelModel ? ` · ${analysis.equipment.panelBrand} ${analysis.equipment.panelModel}` : ''}`
    );
    const surplusEnergyKwh = number(analysis.selectedScenario?.energyBalance?.surplusEnergyKwh, 0);
    const surplusCompensationValueAmd = number(
      analysis.selectedScenario?.financial?.surplusCompensationValueAmd,
      0
    );
    if (surplusEnergyKwh !== null && surplusEnergyKwh > 0) {
      const compensationCopy =
        surplusCompensationValueAmd === null
          ? wizard.surplusCompensationUnavailableCopy
          : wizard.surplusCompensationValueCopy;
      add(
        wizard.surplusEnergy ?? 'Surplus generation',
        text(compensationCopy, {
          surplus: format(surplusEnergyKwh, locale),
          value: format(surplusCompensationValueAmd, locale)
        })
      );
    }
    const inverter = analysis.inverterRecommendation;
    if (inverter?.productId && Number.isFinite(Number(inverter.selectedAcPowerKw))) {
      add(
        wizard.inverterRecommendationTitle ?? 'Recommended inverter',
        `${inverter.brand} ${inverter.productName} · ${format(inverter.selectedAcPowerKw, locale, { maximumFractionDigits: 1 })} kW`
      );
    }
    const storage = analysis.storageRecommendation;
    if (storage?.status === 'sized' && storage.productId) {
      add(
        wizard.storageRecommendationTitle ?? 'Energy-storage option',
        `${storage.brand} ${storage.productName} · ${format(storage.selectedUsableCapacityKwh, locale, { maximumFractionDigits: 2 })} kWh · ${format(storage.moduleCount, locale)} modules`
      );
    }
    const mountingHardware = analysis.mountingHardwareRecommendation;
    if (mountingHardware?.status === 'matched' && mountingHardware.productId) {
      add(
        wizard.mountingHardwareTitle ?? 'Catalog mounting option',
        `${mountingHardware.brand} ${mountingHardware.productName} · ${format(mountingHardware.practicalInclinationDeg, locale, { maximumFractionDigits: 1 })}°`
      );
    }
    const estimate = analysis.commercialEstimate;
    add(
      wizard.budget,
      estimate?.available
        ? `P25 ${format(estimate.rangeAmd?.p25, locale)} ֏ · P50 ${format(estimate.primaryAmd, locale)} ֏ · P75 ${format(estimate.rangeAmd?.p75, locale)} ֏`
        : '—'
    );
    add(
      wizard.metrics?.tariff ?? product.consumption?.tariffLabel ?? 'Tariff',
      analysis.financial?.tariff?.rateAmdPerKwh || analysis.financial?.tariff?.minRateAmdPerKwh
        ? tariffText(analysis.financial.tariff)
        : (product.result?.noTariff ?? '—')
    );
    const passportFinancial = analysis.selectedScenario?.financial ?? {};
    add(
      wizard.metrics?.annualSavings ?? 'Annual savings',
      formatMoneyEstimate(
        passportFinancial.annualSavingsAmd,
        passportFinancial.annualSavingsRangeAmd
      )
    );
    add(
      wizard.metrics?.payback ?? 'Payback',
      formatYearsEstimate(passportFinancial.paybackYears, passportFinancial.paybackRangeYears)
    );
    const environmental = analysis.environmental;
    if (Number.isFinite(Number(environmental?.avoidedCo2Tons))) {
      const factor = environmental.factor ?? {};
      const historicalFactor = `${wizard.environmental?.historical ?? 'Verified historical factor'}${
        factor.dataYear ? ` (${factor.dataYear})` : ''
      }`;
      add(
        wizard.environmental?.co2 ?? 'Avoided CO₂ emissions',
        `${format(environmental.avoidedCo2Tons, locale, { maximumFractionDigits: 3 })} t CO₂ · ${historicalFactor} · ${format(factor.valueKgCo2PerKwh, locale, { maximumFractionDigits: 3 })} kgCO₂/kWh`
      );
      if (Number.isFinite(Number(environmental?.treeEquivalent))) {
        add(
          wizard.environmental?.trees ?? 'Tree CO₂ absorption equivalent',
          `≈ ${format(environmental.treeEquivalent, locale, { maximumFractionDigits: 0 })}`
        );
      }
    }
    passportContent.append(list);
    const limitations = element('ul', 'check-list');
    [...new Set([...(analysis.assumptions ?? []), ...(analysis.limitations ?? [])])]
      .map(passportNote)
      .filter(Boolean)
      .forEach((note) => limitations.append(element('li', '', note)));
    if (limitations.childElementCount) passportContent.append(limitations);
  };

  return { renderResult, renderPassport };
};
