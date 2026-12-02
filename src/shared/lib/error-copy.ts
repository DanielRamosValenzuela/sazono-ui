import { useSyncExternalStore } from "react";

const ERROR_COPY = {
  es: {
    title: "Algo salió mal",
    rootDescription:
      "Tuvimos un problema al mostrar esta página. Puedes intentarlo de nuevo; si sigue pasando, avísanos.",
    globalDescription:
      "Tuvimos un problema para cargar la aplicación. Puedes intentarlo de nuevo; si sigue pasando, avísanos.",
    retry: "Intentar de nuevo",
    home: "Volver al inicio",
  },
  en: {
    title: "Something went wrong",
    rootDescription:
      "We had a problem showing this page. You can try again; if it keeps happening, let us know.",
    globalDescription:
      "We had a problem loading the app. You can try again; if it keeps happening, let us know.",
    retry: "Try again",
    home: "Back to home",
  },
};

function subscribe() {
  return () => undefined;
}

type ErrorLanguage = keyof typeof ERROR_COPY;

function readLanguage(): ErrorLanguage {
  const lang = document.documentElement.lang || navigator.language;

  return lang.toLowerCase().startsWith("en") ? "en" : "es";
}

export function useErrorCopy() {
  const language = useSyncExternalStore<ErrorLanguage>(
    subscribe,
    readLanguage,
    () => "es"
  );

  return { language, ...ERROR_COPY[language] };
}
