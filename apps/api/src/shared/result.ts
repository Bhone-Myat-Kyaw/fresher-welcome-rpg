export type DomainError<TType extends string = string> = {
  readonly type: TType;
};

export type Result<TData, TError extends DomainError> =
  | { readonly ok: true; readonly data: TData }
  | { readonly ok: false; readonly error: TError };

export const ok = <TData>(data: TData): Result<TData, never> => ({
  ok: true,
  data,
});

export const err = <TError extends DomainError>(
  error: TError,
): Result<never, TError> => ({
  ok: false,
  error,
});
