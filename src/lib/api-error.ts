export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isUnauthorized(err: unknown) {
  return err instanceof ApiError && err.status === 401;
}

export function isForbidden(err: unknown) {
  return err instanceof ApiError && err.status === 403;
}
