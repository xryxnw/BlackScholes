import React, { useState, useEffect } from 'react';

function App() {
  const [params, setParams] = useState({
    spotPrice: 100,
    strikePrice: 100,
    timeToMaturity: 1,
    volatility: 0.2,
    riskFreeRate: 0.05
  });

  const [callValue, setCallValue] = useState(0);
  const [putValue, setPutValue] = useState(0);

  // Black-Scholes calculation
  const normalCDF = (x) => {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp(-x * x / 2);
    const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - prob : prob;
  };

  const calculateBS = (S, K, T, sigma, r, type = 'call') => {
    if (T <= 0) return type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0);
    
    const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
    const d2 = d1 - sigma * Math.sqrt(T);
    
    if (type === 'call') {
      return S * normalCDF(d1) - K * Math.exp(-r * T) * normalCDF(d2);
    } else {
      return K * Math.exp(-r * T) * normalCDF(-d2) - S * normalCDF(-d1);
    }
  };

  useEffect(() => {
    const call = calculateBS(params.spotPrice, params.strikePrice, params.timeToMaturity, params.volatility, params.riskFreeRate, 'call');
    const put = calculateBS(params.spotPrice, params.strikePrice, params.timeToMaturity, params.volatility, params.riskFreeRate, 'put');
    setCallValue(call);
    setPutValue(put);
  }, [params]);

  // Generate heatmap data - similar to reference image
  const generateHeatmapData = (type) => {
    const spotMin = params.strikePrice * 0.7;
    const spotMax = params.strikePrice * 1.3;
    const spotRange = Array.from({ length: 10 }, (_, i) => spotMin + (spotMax - spotMin) * (i / 9));
    
    const volMin = 0.1;
    const volMax = 0.5;
    const volRange = Array.from({ length: 6 }, (_, i) => volMin + (volMax - volMin) * (i / 5));
    
    return volRange.map((vol) => 
      spotRange.map((spot) => {
        const value = calculateBS(spot, params.strikePrice, params.timeToMaturity, vol, params.riskFreeRate, type);
        return {
          spot,
          vol,
          value
        };
      })
    );
  };

  const callHeatmapData = generateHeatmapData('call');
  const putHeatmapData = generateHeatmapData('put');

  const handleInputChange = (field, value) => {
    setParams(prev => ({ ...prev, [field]: parseFloat(value) || 0 }));
  };

  // Get color based on value for heatmap - using purple gradient only
  const getHeatmapColor = (value, minVal, maxVal) => {
    const normalized = (value - minVal) / (maxVal - minVal);
    
    // Purple gradient from dark to light
    if (normalized < 0.14) return '#2d1b3d'; // Very dark purple
    if (normalized < 0.28) return '#3d1a4d'; // Deep purple
    if (normalized < 0.42) return '#5a2d6b'; // Dark purple
    if (normalized < 0.56) return '#7d4a9d'; // Medium purple
    if (normalized < 0.70) return '#9b6dba'; // Light medium purple
    if (normalized < 0.85) return '#b895d1'; // Light purple
    return '#d4b5e8'; // Lightest purple for highest values
  };

  const callValues = callHeatmapData.flat().map(d => d.value);
  const putValues = putHeatmapData.flat().map(d => d.value);
  const callMin = Math.min(...callValues);
  const callMax = Math.max(...callValues);
  const putMin = Math.min(...putValues);
  const putMax = Math.max(...putValues);

  const spotLabels = callHeatmapData[0].map(d => d.spot.toFixed(1));
  const volLabels = callHeatmapData.map(row => row[0].vol.toFixed(2));

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Animated Metallic Abstract Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div 
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse at 20% 30%, rgba(100, 100, 100, 0.4) 0%, transparent 50%),
              radial-gradient(ellipse at 80% 70%, rgba(150, 150, 150, 0.3) 0%, transparent 50%),
              radial-gradient(ellipse at 50% 50%, rgba(120, 120, 120, 0.2) 0%, transparent 50%),
              radial-gradient(ellipse at 10% 80%, rgba(90, 90, 90, 0.3) 0%, transparent 50%)
            `,
            animation: 'metalFlow 15s ease-in-out infinite',
            filter: 'blur(80px)'
          }}
        />
        <div 
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse at 70% 20%, rgba(180, 180, 180, 0.2) 0%, transparent 50%),
              radial-gradient(ellipse at 30% 60%, rgba(140, 140, 140, 0.25) 0%, transparent 50%),
              radial-gradient(ellipse at 90% 40%, rgba(110, 110, 110, 0.3) 0%, transparent 50%)
            `,
            animation: 'metalFlow2 20s ease-in-out infinite reverse',
            filter: 'blur(60px)'
          }}
        />
      </div>
      
      <style>{`
        @keyframes metalFlow {
          0%, 100% { 
            transform: translate(0, 0) scale(1);
            opacity: 0.6;
          }
          33% { 
            transform: translate(-30px, 20px) scale(1.1);
            opacity: 0.8;
          }
          66% { 
            transform: translate(20px, -30px) scale(0.95);
            opacity: 0.7;
          }
        }
        @keyframes metalFlow2 {
          0%, 100% { 
            transform: translate(0, 0) scale(1);
            opacity: 0.5;
          }
          50% { 
            transform: translate(40px, -20px) scale(1.15);
            opacity: 0.75;
          }
        }
      `}</style>
      
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 via-transparent to-transparent"></div>
        <div className="max-w-7xl mx-auto px-6 py-16 relative">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-7xl font-black tracking-tight">
              <span className="text-white">Black-Scholes</span>
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600">
                Pricing Model
              </span>
            </h1>
          </div>
          <p className="text-gray-400 text-xl max-w-2xl">
            Interactive options pricing calculator with real-time visualization
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-20 relative">
        {/* Input Parameters Card */}
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 mb-8 border border-white/10">
          <div className="grid grid-cols-5 gap-6">
            {[
              { label: 'Current Asset Price', field: 'spotPrice', step: '0.01' },
              { label: 'Strike Price', field: 'strikePrice', step: '0.01' },
              { label: 'Time to Maturity (Years)', field: 'timeToMaturity', step: '0.1' },
              { label: 'Volatility (σ)', field: 'volatility', step: '0.01' },
              { label: 'Risk-Free Interest Rate', field: 'riskFreeRate', step: '0.01' }
            ].map(({ label, field, step }) => (
              <div key={field}>
                <label className="block text-gray-400 text-sm mb-2 font-medium">{label}</label>
                <input
                  type="number"
                  step={step}
                  value={params[field]}
                  onChange={(e) => handleInputChange(field, e.target.value)}
                  className="w-full bg-black/50 border border-white/20 rounded-xl px-4 py-3 text-white text-lg font-semibold focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Option Values */}
        <div className="grid grid-cols-2 gap-6 mb-12">
          <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 backdrop-blur-xl rounded-3xl p-8 border border-green-500/20">
            <div className="text-green-400 text-sm font-semibold uppercase tracking-wider mb-2">CALL Value</div>
            <div className="text-6xl font-black text-white">${callValue.toFixed(2)}</div>
          </div>
          <div className="bg-gradient-to-br from-red-500/10 to-red-600/5 backdrop-blur-xl rounded-3xl p-8 border border-red-500/20">
            <div className="text-red-400 text-sm font-semibold uppercase tracking-wider mb-2">PUT Value</div>
            <div className="text-6xl font-black text-white">${putValue.toFixed(2)}</div>
          </div>
        </div>

        {/* Heatmap Section */}
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10">
          <h2 className="text-4xl font-black text-white mb-4">
            Options Price - Interactive Heatmap
          </h2>
          <p className="text-gray-400 mb-8 text-lg">
            Explore how option prices fluctuate with varying 'Spot Prices and Volatility' levels using interactive heatmap parameters, all while maintaining a constant 'Strike Price'.
          </p>

          {/* Call Price Heatmap */}
          <div className="mb-12">
            <h3 className="text-2xl font-bold text-white mb-6">Call Price Heatmap</h3>
            <div className="bg-black/50 rounded-2xl p-6 overflow-x-auto">
              <div className="inline-block min-w-full relative">
                <div className="flex mb-2">
                  <div className="w-16"></div>
                  <div className="flex-1 text-center text-sm font-semibold text-yellow-400 mb-2">
                    Spot Price →
                  </div>
                </div>
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-12">
                  <div className="text-sm font-semibold text-yellow-400 transform -rotate-90 whitespace-nowrap">
                    ← Volatility (σ)
                  </div>
                </div>
                <div className="flex mb-2">
                  <div className="w-16"></div>
                  {spotLabels.map((label, idx) => (
                    <div key={idx} className="w-24 text-center text-xs text-gray-400 font-semibold">
                      {label}
                    </div>
                  ))}
                </div>
                {callHeatmapData.map((row, rowIdx) => (
                  <div key={rowIdx} className="flex items-center mb-1">
                    <div className="w-16 text-xs text-gray-400 font-semibold text-right pr-3">
                      {volLabels[rowIdx]}
                    </div>
                    {row.map((cell, cellIdx) => (
                      <div
                        key={cellIdx}
                        className="w-24 h-12 m-0.5 rounded flex items-center justify-center text-white text-sm font-bold cursor-pointer transition-all hover:scale-105 hover:shadow-lg hover:z-10 relative group"
                        style={{
                          backgroundColor: getHeatmapColor(cell.value, callMin, callMax),
                          boxShadow: `0 0 20px ${getHeatmapColor(cell.value, callMin, callMax)}40`
                        }}
                      >
                        {cell.value.toFixed(2)}
                        <div className="absolute hidden group-hover:block bg-black/95 text-white text-xs rounded-lg p-2 -top-16 left-1/2 transform -translate-x-1/2 whitespace-nowrap border border-yellow-500/30 z-20">
                          <div>Spot: {cell.spot.toFixed(2)}</div>
                          <div>Vol: {cell.vol.toFixed(2)}</div>
                          <div className="text-yellow-400">Value: ${cell.value.toFixed(2)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Put Price Heatmap */}
          <div>
            <h3 className="text-2xl font-bold text-white mb-6">Put Price Heatmap</h3>
            <div className="bg-black/50 rounded-2xl p-6 overflow-x-auto">
              <div className="inline-block min-w-full relative">
                <div className="flex mb-2">
                  <div className="w-16"></div>
                  <div className="flex-1 text-center text-sm font-semibold text-yellow-400 mb-2">
                    Spot Price →
                  </div>
                </div>
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-12">
                  <div className="text-sm font-semibold text-yellow-400 transform -rotate-90 whitespace-nowrap">
                    ← Volatility (σ)
                  </div>
                </div>
                <div className="flex mb-2">
                  <div className="w-16"></div>
                  {spotLabels.map((label, idx) => (
                    <div key={idx} className="w-24 text-center text-xs text-gray-400 font-semibold">
                      {label}
                    </div>
                  ))}
                </div>
                {putHeatmapData.map((row, rowIdx) => (
                  <div key={rowIdx} className="flex items-center mb-1">
                    <div className="w-16 text-xs text-gray-400 font-semibold text-right pr-3">
                      {volLabels[rowIdx]}
                    </div>
                    {row.map((cell, cellIdx) => (
                      <div
                        key={cellIdx}
                        className="w-24 h-12 m-0.5 rounded flex items-center justify-center text-white text-sm font-bold cursor-pointer transition-all hover:scale-105 hover:shadow-lg hover:z-10 relative group"
                        style={{
                          backgroundColor: getHeatmapColor(cell.value, putMin, putMax),
                          boxShadow: `0 0 20px ${getHeatmapColor(cell.value, putMin, putMax)}40`
                        }}
                      >
                        {cell.value.toFixed(2)}
                        <div className="absolute hidden group-hover:block bg-black/95 text-white text-xs rounded-lg p-2 -top-16 left-1/2 transform -translate-x-1/2 whitespace-nowrap border border-yellow-500/30 z-20">
                          <div>Spot: {cell.spot.toFixed(2)}</div>
                          <div>Vol: {cell.vol.toFixed(2)}</div>
                          <div className="text-yellow-400">Value: ${cell.value.toFixed(2)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-8 flex items-center justify-center gap-4">
            <span className="text-gray-400 text-sm font-semibold">Low</span>
            <div className="flex h-10 rounded-xl overflow-hidden shadow-lg border border-white/10">
              <div className="w-16 h-full" style={{ backgroundColor: '#2d1b3d' }}></div>
              <div className="w-16 h-full" style={{ backgroundColor: '#3d1a4d' }}></div>
              <div className="w-16 h-full" style={{ backgroundColor: '#5a2d6b' }}></div>
              <div className="w-16 h-full" style={{ backgroundColor: '#7d4a9d' }}></div>
              <div className="w-16 h-full" style={{ backgroundColor: '#9b6dba' }}></div>
              <div className="w-16 h-full" style={{ backgroundColor: '#b895d1' }}></div>
              <div className="w-16 h-full" style={{ backgroundColor: '#d4b5e8' }}></div>
            </div>
            <span className="text-gray-400 text-sm font-semibold">High</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
