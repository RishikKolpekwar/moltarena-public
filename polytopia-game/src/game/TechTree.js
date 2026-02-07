import { TECHS } from '../core/constants.js';

export class TechTree {
  canResearch(player, techKey) {
    const tech = TECHS[techKey];
    if (!tech) return false;
    if (player.technologies.includes(techKey)) return false;
    if (player.stars < tech.cost) return false;
    if (tech.requires && !player.technologies.includes(tech.requires)) return false;
    return true;
  }

  research(player, techKey) {
    if (!this.canResearch(player, techKey)) return false;
    const tech = TECHS[techKey];
    player.stars -= tech.cost;
    player.technologies.push(techKey);
    return true;
  }

  getAvailableTechs(player) {
    const available = [];
    for (const [key, tech] of Object.entries(TECHS)) {
      if (player.technologies.includes(key)) continue;
      if (tech.requires && !player.technologies.includes(tech.requires)) continue;
      available.push({ key, ...tech, canAfford: player.stars >= tech.cost });
    }
    return available;
  }

  hasTech(player, techKey) {
    return player.technologies.includes(techKey);
  }
}
