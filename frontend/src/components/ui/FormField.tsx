import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

/**
 * FormField — ফর্মের একটি ফিল্ড সব পেজে একই রূপে:
 * label (required mark) + control + hint + error।
 *
 * ফলিং/টেক্সটএরিয়া/সেলেক্ট সবই এখানে দিতে পারেন — control বলে children দিন,
 * এটি সরল কারণ কোন পেজের ফর্মের স্টাইল আলাদা হবে না।
 */
export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className = "",
}: {
  label?: ReactNode;
  htmlFor?: string;
  required?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required && (
            <span className="ml-0.5 text-blood" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-ui-xs font-semibold text-blood">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0">{error}</span>
        </p>
      ) : hint ? (
        <p className="help">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * TextInput / TextArea / Select — ভিউ-সিস্টেমের ফর্ম কন্ট্রোল,
 * `.input` token একই রাখে কিন্তু size/className আলাদা করতে দেয়।
 */
export function TextInput({ className = "", ...props }: React.ComponentProps<"input">) {
  return <input className={`input ${className}`} {...props} />;
}

export function TextArea({ className = "", ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={`input ${className}`} {...props} />;
}

export function Select({ className = "", children, ...props }: React.ComponentProps<"select">) {
  return (
    <select className={`input ${className}`} {...props}>
      {children}
    </select>
  );
}

export default FormField;
