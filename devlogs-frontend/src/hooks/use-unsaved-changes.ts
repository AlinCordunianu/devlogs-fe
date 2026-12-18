"use client";

import { useEffect, useRef } from "react";

const MESSAGE =
  "You have unsaved changes. Leave this article and discard them?";

export function useUnsavedChanges(dirty: boolean, onDiscard: () => void) {
  const dirtyRef = useRef(dirty);
  const discardRef = useRef(onDiscard);
  useEffect(() => {
    dirtyRef.current = dirty;
    discardRef.current = onDiscard;
  }, [dirty, onDiscard]);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const onClick = (event: MouseEvent) => {
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        event.defaultPrevented ||
        anchor.target === "_blank" ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      if (
        dirtyRef.current &&
        anchor.href !== location.href &&
        !window.confirm(MESSAGE)
      ) {
        event.preventDefault();
        event.stopPropagation();
      } else if (dirtyRef.current && anchor.href !== location.href) {
        dirtyRef.current = false;
        discardRef.current();
      }
    };
    // The Navigation API also covers browser back/forward for same-document routes.
    type NavigateEvent = Event & {
      cancelable: boolean;
      destination: { sameDocument: boolean };
    };
    const navigation = (window as Window & { navigation?: EventTarget })
      .navigation;
    const onNavigate = (event: Event) => {
      const navigationEvent = event as NavigateEvent;
      if (
        dirtyRef.current &&
        navigationEvent.cancelable &&
        navigationEvent.destination.sameDocument
      ) {
        if (!window.confirm(MESSAGE)) event.preventDefault();
        else {
          dirtyRef.current = false;
          discardRef.current();
        }
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, []);
  return {
    confirmLeave: () => {
      if (!dirtyRef.current || window.confirm(MESSAGE)) {
        dirtyRef.current = false;
        discardRef.current();
        return true;
      }
      return false;
    },
    markSaved: () => {
      dirtyRef.current = false;
    },
  };
}
