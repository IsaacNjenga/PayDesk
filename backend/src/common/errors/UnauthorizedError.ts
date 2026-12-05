import { AppError } from "./AppErrors";

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication is required") {
    super(message, 401);
  }
}
