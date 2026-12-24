// Relie la progression (route des jours, missions du jour) à la fin de partie commune.
// Importé une seule fois au démarrage de l'appli.
import { definirGestionDefi, definirAuPassage, ajouterAnalyse } from '../core/partie.js';
import { niveau, enregistrer, avancerAuPassage } from './niveaux.js';
import { signaler } from './missions.js';
import { analyseAtelier } from '../ile/atelier.js';
import { analyseCampagne } from '../ile/journal.js';

definirGestionDefi((r) => enregistrer(niveau(r.defi.numero), r));
// une partie libre qui vaut l'objectif du jour fait avancer la route, sans passer par elle
definirAuPassage((r) => avancerAuPassage(r));
ajouterAnalyse((r) => signaler(r));
// après les missions : chaque partie gagnée et chaque mission font avancer l'Atelier du puzzle
ajouterAnalyse((r, bonus) => analyseAtelier(r, bonus));
// et chaque partie compte pour les demandes de Rose, sur l'île
ajouterAnalyse((r, bonus) => analyseCampagne(r, bonus));
