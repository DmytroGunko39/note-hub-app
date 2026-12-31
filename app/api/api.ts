import axios from 'axios';

// Server only: without the NEXT_PUBLIC_ prefix it never gets into browser code.
// No default value on purpose, so a missing variable cannot lead to production.
const backendUrl = process.env.BACKEND_URL;

if (!backendUrl) {
  throw new Error('BACKEND_URL is missing in environment variables');
}

export const api = axios.create({
  baseURL: backendUrl,
  withCredentials: true,
});

// Testing:

// Not run (manual testing recommended once backend endpoints exist).
// Next steps:

// Implement secure token generation, storage, email sending, and session invalidation on the API service these routes proxy to. 2. Consider rate limiting and CAPTCHA on the forgot-password endpoint to prevent abuse.

// OldGoIT API = https://notehub-api.goit.study;
