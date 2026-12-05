/* eslint-disable react-refresh/only-export-components -- Context hooks live beside their provider. */
import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

type PopContextValue = {
  openConfirm: unknown;
  setOpenConfirm: Dispatch<SetStateAction<unknown>>;
  confirmLoading: boolean;
  setConfirmLoading: Dispatch<SetStateAction<boolean>>;
};

const PopContext = createContext<PopContextValue | null>(null);

export function PopProvider({ children }: { children: ReactNode }) {
  const [openConfirm, setOpenConfirm] = useState<unknown>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  return (
    <PopContext.Provider
      value={{
        openConfirm,
        setOpenConfirm,
        confirmLoading,
        setConfirmLoading,
      }}
    >
      {children}
    </PopContext.Provider>
  );
}

export function usePop() {
  const context = useContext(PopContext);
  if (!context) throw new Error("usePop must be used within PopProvider");
  return context;
}
