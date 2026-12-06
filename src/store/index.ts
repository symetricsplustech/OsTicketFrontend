import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { saasadminApi } from "@services/saasadmin";
import { organizationadminApi } from "@services/organizationadmin";
import { authApi, authReducer } from "@services/auth";

export const store = configureStore({
  reducer: {
    [saasadminApi.reducerPath]: saasadminApi.reducer,
    [organizationadminApi.reducerPath]: organizationadminApi.reducer,
    [authApi.reducerPath]: authApi.reducer,
    auth: authReducer,
  },
  middleware: (getDefault) =>
    getDefault({
      serializableCheck: false,
    }).concat(
      saasadminApi.middleware,
      organizationadminApi.middleware,
      authApi.middleware,
    ),
  devTools: import.meta.env.DEV,
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
