import type { Listing, User } from "./types";

export const API_BASE_URL = "https://www.oglasnaklik.iz.rs";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers
    }
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.greska || "Došlo je do greške na serveru.");
  }
  return data as T;
}

export const api = {
  getListings: (params: { kategorija?: string; pretraga?: string; sortiranje?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.kategorija) query.set("kategorija", params.kategorija);
    if (params.pretraga) query.set("pretraga", params.pretraga);
    if (params.sortiranje) query.set("sortiranje", params.sortiranje);
    return request<{ oglasi: Listing[] }>(`/api/oglasi?${query.toString()}`);
  },

  login: (username: string, lozinka: string) =>
    request<{ uspeh: boolean; korisnik: User }>("/api/auth", {
      method: "POST",
      body: JSON.stringify({ akcija: "login", username, lozinka })
    }),

  register: (data: {
    ime: string; prezime: string; username: string;
    telefon?: string; mesto?: string; lozinka: string;
  }) =>
    request<{ uspeh: boolean; korisnik: User }>("/api/auth", {
      method: "POST",
      body: JSON.stringify({ akcija: "register", ...data })
    })
};

export function getListingImage(value?: string | null): string | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    if (typeof first === "string") return first;
    if (first && typeof first === "object") {
      return first.url || first.secure_url || first.src || null;
    }
  } catch {
    if (/^(https?:|data:image\/)/i.test(value)) return value;
  }
  return null;
}