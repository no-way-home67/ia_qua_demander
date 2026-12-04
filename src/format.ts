import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { NotFoundError, pageUrl, type Exhibit } from './api.js';

export const slug = z
  .string()
  .regex(/^[a-z0-9-]{1,80}$/, 'Identifiant invalide : minuscules, chiffres et tirets uniquement');

export const year = z.number().int().min(2006).max(2046);

export const exhibitCardShape = {
  slug: z.string(),
  title: z.string(),
  year: z.number(),
  room: z.string().optional(),
  summary: z.string(),
  url: z.string(),
};

export const exhibitCardSchema = z.object(exhibitCardShape);

export function exhibitCard(exhibit: Exhibit) {
  return {
    slug: exhibit.slug,
    title: exhibit.title,
    year: exhibit.year,
    room: exhibit.room?.name,
    summary: exhibit.summary,
    url: pageUrl.exhibit(exhibit.slug),
  };
}

export function clean(text: string) {
  return text
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    // Invisible and bidirectional formatting characters can hide or reorder text shown to the curators.
    .replace(/[​‎‏‪-‮⁠⁦-⁩﻿]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function museumJson(payload: unknown) {
  return JSON.stringify(payload, null, 2).replace(/<\/?\s*donnees_musee\s*>/gi, '[balise retirée]');
}

export function data<T extends Record<string, unknown>>(intro: string, payload: T): CallToolResult {
  return {
    content: [{ type: 'text', text: `${intro}\n<donnees_musee>\n${museumJson(payload)}\n</donnees_musee>` }],
    structuredContent: payload,
  };
}

export function fail(message: string): CallToolResult {
  return { content: [{ type: 'text', text: message }], isError: true };
}

export async function run(fn: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof NotFoundError) {
      return fail("Introuvable dans le musée. Vérifiez l'identifiant avec search_exhibits, list_rooms ou list_tours.");
    }
    return fail('Le musée ne répond pas pour le moment (son serveur se réveille peut-être). Réessayez dans une minute.');
  }
}
