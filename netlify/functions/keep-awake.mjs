// The server falls asleep after 15 minutes without visitors and then needs one or
// two minutes to start. This runs on Netlify and visits it every 10 minutes.
const API_URL = process.env.VITE_API_URL || 'https://inventory-management-backend-h29u.onrender.com/api';

export default async () => {
  try {
    const response = await fetch(`${API_URL.replace(/\/api\/?$/, '')}/health`, { signal: AbortSignal.timeout(25000) });
    console.log('Server answered', response.status);
  } catch (error) {
    console.log('Server did not answer yet', error.message);
  }
};

export const config = { schedule: '*/10 * * * *' };
