export function openWazeNavigation(address: string) {
  if (!address.trim()) return;

  const url = `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;
  window.open(url, "_blank", "noopener,noreferrer");
}
