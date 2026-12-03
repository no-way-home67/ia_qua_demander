import { ResourceTemplate, type McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { api } from './api.js';
import { exhibitCard, museumJson } from './format.js';

function json(uri: URL, payload: unknown) {
  return { contents: [{ uri: uri.href, mimeType: 'application/json', text: museumJson(payload) }] };
}

export function registerResources(server: McpServer) {
  server.registerResource(
    'salles',
    'musee://rooms',
    { title: 'Salles du musée', description: 'Toutes les salles du musée', mimeType: 'application/json' },
    async (uri) => json(uri, await api.rooms()),
  );

  server.registerResource(
    'visites',
    'musee://tours',
    { title: 'Visites guidées', description: 'Toutes les visites guidées', mimeType: 'application/json' },
    async (uri) => json(uri, await api.tours()),
  );

  server.registerResource(
    'exposition',
    new ResourceTemplate('musee://exhibits/{slug}', {
      list: async () => {
        const exhibits = await api.exhibits({});
        return {
          resources: exhibits.map((exhibit) => ({
            uri: `musee://exhibits/${exhibit.slug}`,
            name: `${exhibit.year} · ${exhibit.title}`,
            mimeType: 'application/json',
          })),
        };
      },
      complete: {
        slug: async (value) => {
          const exhibits = await api.exhibits({});
          return exhibits.map((exhibit) => exhibit.slug).filter((exhibitSlug) => exhibitSlug.startsWith(value));
        },
      },
    }),
    { title: 'Exposition', description: "L'histoire complète d'une exposition", mimeType: 'application/json' },
    async (uri, { slug }) => {
      const exhibitSlug = String(slug);
      if (!/^[a-z0-9-]{1,80}$/.test(exhibitSlug)) throw new Error('Identifiant invalide');
      const exhibit = await api.exhibit(exhibitSlug);
      return json(uri, { ...exhibitCard(exhibit), inventor: exhibit.inventor, story: exhibit.story });
    },
  );
}
