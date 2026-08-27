import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api";

const client = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});


// ============================================================
// REQUEST INTERCEPTOR
// ============================================================

client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


// ============================================================
// TOKEN REFRESH
// ============================================================

let isRefreshing = false;
let queue = [];

const processQueue = (error, token = null) => {
  queue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });

  queue = [];
};


// ============================================================
// RESPONSE INTERCEPTOR
// ============================================================

client.interceptors.response.use(
  (response) => {
    return response;
  },

  async (error) => {
    const originalRequest = error.config;

    // ----------------------------------------------------------
    // Not a 401
    // ----------------------------------------------------------

    if (
      error.response?.status !== 401 ||
      originalRequest?._retry
    ) {
      return Promise.reject(error);
    }


    // ----------------------------------------------------------
    // Never refresh authentication endpoints
    // ----------------------------------------------------------

    if (
      originalRequest.url?.includes("/auth/")
    ) {
      return Promise.reject(error);
    }


    // ----------------------------------------------------------
    // Another refresh is already running
    // ----------------------------------------------------------

    if (isRefreshing) {
      return new Promise((resolve, reject) => {

        queue.push({
          resolve,
          reject,
        });

      }).then((token) => {

        originalRequest.headers.Authorization =
          `Bearer ${token}`;

        return client(originalRequest);

      });
    }


    // ----------------------------------------------------------
    // Start refresh
    // ----------------------------------------------------------

    originalRequest._retry = true;

    isRefreshing = true;

    const refreshToken =
      localStorage.getItem("refresh");


    // ----------------------------------------------------------
    // No refresh token
    // ----------------------------------------------------------

    if (!refreshToken) {

      isRefreshing = false;

      localStorage.removeItem("access");
      localStorage.removeItem("refresh");

      window.location.href = "/";

      return Promise.reject(error);
    }


    // ----------------------------------------------------------
    // Request new access token
    // ----------------------------------------------------------

    return axios
      .post(
        `${API_URL}/auth/refresh/`,
        {
          refresh: refreshToken,
        }
      )

      .then((res) => {

        const newAccess =
          res.data.access;

        localStorage.setItem(
          "access",
          newAccess
        );

        client.defaults.headers.Authorization =
          `Bearer ${newAccess}`;

        processQueue(
          null,
          newAccess
        );

        originalRequest.headers.Authorization =
          `Bearer ${newAccess}`;

        return client(
          originalRequest
        );
      })

      .catch((refreshError) => {

        processQueue(
          refreshError,
          null
        );

        localStorage.removeItem(
          "access"
        );

        localStorage.removeItem(
          "refresh"
        );

        window.location.href = "/";

        return Promise.reject(
          refreshError
        );
      })

      .finally(() => {

        isRefreshing = false;

      });
  }
);


// ============================================================
// GOOGLE / GMAIL
// ============================================================

export const disconnectGoogle = async () => {

  const response = await client.post(
    "/auth/google/disconnect/"
  );

  return response.data;
};


// ============================================================
// EXPORT
// ============================================================

export default client;