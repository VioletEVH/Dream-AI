const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const MIN_LEVEL =
    process.env.NODE_ENV === "production" ? LEVELS.info : LEVELS.debug;

const format = (level, msg, mudule, data) => {
    const time = new Date().toTimeString().slice(0, 8);
    const prefix = `${time} ${level.toUpperCase().padEnd(5)} ${mudule}`;
    if (data !== undefined) {
        const extra =
            data instanceof Error
                ? {
                      message: data.message,
                      stack: data.stack?.split("\n")[1]?.trim(),
                  }
                : data;
        return `${prefix} ${msg} ${JSON.stringify(extra)}`;
    }
    return `${prefix} ${msg}`;
};

export const makeLogger = (mudule) => {
    return {
        debug: (msg, data) => {
            if (LEVELS.debug >= MIN_LEVEL) {
                console.debug(format("DEBUG", msg, mudule, data));
            }
        },
        info: (msg, data) => {
            if (LEVELS.info >= MIN_LEVEL) {
                console.info(format("INFO", msg, mudule, data));
            }
        },
        warn: (msg, data) => {
            if (LEVELS.warn >= MIN_LEVEL) {
                console.warn(format("WARN", msg, mudule, data));
            }
        },
        error: (msg, data) => {
            if (LEVELS.error >= MIN_LEVEL) {
                console.info(format("ERROR", msg, mudule, data));
            }
        },
    };
};
