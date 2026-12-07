/* eslint-disable react-refresh/only-export-components -- Context hooks live beside their provider. */
import {
  createContext,
  useCallback,
  useContext,
  type ReactNode,
} from "react";
import { notification } from "antd";

type NotificationType = "success" | "info" | "warning" | "error";
type NotificationHandler = (
  type: NotificationType,
  message: string,
  title: string,
) => void;

const NotificationContext = createContext<NotificationHandler | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [api, contextHolder] = notification.useNotification();
  const openNotification = useCallback<NotificationHandler>(
    (type, message, title) => {
      api[type]({
        title: title,
        description: message,
        placement: "topRight",
        duration: 3,
      });
    },
    [api],
  );

  return (
    <NotificationContext.Provider value={openNotification}>
      {contextHolder}
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotification must be used within NotificationProvider");
  }
  return context;
}
