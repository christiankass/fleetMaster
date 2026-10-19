import React from 'react';
import {
  FileText, CreditCard, CircleDollarSign, Package, Users, BadgeInfo, Cpu,
  Target, Wrench, Wallet, LineChart, Settings, ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getNavigationItems } from '../../constants';

const ICONES = {
  factures: FileText, paiements: CreditCard, sales: CircleDollarSign, services: Package,
  clients: Users, chauffeurs: BadgeInfo, simcards: Cpu, missions: Target, tools: Wrench,
  caisse: Wallet, reports: LineChart, settings: Settings, sessions: ShieldCheck,
};

const GROUPES = [
  { titre: 'Ventes', ids: ['factures', 'paiements', 'sales', 'services'] },
  { titre: 'Clients et flotte', ids: ['clients', 'chauffeurs', 'simcards'] },
  { titre: 'Terrain', ids: ['missions', 'installations', 'tools'] },
  { titre: 'Gestion', ids: ['caisse', 'reports', 'settings', 'sessions'] },
];

// Toutes les rubriques du téléphone, rangées par thème, en icônes rondes
const MenuMobile = () => {
  const { t } = useLanguage();
  const { setActiveSection, canAccessSection } = useApp();
  const navigation = getNavigationItems(t);
  const toutes = navigation.flatMap((n) => [n, ...(n.subItems || [])]);

  const groupes = GROUPES
    .map((g) => ({ ...g, rubriques: g.ids.map((id) => toutes.find((n) => n.id === id)).filter((n) => n && canAccessSection(n)) }))
    .filter((g) => g.rubriques.length > 0);

  return (
    <div className="-mx-4 -mt-4">
      <h2 className="border-b border-slate-200 bg-white py-4 text-center text-lg font-semibold text-slate-900">Toutes les rubriques</h2>
      <div className="px-4">
        {groupes.map((g, i) => (
          <section key={g.titre} className={`py-5 ${i > 0 ? 'border-t border-slate-200' : ''}`}>
            <h3 className="mb-4 text-base font-semibold text-slate-500">{g.titre}</h3>
            <div className="grid grid-cols-4 gap-x-2 gap-y-5">
              {g.rubriques.map((r) => {
                const Icone = ICONES[r.id] || FileText;
                return (
                  <button key={r.id} onClick={() => setActiveSection(r.id)} className="flex flex-col items-center gap-2">
                    <span className="icone-ronde"><Icone size={22} aria-hidden="true" /></span>
                    <span className="text-center text-xs font-medium leading-tight text-slate-800">{r.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export default MenuMobile;
