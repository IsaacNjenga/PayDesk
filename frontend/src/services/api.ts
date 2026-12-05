import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

const apiBaseUrl = (
  import.meta.env.VITE_API_URL ?? "http://localhost:3001/api"
).replace(/\/+$/, "");

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
});

type TokenResponse = {
  accessToken: string;
  refreshToken: string;
};

type ApiErrorResponse = {
  message?: string;
  errors?: Array<{ message?: string }>;
};

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

let refreshRequest: Promise<TokenResponse> | null = null;

const clearStoredSession = () => {
  localStorage.removeItem("user");
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
  window.dispatchEvent(new Event("paydesk:session-expired"));
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const request = error.config as RetriableRequestConfig | undefined;
    const isPublicAuthRequest = Boolean(
      request?.url?.match(/\/auth\/(sign-in|sign-up|refresh-token)$/),
    );

    if (
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      isPublicAuthRequest
    ) {
      return Promise.reject(error);
    }

    request._retry = true;
    const storedRefreshToken = localStorage.getItem("refreshToken");
    if (!storedRefreshToken) {
      clearStoredSession();
      return Promise.reject(error);
    }

    try {
      if (!refreshRequest) {
        refreshRequest = axios
          .post<TokenResponse>(
            `${apiBaseUrl}/auth/refresh-token`,
            { refreshToken: storedRefreshToken },
            { timeout: 10000 },
          )
          .then(({ data }) => {
            localStorage.setItem("token", data.accessToken);
            localStorage.setItem("refreshToken", data.refreshToken);
            return data;
          })
          .finally(() => {
            refreshRequest = null;
          });
      }

      const tokens = await refreshRequest;
      request.headers.set("Authorization", `Bearer ${tokens.accessToken}`);
      return api.request(request);
    } catch (refreshError) {
      clearStoredSession();
      return Promise.reject(refreshError);
    }
  },
);

export function getApiErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const response = error.response?.data;
    const message = response?.errors?.find((item) => item.message)?.message;
    if (message) return message;
    if (response?.message) return response.message;
    if (!error.response) {
      return "Could not reach the server. Check that the backend is running.";
    }
  }

  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
