import { act, renderHook, waitFor } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { setImmutableState, setState } from "statezero";

import {
  useStatezero,
  useStatezeroPath,
  useStatezeroPathSync,
  useStatezeroSync,
} from "../src/index.js";

describe("useStatezero", () => {
  beforeEach(() => {
    setState("", {});
  });

  it("should return initial state value", () => {
    setState("count", 42);
    const { result } = renderHook(() => useStatezero("count"));
    expect(result.current).toBe(42);
  });

  it("should return undefined for non-existent path", () => {
    const { result } = renderHook(() => useStatezero("nonexistent"));
    expect(result.current).toBeUndefined();
  });

  it("should return full state when no selector provided", () => {
    setState("a", 1);
    setState("b", 2);
    const { result } = renderHook(() => useStatezero());
    expect(result.current).toEqual({ a: 1, b: 2 });
  });
});

describe("useStatezeroSync", () => {
  beforeEach(() => {
    setState("", {});
  });

  it("should return initial state value", () => {
    setState("value", "test");
    const { result } = renderHook(() => useStatezeroSync("value"));
    expect(result.current).toBe("test");
  });
});

describe("external store snapshots", () => {
  beforeEach(() => {
    setState("", { count: 0, other: 1 });
  });

  it("picks up a store change between render and subscription", () => {
    const { result } = renderHook(() => {
      const count = useStatezeroSync("count");
      useLayoutEffect(() => {
        setState("count", 1);
      }, []);
      return count;
    });

    expect(result.current).toBe(1);
  });

  it("reads a changed path without waiting for a store update", () => {
    const { rerender, result } = renderHook(
      ({ path }) => useStatezeroPath(path),
      {
        initialProps: { path: "count" },
      },
    );

    rerender({ path: "other" });

    expect(result.current[0]).toBe(1);
  });

  it("keeps an equivalent array selection when another part of the store changes", () => {
    const { result } = renderHook(() => useStatezeroSync(["count"]));
    const selected = result.current;

    act(() => setState("other", 2));
    expect(result.current).toBe(selected);

    act(() => setState("count", 3));
    expect(result.current).toEqual([3]);
  });

  it("recognizes an immutable object replacement inside a derived selection", () => {
    setImmutableState("data", { value: 1 });
    const { result } = renderHook(() =>
      useStatezeroSync((state) => ({ data: state.data })),
    );
    const next = { value: 1 };

    act(() => setImmutableState("data", next));

    expect(result.current.data).toBe(next);
  });

  it("preserves immediate and debounced subscription timing", async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    const { result } = renderHook(() => ({
      asyncCount: useStatezero("count"),
      syncCount: useStatezeroSync("count"),
    }));

    act(() => setState("count", 2));
    expect(result.current).toEqual({ asyncCount: 0, syncCount: 2 });

    await waitFor(() => {
      expect(result.current).toEqual({ asyncCount: 2, syncCount: 2 });
    });
  });

  it("unsubscribes when the component unmounts", () => {
    const select = jest.fn((state) => state.count);
    const { unmount } = renderHook(() => useStatezeroSync(select));
    unmount();
    select.mockClear();

    act(() => setState("count", 2));

    expect(select).not.toHaveBeenCalled();
  });
});

describe("useStatezeroPath", () => {
  beforeEach(() => {
    setState("", {});
  });

  it("should return value and setter tuple", () => {
    setState("count", 10);
    const { result } = renderHook(() => useStatezeroPath("count"));
    expect(result.current[0]).toBe(10);
    expect(typeof result.current[1]).toBe("function");
  });

  it("should update state when setter is called", async () => {
    setState("count", 0);
    const { result } = renderHook(() => useStatezeroPath("count"));

    act(() => {
      result.current[1](5);
    });

    await waitFor(() => {
      expect(result.current[0]).toBe(5);
    });
  });

  it("should throw error for non-string path", () => {
    expect(() => {
      renderHook(() => useStatezeroPath(123));
    }).toThrow('must be called with a String "path" argument');
  });

  it("should throw error for function selector", () => {
    expect(() => {
      renderHook(() => useStatezeroPath(() => {}));
    }).toThrow('must be called with a String "path" argument');
  });
});

describe("useStatezeroPathSync", () => {
  beforeEach(() => {
    setState("", {});
  });

  it("should return value and setter tuple", () => {
    setState("name", "Alice");
    const { result } = renderHook(() => useStatezeroPathSync("name"));
    expect(result.current[0]).toBe("Alice");
    expect(typeof result.current[1]).toBe("function");
  });
});
