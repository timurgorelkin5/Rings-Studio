declare global {
  interface Window {
    RingsAndroid?: {
      check(job: string): string;
      save(job: string, format: string, content: string): void;
      copy(content: string): void;
    };
    ringsBack?: () => boolean;
  }
}
export const android = window.RingsAndroid;
export const mobile = !!android || import.meta.env.VITE_MOBILE === "1";
