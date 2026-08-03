import axios from 'axios';

export const toErrorMessage = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; errors?: { field: string; message: string }[] }
      | undefined;
    if (data?.errors?.length) {
      return data.errors.map((e) => e.message).join('. ');
    }
    if (data?.message) return data.message;
    if (err.response) return `Request failed with status ${err.response.status}`;
    if (err.request) return 'No response from server. Check your connection.';
  }
  return err instanceof Error ? err.message : 'Something went wrong';
};

export const getErrorDetails = (err: unknown): { message: string; errors: { field: string; message: string }[] } => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; errors?: { field: string; message: string }[] }
      | undefined;
    return {
      message: data?.message ?? toErrorMessage(err),
      errors: data?.errors ?? [],
    };
  }
  return { message: toErrorMessage(err), errors: [] };
};
