export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogContext = Record<string, unknown>;

export type Logger = {
  debug: (message: string, context?: LogContext) => void;
  info: (message: string, context?: LogContext) => void;
  warn: (message: string, context?: LogContext) => void;
  error: (message: string, context?: LogContext) => void;
};

export type LogSink = (line: string, level: LogLevel) => void;

export type CreateLoggerOptions = {
  level?: LogLevel | undefined;
  sink?: LogSink | undefined;
  now?: (() => Date) | undefined;
};

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEY_PATTERN =
  /(password|passwd|secret|token|cookie|authorization|credential|recovery|api[-_]?key)/i;

const REDACTED = "[REDACTED]";

const isLogLevel = (value: unknown): value is LogLevel =>
  typeof value === "string" && value in LOG_LEVEL_PRIORITY;

const redactValue = (value: unknown, seen: WeakSet<object>): unknown => {
  if (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      ...(value.stack !== undefined ? { stack: value.stack } : {}),
    };
  }

  if (typeof value !== "object") {
    return String(value);
  }

  if (seen.has(value)) {
    return "[Circular]";
  }

  seen.add(value);
  try {
    if (Array.isArray(value)) {
      return value.map((entry) => redactValue(entry, seen));
    }

    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      result[key] = SENSITIVE_KEY_PATTERN.test(key)
        ? REDACTED
        : redactValue(entry, seen);
    }
    return result;
  } finally {
    seen.delete(value);
  }
};

export const redactForLog = (value: unknown): unknown =>
  redactValue(value, new WeakSet<object>());

const defaultSink: LogSink = (line, level) => {
  const stream = level === "error" ? process.stderr : process.stdout;
  stream.write(`${line}\n`);
};

export const createLogger = ({
  level: fixedLevel,
  sink = defaultSink,
  now = () => new Date(),
}: CreateLoggerOptions = {}): Logger => {
  const resolveLevel = (): LogLevel => {
    if (fixedLevel !== undefined) {
      return fixedLevel;
    }
    const configured = process.env.LOG_LEVEL;
    return isLogLevel(configured) ? configured : "info";
  };

  const write = (
    level: LogLevel,
    message: string,
    context?: LogContext,
  ): void => {
    if (LOG_LEVEL_PRIORITY[level] < LOG_LEVEL_PRIORITY[resolveLevel()]) {
      return;
    }

    const fields =
      context === undefined
        ? {}
        : (redactForLog(context) as Record<string, unknown>);

    const entry = {
      ...fields,
      timestamp: now().toISOString(),
      level,
      message,
    };

    sink(JSON.stringify(entry), level);
  };

  return {
    debug: (message, context) => write("debug", message, context),
    info: (message, context) => write("info", message, context),
    warn: (message, context) => write("warn", message, context),
    error: (message, context) => write("error", message, context),
  };
};

export const logger: Logger = createLogger();
