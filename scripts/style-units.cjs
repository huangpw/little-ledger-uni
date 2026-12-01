const DESIGN_WIDTH = 390;
const RPX_WIDTH = 750;
const dimensionPattern = /(?<![\w.])(-?(?:\d+(?:\.\d+)?|\.\d+))(rpx|px)\b/g;

function normalizeStyleDimensions(source) {
  return source.replace(dimensionPattern, (_, amount, unit) => {
    const value = Number(amount);
    const magnitude = Math.abs(value) * (unit === 'px' ? RPX_WIDTH / DESIGN_WIDTH : 1);
    const even = value === 0 ? 0 : Math.max(2, Math.round(magnitude / 2) * 2);
    return (value < 0 ? -even : even) + 'rpx';
  });
}

function invalidStyleDimensions(source) {
  return [...source.matchAll(dimensionPattern)]
    .filter(([, amount, unit]) => unit !== 'rpx' || !/^-?\d+$/.test(amount) || Number(amount) % 2 !== 0)
    .map(([dimension]) => dimension);
}

module.exports = { DESIGN_WIDTH, RPX_WIDTH, normalizeStyleDimensions, invalidStyleDimensions };
