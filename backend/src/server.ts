import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import router from './routes';
import { globalErrorHandler } from './middlewares/error.middleware';

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const publicDir = fileURLToPath(new URL('../public', import.meta.url));

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:3000", // caso rode front/preview nessa porta
];

app.use(cors({
    origin: (origin, callback) => {
        // Permite requisições sem origin (ex.: Postman, curl, apps mobile)
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error("Origem não permitida pelo CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/static', express.static(publicDir));

app.use('/api', router);

app.use(globalErrorHandler);

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});