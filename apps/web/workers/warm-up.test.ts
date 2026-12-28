import { expect, test, vi } from "vite-plus/test";

import { warmUp } from "./warm-up";

const flush = () => new Promise((resolve) => setImmediate(resolve));

test("warm_up_renders_pages_without_timers", async () => {
  const { setTimeout } = globalThis;
  const { timeout } = AbortSignal;
  const onTimer = vi.fn();
  const cancel = vi.fn();
  const render = vi.fn(async (_path: string) => {
    // 啟動階段不能用計時器，渲染時設定的都不會執行
    globalThis.setTimeout(onTimer, 0);
    expect(AbortSignal.timeout(1).aborted).toBe(false);
    return new Response(new ReadableStream({ pull: (stream) => stream.close(), cancel }));
  });

  const restore = warmUp(["/", "/lab"], render);
  await flush();
  expect(render.mock.calls).toEqual([["/"], ["/lab"]]);

  restore();
  expect(globalThis.setTimeout).toBe(setTimeout);
  expect(AbortSignal.timeout).toBe(timeout);
  await flush();
  expect(onTimer).not.toHaveBeenCalled();
});

test("warm_up_failure_does_not_stop_the_worker", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const restore = warmUp(["/"], () => Promise.reject(new Error("not allowed at startup")));
  await flush();
  restore();
  expect(warn).toHaveBeenCalledOnce();
  warn.mockRestore();
});
