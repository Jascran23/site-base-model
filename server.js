// server.js (CommonJS, carrega o módulo ESM dinamicamente)
// Hostinger/LiteSpeed usará require() para carregar este arquivo.
// Este arquivo em si não pode ter import estático, caso contrário propagará o top-level await.
import('./apps/api/dist/server.js').catch(err => {
  console.error('Falha ao carregar o servidor:', err);
  process.exit(1);
});
