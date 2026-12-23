// Set VITE_API_BASE_URL in paw-rescue-admin/.env to change this.
// Default is the local backend so the portal works out of the box.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';
