export function formatSize(bytes) {
  return bytes < 1e6 ? `${(bytes / 1e3).toFixed(bytes < 1e4 ? 1 : 0)} kB` : `${(bytes / 1e6).toFixed(1)} MB`;
}

export function formatTime(ms) {
  return ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`;
}

export function formatChange(ratio) {
  if (ratio >= 10) return `${Math.round(ratio)}×`;
  const percent = Math.round((ratio - 1) * 100);
  return percent > 0 ? `+${percent}%` : `${percent}%`.replace('-', '−');
}

export function setRow(row, { size = '', change = '', time = '', bar = 0, state = 'idle', url }) {
  row.dataset.state = state;
  row.toggleAttribute('data-larger', bar > 1);
  row.querySelector('[data-size]').textContent = size;
  row.querySelector('[data-change]').textContent = change;
  row.querySelector('[data-time]').textContent = time;
  row.querySelector('[data-bar]').style.scale = `${Math.min(1, bar)} 1`;
  row.querySelector('button').disabled = state !== 'done';
  const link = row.querySelector('a');
  if (!link) return;
  link.hidden = !url;
  if (url) link.href = url;
  else link.removeAttribute('href');
}
