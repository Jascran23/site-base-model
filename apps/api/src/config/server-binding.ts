export type ServerBindingInput = {
  PORT?: number;
  API_PORT: number;
  HOST?: string;
  NODE_ENV: string;
};

export function resolveServerBinding(config: ServerBindingInput): { PORT: number; HOST: string } {
  return {
    PORT: config.PORT ?? config.API_PORT,
    HOST: config.HOST ?? (config.NODE_ENV === 'production' ? '127.0.0.1' : '0.0.0.0'),
  };
}
