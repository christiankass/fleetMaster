import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useApp } from '../../contexts/AppContext';
import { messageErreur } from '../../services/messageErreur';
import { useConfirm } from '../../contexts/ConfirmContext';

const SessionsSection = () => {
 const confirmer = useConfirm();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { apiCall, showNotification } = useApp();
  const { user } = useAuth();

  const loadSessions = async () => {
    try {
      setLoading(true);
      const res = await apiCall('GET', '/api/sessions');
      setSessions(res.data || res || []);
    } catch (error) {
      console.error("Erreur chargement sessions:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleRevoke = async (id) => {
    if (await confirmer({ titre: 'Déconnecter cet appareil ?', message: 'La personne devra se reconnecter sur cet appareil.', libelleConfirmer: 'Déconnecter' })) {
      try {
        await apiCall('DELETE', `/api/sessions/${id}`);
        showNotification("Session déconnectée avec succès", "success");
        loadSessions();
      } catch (error) {
        console.error("Erreur déconnexion session:", error);
        showNotification(messageErreur(error, 'Erreur lors de la déconnexion'), 'error');
      }
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Sessions Actives</h2>
        <button onClick={loadSessions} className="px-4 py-2 bg-slate-800 text-white rounded hover:bg-slate-700">Actualiser</button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="tableau-fiches min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Utilisateur</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Création</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dernière Activité</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Token Partiel</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="5" className="px-6 py-4 text-center">Chargement...</td></tr>
            ) : sessions.length === 0 ? (
              <tr><td colSpan="5" className="px-6 py-4 text-center text-gray-500">Aucune session active.</td></tr>
            ) : sessions.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{s.user_email}{s.courante && <span className="ml-2 text-xs text-emerald-600">(cette session)</span>}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(s.created_at).toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(s.last_active).toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono text-xs">{s.token}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button onClick={() => handleRevoke(s.id)} className="text-red-600 hover:text-red-900">Déconnecter</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SessionsSection;
