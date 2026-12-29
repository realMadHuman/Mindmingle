export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

// The WebSocket server lives on the API's origin (no /api/v1 path).
export const SOCKET_URL = new URL(API_BASE_URL, window.location.origin).origin;
