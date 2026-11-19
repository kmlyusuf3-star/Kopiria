/// <reference types="vite/client" />

interface Window {
  snap?: {
    pay: (
      token: string,
      callbacks?: {
        onSuccess?: () => void;
        onPending?: () => void;
        onError?: () => void;
        onClose?: () => void;
        language?: "id" | "en";
      }
    ) => void;
  };
}
