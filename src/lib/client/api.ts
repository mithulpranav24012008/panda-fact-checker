"use client";

/** fetch for our own API (the session is a cookie, sent automatically). */
export function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  return fetch(input, init);
}
