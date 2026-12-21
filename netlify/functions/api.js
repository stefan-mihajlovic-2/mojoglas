import serverless from 'serverless-http';
import app from '../../server.js';

const proxy = serverless(app);

export const handler = async (event, context) => {
    // Netlify internal function URLs are rewritten back to the original
    // Express route so existing /api/* endpoints keep working unchanged.
    const prefix = '/.netlify/functions/api';
    const path = event.path || '/';

    const normalizedPath = path.startsWith(prefix)
        ? (path.slice(prefix.length) || '/')
        : path;

    return proxy({
        ...event,
        path: normalizedPath
    }, context);
};
