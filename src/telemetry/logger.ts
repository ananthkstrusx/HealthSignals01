type Level =
  | 'info'
  | 'warn'
  | 'error'
  | 'metric';

export const logEvent = (
  level: Level,
  scope: string,
  payload?: unknown
) => {
  console[level === 'metric' ? 'info' : level](
    `[${level.toUpperCase()}] ${scope}`,
    payload ?? ''
  );
};
