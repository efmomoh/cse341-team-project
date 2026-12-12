
// server.js
import dns from 'node:dns/promises';
import app from './app.js';
import { connectToDb } from './src/db/connect.js';
import User from './src/models/schemas/users.js';

dns.setServers(['1.1.1.1', '8.8.8.8']);

const NODE_ENV = process.env.NODE_ENV?.toLowerCase() || 'production';
const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        // Connect to the database before accepting requests.
        await connectToDb();

        // Ensure user indexes exist.
        await User.createIndexes();

        console.log('User indexes verified.');

        // Start WebSocket server only during development.
        if (NODE_ENV.includes('dev')) {
            const { WebSocketServer } = await import('ws');

            const wsPort = Number(PORT) + 1;
            const wsServer = new WebSocketServer({
                port: wsPort
            });

            wsServer.on('listening', () => {
                console.log(`WebSocket server running on port ${wsPort}`);
            });

            wsServer.on('error', (error) => {
                console.error('WebSocket server error:', error);
            });
        }

        // Start the Express server.
        app.listen(PORT, () => {
            console.log(`Server running on http://127.0.0.1:${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error);
        process.exit(1);
    }
};

startServer();