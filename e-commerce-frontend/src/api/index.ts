import { demo } from './demo';
import { http } from './http';
import type { Api } from './types';

/** `npm run dev:demo` and `npm run build:demo` make a store that needs no server. */
export const DEMO = import.meta.env.MODE === 'demo';
export const api: Api = DEMO ? demo : http;
