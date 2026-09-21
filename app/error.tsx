"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="not-found container" role="alert">
      <h1>Something went wrong.</h1>
      <p>Please try again. Your enquiry has not been confirmed.</p>
      <button className="button button--dark" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
