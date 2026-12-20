export function formatTime(ms = 0): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function padScore(score = 0): string {
  return String(Math.max(0, Math.floor(score))).padStart(7, "0");
}
