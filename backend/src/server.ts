import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import router from './routes';
import { globalErrorHandler } from './middlewares/error.middleware';

const app = express();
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

app.use('/api', router);

app.use(globalErrorHandler);
