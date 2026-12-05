import { AppError } from "./AppErrors";

export class ConflictError extends AppError {
  constructor(message = "The requested resource already exists") {
    super(message, 409);
  }
}
