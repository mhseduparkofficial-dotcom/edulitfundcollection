import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4000);
const { app } = createApp({ dbPath: process.env.DB_PATH || undefined });

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Edulit Fund Portal API running at http://localhost:${PORT}`);
});
