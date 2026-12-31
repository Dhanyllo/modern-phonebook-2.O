import {
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
  Route,
  Outlet,
} from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./queryClient";
import { DarkModeProvider } from "./context/DarkModeContext";
import NotificationStreamProvider from "./context/NotificationStreamProvider";
import { UIProvider } from "./context/UIContext";
import { ToastProvider } from "./context/ToastContext";

// Components & Pages
import Header from "./components/Header/Header";
import Error from "./pages/Error";
import NotFound from "./pages/NotFound";
import Home, { loader as homeLoader } from "./pages/Home/Home";

import Favourites, {
  loader as favouritesLoader,
} from "./pages/Favourites/Favourites";
import Register, { action as registerAction } from "./pages/Register/Register";
import ReportBug, { reportBugAction } from "./pages/ReportBug/ReportBug";
import TermsAndPolicies from "./pages/TermsAndPolicies/TermsAndPolicies";
import ContactSupport, {
  action as contactSupportAction,
} from "./pages/ContactSupport/ContactSupport";
import HelpCenter from "./pages/HelpCenter/HelpCenter";
import Login, { action as loginAction } from "./pages/Login/Login";
import ProfilePage, {
  profileAction,
  profileLoader,
} from "./pages/ProfilePage/ProfilePage";
import OtpForm, {
  action as otpAction,
  pendingEmailAction,
} from "./pages/OtpForm/OtpForm";

import ForgotPassword, {
  action as forgotPasswordAction,
} from "./pages/ForgotPassword/ForgotPassword";
import RecoverOtpSession, {
  action as recoverOtpSessionAction,
} from "./pages/RecoverOtpSession/RecoverOtpSession";
import ResetPassword, {
  action as resetPasswordAction,
} from "./pages/ResetPassword/ResetPassword";
import ChangePassword, {
  action as changePasswordAction,
} from "./pages/ChangePassword/ChangePassword";
import NavigationProgress from "./components/NavigationProgressBar/NavigationProgress";
import RevalidateOnPageShow from "./components/RevalidateOnPageShow";
import ResetPasswordError from "./components/ResetPasswordError/ResetPasswordError";
import { authRedirectLoader } from "./authRedirectLoader";
import { requireAuthLoader } from "./requireAuthLoader.js";
import { resetPasswordLoader } from "./resetPasswordLoader";

// Define routes here
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      errorElement={<Error />}
      element={
        <>
          <NavigationProgress />
          <RevalidateOnPageShow />
          <NotificationStreamProvider>
            <Outlet />
          </NotificationStreamProvider>
        </>
      }
    >
      <Route element={<Header />}>
        <Route path="/" element={<Home />} loader={homeLoader} />

        <Route
          path="/favourites"
          element={<Favourites />}
          loader={favouritesLoader}
        />
      </Route>

      <Route
        path="/login"
        element={<Login />}
        action={loginAction}
        loader={authRedirectLoader}
      />
      <Route
        path="/register"
        element={<Register />}
        action={registerAction}
        loader={authRedirectLoader}
      />
      <Route
        path="/profile"
        element={<ProfilePage />}
        loader={profileLoader}
        action={profileAction}
      />
      <Route
        path="/report-bug"
        element={<ReportBug />}
        action={reportBugAction}
        loader={requireAuthLoader}
      />

      <Route
        path="/contact-support"
        element={<ContactSupport />}
        action={contactSupportAction}
      />

      <Route path="/terms-and-policies" element={<TermsAndPolicies />} />

      <Route
        path="/help-center"
        element={<HelpCenter />}
        loader={requireAuthLoader}
      />

      <Route
        path="/verify-otp"
        element={<OtpForm />}
        action={otpAction}
        loader={authRedirectLoader}
        shouldRevalidate={({ actionResult, defaultShouldRevalidate }) => {
          if (actionResult?.success) {
            return false;
          }

          return defaultShouldRevalidate;
        }}
      />
      <Route
        path="/verify-email"
        element={<OtpForm />}
        action={pendingEmailAction}
        loader={requireAuthLoader}
      />

      <Route
        path="/resetPassword"
        element={<ResetPassword />}
        action={resetPasswordAction}
        loader={resetPasswordLoader}
        errorElement={<ResetPasswordError />}
        shouldRevalidate={({ actionResult, defaultShouldRevalidate }) => {
          // Prevent loader revalidation after a successful password reset,
          // since the password-reset session has already been consumed.
          if (actionResult?.success) {
            return false;
          }

          // Preserve React Router's default revalidation behaviour otherwise.
          return defaultShouldRevalidate;
        }}
      />
      <Route
        path="/changePassword"
        element={<ChangePassword />}
        loader={requireAuthLoader}
        action={changePasswordAction}
      />
      <Route
        path="/forgotPassword"
        element={<ForgotPassword />}
        action={forgotPasswordAction}
      />
      <Route
        path="/recover-verification"
        element={<RecoverOtpSession />}
        action={recoverOtpSessionAction}
      />
      <Route path="*" element={<NotFound />} />
    </Route>,
  ),
);

export default function App() {
  return (
    <DarkModeProvider>
      <UIProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </QueryClientProvider>
      </UIProvider>
    </DarkModeProvider>
  );
}
