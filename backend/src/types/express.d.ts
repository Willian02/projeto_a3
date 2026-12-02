import { User } from "../db/global"

declare global {
    namespace Express {
        interface Request {
            user?: User;
        }
    }
}