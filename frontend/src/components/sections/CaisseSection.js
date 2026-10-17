import React, { useMemo } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { ArrowUpRight, ArrowDownRight, Wallet, Filter, Search } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';

const MOYENS_PAIEMENT = {
  especes: 'Espèces',
  virement: 'Virement bancaire',
  carte: 'Carte bancaire',
  cheque: 'Chèque',
  mobile_money: 'Mobile Money'
};

const CaisseSection = () => {
 const confirmer = useConfirm();
  const { 
    transactions, 
    setTransactionForm, 
    setShowTransactionModal,
    deleteTransaction
  } = useApp();
  const { t } = useLanguage();

  // Calculs statistiques : par devise réelle, plus l'équivalent USD global
  const { totalEntrees, totalSorties, solde, parDevise } = useMemo(() => {
    let entrees = 0;
    let sorties = 0;
    const parDevise = { USD: { entrees: 0, sorties: 0 }, FC: { entrees: 0, sorties: 0 } };
    (transactions || []).forEach(t => {
      const devise = t.devise === 'FC' ? 'FC' : 'USD';
      const montantDevise = t.montant_devise ?? t.montant ?? 0;
      if (t.type === 'entree') { entrees += t.montant || 0; parDevise[devise].entrees += montantDevise; }
      else if (t.type === 'sortie') { sorties += t.montant || 0; parDevise[devise].sorties += montantDevise; }
    });
    return { totalEntrees: entrees, totalSorties: sorties, solde: entrees - sorties, parDevise };
  }, [transactions]);

  const usd = (v) => `$${(v || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}`;
  const fc = (v) => `${Math.round(v || 0).toLocaleString('fr-FR')} FC`;

  const openModal = (type) => {
    setTransactionForm({ 
      type: type, 
      montant: '', 
      devise: 'USD',
      date: new Date().toISOString().slice(0, 16), 
      categorie: type === 'sortie' ? 'Carburant' : 'Vente', 
      description: '', 
      moyen_paiement: 'especes' 
    });
    setShowTransactionModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Journal de Caisse</h2>
          <p className="text-sm text-gray-500">Gérez vos revenus et dépenses en temps réel.</p>
        </div>
        <div className="flex space-x-3 w-full md:w-auto">
          <button 
            onClick={() => openModal('sortie')}
            className="flex-1 md:flex-none flex items-center justify-center px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg transition-colors font-medium text-sm border border-red-200"
          >
            <ArrowDownRight className="w-4 h-4 mr-2" />
            Dépense
          </button>
          <button 
            onClick={() => openModal('entree')}
            className="flex-1 md:flex-none flex items-center justify-center px-4 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg transition-colors font-medium text-sm border border-emerald-200"
          >
            <ArrowUpRight className="w-4 h-4 mr-2" />
            Entrée
          </button>
        </div>
      </div>

      {/* Cartes Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">Solde Actuel</p>
              <h3 className={`text-2xl font-bold mt-2 ${parDevise.USD.entrees - parDevise.USD.sorties < 0 ? 'text-red-600' : 'text-slate-900'}`}>
                {usd(parDevise.USD.entrees - parDevise.USD.sorties)}
              </h3>
              <h3 className={`text-2xl font-bold ${parDevise.FC.entrees - parDevise.FC.sorties < 0 ? 'text-red-600' : 'text-slate-900'}`}>
                {fc(parDevise.FC.entrees - parDevise.FC.sorties)}
              </h3>
              <p className="text-xs text-slate-500 mt-1">Équivalent total : {usd(solde)}</p>
            </div>
            <div className="p-3 bg-slate-100 rounded-xl">
              <Wallet className="w-6 h-6 text-slate-700" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-6 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-emerald-600">Total Entrées</p>
              <h3 className="text-2xl font-bold mt-2 text-slate-900">+{usd(parDevise.USD.entrees)}</h3>
              <h3 className="text-2xl font-bold text-slate-900">+{fc(parDevise.FC.entrees)}</h3>
              <p className="text-xs text-slate-500 mt-1">Équivalent total : {usd(totalEntrees)}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl">
              <ArrowUpRight className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-red-600">Total Dépenses</p>
              <h3 className="text-2xl font-bold mt-2 text-slate-900">-{usd(parDevise.USD.sorties)}</h3>
              <h3 className="text-2xl font-bold text-slate-900">-{fc(parDevise.FC.sorties)}</h3>
              <p className="text-xs text-slate-500 mt-1">Équivalent total : {usd(totalSorties)}</p>
            </div>
            <div className="p-3 bg-red-50 rounded-xl">
              <ArrowDownRight className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Liste des Transactions */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <h3 className="text-lg font-bold text-slate-800">Historique des Opérations</h3>
          
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Rechercher..." 
                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 bg-slate-50"
              />
            </div>
            <button className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="tableau-fiches w-full">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Catégorie</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Paiement</th>
                <th className="px-6 py-4 text-right">Montant</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions && transactions.length > 0 ? (
                transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">
                      {new Date(t.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {t.type === 'entree' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                          Entrée
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          Dépense
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700 font-medium">
                      {t.categorie}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 max-w-xs truncate">
                      {t.description || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 capitalize">
                      {MOYENS_PAIEMENT[t.moyen_paiement] || t.moyen_paiement}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold text-right ${t.type === 'entree' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {t.type === 'entree' ? '+' : '-'}{t.devise === 'FC' ? fc(t.montant_devise) : usd(t.montant_devise ?? t.montant)}
                      {t.devise === 'FC' && <span className="block text-xs font-normal text-slate-500">≈ {usd(t.montant)}</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                      {t.paiement_id ? (
                        <span className="text-xs text-slate-500" title="Entrée créée par un paiement de facture : gérez-la depuis la page Paiements">
                          Via Paiements
                        </span>
                      ) : (
                      <button 
                        onClick={async () => {
                          if (await confirmer({ titre: 'Supprimer cette opération ?', message: 'Le solde de la caisse sera recalculé.' })) {
                            deleteTransaction(t.id);
                          }
                        }}
                        className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Supprimer
                      </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    Aucune transaction enregistrée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CaisseSection;
