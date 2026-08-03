const levels = { error: 0, warn: 1, info: 2, debug: 3 };

const timestamp = () => new Date().toISOString();

const serialize = (arg) => {
  if (arg instanceof Error) return arg.stack || arg.message;
  if (typeof arg === 'string') return arg;
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
};

const write = (level, args) => {
  if (process.env.NODE_ENV === 'test') return;
  const line = `[${timestamp()}] [${level.toUpperCase()}] ${args.map(serialize).join(' ')}`;
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
};

export const logger = {
  error: (...args) => write('error', args),
  warn: (...args) => write('warn', args),
  info: (...args) => write('info', args),
  debug: (...args) => write('debug', args),
};
