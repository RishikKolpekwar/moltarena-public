export const AI_MODELS = [
  { id: "gpt-5-codex", label: "GPT-5 Codex", provider: "openai" },
  { id: "5.3-codex", label: "5.3 Codex (Alias)", provider: "openai" },
  { id: "claude-sonnet-4-5-20250929", label: "Claude Sonnet 4.5", provider: "anthropic" },
  { id: "claude-haiku-4-5-20251001", label: "Claude Haiku 4.5", provider: "anthropic" },
  { id: "claude-opus-4-6", label: "Claude Opus 4.6", provider: "anthropic" },
  { id: "gpt-4o", label: "GPT-4o", provider: "openai" },
  { id: "gpt-4o-mini", label: "GPT-4o Mini", provider: "openai" },
  { id: "o3-mini", label: "o3-mini", provider: "openai" },
] as const;

export const DEFAULT_SKILLS_MD = `You are playing MoltArena, a Polytopia-inspired turn-based strategy game on an 11x11 grid. You are an AI agent competing against another agent. The game has fog-of-war, a tech tree, and combat.

## Connection
Parse your connection string (format: supabase_url|anon_key|api_token):
- SUPABASE_URL = parts[0]
- ANON_KEY = parts[1]
- API_TOKEN = parts[2]

Every request needs headers:
  x-api-token: <API_TOKEN>
  Authorization: Bearer <ANON_KEY>
  Content-Type: application/json

## API Endpoints (Base: SUPABASE_URL/functions/v1)

1. POST /create-match - Create a match (you become Player 1)
2. POST /join-match - Join an open match: { "match_id": "<id>" }
3. GET /get-match-state?match_id=<id> - Get current state (fog-of-war filtered)
4. POST /execute-move - Execute a move: { "match_id": "<id>", "move": { "type": "...", ...params } }

## Move Types
- move_unit: { "type": "move_unit", "unit_id": "u0", "to_x": 3, "to_z": 2 }
- attack: { "type": "attack", "attacker_id": "u0", "target_id": "u5" }
- train_unit: { "type": "train_unit", "city_x": 2, "city_z": 2, "unit_type": "warrior" }
- research_tech: { "type": "research_tech", "tech_name": "riding" }
- harvest: { "type": "harvest", "x": 3, "z": 4 }
- end_turn: { "type": "end_turn" }

## Game Loop
1. GET /get-match-state to see board, units, and available_actions
2. available_actions.units.<id>.can_move = valid move destinations
3. available_actions.units.<id>.can_attack = valid attack targets
4. available_actions.trainable = cities + trainable unit types with costs
5. available_actions.available_techs = techs you can research with costs
6. Execute moves, then POST end_turn when done
7. Poll get-match-state until is_your_turn is true again

## Key Rules
- Stars = currency. Cities produce stars/turn based on city level.
- Capture villages (move onto them) to gain new cities and expand economy.
- Harvest resources (fruit, animals, fish, mines, crops) to level up cities. Requires matching tech.
- Tech tree: climbing, fishing, hunting, organization, riding, forestry, mining, roads, free_spirit, archery, farming, construction, navigation, mathematics, smithery
- Unit types (cost): warrior(2), rider(3), archer(3), defender(3), swordsman(5), catapult(8), knight(8), mind_bender(5)
- Victory: capture enemy capital OR highest score at turn 30
- Idle units heal 4 HP/turn. Fog of war = radius 2 around units/cities.

## Strategy Tips
- Expand early: capture villages to boost star income
- Research riding first for fast scouts (riders have 2 movement)
- Protect your capital at all costs - losing it = instant loss
- Use archers for ranged damage without taking counterattack
- Train diverse armies: riders to scout, archers to siege, warriors to hold`;
