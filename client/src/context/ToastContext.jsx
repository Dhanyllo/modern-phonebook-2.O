import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";

import Toast from "../components/Toast/Toast";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const toastId = useRef(0);

  const showToast = useCallback((message, type = "error", duration = 3000) => {
    const id = ++toastId.current;

    setToast({
      id,
      message,
      type,
      duration,
    });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {toast && <Toast key={toast.id} toast={toast} onDismiss={dismissToast} />}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }

  return context;
}
