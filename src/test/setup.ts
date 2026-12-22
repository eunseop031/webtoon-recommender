import "@testing-library/jest-dom/vitest";

// jsdom에는 화면 이동이 없다.
if (typeof window !== "undefined") window.scrollTo = () => {};
