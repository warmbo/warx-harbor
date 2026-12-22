// `at` is the end of the latest complete 60-second RRD interval.
export function gatewaySample(report, nowSeconds = Date.now() / 1000) {
  const g = report?.gateway;
  if (report?.version !== 1 || report.source!=='harbor.patrol.v1' || !g || typeof g !== 'object' || Array.isArray(g) ||
      Object.keys(g).sort().join(',') !== 'at,egress,ingress,seconds' ||
      !Number.isFinite(nowSeconds) || nowSeconds < 0 ||
      !Number.isSafeInteger(g.at) || g.at < 0 || g.at%60!==0 || g.at>nowSeconds || nowSeconds-g.at>150 ||
      g.seconds !== 60 || !Number.isFinite(g.ingress) || g.ingress < 0 || g.ingress > 2.4e12 ||
      !Number.isFinite(g.egress) || g.egress < 0 || g.egress > 2.4e12) return null;
  return {at:g.at, ingress:g.ingress, egress:g.egress, seconds:g.seconds};
}
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  let step = 0, value = bytes;
  while (value >= 1000 && step < 4) { value /= 1000; step++; }
  return `${Number(value.toFixed(1))} ${['B','KB','MB','GB','TB'][step]}`;
}
export function formatRate(bytes, seconds) {
  return Number.isFinite(seconds) && seconds > 0 ? (formatBytes(bytes / seconds) === '—' ? '—' : formatBytes(bytes / seconds) + '/s') : '—';
}
