# IA qu'à demander : le serveur MCP du Musée des réussites de l'Humanité

Défi « IA qu'à demander », Nuit de l'Info 2026.

Ce serveur MCP permet à un assistant IA (Claude, ou tout autre client MCP) de visiter le **Musée des réussites de l'Humanité (2006 → 2046)**, le site que nous avons réalisé pour le sujet national. Il ne s'agit pas d'une démo séparée : chaque outil appelle l'API réelle du musée, et une proposition envoyée par l'IA arrive dans la même base que celles du formulaire du site.

- Site du musée : https://nuit-musee-ruby.vercel.app
- API du musée : https://nuit-musee.onrender.com
- Serveur MCP (HTTP) : `https://<url-du-service>/mcp`

## Les outils

| Outil | Type | Ce qu'il fait |
|---|---|---|
| `list_rooms` | lecture | Liste les salles thématiques du musée |
| `search_exhibits` | lecture | Recherche des expositions par mot-clé, salle ou année |
| `get_exhibit` | lecture | Renvoie l'histoire complète d'une exposition |
| `list_tours` | lecture | Liste les visites guidées |
| `start_guided_tour` | lecture | Lance une visite guidée, étape par étape, avec le texte du guide |
| `travel_to_year` | lecture | Machine à voyager dans le temps : ce que l'Humanité a accompli une année donnée (ou l'année la plus proche) |
| `propose_exhibit` | **action** | Propose une nouvelle réussite aux conservateurs, avec confirmation obligatoire |

Chaque résultat contient un lien vers la page correspondante du musée, pour que l'utilisateur puisse passer de la conversation à la visite.

### Idées de questions pour la démo

- « Emmène-moi en 2033. Qu'est-ce que l'Humanité a réussi cette année-là ? »
- « Fais-moi la visite guidée des héros inattendus. »
- « Quelles découvertes de la salle Santé ont un prix Nobel ? »
- « Je veux proposer une réussite au musée : la première ville sans voiture, en 2032. »

## Sécurité

- **Authentification** : chaque requête doit porter l'en-tête `Authorization: Bearer <MCP_TOKEN>`, comparé en temps constant. Sans jeton valide : `401`.
- **Validation des entrées** : tous les paramètres sont validés avec zod. Les identifiants n'acceptent que minuscules, chiffres et tirets (aucune injection de chemin vers l'API), l'année doit être comprise entre 2006 et 2046, les textes ont une longueur maximale et sont nettoyés de leurs caractères de contrôle.
- **Confirmation avant action** : `propose_exhibit` fonctionne en deux temps. Le premier appel n'enregistre rien et renvoie un aperçu avec un code de confirmation. Le code est une signature HMAC des champs : il n'est valable que pour exactement le contenu montré à l'utilisateur. Si l'IA modifie un seul caractère avant de confirmer, la proposition est refusée.
- **Protection contre l'injection de prompt** : tout contenu venant du musée (dont les propositions des visiteurs) est renvoyé entre balises `<donnees_musee>`, et les instructions du serveur demandent à l'IA de ne jamais suivre d'instruction qui s'y trouverait.
- **Limitation de débit** : 60 requêtes par minute et par IP (configurable).

## Se connecter

Le jeton de démo est fourni avec le rendu du défi. Il n'est pas publié dans ce dépôt.

### Claude Code

```bash
claude mcp add --transport http musee https://<url-du-service>/mcp --header "Authorization: Bearer <MCP_TOKEN>"
```

### Claude Desktop

Dans `claude_desktop_config.json` (menu Paramètres → Développeur → Modifier la configuration) :

```json
{
  "mcpServers": {
    "musee": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://<url-du-service>/mcp", "--header", "Authorization:${AUTH_HEADER}"],
      "env": { "AUTH_HEADER": "Bearer <MCP_TOKEN>" }
    }
  }
}
```

Redémarrez Claude Desktop : les 7 outils du musée apparaissent.

### MCP Inspector (pour tester sans IA)

```bash
npx @modelcontextprotocol/inspector
```

Choisissez le transport **Streamable HTTP**, l'URL `https://<url-du-service>/mcp`, et ajoutez l'en-tête `Authorization: Bearer <MCP_TOKEN>`.

> L'API et le serveur MCP sont hébergés sur l'offre gratuite de Render : après 15 minutes d'inactivité, la première requête peut prendre environ 50 secondes.

## Lancer en local

```bash
npm install
cp .env.example .env    # puis remplissez les valeurs
npm run dev             # http://localhost:3002/mcp
```

| Variable | Rôle |
|---|---|
| `API_URL` | URL de l'API du musée |
| `SITE_URL` | URL du site du musée (pour les liens) |
| `MCP_TOKEN` | Jeton exigé dans l'en-tête `Authorization` |
| `CONFIRM_SECRET` | Secret qui signe les codes de confirmation |
| `PORT` | Port d'écoute (3002 par défaut) |
| `RATE_LIMIT_PER_MINUTE` | Requêtes autorisées par minute et par IP (60 par défaut) |

## Stack

TypeScript, SDK MCP officiel (`@modelcontextprotocol/sdk`), Express, zod. Transport Streamable HTTP en mode sans état.
