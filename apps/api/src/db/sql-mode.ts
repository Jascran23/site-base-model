export function assertSqlModeSupported(sqlMode: string, isProduction: boolean): void {
  const hasNoBackslashEscapes = sqlMode
    .split(',')
    .some((mode) => mode.trim().toUpperCase() === 'NO_BACKSLASH_ESCAPES');

  if (!hasNoBackslashEscapes) return;

  const message = 'O modo SQL NO_BACKSLASH_ESCAPES não é suportado por esta instalação. Remova-o do sql_mode do MySQL/MariaDB antes de iniciar a API.';
  if (isProduction) throw new Error(message);
  console.warn(`Aviso: ${message}`);
}
