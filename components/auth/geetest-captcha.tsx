"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

export interface GeetestValidation {
  lot_number: string;
  captcha_output: string;
  pass_token: string;
  gen_time: string;
}

interface GeetestInstance {
  onReady: (callback: () => void) => GeetestInstance;
  onSuccess: (callback: () => void) => GeetestInstance;
  onFail: (callback: (detail: unknown) => void) => GeetestInstance;
  onError: (callback: (error: unknown) => void) => GeetestInstance;
  onClose: (callback: () => void) => GeetestInstance;
  showCaptcha: () => void;
  getValidate: () => GeetestValidation | false;
  reset: () => void;
  destroy: () => void;
}

type InitGeetest4 = (
  options: {
    captchaId: string;
    product: "bind";
    language: string;
    protocol: string;
    timeout: number;
  },
  callback: (captcha: GeetestInstance) => void,
) => void;

declare global {
  interface Window {
    initGeetest4?: InitGeetest4;
  }
}

export interface GeetestCaptchaHandle {
  show: () => void;
  reset: () => void;
}

export interface GeetestCaptchaProps {
  onSuccess: (payload: GeetestValidation) => void;
  onError?: (message: string) => void;
}

const SCRIPT_ID = "geetest-v4-script";
let scriptPromise: Promise<void> | null = null;

function loadGeetestScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.initGeetest4) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.initGeetest4) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("geetest script failed to load")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = "https://static.geetest.com/v4/gt4.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("geetest script failed to load"));
    document.head.appendChild(script);
  });

  scriptPromise.catch(() => {
    scriptPromise = null;
  });
  return scriptPromise;
}

export const GeetestCaptcha = forwardRef<GeetestCaptchaHandle, GeetestCaptchaProps>(
  function GeetestCaptcha({ onSuccess, onError }, ref) {
    const captchaId = process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID?.trim() ?? "";
    const enabled = Boolean(captchaId);
    const instanceRef = useRef<GeetestInstance | null>(null);
    const readyRef = useRef(false);
    const onSuccessRef = useRef(onSuccess);
    const onErrorRef = useRef(onError);
    const [error, setError] = useState("");

    useEffect(() => {
      onSuccessRef.current = onSuccess;
      onErrorRef.current = onError;
    }, [onSuccess, onError]);

    const reportError = useCallback((message: string) => {
      setError(message);
      onErrorRef.current?.(message);
    }, []);

    useEffect(() => {
      if (!enabled) return;
      let cancelled = false;

      loadGeetestScript()
        .then(() => {
          if (cancelled) return;
          const init = window.initGeetest4;
          if (!init) {
            reportError("人机验证组件加载失败，请刷新页面后重试。");
            return;
          }

          init(
            {
              captchaId,
              product: "bind",
              language: "zho",
              protocol: "https://",
              timeout: 10000,
            },
            (captcha) => {
              if (cancelled) {
                captcha.destroy?.();
                return;
              }
              instanceRef.current = captcha;
              captcha
                .onReady(() => {
                  readyRef.current = true;
                })
                .onSuccess(() => {
                  const result = captcha.getValidate();
                  if (!result) {
                    reportError("人机验证结果无效，请重新验证。");
                    return;
                  }
                  setError("");
                  onSuccessRef.current(result);
                })
                .onFail(() => {
                  reportError("人机验证未通过，请重新验证。");
                })
                .onError(() => {
                  reportError("人机验证加载异常，请刷新页面后重试。");
                })
                .onClose(() => {
                  reportError("请完成人机验证后继续。");
                });
            },
          );
        })
        .catch(() => {
          if (!cancelled) {
            reportError("人机验证组件加载失败，请刷新页面后重试。");
          }
        });

      return () => {
        cancelled = true;
        readyRef.current = false;
        instanceRef.current?.destroy?.();
        instanceRef.current = null;
      };
    }, [captchaId, enabled, reportError]);

    useImperativeHandle(
      ref,
      () => ({
        show() {
          if (!enabled) return;
          if (!readyRef.current || !instanceRef.current) {
            reportError("人机验证组件加载中，请稍后重试。");
            return;
          }
          setError("");
          instanceRef.current.showCaptcha();
        },
        reset() {
          setError("");
          instanceRef.current?.reset();
        },
      }),
      [enabled, reportError],
    );

    if (!enabled) return null;

    return (
      <div className="flex flex-col gap-1">
        <p className="text-caption-2-regular text-text-tertiary">
          本网站受 行为验 4.0 保护，适用 GeeTest 的用户条款和隐私策略
        </p>
        {error ? (
          <p role="alert" className="text-caption-1-regular text-text-error-primary">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);
