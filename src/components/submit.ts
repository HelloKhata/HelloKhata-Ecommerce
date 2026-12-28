import { startTransition, type FormEvent } from "react";

/**
 * Runs a form action without React's automatic reset. The reset also changes controlled radio
 * buttons and selects back to their first value, so after an error the page would show, and
 * send, something the visitor did not choose.
 */
export const submitTo =
  (action: (form: FormData) => void) =>
  (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => action(form));
  };
