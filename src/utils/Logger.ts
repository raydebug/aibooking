export interface ILogger {
  info(_message: string, _meta?: any): void;
  error(_message: string, _error?: Error, _meta?: any): void;
  warn(_message: string, _meta?: any): void;
  debug(_message: string, _meta?: any): void;
}

export class Logger implements ILogger {
  info(_message: string, _meta?: any): void {
    // Implementation will be added in later tasks
    console.log(`[INFO] ${_message}`, _meta);
  }

  error(_message: string, _error?: Error, _meta?: any): void {
    // Implementation will be added in later tasks
    console.error(`[ERROR] ${_message}`, _error, _meta);
  }

  warn(_message: string, _meta?: any): void {
    // Implementation will be added in later tasks
    console.warn(`[WARN] ${_message}`, _meta);
  }

  debug(_message: string, _meta?: any): void {
    // Implementation will be added in later tasks
    console.debug(`[DEBUG] ${_message}`, _meta);
  }
}