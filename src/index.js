import React from "react";
import { getState, setState, subscribe, unsubscribe } from "statezero";
import { useSyncExternalStore } from "use-sync-external-store/shim";

const createSelectionStore = (selector, isSync) => {
  let root;
  let selection;
  let subscribed = false;

  const getSnapshot = () => {
    // Before subscribing, read the latest selection. Once subscribed, Statezero
    // supplies selections at the requested notification cadence.
    if (!subscribed) {
      const current = getState();
      if (current !== root) {
        selection = getState(selector);
        root = current;
      }
    }
    return selection;
  };

  const subscribeToSelection = (notify) => {
    getSnapshot();
    const subscription = subscribe(
      (next) => {
        selection = next;
        notify();
      },
      selector,
      isSync,
    );
    subscribed = true;
    return () => {
      subscribed = false;
      unsubscribe(subscription);
    };
  };

  return { getSnapshot, subscribeToSelection };
};

export const useStatezero = (selector, isSync = false) => {
  const { getSnapshot, subscribeToSelection } = React.useMemo(
    () => createSelectionStore(selector, isSync),
    [selector, isSync],
  );
  return useSyncExternalStore(subscribeToSelection, getSnapshot, getSnapshot);
};

export const useStatezeroPath = (path, isSync = false) => {
  if (typeof path !== "string" && !(path instanceof String)) {
    const msg = `statezero-react-hooks: useStatezeroPath() must be called with a String "path" argument, not: ${path}`;
    throw new Error(msg);
  }

  const value = useStatezero(path, isSync);
  const setPathValue = (newValue) => {
    setState(path, newValue);
  };
  return [value, setPathValue];
};

export const useStatezeroSync = (selector) => useStatezero(selector, true);

export const useStatezeroPathSync = (path) => useStatezeroPath(path, true);
