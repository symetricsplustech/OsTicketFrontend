import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "@store";
import { ToastContainer } from "@components/common/Toast/ToastContainer";
import { ErrorBoundary } from "@app/layouts/ErrorBoundary";
import { Unauthorized } from "@app/layouts/Unauthorized";
import { NotFound } from "@app/layouts/NotFound";
import { MfaStepUpDialog } from "@components/common/MfaStepUpDialog";

interface Props {
  children: ReactNode;
}

export function AppProviders({ children }: Props) {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <ErrorBoundary>
          {children}
          <MfaStepUpDialog />
          <ToastContainer />
        </ErrorBoundary>
      </BrowserRouter>
    </Provider>
  );
}
