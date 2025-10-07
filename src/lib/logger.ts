// Production-safe logging utility
export const logger = {
  debug: (...args: any[]) => {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(...args)
    }
  },
  
  info: (...args: any[]) => {
    if (process.env.NODE_ENV !== 'production') {
      console.info(...args)
    }
  },
  
  warn: (...args: any[]) => {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(...args)
    }
  },
  
  error: (...args: any[]) => {
    // Always log errors, even in production
    console.error(...args)
  },
  
  // Security-focused logging - never logs in production
  security: (...args: any[]) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[SECURITY]', ...args)
    }
  }
}

// Disable console.log in production
if (process.env.NODE_ENV === 'production') {
  console.log = () => {}
  console.debug = () => {}
  console.info = () => {}
}