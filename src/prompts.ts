import { completable } from '@modelcontextprotocol/sdk/server/completable.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { api } from './api.js';
import { slug } from './format.js';

async function suggest(load: () => Promise<{ slug: string }[]>, value: string | undefined) {
  try {
    const items = await load();
    return items.map((item) => item.slug).filter((itemSlug) => itemSlug.startsWith(value ?? ''));
  } catch {
    return [];
  }
}

function userMessage(text: string) {
  return { messages: [{ role: 'user' as const, content: { type: 'text' as const, text } }] };
}

export function registerPrompts(server: McpServer) {
  server.registerPrompt(
    'visite_guidee',
    {
      title: 'Visite guidée du musée',
      description: 'Lance une visite guidée interactive, une étape à la fois.',
      argsSchema: {
        visite: completable(slug.optional().describe('Identifiant de la visite (facultatif)'), (value) =>
          suggest(api.tours, value),
        ),
      },
    },
    ({ visite }) =>
      userMessage(
        `Sois mon guide au Musée des réussites de l'Humanité.
${visite ? `Lance la visite « ${visite} » avec start_guided_tour.` : 'Montre-moi les visites disponibles avec list_tours, laisse-moi choisir, puis lance-la avec start_guided_tour.'}
Raconte une seule étape à la fois, comme un guide passionné : le texte du guide, puis l'exposition en deux ou trois phrases, avec son lien.
Après chaque étape, attends que je dise « suivant » ou que je pose une question. Si je veux plus de détails sur une exposition, utilise get_exhibit.`,
      ),
  );

  server.registerPrompt(
    'quiz_du_musee',
    {
      title: 'Quiz du musée',
      description: 'Un quiz de 5 questions sur les expositions, avec correction et liens vers le musée.',
      argsSchema: {
        salle: completable(slug.optional().describe('Identifiant de la salle à réviser (facultatif)'), (value) =>
          suggest(api.rooms, value),
        ),
      },
    },
    ({ salle }) =>
      userMessage(
        `Fais-moi passer un quiz de 5 questions sur le Musée des réussites de l'Humanité${salle ? `, salle « ${salle} »` : ''}.
Utilise search_exhibits${salle ? ` avec room="${salle}"` : ''} et get_exhibit pour construire des questions à choix multiples (4 réponses, une seule bonne) uniquement à partir du contenu du musée.
Pose une seule question à la fois et attends ma réponse. Corrige-moi avec une courte explication et le lien de l'exposition. À la fin, donne mon score sur 5.`,
      ),
  );

  server.registerPrompt(
    'voyage_temporel',
    {
      title: 'Voyage dans le temps',
      description: "Un voyage dans le temps vers une année entre 2006 et 2046, raconté comme un récit.",
      argsSchema: {
        annee: z.string().regex(/^(200[6-9]|20[1-3]\d|204[0-6])$/, 'Une année entre 2006 et 2046').describe('Année de destination, entre 2006 et 2046'),
      },
    },
    ({ annee }) =>
      userMessage(
        `Emmène-moi en ${annee} avec travel_to_year.
Raconte mon arrivée comme un voyageur du temps qui découvre cette époque : ce que l'Humanité vient d'accomplir, pourquoi c'est important, et ce que cela change pour la suite.
Termine en me donnant les liens pour visiter ces expositions au musée, puis propose-moi une autre année où voyager.`,
      ),
  );
}
