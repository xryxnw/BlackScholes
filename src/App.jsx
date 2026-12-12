import { useEffect, useMemo, useRef, useState } from 'react';

const PARAMETERS = [
  {
    key: 'spotPrice',
    label: 'Spot price',
    symbol: 'S',
    unit: 'USD',
    step: '0.01',
    min: '0.01',
    max: '100000',
    help: {
      title: 'Spot price',
      body: 'The current price of the asset underneath the option.',
      impact: 'A higher spot generally lifts a call and lowers a put.'
    }
  },
  {
    key: 'strikePrice',
    label: 'Strike price',
    symbol: 'K',
    unit: 'USD',
    step: '0.01',
    min: '0.01',
    max: '100000',
    help: {
      title: 'Strike price',
      body: 'The price written into the contract for buying or selling the asset.',
      impact: 'It is the reference point that makes an option in or out of the money.'
    }
  },
  {
    key: 'timeToMaturity',
    label: 'Time to maturity',
    symbol: 'T',
    unit: 'YEARS',
    step: '0.05',
    min: '0',
    max: '30',
    help: {
      title: 'Time to maturity',
      body: 'The time remaining until the option expires, expressed in years.',
      impact: 'More time can give the underlying longer to move.'
    }
  },
  {
    key: 'volatility',
    label: 'Volatility',
    symbol: 'σ',
    unit: '%',
    percentage: true,
    step: '0.1',
    min: '0',
    max: '300',
    help: {
      title: 'Volatility',
      body: 'The expected annualized variation in the underlying asset price.',
      impact: 'Higher volatility generally raises both call and put values.'
    }
  },
  {
    key: 'riskFreeRate',
    label: 'Risk-free rate',
    symbol: 'r',
    unit: '%',
    percentage: true,
    step: '0.1',
    min: '-10',
    max: '100',
    help: {
      title: 'Risk-free rate',
      body: 'The annualized rate used to discount the strike price back to today.',
      impact: 'It affects calls and puts in opposite directions.'
    }
  }
];

const normalCDF = (x) => {
  const absoluteX = Math.abs(x);
  const t = 1 / (1 + 0.2316419 * absoluteX);
  const density = 0.3989423 * Math.exp((-absoluteX * absoluteX) / 2);
  const tail = density * t * (
    0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))
  );

  return x >= 0 ? 1 - tail : tail;
};

const calculateBlackScholes = (spot, strike, time, volatility, rate, type) => {
  if (spot <= 0 || strike <= 0) return 0;

  if (time <= 0) {
    return type === 'call' ? Math.max(spot - strike, 0) : Math.max(strike - spot, 0);
  }

  const discountedStrike = strike * Math.exp(-rate * time);
  if (volatility <= 0) {
    return type === 'call'
      ? Math.max(spot - discountedStrike, 0)
      : Math.max(discountedStrike - spot, 0);
  }

  const rootTime = Math.sqrt(time);
  const d1 = (Math.log(spot / strike) + (rate + 0.5 * volatility * volatility) * time)
    / (volatility * rootTime);
  const d2 = d1 - volatility * rootTime;

  return type === 'call'
    ? spot * normalCDF(d1) - discountedStrike * normalCDF(d2)
    : discountedStrike * normalCDF(-d2) - spot * normalCDF(-d1);
};

const formatMoney = (value) => `$${value.toFixed(2)}`;
const formatPercent = (value) => `${(value * 100).toFixed(1)}%`;

const DirectionArrow = ({ direction = 'up-right' }) => (
  <svg className="direction-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d={direction === 'down-right' ? 'M7 7 17 17M8 17h9V8' : 'M7 17 17 7M8 7h9v9'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const getHeatColor = (value, min, max) => {
  const intensity = max === min ? 0.5 : (value - min) / (max - min);
  const lightness = 18 + intensity * 49;
  return `hsl(0 0% ${lightness}%)`;
};

function App() {
  const [params, setParams] = useState({
    spotPrice: 100,
    strikePrice: 100,
    timeToMaturity: 1,
    volatility: 0.2,
    riskFreeRate: 0.05
  });
  const [activeOption, setActiveOption] = useState('call');
  const [tooltip, setTooltip] = useState(null);
  const [heatmapNote, setHeatmapNote] = useState(null);
  const tooltipRef = useRef(null);
  const tooltipDismissTimerRef = useRef(null);
  const tooltipCloseTimerRef = useRef(null);

  const prices = useMemo(() => ({
    call: calculateBlackScholes(
      params.spotPrice,
      params.strikePrice,
      params.timeToMaturity,
      params.volatility,
      params.riskFreeRate,
      'call'
    ),
    put: calculateBlackScholes(
      params.spotPrice,
      params.strikePrice,
      params.timeToMaturity,
      params.volatility,
      params.riskFreeRate,
      'put'
    )
  }), [params]);

  const heatmap = useMemo(() => {
    const strike = Math.max(params.strikePrice, 0.01);
    const spots = Array.from({ length: 9 }, (_, index) => strike * (0.7 + index * 0.075));
    const firstVolatility = Math.max(0.01, params.volatility - 0.15);
    const volatilities = Array.from({ length: 7 }, (_, index) => firstVolatility + index * 0.05);
    const cells = volatilities.map((volatility) => spots.map((spot) => ({
      spot,
      volatility,
      call: calculateBlackScholes(spot, strike, params.timeToMaturity, volatility, params.riskFreeRate, 'call'),
      put: calculateBlackScholes(spot, strike, params.timeToMaturity, volatility, params.riskFreeRate, 'put')
    })));
    const values = cells.flatMap((row) => row.map((cell) => cell[activeOption]));

    return {
      spots,
      volatilities,
      cells,
      min: Math.min(...values),
      max: Math.max(...values)
    };
  }, [params, activeOption]);

  const moneyness = params.spotPrice / Math.max(params.strikePrice, 0.01);
  const moneynessLabel = Math.abs(moneyness - 1) < 0.025
    ? 'At the money'
    : moneyness > 1
      ? 'Above the strike'
      : 'Below the strike';

  useEffect(() => {
    const revealItems = document.querySelectorAll('.reveal');
    const heroCopy = document.querySelector('.hero-copy');
    const heroFrame = window.requestAnimationFrame(() => heroCopy?.classList.add('is-visible'));
    if (!('IntersectionObserver' in window)) {
      revealItems.forEach((item) => item.classList.add('is-visible'));
      return () => window.cancelAnimationFrame(heroFrame);
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });

    revealItems.forEach((item) => observer.observe(item));
    return () => {
      window.cancelAnimationFrame(heroFrame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (tooltip && tooltipRef.current) {
      tooltipRef.current.style.left = `${tooltip.x}px`;
      tooltipRef.current.style.top = `${tooltip.y}px`;
    }
  }, [tooltip]);

  const positionTooltip = (x, y) => {
    const maxLeft = Math.max(12, window.innerWidth - 316);
    const tooltipBottomSpace = window.innerWidth <= 720 ? 340 : 280;
    const maxTop = Math.max(12, window.innerHeight - tooltipBottomSpace);
    return {
      x: Math.max(12, Math.min(x + 16, maxLeft)),
      y: Math.max(12, Math.min(y + 18, maxTop))
    };
  };

  const clearDismissTimers = (dismissTimerRef, closeTimerRef) => {
    window.clearTimeout(dismissTimerRef.current);
    window.clearTimeout(closeTimerRef.current);
    dismissTimerRef.current = null;
    closeTimerRef.current = null;
  };

  const scheduleTouchDismiss = (setter, dismissTimerRef, closeTimerRef, id) => {
    clearDismissTimers(dismissTimerRef, closeTimerRef);
    dismissTimerRef.current = window.setTimeout(() => {
      setter((current) => current?.id === id ? { ...current, isClosing: true } : current);
      closeTimerRef.current = window.setTimeout(() => {
        setter((current) => current?.id === id ? null : current);
        closeTimerRef.current = null;
      }, 280);
      dismissTimerRef.current = null;
    }, 5000);
  };

  const showTooltip = (event, content, id, fromFocus = false) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = fromFocus ? bounds.right : event.clientX;
    const y = fromFocus ? bounds.top + bounds.height / 2 : event.clientY;
    const nextTooltip = { ...content, id, isTouch: event.pointerType === 'touch', isClosing: false, ...positionTooltip(x, y) };
    clearDismissTimers(tooltipDismissTimerRef, tooltipCloseTimerRef);
    setTooltip(nextTooltip);
    if (nextTooltip.isTouch) scheduleTouchDismiss(setTooltip, tooltipDismissTimerRef, tooltipCloseTimerRef, id);
  };

  const moveTooltip = (event) => {
    if (!tooltipRef.current) return;
    const position = positionTooltip(event.clientX, event.clientY);
    tooltipRef.current.style.left = `${position.x}px`;
    tooltipRef.current.style.top = `${position.y}px`;
  };

  const hideTooltip = () => {
    if (tooltip?.isTouch) {
      const id = tooltip.id;
      window.clearTimeout(tooltipDismissTimerRef.current);
      tooltipDismissTimerRef.current = null;
      if (!tooltip.isClosing) setTooltip((current) => current ? { ...current, isClosing: true } : null);
      if (!tooltipCloseTimerRef.current) {
        tooltipCloseTimerRef.current = window.setTimeout(() => {
          setTooltip((current) => current?.id === id ? null : current);
          tooltipCloseTimerRef.current = null;
        }, 280);
      }
      return;
    }
    clearDismissTimers(tooltipDismissTimerRef, tooltipCloseTimerRef);
    setTooltip(null);
  };

  const clearHeatmapNote = () => {
    setHeatmapNote(null);
  };

  useEffect(() => () => {
    window.clearTimeout(tooltipDismissTimerRef.current);
    window.clearTimeout(tooltipCloseTimerRef.current);
  }, []);

  useEffect(() => {
    if (!tooltip?.isTouch) return undefined;

    const dismissOnScroll = () => {
      if (tooltipCloseTimerRef.current) return;
      window.clearTimeout(tooltipDismissTimerRef.current);
      tooltipDismissTimerRef.current = null;
      setTooltip((current) => current?.isTouch ? { ...current, isClosing: true } : current);
      tooltipCloseTimerRef.current = window.setTimeout(() => {
        setTooltip((current) => current?.isTouch ? null : current);
        tooltipCloseTimerRef.current = null;
      }, 280);
    };

    window.addEventListener('scroll', dismissOnScroll, { passive: true });
    return () => window.removeEventListener('scroll', dismissOnScroll);
  }, [tooltip?.isTouch]);

  const handleValueChange = (field, rawValue, isPercentage) => {
    const parsed = Number.parseFloat(rawValue);
    const value = Number.isFinite(parsed) ? parsed : 0;
    clearDismissTimers(tooltipDismissTimerRef, tooltipCloseTimerRef);
    setTooltip(null);
    clearHeatmapNote();
    setParams((current) => ({
      ...current,
      [field]: isPercentage ? value / 100 : value
    }));
  };

  const handleTouchInfo = (event, content, id) => {
    if (event.pointerType !== 'touch') return;
    if (tooltip?.id === id) {
      hideTooltip();
    } else {
      showTooltip(event, content, id);
    }
  };

  const handleHeatmapTouch = (event, content, id) => {
    if (event.pointerType !== 'touch') return;
    clearDismissTimers(tooltipDismissTimerRef, tooltipCloseTimerRef);
    setTooltip(null);
    if (heatmapNote?.id === id) {
      setHeatmapNote(null);
      return;
    }
    const nextNote = { ...content, id, isClosing: false };
    setHeatmapNote(nextNote);
  };

  const infoTriggerProps = (content, id) => ({
    className: 'info-trigger',
    type: 'button',
    'aria-label': `About ${content.title}: ${content.body}`,
    'aria-describedby': tooltip?.id === id ? 'cursor-info-bubble' : undefined,
    onPointerEnter: (event) => {
      if (event.pointerType !== 'touch') showTooltip(event, content, id);
    },
    onPointerMove: moveTooltip,
    onPointerLeave: (event) => {
      if (event.pointerType !== 'touch') hideTooltip();
    },
    onPointerDown: (event) => handleTouchInfo(event, content, id),
    onFocus: (event) => {
      if (event.currentTarget.matches(':focus-visible')) showTooltip(event, content, id, true);
    },
    onBlur: hideTooltip
  });

  const heatmapInfo = (cell) => {
    const optionLabel = activeOption === 'call' ? 'Call' : 'Put';
    const value = cell[activeOption];
    const currentValue = prices[activeOption];
    const difference = value - currentValue;
    const threshold = Math.max(0.1, currentValue * 0.12);
    const assessmentType = difference < -threshold ? 'lower' : difference > threshold ? 'higher' : 'similar';
    const assessment = assessmentType === 'lower'
      ? 'Cheaper than the current model value'
      : assessmentType === 'higher'
        ? 'More expensive than the current model value'
        : 'Close to the current model value';
    const distanceFromStrike = Math.abs(cell.spot - params.strikePrice);
    const atStrike = distanceFromStrike <= params.strikePrice * 0.01;
    const inTheMoney = activeOption === 'call'
      ? cell.spot > params.strikePrice
      : cell.spot < params.strikePrice;
    const moneynessReason = atStrike
      ? 'Spot is near the strike, so most of the premium comes from the chance of a favorable move before expiry.'
      : inTheMoney
        ? `The ${optionLabel.toLowerCase()} is in the money: spot is ${formatMoney(distanceFromStrike)} ${cell.spot > params.strikePrice ? 'above' : 'below'} strike, adding intrinsic value.`
        : `The ${optionLabel.toLowerCase()} is out of the money: spot is ${formatMoney(distanceFromStrike)} ${cell.spot > params.strikePrice ? 'above' : 'below'} strike, so its premium mainly reflects the chance of reaching the strike.`;
    const volatilityDifference = cell.volatility - params.volatility;
    const volatilityReason = volatilityDifference > 0.025
      ? `Volatility is higher than your ${formatPercent(params.volatility)} input, which increases the premium by widening possible outcomes.`
      : volatilityDifference < -0.025
        ? `Volatility is lower than your ${formatPercent(params.volatility)} input, which reduces the premium.`
        : 'Volatility is close to your current input.';

    return {
      title: formatMoney(value),
      body: `${optionLabel} value at spot ${formatMoney(cell.spot)} and volatility ${formatPercent(cell.volatility)}.`,
      assessment,
      assessmentType,
      reason: `${moneynessReason} ${volatilityReason}`,
      reference: formatMoney(currentValue),
      impact: `Strike ${formatMoney(params.strikePrice)} · ${params.timeToMaturity.toFixed(2)} years remaining.`
    };
  };

  const heatmapId = (rowIndex, columnIndex) => `heat-${rowIndex}-${columnIndex}-${activeOption}`;

  return (
    <div className="app-shell" id="top">
      <div className="grain-layer" aria-hidden="true" />

      <header className="topbar">
        <a className="brand-lockup" href="#top" aria-label="Black–Scholes model, back to top">
          <span className="wordmark">Black–Scholes</span>
          <span className="brand-name">MODEL / 01</span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#calculator">Calculator</a>
          <a href="#sensitivity">Sensitivity</a>
          <a href="#model-notes">Model notes</a>
        </nav>
        <a className="header-cta" href="#calculator">Open calculator <span><DirectionArrow /></span></a>
      </header>

      <main>
        <section className="hero-section page-width" aria-labelledby="hero-title">
          <div className="hero-art" aria-hidden="true">
            <span className="hero-bokeh hero-bokeh-rose" />
            <span className="hero-bokeh hero-bokeh-plum" />
            <span className="hero-bokeh hero-bokeh-amber" />
          </div>
          <div className="hero-copy reveal">
            <div className="eyebrow"><span className="eyebrow-dot" /> BLACK–SCHOLES / INTERACTIVE PRICING MODEL</div>
            <h1 id="hero-title">The price of<br /><span>possibility.</span></h1>
            <div className="hero-support">
              <p className="hero-description">
                See how time, volatility, and market conditions shape the theoretical value of an option.
                Change a parameter. Follow the signal.
              </p>
              <span className="hero-note">S / K <b>{moneyness.toFixed(2)}×</b><i /> VOLATILITY <b>{formatPercent(params.volatility)}</b></span>
            </div>
          </div>
        </section>

        <section className="calculator-section page-width" id="calculator" aria-labelledby="calculator-heading">
          <div className="section-heading reveal">
            <div className="section-index">01 <span>—</span> INPUTS</div>
            <div>
              <h2 id="calculator-heading">Set the conditions.</h2>
              <p>Start with a market snapshot. The model recalculates as your assumptions change.</p>
            </div>
          </div>

          <div className="workspace-layout">
            <div className="input-panel glass-panel reveal">
              <div className="panel-heading">
                <div>
                  <span className="micro-label">MODEL PARAMETERS</span>
                  <h3>Market inputs</h3>
                </div>
                <span className="panel-index">S · K · T · σ · r</span>
              </div>

              <div className="parameter-grid">
                {PARAMETERS.map((field) => {
                  const value = field.percentage ? params[field.key] * 100 : params[field.key];
                  const id = `parameter-${field.key}`;
                  return (
                    <div className={`parameter-field parameter-${field.key}`} key={field.key}>
                      <div className="parameter-label-row">
                        <label htmlFor={id}>{field.label}</label>
                        <button {...infoTriggerProps(field.help, `parameter-${field.key}`)}>i</button>
                      </div>
                      <div className="number-input-wrap">
                        <span className="parameter-symbol">{field.symbol}</span>
                        <input
                          id={id}
                          type="number"
                          inputMode="decimal"
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          value={value}
                          onChange={(event) => handleValueChange(field.key, event.target.value, field.percentage)}
                          aria-label={`${field.label}${field.percentage ? ', percent' : ''}`}
                        />
                        <span className="input-unit">{field.unit}</span>
                      </div>
                      <span className="parameter-caption">
                        {field.key === 'spotPrice' && 'Underlying asset'}
                        {field.key === 'strikePrice' && 'Contract reference'}
                        {field.key === 'timeToMaturity' && 'Years remaining'}
                        {field.key === 'volatility' && 'Annualized'}
                        {field.key === 'riskFreeRate' && 'Annualized'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="input-footnote"><span className="status-pulse" /> PRICES UPDATE IN REAL TIME <span>·</span> DECIMALS ACCEPTED</div>
            </div>

            <div className="results-panel reveal">
              <div className="panel-heading results-heading">
                <div>
                  <span className="micro-label">MODEL OUTPUT · LIVE</span>
                  <h3>Option value</h3>
                </div>
                <span className="results-currency">USD</span>
              </div>
              <div className="price-card-grid">
                <article className="price-card call-card">
                  <div className="price-card-top"><span className="option-tag"><i /> CALL</span><span className="option-glyph"><DirectionArrow /></span></div>
                  <div className="price-amount" key={`call-${prices.call.toFixed(2)}`}>{formatMoney(prices.call)}</div>
                  <div className="price-description">Right to buy at the strike</div>
                  <div className="price-card-bottom"><span>EUROPEAN CALL</span><span>01</span></div>
                </article>
                <article className="price-card put-card">
                  <div className="price-card-top"><span className="option-tag"><i /> PUT</span><span className="option-glyph"><DirectionArrow direction="down-right" /></span></div>
                  <div className="price-amount" key={`put-${prices.put.toFixed(2)}`}>{formatMoney(prices.put)}</div>
                  <div className="price-description">Right to sell at the strike</div>
                  <div className="price-card-bottom"><span>EUROPEAN PUT</span><span>02</span></div>
                </article>
              </div>
              <div className="reading-strip">
                <div className="reading-dot" />
                <div><span>YOUR POSITION</span><strong>{moneynessLabel}</strong></div>
                <div className="reading-divider" />
                <div><span>SPOT / STRIKE</span><strong>{moneyness.toFixed(2)}×</strong></div>
              </div>
              <p className="results-disclaimer">Theoretical values under the current assumptions. For learning and exploration.</p>
            </div>
          </div>
        </section>

        <section className="sensitivity-section page-width" id="sensitivity" aria-labelledby="sensitivity-heading">
          <div className="section-heading reveal">
            <div className="section-index">02 <span>—</span> SENSITIVITY</div>
            <div>
              <h2 id="sensitivity-heading">See the value move.</h2>
              <p>Each cell reprices the option as spot and volatility change. Strike, time, and rate stay at your inputs.</p>
            </div>
          </div>

          <div className="heatmap-panel glass-panel reveal">
            <div className="heatmap-heading">
              <div>
                <span className="micro-label">PRICE SENSITIVITY</span>
                <h3>{activeOption === 'call' ? 'Call' : 'Put'} value across conditions</h3>
              </div>
              <div className="option-switch" role="group" aria-label="Choose option type">
                <button className={activeOption === 'call' ? 'selected' : ''} type="button" aria-pressed={activeOption === 'call'} onClick={() => { hideTooltip(); clearHeatmapNote(); setActiveOption('call'); }}>Call</button>
                <button className={activeOption === 'put' ? 'selected' : ''} type="button" aria-pressed={activeOption === 'put'} onClick={() => { hideTooltip(); clearHeatmapNote(); setActiveOption('put'); }}>Put</button>
              </div>
            </div>

            <div className="heatmap-meta"><span>VOLATILITY <i>↓</i></span><span>SPOT PRICE <i>→</i></span></div>
            <div className="heatmap-scroll">
              <div className="heatmap-table" role="group" aria-label={`${activeOption} option price sensitivity heatmap`}>
                <div className="heatmap-row heatmap-axis-row">
                  <span className="heatmap-corner">σ / S</span>
                  {heatmap.spots.map((spot, columnIndex) => (
                    <span className="spot-label" key={`spot-label-${columnIndex}`}>{formatMoney(spot).replace('.00', '')}</span>
                  ))}
                </div>
                {heatmap.cells.map((row, rowIndex) => (
                  <div className="heatmap-row" key={`vol-row-${rowIndex}`}>
                    <span className="vol-label">{formatPercent(heatmap.volatilities[rowIndex])}</span>
                    {row.map((cell, columnIndex) => {
                      const value = cell[activeOption];
                      const id = heatmapId(rowIndex, columnIndex);
                      const content = heatmapInfo(cell);
                      return (
                        <button
                          type="button"
                          className={`heat-cell ${value > heatmap.min + (heatmap.max - heatmap.min) * 0.78 ? 'light-cell' : ''}`}
                          key={id}
                          style={{ backgroundColor: getHeatColor(value, heatmap.min, heatmap.max) }}
                          aria-label={`${activeOption} price ${formatMoney(value)} at spot ${formatMoney(cell.spot)}, volatility ${formatPercent(cell.volatility)}`}
                          aria-describedby={heatmapNote?.id === id ? 'heatmap-selected-note' : tooltip?.id === id ? 'cursor-info-bubble' : undefined}
                          onPointerEnter={(event) => {
                            if (event.pointerType !== 'touch') showTooltip(event, content, id);
                          }}
                          onPointerMove={moveTooltip}
                          onPointerLeave={(event) => {
                            if (event.pointerType !== 'touch') hideTooltip();
                          }}
                          onPointerDown={(event) => handleHeatmapTouch(event, content, id)}
                          onFocus={(event) => {
                            if (event.currentTarget.matches(':focus-visible')) showTooltip(event, content, id, true);
                          }}
                          onBlur={hideTooltip}
                        >
                          {value.toFixed(2)}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {heatmapNote && (
              <div className={`heatmap-selected-note${heatmapNote.isClosing ? ' is-closing' : ''}`} id="heatmap-selected-note" role="status" aria-live="polite">
                <div>
                  <span className="heatmap-note-label">{heatmapNote.assessment}</span>
                  <strong>{heatmapNote.title}</strong>
                  <p>{heatmapNote.body}</p>
                  <p className="heatmap-note-reason">{heatmapNote.reason}</p>
                  <small>vs {heatmapNote.reference} current model value · {heatmapNote.impact}</small>
                </div>
                <button type="button" aria-label="Close scenario details" onClick={clearHeatmapNote}>×</button>
              </div>
            )}

            <div className="heatmap-footer">
              <div className="heatmap-legend"><span>LOW</span><div className="legend-gradient" /><span>HIGH</span></div>
              <p><span className="desktop-instruction">Hover or focus a cell for its scenario.</span><span className="touch-instruction">Tap a cell for its scenario.</span></p>
            </div>
          </div>
        </section>

        <section className="model-notes-section page-width" id="model-notes" aria-labelledby="notes-heading">
          <div className="section-heading reveal">
            <div className="section-index">03 <span>—</span> FIELD NOTES</div>
            <div>
              <h2 id="notes-heading">A little context helps.</h2>
              <p>Use the model as a way to explore relationships, not as a promise about a future price.</p>
            </div>
          </div>

          <div className="notes-grid reveal">
            <article className="note-card">
              <span className="note-number">01 / CALL</span>
              <div className="note-glyph call-glyph"><DirectionArrow /></div>
              <h3>The right to buy.</h3>
              <p>A call becomes more valuable as the asset moves above its strike, all else equal.</p>
            </article>
            <article className="note-card">
              <span className="note-number">02 / PUT</span>
              <div className="note-glyph put-glyph"><DirectionArrow direction="down-right" /></div>
              <h3>The right to sell.</h3>
              <p>A put becomes more valuable as the asset moves below its strike, all else equal.</p>
            </article>
            <article className="note-card note-card-featured">
              <span className="note-number">03 / MODEL</span>
              <div className="note-glyph model-glyph">∿</div>
              <h3>Time creates room.</h3>
              <p>More volatility and more time can expand the range of possible outcomes.</p>
            </article>
          </div>

          <details className="assumptions-panel glass-panel reveal">
            <summary><span><span className="micro-label">UNDER THE HOOD</span><strong>What this model assumes</strong></span><span className="details-plus">+</span></summary>
            <div className="assumptions-content">
              <p>This calculator uses the standard Black–Scholes model for European options, with no dividend yield. It assumes a constant volatility and risk-free rate over the option’s life, and continuous compounding.</p>
              <div className="assumption-tags"><span>EUROPEAN EXERCISE</span><span>NO DIVIDENDS</span><span>CONSTANT σ & r</span><span>CONTINUOUS COMPOUNDING</span></div>
            </div>
          </details>
        </section>
      </main>

      <footer className="site-footer page-width">
        <span className="footer-copyright">© 2026 Black–Scholes · Aryan Dwivedi</span>
        <span className="footer-contact"><span>Contact</span> aryandwivedi25@iisertvm.ac.in</span>
      </footer>

      {tooltip && (
        <div
          key={tooltip.id}
          className={`cursor-info-bubble${tooltip.isClosing ? ' is-closing' : ''}`}
          id="cursor-info-bubble"
          role="tooltip"
          ref={tooltipRef}
          style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
        >
          <div className="bubble-topline"><span>MODEL NOTE</span><i /></div>
          <strong>{tooltip.title}</strong>
          <p>{tooltip.body}</p>
          {tooltip.assessment && (
            <div className={`bubble-assessment assessment-${tooltip.assessmentType}`}>
              <strong>{tooltip.assessment}</strong>
              <span>Current model value: {tooltip.reference}</span>
            </div>
          )}
          {tooltip.reason && <p className="bubble-reason">{tooltip.reason}</p>}
          {tooltip.impact && <div className="bubble-impact"><span><DirectionArrow /></span>{tooltip.impact}</div>}
          <div className="bubble-bottomline">BLACK–SCHOLES / FIELD GUIDE</div>
        </div>
      )}
    </div>
  );
}

export default App;
