// No navegador não há localização em segundo plano.
export const LOCATION_TASK = 'rolemoto-location';
export async function startSharingLocation() {
  return false;
}
export async function stopSharingLocation() {}
export async function isSharingLocation() {
  return false;
}
