import { useEffect } from "react";
import { useRevalidator } from "react-router-dom";

export default function RevalidateOnPageShow() {
  const { revalidate } = useRevalidator();

  useEffect(() => {
    // Listen for the browser's pageshow event, which fires when a page is
    // displayed, including when the user returns to it using the Back button.
    const handlePageShow = (event) => {
      // Check whether the page was restored from the browser's back-forward
      // cache (bfcache), rather than loaded normally.
      if (event.persisted) {
        // Re-run the React Router loaders to fetch fresh data and revalidate
        // the current route's data instead of relying on potentially stale
        // data restored from the browser's cache.
        revalidate();
      }
    };

    // Register the pageshow listener when the component mounts.
    window.addEventListener("pageshow", handlePageShow);

    // Remove the listener when the component unmounts to prevent
    // unnecessary event listeners and memory leaks.
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [revalidate]);

  // This component has no UI; it only handles page restoration and revalidation.
  return null;
}
