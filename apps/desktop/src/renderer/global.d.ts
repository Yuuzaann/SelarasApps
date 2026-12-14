import type { SelarasApi } from '../preload/preload';
declare module '*.css';
declare global {
  interface Window {
    selaras: SelarasApi;
  }
}
